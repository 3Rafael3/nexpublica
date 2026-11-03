import {afterEach,describe,it,expect,vi} from 'vitest';
import {analisarComIA,assinarConsulta,lerConsultaAssinada,contextoParaIA} from './gabinete-servidor';
import {novoJogo} from '@/engine/jogo';
import {analiseTeste} from '@/engine/gabinete-ia.fixture';
import type {ConsultaGabinete} from '@/engine/gabinete-ia';
afterEach(()=>vi.unstubAllEnvs());
const s=()=>novoJogo({nome:'Teste',esp:'centro',dif:'normal',comp:['inflacao','pib','divida']},7);
describe('API de assessoria',()=>{
 it('não expõe chave no contexto e usa gabinete e orçamento do mandato',()=>{vi.stubEnv('OPENAI_API_KEY','teste-secreto');const c=contextoParaIA(s());expect(c.ministerios).toHaveLength(12);expect(JSON.stringify(c)).not.toContain('teste-secreto');expect(c.economia.pibBilhoes).toBe(s().econ.pibNominal);});
 it('usa Responses com schema fechado, modelo atual e armazenamento desabilitado',async()=>{vi.stubEnv('OPENAI_API_KEY','credencial-de-teste');const f=vi.fn(async()=>new Response(JSON.stringify({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(analiseTeste())}]}]})));const r=await analisarComIA(s(),'Quero rever gastos',undefined,f as typeof fetch);expect(r.analise).toEqual(analiseTeste());const body=JSON.parse((f.mock.calls[0] as unknown as [string,RequestInit])[1].body as string);expect(body.model).toBe('gpt-6-astra');expect(body.store).toBe(false);expect(body.text.format.strict).toBe(true);});
 it('não repete chamadas cobradas em falhas e não devolve mensagens privadas da API',async()=>{vi.stubEnv('OPENAI_API_KEY','credencial-de-teste');const f=vi.fn(async()=>new Response(JSON.stringify({error:{message:'segredo interno'}}),{status:429}));await expect(analisarComIA(s(),'Quero rever gastos',undefined,f as typeof fetch)).rejects.toThrow('limite');expect(f).toHaveBeenCalledTimes(1);});
 it('recusa resposta incompleta e recusa explícita, sem fabricar pareceres',async()=>{vi.stubEnv('OPENAI_API_KEY','credencial-de-teste');for(const r of [{status:'incomplete',output:[]},{status:'completed',output:[{content:[{type:'refusal'}]}]}]){await expect(analisarComIA(s(),'Quero rever gastos',undefined,(async()=>new Response(JSON.stringify(r))) as typeof fetch)).rejects.toThrow();}});
 it('assinatura vincula resultado ao jogador e mandato e detecta edição',()=>{vi.stubEnv('OPENAI_API_KEY','credencial-de-teste');const c:ConsultaGabinete={id:'c',mes:0,pedido:'Teste',modelo:'gpt-6-astra',contexto:'teste',analise:analiseTeste(),encaminhados:[]};const a=assinarConsulta(c,'dono','mandato');expect(lerConsultaAssinada(a,'dono','mandato')).toEqual(c);expect(lerConsultaAssinada(a,'outro','mandato')).toBeNull();expect(lerConsultaAssinada(a,'dono','outro')).toBeNull();a.consulta.analise.titulo='Alterado';expect(lerConsultaAssinada(a,'dono','mandato')).toBeNull();});
});
