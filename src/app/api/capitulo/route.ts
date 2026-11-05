import {NextRequest,NextResponse} from 'next/server';
import {criaClienteServidor} from '@/lib/supabase/server';
import {migrar,type EstadoJogo} from '@/engine/jogo';
import {contextoGabinete} from '@/engine/gabinete-ia';
import {FalhaGabinete} from '@/lib/ia/gabinete-servidor';
import {assinarCapitulo,gerarCapituloComIA,lerCapituloAssinado,operacaoCapitulo} from '@/lib/ia/narrativa-servidor';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=180;
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(v);
const json=(v:unknown,status=200)=>NextResponse.json(v,{status,headers:{'Cache-Control':'private, no-store'}});

/** Uma operação estável por mês; a reserva e as cotas existentes continuam no banco. */
export async function POST(req:NextRequest) {
 if(req.headers.get('origin')!==req.nextUrl.origin)return json({erro:'Origem não autorizada.'},403);
 if(!req.headers.get('content-type')?.includes('application/json'))return json({erro:'Envie um pedido em JSON.'},415);
 let corpo:{mandato?:unknown;repetir?:unknown};
 try{const reader=req.body?.getReader();if(!reader)return json({erro:'Pedido vazio.'},400);const partes:Uint8Array[]=[];let total=0;
  while(true){const p=await reader.read();if(p.done)break;total+=p.value.byteLength;if(total>1024){await reader.cancel();return json({erro:'Pedido longo demais.'},413);}partes.push(p.value);}
  corpo=JSON.parse(Buffer.concat(partes).toString('utf8'));
 }catch{return json({erro:'Pedido inválido.'},400);}
 if(!corpo||!uuid(corpo.mandato)||(corpo.repetir!=null&&typeof corpo.repetir!=='boolean'))return json({erro:'Mandato inválido.'},400);
 if(!process.env.OPENAI_API_KEY||!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)return json({erro:'A narração de IA ainda não está configurada neste ambiente.'},503);
 const sb=criaClienteServidor(),{data:{user},error:authErro}=await sb.auth.getUser();
 if(authErro||!user||user.is_anonymous)return json({erro:'Entre na sua conta para narrar o mandato.'},401);
 const {data:m,error}=await sb.from('mandatos').select('estado,revisao,status').eq('id',corpo.mandato).eq('user_id',user.id).maybeSingle();
 if(error||!m||m.status!=='ativo')return json({erro:'Mandato indisponível.'},404);
 const s=migrar(m.estado as EstadoJogo);if(!s||s.fim)return json({erro:'Mandato encerrado ou incompatível.'},409);
 if(s.vidaPresidencial?.iaAtiva===false||s.vidaPresidencial?.iaAutomatica===false)return json({erro:'A narração automática está desativada neste mandato.'},409);
 const pedido=`::capitulo-mensal::${s.mes}`;
 const {data:anteriores,error:falhaLeitura}=await sb.from('consultas_gabinete').select('resposta').eq('mandato_id',corpo.mandato).eq('user_id',user.id).eq('pedido',pedido).eq('estado','concluida').order('criado_em',{ascending:false}).limit(2);
 if(falhaLeitura)return json({erro:'Não foi possível verificar o capítulo salvo. Nenhuma geração foi iniciada.'},503);
 for(const anterior of anteriores??[]){const capitulo=lerCapituloAssinado(anterior.resposta,user.id,corpo.mandato,s);if(capitulo)return json({capitulo,recuperado:true});}
 const primeira=operacaoCapitulo(user.id,corpo.mandato,s.mes);let repetir=false;
 if(corpo.repetir){const {data:a}=await sb.from('consultas_gabinete').select('estado,criado_em').eq('id',primeira).eq('user_id',user.id).maybeSingle();
  if(a&&a.estado!=='falha'&&Date.now()-new Date(a.criado_em).getTime()<180000)return json({erro:'O capítulo ainda está em preparação. Aguarde antes de tentar novamente.'},409);repetir=!!a;}
 const operacao=operacaoCapitulo(user.id,corpo.mandato,s.mes,repetir);
 const {data:reserva,error:falhaReserva}=await sb.rpc('reservar_gabinete',{p_mandato:corpo.mandato,p_revisao:m.revisao,p_operacao:operacao,p_pedido:pedido,p_contexto:contextoGabinete(s)});
 if(falhaReserva){const limite=/LIMITE_DIARIO/.test(falhaReserva.message);return json({erro:limite?'A cota diária de IA foi atingida. Você pode continuar este mês no modo de simulação.':/ANALISE_EM_ANDAMENTO/.test(falhaReserva.message)?'Há uma análise em andamento. O acontecimento continua disponível.':'Não foi possível reservar a narrativa. Nenhuma geração foi iniciada.'},limite?429:409);}
 if(!reserva?.nova){const capitulo=lerCapituloAssinado(reserva?.resposta,user.id,corpo.mandato,s);return capitulo?json({capitulo,recuperado:true}):json({erro:reserva?.estado==='falha'?'A tentativa anterior falhou. Você pode solicitar uma nova tentativa.':'O capítulo ainda está em preparação. Use “Recuperar capítulo”.'},409);}
 try{const capitulo=await gerarCapituloComIA(s,operacao);
  const {error:falhaSalvar}=await sb.from('consultas_gabinete').update({estado:'concluida',resposta:assinarCapitulo(capitulo,user.id,corpo.mandato)}).eq('id',operacao).eq('user_id',user.id);
  return json({capitulo,aviso:falhaSalvar?'Capítulo recebido; a cópia de recuperação não pôde ser gravada.':undefined});
 }catch(e){await sb.from('consultas_gabinete').update({estado:'falha'}).eq('id',operacao).eq('user_id',user.id);return json({erro:e instanceof FalhaGabinete?e.message:'Não foi possível narrar o mês. Seu mandato continua disponível.'},e instanceof FalhaGabinete?e.status:502);}
}

/** Recuperação estritamente de leitura: não reserva cota nem chama o modelo. */
export async function GET(req:NextRequest) {
 const mandato=req.nextUrl.searchParams.get('mandato');if(!uuid(mandato))return json({erro:'Mandato inválido.'},400);
 if(!process.env.OPENAI_API_KEY||!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)return json({erro:'A narrativa de IA ainda não está configurada neste ambiente.'},503);
 const sb=criaClienteServidor(),{data:{user},error:erroAuth}=await sb.auth.getUser();if(erroAuth||!user||user.is_anonymous)return json({erro:'Entre na sua conta.'},401);
 const {data:m,error:falhaMandato}=await sb.from('mandatos').select('estado,status').eq('id',mandato).eq('user_id',user.id).maybeSingle();
 if(falhaMandato||!m||m.status!=='ativo')return json({erro:'Mandato indisponível.'},404);
 const s=migrar(m.estado as EstadoJogo);if(!s||s.fim)return json({erro:'Mandato encerrado ou incompatível.'},409);
 const {data,error}=await sb.from('consultas_gabinete').select('resposta,estado').eq('mandato_id',mandato).eq('user_id',user.id).eq('pedido',`::capitulo-mensal::${s.mes}`).order('criado_em',{ascending:false}).limit(2);
 if(error)return json({erro:'Não foi possível recuperar o capítulo.'},503);
 for(const item of data??[]){const capitulo=lerCapituloAssinado(item.resposta,user.id,mandato,s);if(capitulo)return json({capitulo,recuperado:true});}
 return json({erro:data?.some(x=>x.estado==='processando')?'O capítulo ainda está em preparação.':'Não há capítulo concluído para este mês. Você pode solicitar a geração.'},404);
}
