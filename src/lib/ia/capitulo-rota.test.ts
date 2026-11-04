import {afterEach,beforeEach,describe,it,expect,vi} from 'vitest';
import {NextRequest} from 'next/server';
import {POST,GET} from '@/app/api/capitulo/route';
import {criaClienteServidor} from '@/lib/supabase/server';
import {novoJogo} from '@/engine/jogo';
import {assinarCapitulo,gerarCapituloComIA} from './narrativa-servidor';
vi.mock('@/lib/supabase/server',()=>({criaClienteServidor:vi.fn()}));
vi.mock('@/lib/ia/narrativa-servidor',async(importOriginal)=>({...await importOriginal<typeof import('./narrativa-servidor')>(),gerarCapituloComIA:vi.fn()}));
const mid='33333333-3333-4333-8333-333333333333',uid='11111111-1111-4111-8111-111111111111';
const s=novoJogo({nome:'Teste',esp:'centro',dif:'normal',comp:['inflacao','pib','divida']},42);
const cap={id:'id',mes:s.mes,evento:null,modelo:'teste',texto:{titulo:'Mês de prioridades',abertura:'O país exige uma direção.',continuidade:'Há escolhas fiscais.',proximoPasso:'Defina prioridades.',vozes:[],opcoes:[]}};
const antigos={OPENAI_API_KEY:process.env.OPENAI_API_KEY,NEXT_PUBLIC_SUPABASE_URL:process.env.NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY};
function preparar({anonimo=false,mandato=true,cache=false,cota=false}={}){
 const q=(fim:Record<string,unknown>)=>{const b:any={select:vi.fn(),eq:vi.fn(),order:vi.fn(),update:vi.fn(),limit:vi.fn().mockResolvedValue(fim),maybeSingle:vi.fn().mockResolvedValue(fim)};for(const n of ['select','eq','order','update'])b[n].mockReturnValue(b);return b;};
 const consulta=q({data:cache?[{resposta:assinarCapitulo(cap,uid,mid)}]:[],error:null}),mand=q({data:mandato?{estado:s,revisao:0,status:'ativo'}:null,error:null});
 const sb={auth:{getUser:vi.fn().mockResolvedValue({data:{user:{id:uid,is_anonymous:anonimo}},error:null})},from:vi.fn((t:string)=>t==='mandatos'?mand:consulta),rpc:vi.fn().mockResolvedValue(cota?{error:{message:'LIMITE_DIARIO_USUARIO'}}:{data:{nova:true},error:null})};
 vi.mocked(criaClienteServidor).mockReturnValue(sb as any);vi.mocked(gerarCapituloComIA).mockResolvedValue(cap);return {sb,mand,consulta};
}
function req(corpo:unknown={mandato:mid},origem='https://republica.example'){return new NextRequest('https://republica.example/api/capitulo',{method:'POST',headers:{origin:origem,'Content-Type':'application/json'},body:JSON.stringify(corpo)});}
beforeEach(()=>{vi.clearAllMocks();process.env.OPENAI_API_KEY='chave-unitaria';process.env.NEXT_PUBLIC_SUPABASE_URL='https://supabase.example';process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY='anon-teste';});
afterEach(()=>{for(const [k,v]of Object.entries(antigos)){if(v===undefined)delete process.env[k];else process.env[k]=v;}});
describe('fronteiras da geração mensal',()=>{
 it('recusa origem externa e corpo longo antes de reservar créditos',async()=>{const {sb}=preparar();expect((await POST(req({},'https://outro.example'))).status).toBe(403);expect((await POST(req({mandato:mid,texto:'x'.repeat(1100)}))).status).toBe(413);expect(sb.rpc).not.toHaveBeenCalled();expect(gerarCapituloComIA).not.toHaveBeenCalled();});
 it('recusa usuário anônimo e mandato indisponível',async()=>{preparar({anonimo:true});expect((await POST(req())).status).toBe(401);const {sb,mand}=preparar({mandato:false});expect((await POST(req())).status).toBe(404);expect(mand.eq).toHaveBeenCalledWith('user_id',uid);expect(sb.rpc).not.toHaveBeenCalled();});
 it('recupera capítulo assinado sem reservar ou chamar novamente a API',async()=>{const {sb}=preparar({cache:true});const r=await POST(req());expect(r.status).toBe(200);expect((await r.json()).recuperado).toBe(true);expect(sb.rpc).not.toHaveBeenCalled();expect(gerarCapituloComIA).not.toHaveBeenCalled();});
 it('recuperação GET é somente leitura e não inicia geração',async()=>{const {sb}=preparar({cache:true});const r=await GET(new NextRequest(`https://republica.example/api/capitulo?mandato=${mid}`));expect(r.status).toBe(200);expect(sb.rpc).not.toHaveBeenCalled();expect(gerarCapituloComIA).not.toHaveBeenCalled();});
 it('respeita a cota do banco sem iniciar chamada paga',async()=>{const {sb}=preparar({cota:true});expect((await POST(req())).status).toBe(429);expect(sb.rpc).toHaveBeenCalledTimes(1);expect(gerarCapituloComIA).not.toHaveBeenCalled();});
 it('gera usando apenas o estado autorizado e guarda resposta assinada para o dono',async()=>{const {sb,consulta}=preparar();const r=await POST(req({mandato:mid,modelo:'injetado',estado:{cp:999}}));expect(r.status).toBe(200);expect(gerarCapituloComIA).toHaveBeenCalledWith(expect.objectContaining({nome:'Teste'}),expect.any(String));expect(consulta.update).toHaveBeenCalledWith(expect.objectContaining({estado:'concluida'}));expect(consulta.eq).toHaveBeenCalledWith('user_id',uid);expect(sb.rpc.mock.calls[0][1]).toMatchObject({p_pedido:'::capitulo-mensal::0',p_revisao:0});});
 it('uma repetição do mesmo mês usa a mesma operação e não cria identificador por pedido',async()=>{const {sb}=preparar();await POST(req());await POST(req());expect(sb.rpc.mock.calls[0][1].p_operacao).toBe(sb.rpc.mock.calls[1][1].p_operacao);});
 it('marca falha para recuperação quando o gerador falha',async()=>{const {consulta}=preparar();vi.mocked(gerarCapituloComIA).mockRejectedValueOnce(Error('Falha controlada'));expect((await POST(req())).status).toBe(502);expect(consulta.update).toHaveBeenCalledWith({estado:'falha'});});
});
