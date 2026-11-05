import { NextRequest, NextResponse } from 'next/server';
import { criaClienteServidor } from '@/lib/supabase/server';
import { migrar, type EstadoJogo } from '@/engine/jogo';
import { contextoGabinete, type ConsultaGabinete } from '@/engine/gabinete-ia';
import { analisarComIA, assinarConsulta, contextoParaIA, FalhaGabinete, lerConsultaAssinada } from '@/lib/ia/gabinete-servidor';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 180;
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(v);
const json = (body: unknown, status = 200) => NextResponse.json(body, {status, headers: {'Cache-Control': 'private, no-store'}});

/** Não recebe estado, modelo, chave, nomes de ministro nem instruções do navegador. */
export async function POST(req: NextRequest) {
  const origem = req.headers.get('origin');
  if (!origem || origem !== req.nextUrl.origin) return json({erro: 'Origem não autorizada.'}, 403);
  if (!req.headers.get('content-type')?.includes('application/json')) return json({erro: 'Envie um pedido em JSON.'}, 415);
  if (Number(req.headers.get('content-length') ?? 0) > 18000) return json({erro: 'O pedido é longo demais.'}, 413);
  let corpo: {mandato?: unknown; operacao?: unknown; pedido?: unknown; anterior?: unknown};
  try {
    // Limite no fluxo, inclusive quando não existe Content-Length.
    const reader = req.body?.getReader(); if (!reader) return json({erro: 'Pedido vazio.'}, 400);
    let total = 0; const partes: Uint8Array[] = [];
    while (true) { const p = await reader.read(); if (p.done) break; total += p.value.byteLength;
      if (total > 18000) { await reader.cancel(); return json({erro: 'O pedido é longo demais.'}, 413); } partes.push(p.value); }
    corpo = JSON.parse(Buffer.concat(partes).toString('utf8'));
  } catch { return json({erro: 'Pedido inválido.'}, 400); }
  if (!corpo || !uuid(corpo.mandato) || !uuid(corpo.operacao) || typeof corpo.pedido !== 'string'
    || corpo.pedido.trim().length < 10 || corpo.pedido.length > 10000 || (corpo.anterior != null && !uuid(corpo.anterior))) return json({erro: 'Escreva entre 10 e 10.000 caracteres e selecione um mandato.'}, 400);
  if (!process.env.OPENAI_API_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return json({erro: 'A assessoria de IA ainda não está configurada neste ambiente.'}, 503);
  const sb = criaClienteServidor();
  const {data: {user}, error: erroAuth} = await sb.auth.getUser();
  if (erroAuth || !user || user.is_anonymous) return json({erro: 'Entre na sua conta para consultar o gabinete.'}, 401);
  const {data: m, error} = await sb.from('mandatos').select('estado,revisao,status').eq('id', corpo.mandato).eq('user_id', user.id).maybeSingle();
  if (error || !m || m.status !== 'ativo') return json({erro: 'Mandato indisponível.'}, 404);
  const s = migrar(m.estado as EstadoJogo);
  if (!s || s.fim) return json({erro: 'Mandato incompatível ou encerrado.'}, 409);
  if(s.vidaPresidencial?.iaAtiva===false)return json({erro:'Reative a IA na central para consultar o gabinete.'},409);
  let anterior: ConsultaGabinete | undefined;
  if (corpo.anterior) {
    const {data: a} = await sb.from('consultas_gabinete').select('resposta').eq('id', corpo.anterior).eq('mandato_id', corpo.mandato).eq('user_id', user.id).maybeSingle();
    anterior = lerConsultaAssinada(a?.resposta, user.id, corpo.mandato) ?? undefined;
    if (!anterior) return json({erro: 'A discussão anterior não está disponível. Comece uma nova análise.'}, 409);
  }
  const pedido = corpo.pedido.trim();
  const {data: reserva, error: erroReserva} = await sb.rpc('reservar_gabinete', {p_mandato: corpo.mandato, p_revisao: m.revisao, p_operacao: corpo.operacao, p_pedido: pedido, p_contexto: contextoGabinete(s)});
  if (erroReserva) {
    const motivo = erroReserva.message;
    if (/LIMITE_DIARIO/.test(motivo)) return json({erro: 'O limite diário da assessoria foi atingido. São até 30 análises por conta por dia, com limite global de 300.'}, 429);
    if (/ANALISE_EM_ANDAMENTO/.test(motivo)) return json({erro: 'Já há uma análise em andamento. Aguarde ou recupere a consulta anterior.'}, 409);
    if (/MANDATO_ALTERADO/.test(motivo)) return json({erro: 'O mandato mudou durante a consulta. Salve e tente novamente.'}, 409);
    return json({erro: 'Não foi possível reservar a consulta. Nenhuma chamada de IA foi iniciada.'}, 503);
  }
  if (!reserva?.nova) {
    const consulta = lerConsultaAssinada(reserva?.resposta, user.id, corpo.mandato);
    return consulta ? json({consulta, recuperada: true}) : json({erro: reserva?.estado === 'falha' ? 'A tentativa anterior falhou. Inicie uma nova análise.' : 'A análise ainda está em andamento. Use “Recuperar última análise”.'}, 409);
  }
  try {
    const resultado = await analisarComIA(s, pedido, anterior);
    const titulares=contextoParaIA(s).ministerios.map(m=>({pasta:m.pasta,nome:m.ministro,partido:m.partido,fem:m.fem}));
    const consulta: ConsultaGabinete = {id: corpo.operacao, mes: s.mes, pedido, ...resultado, titulares, ...(anterior?{anteriorId:anterior.id}:{}), encaminhados: []};
    const {error: falhaSalvar} = await sb.from('consultas_gabinete').update({estado: 'concluida', resposta: assinarConsulta(consulta, user.id, corpo.mandato)}).eq('id', consulta.id).eq('user_id', user.id);
    // A resposta permanece útil mesmo se o registro remoto falhar: a interface salva no mandato.
    return json({consulta, aviso: falhaSalvar ? 'A análise foi concluída, mas não foi possível guardar a cópia de recuperação.' : undefined});
  } catch (e) {
    await sb.from('consultas_gabinete').update({estado: 'falha'}).eq('id', corpo.operacao).eq('user_id', user.id);
    return json({erro: e instanceof FalhaGabinete ? e.message : 'Não foi possível concluir a análise. Nenhuma medida foi tomada.'}, e instanceof FalhaGabinete ? e.status : 502);
  }
}

/** Recuperação após perda de conexão, sem gerar novamente nem gastar outra consulta. */
export async function GET(req: NextRequest) {
  const mandato = req.nextUrl.searchParams.get('mandato');
  if (!uuid(mandato)) return json({erro: 'Mandato inválido.'}, 400);
  if (!process.env.OPENAI_API_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return json({erro: 'Assessoria indisponível neste ambiente.'}, 503);
  const sb = criaClienteServidor(), {data: {user}} = await sb.auth.getUser();
  if (!user || user.is_anonymous) return json({erro: 'Entre na sua conta.'}, 401);
  const {data, error} = await sb.from('consultas_gabinete').select('resposta,estado').eq('mandato_id', mandato).eq('user_id', user.id).not('pedido','like','::%').order('criado_em', {ascending: false}).limit(1).maybeSingle();
  if (error) return json({erro: 'Não foi possível recuperar a consulta.'}, 503);
  const consulta = lerConsultaAssinada(data?.resposta, user.id, mandato);
  return consulta ? json({consulta}) : json({erro: data?.estado === 'processando' ? 'A análise ainda está em andamento.' : 'Nenhuma análise concluída foi encontrada.'}, 404);
}
