import {NextRequest,NextResponse} from 'next/server';
import {criaClienteServidor} from '@/lib/supabase/server';
import {migrar,type EstadoJogo} from '@/engine/jogo';
import {contextoGabinete} from '@/engine/gabinete-ia';
import {fotografiaRelato,participantesRelato,validarPedidoRelato} from '@/engine/experiencias';
import {assinarRelato,chaveRelato,gerarRelatoComIA,lerRelatoAssinado} from '@/lib/ia/relatos-servidor';
import {FalhaGabinete} from '@/lib/ia/gabinete-servidor';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=180;
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(v);
const json=(v:unknown,status=200)=>NextResponse.json(v,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req:NextRequest) {
 if(req.headers.get('origin')!==req.nextUrl.origin)return json({erro:'Origem não autorizada.'},403);
 if(!req.headers.get('content-type')?.includes('application/json'))return json({erro:'Envie JSON.'},415);
 let corpo:Record<string,unknown>;
 try{const reader=req.body?.getReader();if(!reader)return json({erro:'Pedido vazio.'},400);let total=0;const partes:Uint8Array[]=[];while(true){const p=await reader.read();if(p.done)break;total+=p.value.byteLength;if(total>6500){await reader.cancel();return json({erro:'Pedido longo demais.'},413);}partes.push(p.value);}corpo=JSON.parse(Buffer.concat(partes).toString('utf8'));}catch{return json({erro:'Pedido inválido.'},400);}
 if(!corpo||!uuid(corpo.mandato))return json({erro:'Mandato inválido.'},400);
 let p;try{p=validarPedidoRelato(corpo);}catch{return json({erro:'Tipo, alvo ou pergunta inválidos.'},400);}
 if(!process.env.OPENAI_API_KEY||!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)return json({erro:'IA indisponível neste ambiente.'},503);
 const sb=criaClienteServidor(),{data:{user},error:authErro}=await sb.auth.getUser();if(authErro||!user||user.is_anonymous)return json({erro:'Entre na sua conta.'},401);
 const {data:m,error}=await sb.from('mandatos').select('estado,revisao,status').eq('id',corpo.mandato).eq('user_id',user.id).maybeSingle();if(error||!m||m.status!=='ativo')return json({erro:'Mandato indisponível.'},404);
 const s=migrar(m.estado as EstadoJogo);if(!s||s.fim)return json({erro:'Mandato encerrado ou incompatível.'},409);
 if(s.vidaPresidencial?.iaAtiva===false)return json({erro:'Reative a IA na central para gerar relatos.'},409);
 try{participantesRelato(s,p);}catch(e){return json({erro:e instanceof Error?e.message:'Alvo inválido.'},400);}
 const primeira=chaveRelato(user.id,corpo.mandato,s,p),operacao=chaveRelato(user.id,corpo.mandato,s,p,p.repetir);
 // A identidade e a fotografia completa entram no hash; cache nunca compartilha respostas entre donos.
 const {data:existente,error:leitura}=await sb.from('consultas_gabinete').select('resposta,estado,criado_em').eq('id',operacao).eq('mandato_id',corpo.mandato).eq('user_id',user.id).maybeSingle();if(leitura)return json({erro:'Não foi possível verificar o relato salvo. Nenhuma geração iniciada.'},503);
 const salvo=lerRelatoAssinado(existente?.resposta,user.id,corpo.mandato,s);if(salvo&&salvo.tipo===p.tipo&&salvo.alvo===p.alvo&&salvo.pergunta===p.pergunta)return json({relato:salvo,recuperado:true});
 if(p.repetir){const {data:a}=await sb.from('consultas_gabinete').select('estado,resposta').eq('id',primeira).eq('user_id',user.id).maybeSingle();const concluido=lerRelatoAssinado(a?.resposta,user.id,corpo.mandato,s);if(concluido)return json({relato:concluido,recuperado:true});if(!a||a.estado!=='falha')return json({erro:'Uma nova tentativa só está disponível após uma falha confirmada. Use recuperar relato.'},409);}
 if(existente)return json({erro:existente.estado==='falha'?'A tentativa falhou. Você pode solicitar uma nova tentativa.':'O relato está em preparação. Use recuperar relato.'},409);
 const pedido=`::relato::${s.mes}:${p.tipo}:${p.alvo}:${operacao}`;
 const {data:reserva,error:falhaReserva}=await sb.rpc('reservar_gabinete',{p_mandato:corpo.mandato,p_revisao:m.revisao,p_operacao:operacao,p_pedido:pedido,p_contexto:contextoGabinete(s)});
 if(falhaReserva)return json({erro:/LIMITE_DIARIO/.test(falhaReserva.message)?'A cota diária compartilhada de IA foi atingida. As outras funções do jogo continuam disponíveis.':'Não foi possível reservar o relato. Salve o mandato e aguarde qualquer análise em andamento.'},/LIMITE_DIARIO/.test(falhaReserva.message)?429:409);
 if(!reserva?.nova){const r=lerRelatoAssinado(reserva?.resposta,user.id,corpo.mandato,s);return r?json({relato:r,recuperado:true}):json({erro:'O relato ainda não está concluído.'},409);}
 try{const relato=await gerarRelatoComIA(s,p,operacao);const {error:e}=await sb.from('consultas_gabinete').update({estado:'concluida',resposta:assinarRelato(relato,user.id,corpo.mandato,fotografiaRelato(s))}).eq('id',operacao).eq('user_id',user.id);return json({relato,aviso:e?'Relato recebido; a cópia de recuperação não pôde ser gravada.':undefined});}
 catch(e){await sb.from('consultas_gabinete').update({estado:'falha'}).eq('id',operacao).eq('user_id',user.id);return json({erro:e instanceof FalhaGabinete?e.message:'Não foi possível concluir o relato.'},e instanceof FalhaGabinete?e.status:502);}
}
/** Recuperar é somente leitura: não reserva nem chama modelo. */
export async function GET(req:NextRequest) {
 const mandato=req.nextUrl.searchParams.get('mandato');if(!uuid(mandato))return json({erro:'Mandato inválido.'},400);
 let p;try{p=validarPedidoRelato({tipo:req.nextUrl.searchParams.get('tipo'),alvo:req.nextUrl.searchParams.get('alvo')??'geral'});}catch{return json({erro:'Relato inválido.'},400);}
 if(!process.env.OPENAI_API_KEY||!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)return json({erro:'IA indisponível.'},503);
 const sb=criaClienteServidor(),{data:{user},error:e}=await sb.auth.getUser();if(e||!user||user.is_anonymous)return json({erro:'Entre na sua conta.'},401);
 const {data:m,error}=await sb.from('mandatos').select('estado,status').eq('id',mandato).eq('user_id',user.id).maybeSingle();if(error||!m||m.status!=='ativo')return json({erro:'Mandato indisponível.'},404);
 const s=migrar(m.estado as EstadoJogo);if(!s)return json({erro:'Mandato incompatível.'},409);try{participantesRelato(s,p);}catch{return json({erro:'Alvo inválido.'},400);}
 const {data,error:falha}=await sb.from('consultas_gabinete').select('resposta,estado').eq('mandato_id',mandato).eq('user_id',user.id).like('pedido',`::relato::${s.mes}:${p.tipo}:${p.alvo}:%`).order('criado_em',{ascending:false}).limit(10);
 if(falha)return json({erro:'Não foi possível recuperar o relato.'},503);for(const x of data??[]){const r=lerRelatoAssinado(x.resposta,user.id,mandato,s);if(r&&r.tipo===p.tipo&&r.alvo===p.alvo)return json({relato:r,recuperado:true});}return json({erro:'Nenhum relato concluído para o contexto atual. Pode haver uma análise em andamento.'},404);
}
