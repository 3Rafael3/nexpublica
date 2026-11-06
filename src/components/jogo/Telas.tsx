'use client';
import {fioDoEvento,retornoAgendado} from '@/engine/continuidade';
import {NarrativaMensal,type EstadoNarracao} from './NarrativaMensal';
import {capituloAtual,tituloOpcaoEvento} from '@/engine/narrativa';
import { moedaBilhoes } from '@/lib/valores';
import { REAIS, ministroReal, realPorNome } from '@/engine/reais';
import { identidadePolitica } from '@/engine/federacao';
import { CorridaEleitoral } from './Eleicao';
import { AgendaMandato, PulsoMandato } from './PainelMandato';
import { useCallback, useMemo, useState } from 'react';
import { Hemiciclo } from '@/components/ui/basicos';
import GraficoPro from '@/components/ui/GraficoPro';
import { Caricatura } from '@/components/ui/Caricatura';
import { ehFeminino, ministro } from '@/engine/pessoas';
import {
  bancadasDivididas, chanceGaveta, compromissoOk, dataCurta, dataMes, defesoEleitoral, dicas, f, mpTrancando, parlamento, previsao, type EstadoJogo,
} from '@/engine/jogo';
import { emRecesso } from '@/engine/processo';
import { COMPROMISSOS, ELEICAO_MES, G, GRUPOS, M, MESES, MUNICIPAL, P, PARTIDOS, PASTAS, type Efeito } from '@/engine/dados';
import { probSim } from '@/engine/congresso';
import { FATORES, NOME_FATOR } from '@/engine/opiniao';

export function ChipsEfeito({ ef, pibNominal }: { ef: Efeito; pibNominal?:number }) {
  const out: [string, boolean][] = [];
  if (ef.g) for (const [k, v] of Object.entries(ef.g)) out.push([`${v! > 0 ? '+' : '−'}${Math.abs(v!)} ${k === 'todos' ? 'Todos' : G[k as keyof typeof G].nome}`, v! > 0]);
  if (ef.despesa) for (const [, v] of Object.entries(ef.despesa)) out.push([`${v! > 0 ? '+' : '−'}${pibNominal?moedaBilhoes(Math.abs(v!)*pibNominal/100):`${f(Math.abs(v!),2)}% do PIB`}/ano de gasto`, v! < 0]);
  if (ef.aliquota) for (const [, v] of Object.entries(ef.aliquota)) out.push([v! > 1 ? 'Mais imposto' : 'Menos imposto', v! < 1]);
  if (ef.risco) out.push([`Risco-país ${ef.risco > 0 ? '+' : '−'}${Math.abs(ef.risco)}`, ef.risco < 0]);
  if (ef.oferta) out.push([ef.oferta > 0 ? 'Pressiona a inflação' : 'Alivia a inflação', ef.oferta < 0]);
  if (ef.divida) out.push([`Dívida ${ef.divida > 0 ? '+' : '−'}${f(Math.abs(ef.divida), 2)} p.p.`, ef.divida < 0]);
  if (ef.mundo) out.push([`Prestígio externo ${ef.mundo > 0 ? '+' : '−'}${Math.abs(ef.mundo)}`, ef.mundo > 0]);
  if (ef.cp) out.push([`${ef.cp} capital político`, false]);
  if (ef.depois) out.push([`Efeito extra em ${ef.depois.meses} meses`, true]);
  if (!out.length) return null;
  return <div className="chips-row">{out.map(([t, b], i) => <span key={i} className={`chipg ${b ? 'g' : 'p'}`}>{t}</span>)}</div>;
}

/* ===================== GABINETE ===================== */
/** Ilustração de cada evento (public/arte). Eventos parecidos dividem a mesma imagem. */
const ARTE_EVENTO: Record<string, string> = {
  caminhoneiros: 'ev-caminhoneiros', seca: 'ev-seca', enchente: 'ev-enchente', apagao: 'ev-apagao', servidores: 'ev-servidores',
  dengue: 'ev-dengue', china: 'ev-china', queimadas: 'ev-queimadas', g20: 'ev-g20', violencia: 'ev-violencia', stf: 'ev-stf',
  escandalo: 'ev-politica', cpi: 'ev-politica', centrao: 'ev-politica', fatura: 'ev-politica',
  dolar: 'ev-mercado', rebaixamento: 'ev-mercado', arrecadacao: 'ev-mercado', commodities: 'ev-mercado',
  deepfake: 'ev-digital', hacker: 'ev-digital', petrobras: 'ev-petroleo', petroleo: 'ev-petroleo',
  mesa: 'congresso', ldo: 'congresso', tcu: 'poderes',
};
const imagemEvento = (id: string) => ARTE_EVENTO[id] ?? 'gabinete';

export function Gabinete({ s, onCatalogo, onEvento, onPronun, onEncerrar, irPara, onNegociar, onDesistir, onUrgencia, onConvocar, onSancao, onIndicacao, onVotarMP, narracao, onGabineteIA }: {
  narracao?:EstadoNarracao; onGabineteIA?:()=>void;
  s: EstadoJogo; onCatalogo: () => void; onEvento: (i: number) => void; onPronun: () => void; onEncerrar: () => void; irPara: (t: string) => void; onNegociar: () => void; onDesistir: () => void;
  onUrgencia: () => void; onConvocar: () => void; onSancao: (n: number) => void; onIndicacao: (cargo: 'STF' | 'PGR') => void; onVotarMP: (id: string) => void;
}) {
  const tranca = mpTrancando(s);
  const ev = s.ev;
  const capitulo=capituloAtual(s);
  const fio=fioDoEvento(s),retorno=retornoAgendado(s);
  const pode = !ev || s.evRes != null;
  const D = useMemo(() => dicas(s), [s]);
  const m = s.medida ? M[s.medida.id] : null;
  const [escolha, setEscolha] = useState<{ mes: number; evento: string; i: number } | null>(null);
  const resposta = escolha?.mes === s.mes && escolha.evento === ev?.id ? escolha.i : null;
  return (
    <>
    <details className="pulso-gabinete-resumo card"><summary>O que mais precisa da sua atenção?</summary><PulsoMandato s={s} irPara={irPara} /></details>
    {!ev&&<section className="card"><span className="lbl">Agenda aberta</span><h2>Qual será a prioridade?</h2><p>Você pode preparar uma medida, negociar os projetos ou revisar o mês.</p><button className="btn gold" onClick={onGabineteIA}>Escrever uma proposta</button></section>}
    {ev && (
          <section className="card crise" id="decisao-crise" tabIndex={-1}>
            <div className="crise-img" style={{ ['--img' as string]: `url(/arte/${imagemEvento(ev.id)}.webp)` }} aria-hidden="true" />
            {fio&&<div className="fio-acontecimento"><span className="lbl">Continuação · {ev.id.endsWith(':1')?'novo desdobramento':'revisão do diálogo'}</span><p>Você decidiu em {dataMes(fio.mesOrigem)}: <b>{fio.escolha}</b></p></div>}
            <NarrativaMensal s={s} narracao={narracao}/>
            {s.evRes == null ? (
              <div className="opts opcoes-crise">{ev.o.map((o, i) => (
                <button key={i} className={`opt ${resposta === i ? 'selecionada' : ''}`} aria-pressed={resposta === i} onClick={() => setEscolha({ mes: s.mes, evento: ev.id, i })} disabled={!!o.cpMin && s.cp < o.cpMin}>
                  <span className="opcao-topo"><span className="opcao-num">{String(i + 1).padStart(2, '0')}</span><b>{tituloOpcaoEvento(s,i,capitulo?.texto.opcoes.find(x=>x.indice===i)?.titulo)}</b></span>{resposta===i&&<><small>{capitulo?.texto.opcoes.find(x=>x.indice===i)?.descricao??o.d}</small><ChipsEfeito ef={o.ef} pibNominal={s.econ.pibNominal}/></>}
                  {!!o.cpMin && s.cp < o.cpMin && <small>Precisa de {o.cpMin} de capital político.</small>}
                </button>
              ))}
              {resposta !== null && <div className="confirmacao-decisao"><span className="lbl">Resposta selecionada</span><b>{tituloOpcaoEvento(s,resposta)}</b><p>Os efeitos serão aplicados ao confirmar esta decisão.</p><button className="btn gold wide" disabled={!!ev.o[resposta].cpMin && s.cp < ev.o[resposta].cpMin!} onClick={() => onEvento(resposta)}>Confirmar resposta</button></div>}
              </div>
            ) : <div className="decidido" style={{ marginTop: 12 }}><span className="lbl">Decidido</span><div className="decisao-proximos"><button className="btn gold sm" onClick={onGabineteIA}>Preparar uma medida</button><button className="btn ghost sm" onClick={()=>irPara('imprensa')}>Ver repercussão →</button></div><div style={{ marginTop: 4, fontWeight: 600 }}>{tituloOpcaoEvento(s,s.evRes)}</div>{capitulo&&<p className="direcao-assumida">{capitulo.texto.opcoes.find(x=>x.indice===s.evRes)?.direcao}</p>}<p className="muted">A decisão foi registrada. Encerre o mês para ver o balanço e continuar o mandato.</p>{retorno&&<p className="retorno-agendado">Esta história continua: um desdobramento poderá chegar a partir de {dataMes(retorno.prazo)}, quando a agenda estiver livre.</p>}{fio&&fio.concluido==null&&s.evRes===0&&<p className="retorno-agendado">A revisão do diálogo poderá voltar a partir de {dataMes(fio.prazo)}, numa agenda livre.</p>}</div>}
          </section>
        )}
    {!ev&&<section className="card capitulo-mensal"><NarrativaMensal s={s} narracao={narracao}/><div className="row"><button className="btn gold" onClick={onGabineteIA??onCatalogo}>Definir prioridade com o gabinete</button><button className="btn ghost" onClick={()=>irPara('congresso')}>Acompanhar projetos</button></div></section>}
    <div className="atalhos-agenda-secundarios"><AgendaMandato s={s} onCatalogo={onCatalogo} irPara={irPara}/></div>
    <div className="g2 gabinete-colunas">
      <div className="col">
        <details className="card despacho" id="despacho-mes" open={!!m}><summary>Preparar ou acompanhar despachos</summary>
          <div className="dou"><span>DIÁRIO OFICIAL DA UNIÃO</span><span>Brasília, 1º de {dataMes(s.mes)}</span></div>
          <h2 style={{ marginBottom: 10 }}>Despacho do mês</h2>
          {!m ? (
            <>
              <p className="muted" style={{ marginBottom: 16 }}>Sua agenda permite múltiplos despachos. Projetos continuam em tramitação entre rodadas e voltam para a sua sanção; decretos e medidas provisórias valem na hora.{emRecesso(s.mes) ? ' Em janeiro o Congresso está em recesso.' : ''}</p>
              <button className="btn gold wide" onClick={onCatalogo}>Preparar despacho</button>
            </>
          ) : s.medida!.st === 'gaveta' ? (
            <div className="stack" style={{ gap: 10 }}>
              <div className="row"><span className={`pill ${m.tipo}`}>{m.tipo}</span><span className="pill wait">Na gaveta</span></div>
              <div className="medida-n">{m.n}</div>
              <div className="row" style={{ gap: 12, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <Caricatura semente={`dep:${s.presCamara.nome}`} fem={ehFeminino(s.presCamara.nome)} cor={P[s.presCamara.p].cor} humor={(s.rel[s.presCamara.p] - 50) / 30} tamanho={52} />
                <p className="muted" style={{ fontSize: 14 }}>O presidente da Câmara, {s.presCamara.nome} ({s.presCamara.p}-{s.presCamara.uf}), não pautou o projeto. Sem pauta, não há votação.</p>
              </div>
              <div className="row"><button className="btn gold sm" disabled={s.cp < 6} onClick={onNegociar}>Negociar a pauta · 6 CP</button>{m.tipo !== 'PEC' && <button className="btn ghost sm" onClick={onUrgencia} title="Art. 64, §1º: 45 dias em cada Casa, ou a pauta tranca">Pedir urgência constitucional</button>}<button className="btn ghost sm" onClick={onDesistir}>Deixar para outro mês</button></div>
              {m.tipo !== 'PEC' && <p className="dim" style={{ fontSize: 12.5 }}>A urgência constitucional obriga Câmara e Senado a votar em 45 dias cada, mas irrita quem controla a pauta. Não vale para PEC.</p>}
            </div>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              <div className="row"><span className={`pill ${m.tipo}`}>{m.tipo}</span>{s.medida!.st === 'ok' && <span className="pill ok">Em vigor</span>}{s.medida!.st === 'mp' && <span className="pill wait">Vale já · Congresso vota em até 120 dias</span>}{s.medida!.st === 'no' && <span className="pill no">Rejeitada</span>}{s.medida!.st === 'sancao' && <span className="pill wait">Aguarda sanção</span>}{s.medida!.st === 'vetada' && <span className="pill no">Vetada</span>}{s.medida!.st === 'retirada' && <span className="pill">Fora de pauta</span>}</div>
              <div className="medida-n">{m.n}</div>
              <p className="muted">{m.d}</p>
              {s.medida!.placar && <p className="num" style={{ fontSize: 13 }}>{s.medida!.placar}</p>}
            </div>
          )}
        </details>

        {(s.autografos.length > 0 || s.indicacoes.length > 0 || tranca) && (
          <section className="card mesa-pres" id="mesa-presidente" tabIndex={-1}>
            <div className="head" style={{ marginBottom: 4 }}><h3>Na mesa do presidente</h3></div>
            <div className="opts">
              {s.autografos.map((a) => (
                <button key={a.n} className="opt" onClick={() => onSancao(a.n)}>
                  <b>Sancionar ou vetar: {a.titulo}</b>
                  <small>{a.origem === 'congresso' ? 'Projeto do Congresso' : a.origem === 'mp' ? 'Lei de conversão de MP' : 'Seu projeto, aprovado'}{a.acrescimos.length ? ` · ${a.acrescimos.length} dispositivo${a.acrescimos.length > 1 ? 's' : ''} incluído${a.acrescimos.length > 1 ? 's' : ''} pelo Congresso` : ''} · prazo até {dataMes(a.mes + 1)}, depois vale a sanção tácita</small>
                </button>
              ))}
              {s.indicacoes.map((i) => (
                <button key={i.cargo} className="opt" onClick={() => onIndicacao(i.cargo)}>
                  <b>Indicar {i.cargo === 'STF' ? 'ministro do Supremo' : 'procurador-geral da República'}</b>
                  <small>{i.vaga}. O nome passa por sabatina e precisa de 41 votos no Senado.</small>
                </button>
              ))}
              {tranca && (
                <button className="opt" onClick={() => onVotarMP(tranca.id)}>
                  <b>Votar agora a MP que tranca a pauta</b>
                  <small>"{M[tranca.id].n}" passou de 45 dias: a Câmara não vota projeto de lei ordinária antes dela (art. 62, §6º).</small>
                </button>
              )}
            </div>
          </section>
        )}

        <details className="card gabinete-detalhe atribuicoes-governo"><summary>Outras atribuições do governo</summary>
          <div className="opts">
            <button className="opt" onClick={() => irPara('economia')}><b>Decretos econômicos e Banco Central</b><small>IPI, IOF, Imposto de Importação, orçamento, Selic e reservas, com prévia do efeito.</small></button>
            <button className="opt" onClick={() => irPara('congresso')}><b>Emendas e ministérios</b><small>Compre apoio no Congresso com capital político.</small></button>
            {emRecesso(s.mes) && s.mes > 0 && <button className="opt" onClick={onConvocar} disabled={s.cp < 8 || s.convocado === s.mes}><b>{s.convocado === s.mes ? 'Congresso convocado' : 'Convocar o Congresso extraordinariamente'}</b><small>{s.convocado === s.mes ? 'Projetos podem ser votados neste mês.' : '8 de capital político · permite votar projetos em pleno recesso (art. 57, §6º, II)'}</small></button>}
            <button className="opt" onClick={() => irPara('poderes')}><b>Supremo, TCU, PGR e vetos</b><small>Ações no STF, contas no TCU, indicações e o que o Congresso ainda vai votar.</small></button>
            <button className="opt" onClick={onPronun} disabled={s.cp < 8 || s.mes - s.pronun < 4 || defesoEleitoral(s)}><b>Pronunciamento em rede nacional</b><small>{defesoEleitoral(s) ? 'Vedado nos três meses antes da eleição (Lei 9.504/1997, art. 73, VI).' : '8 de capital político · +3 em todos os grupos · um a cada 4 meses'}</small></button>
          </div>
        </details>
        <div className="encerrar"><button className="btn gold wide" onClick={onEncerrar} disabled={!pode}>{pode ? `Encerrar ${MESES[s.mes % 12]} →` : 'Responda à crise para encerrar o mês'}</button></div>
      </div>

      <div className="col">
        <details className="card assessor gabinete-detalhe"><summary>Conselhos da assessora-chefe</summary>
          <div className="row" style={{ marginBottom: 6 }}>
            <Caricatura semente="assessora-chefe-do-gabinete" fem cor="#F2C14E" humor={0.3} tamanho={44} />
            <div><b style={{ fontSize: 14 }}>Helena Ribeiro, assessora-chefe</b><div className="muted" style={{ fontSize: 12.5 }}>Leitura do cenário deste mês, calculada pelo motor</div></div>
          </div>
          {D.map(([c, t], i) => <div key={i} className={`dica ${c}`}><i /><span>{t}</span></div>)}
        </details>
        <details className="card gabinete-detalhe"><summary>Compromissos de campanha</summary>
          {s.comp.map((id) => { const c = COMPROMISSOS.find((x) => x.id === id)!; const ok = compromissoOk(s, id); return (
            <div className="prom" key={id}><div><b style={{ fontSize: 14 }}>{c.n}</b><div className="muted" style={{ fontSize: 12.5 }}>{c.d}</div></div><span className={`pill ${ok ? 'ok' : 'no'}`}>{ok ? 'Cumprindo' : 'Em risco'}</span></div>
          ); })}
        </details>
        {(s.mps.length > 0 || s.pend.length > 0) && (
          <section className="card">
            <div className="head" style={{ marginBottom: 4 }}><h3>Na pauta e no forno</h3></div>
            {s.mps.map((mp) => { const e = previsao(s, M[mp.id].ideo, 'MPV').camara; return (
              <div className="prom" key={mp.id}><div><b style={{ fontSize: 14 }}>MP · {M[mp.id].n}</b><div className="muted" style={{ fontSize: 12.5 }}>{mp.tranca <= s.mes ? 'Trancando a pauta · ' : `Tranca a pauta em ${dataMes(mp.tranca)} · `}perde a validade em {dataMes(mp.vota)}</div></div><span className={`num ${e.chance > 0.6 ? 'up' : e.chance < 0.4 ? 'down' : ''}`} style={{ fontWeight: 700 }}>{Math.round(e.chance * 100)}%</span></div>
            ); })}
            {s.pend.slice(0, 6).map((p, i) => <div className="prom" key={i}><div><b style={{ fontSize: 14 }}>{p.rotulo}</b><div className="muted" style={{ fontSize: 12.5 }}>{dataMes(p.mes)}</div></div><span className="pill">Agendado</span></div>)}
          </section>
        )}
      </div>
    </div>
    </>
  );
}

/* ===================== CONGRESSO ===================== */
/** Os políticos reais do jogo, com a relação do partido de cada um com o governo. */
function QuemEQuem({ s }: { s: EstadoJogo }) {
  const lista = REAIS.filter((r) => !r.stf && realPorNome(s.nome)?.id !== r.id);
  return (
    <section className="card">
      <div className="head"><h2>Quem é quem</h2><span className="pill sim">ações e falas simuladas</span></div>
      <div className="quem">
        {lista.map((r) => {
          const rel = s.rel[r.partido] ?? 50;
          const tag = r.partido === s.partido ? 'seu partido' : rel >= 62 ? 'aliado' : rel >= 42 ? 'negocia' : 'oposição';
          return (
            <div className="quem-i" key={r.id}>
              <Caricatura semente={`real:${r.nome}`} fem={r.fem} cor={P[r.partido]?.cor ?? '#888'} humor={(rel - 50) / 25} tamanho={58} />
              <b>{r.nome}</b>
              <small>{r.partido} · {r.uf}</small>
              <small className="quem-papel">{r.papel}</small>
              <span className={`pill ${tag === 'oposição' ? 'no' : tag === 'negocia' ? 'wait' : 'ok'}`}>{tag}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function Congresso({ s, onEmenda, onMin }: { s: EstadoJogo; onEmenda: (p: string) => void; onMin: (pasta: string, p: string) => void }) {
  const { dep, sen } = parlamento(s);
  const [sel, setSel] = useState<number | null>(null);
  const [selSen, setSelSen] = useState<number | null>(null);
  const coresSen = useCallback((i: number) => P[sen[i].p].cor, [sen]);
  const senador = selSen == null ? null : sen[selSen];
  const qSen = senador ? probSim(senador, s.ideo, 'PL', { rel: s.rel, aprov: s.op.aprov, mes: s.mes }) : 0;
  const cores = useCallback((i: number) => P[dep[i].p].cor, [dep]);
  const pl = previsao(s, s.ideo, 'PL'), plp = previsao(s, s.ideo, 'PLP'), pec = previsao(s, s.ideo, 'PEC');
  const toque = (i: number) => setSel(i);
  const dsel = sel != null ? dep[sel] : null;
  const qsel = dsel ? probSim(dsel, s.ideo, 'PL', { rel: s.rel, aprov: s.op.aprov, mes: s.mes }) : 0;
  const pc = s.presCamara;
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  return (
    <>
      <QuemEQuem s={s} />
      <section className="card">
        <div className="head"><h2>Câmara dos Deputados</h2><span className="muted num" style={{ fontSize: 13 }}>Governo: ~{Math.round(pl.camara.mean)} votos sim previstos</span></div>
        <Hemiciclo cores={cores} rotulo={String(Math.round(pl.camara.mean))} sub="votos com o governo" onToque={toque} versao={s.mes} />
        {dsel ? (
          <div className="row" style={{ justifyContent: 'center', marginTop: 10, flexWrap: 'nowrap' }}>
            <Caricatura semente={`dep:${dsel.nome}:${sel}`} fem={ehFeminino(dsel.nome)} cor={P[dsel.p].cor} humor={(qsel - 0.5) * 2} tamanho={56} />
            <div><b>{dsel.nome}</b><div className="muted" style={{ fontSize: 13 }}>{P[dsel.p].nome} · {dsel.uf} · {qsel > 0.66 ? 'fiel ao governo' : qsel > 0.4 ? 'indeciso' : 'oposição'} ({Math.round(qsel * 100)}% de votar com você)</div></div>
          </div>
        ) : <div className="tip">Toque num deputado para ver quem é.</div>}
        <div className="legend">{[...PARTIDOS].sort((a, b) => a.ideo - b.ideo).map((p) => <span key={p.id}><i style={{ background: p.cor }} />{p.id} {p.cad}</span>)}</div>
        <div className="deltas d4" style={{ marginTop: 14 }}>
          <div><span>Projeto de lei</span><b className="num">{pct(pl.camara.chance)} · {pct(pl.senado.chance)}</b></div>
          <div><span>Lei complementar</span><b className="num">{pct(plp.camara.chance)} · {pct(plp.senado.chance)}</b></div>
          <div><span>PEC</span><b className="num">{pct(pec.camara.chance)} · {pct(pec.senado.chance)}</b></div>
          <div><span>Senado</span><b className="num">81 · 3 por UF</b></div>
        </div>
        <p className="dim" style={{ fontSize: 12.5, marginTop: 8 }}>Chance de aprovar uma medida alinhada ao seu campo, na Câmara · no Senado.</p>
        <details className="help"><summary>Como funciona</summary><p>Cada parlamentar decide pela relação do partido com você, pela distância entre a medida e a ideologia dele e pela sua aprovação. Partidos fisiológicos respondem a ministérios e emendas; os ideológicos, ao conteúdo. Lei ordinária passa com maioria dos presentes; lei complementar exige 257 deputados e 41 senadores; PEC exige 308 e 49, em dois turnos.</p></details>
      </section>
      <section className="card">
        <div className="head"><h2>Senado Federal</h2><span className="muted num" style={{ fontSize: 13 }}>Governo: ~{Math.round(pl.senado.mean)} votos sim previstos</span></div>
        <p className="muted" style={{ fontSize: 13 }}>81 senadores · três por UF. Nomes e partidos da base de 2026; apoio e votos são simulados na sua partida.</p>
        <Hemiciclo n={81} cores={coresSen} rotulo={String(Math.round(pl.senado.mean))} sub="votos com o governo" onToque={setSelSen} versao={s.mes} />
        <label className="lbl" htmlFor="senador-selecionado">Conheça um senador</label>
        <select id="senador-selecionado" className="seletor-parlamentar" value={selSen ?? ''} onChange={(e) => setSelSen(e.target.value === '' ? null : Number(e.target.value))}>
          <option value="">Selecione pelo nome ou toque no plenário</option>{sen.map((d,i) => <option key={d.codigo ?? i} value={i}>{d.nome} · {d.p}-{d.uf}</option>)}
        </select>
        {senador && <div className="row" style={{ gap: 12, alignItems: 'center' }}><Caricatura semente={`sen:${senador.nome}`} fem={senador.fem} cor={P[senador.p].cor} humor={(qSen-.5)*2} tamanho={56}/><div><b>{senador.nome}</b><p className="muted" style={{ fontSize: 13 }}>{senador.p}-{senador.uf} · {Math.round(qSen*100)}% de chance de apoiar uma proposta alinhada ao governo, nesta simulação.</p></div></div>}
        <div className="legend">{PARTIDOS.filter((p) => p.sen > 0).map((p) => <span key={p.id}><i style={{ background: p.cor }}/>{p.id} {p.sen}</span>)}</div>
        <div className="deltas" style={{ marginTop: 14 }}><div><span>Lei complementar</span><b className="num">41 votos sim</b></div><div><span>PEC · cada turno</span><b className="num">49 votos sim</b></div></div>
        <p className="dim" style={{ fontSize: 12.5 }}>Presidência na partida: {s.presSenado.nome} ({s.presSenado.p}-{s.presSenado.uf}). As contagens do Senado aparecem em sequência às da Câmara na tramitação.</p>
        <details className="help"><summary>De onde vêm os nomes e as bancadas</summary><p>Deputados e 54 senadores eleitos: <a href="https://dadosabertos.tse.jus.br/dataset/candidatos-2026" target="_blank" rel="noreferrer">TSE, eleições de 2026</a>. Os outros 27 senadores são os ocupantes de mandatos até 2031 na consulta ao Senado em 2 de novembro de 2026. Substituições posteriores são parte da simulação. Votos, apoio e nomeações não representam posicionamentos reais.</p></details>
      </section>
      <section className="card">
        <div className="row" style={{ gap: 14, flexWrap: 'nowrap', alignItems: 'center' }}>
          <Caricatura semente={`dep:${pc.nome}`} fem={ehFeminino(pc.nome)} cor={P[pc.p].cor} humor={(s.rel[pc.p] - 50) / 30} tamanho={64} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <span className="lbl">Presidente da Câmara</span>
            <h3 style={{ fontSize: 17, marginTop: 2 }}>{pc.nome}</h3>
            <p className="muted" style={{ fontSize: 13 }}>{P[pc.p].nome} ({pc.p}-{pc.uf}). Decide o que vai a plenário. Relação do partido com você: {Math.round(s.rel[pc.p])}/100. Chance de engavetar uma PEC hoje: <b className="num">{Math.round(chanceGaveta(s, 'PEC') * 100)}%</b>.</p>
          </div>
        </div>
      </section>
      <section className="card">
        <div className="head"><h2>Partidos</h2><span className="muted" style={{ fontSize: 13 }}>Da esquerda para a direita</span></div>
        <div className="tblwrap"><table className="largo tabela-movel tabela-partidos">
          <thead><tr><th>Partido</th><th className="r">Dep.</th><th className="r">Sen.</th><th>Relação</th><th className="r">Pastas</th><th /></tr></thead>
          <tbody>{[...PARTIDOS].sort((a, b) => a.ideo - b.ideo).map((p) => { const r = Math.round(s.rel[p.id]); const np = PASTAS.filter((pa) => s.min[pa.id] === p.id).length; return (
            <tr key={p.id}>
              <td data-coluna="Partido"><span className="dot" style={{ background: p.cor }} /><b>{p.id}</b><span className="muted" style={{ display: 'block', fontSize: 12, lineHeight: 1.3 }}>{p.nome}</span></td>
              <td data-coluna="Deputados" className="r num">{p.cad}</td><td data-coluna="Senadores" className="r num">{p.sen}</td>
              <td data-coluna="Relação" style={{ minWidth: 120 }}><div className="bar"><i style={{ width: `${r}%`, background: r >= 60 ? 'var(--verde)' : r >= 40 ? 'var(--ouro)' : 'var(--red)' }} /></div><span className="num muted" style={{ fontSize: 11 }}>{r}{p.fis >= 0.8 ? ' · fisiológico' : ''}</span>
                {((s.magoa[p.id] ?? 0) > 8 || (s.fatura[p.id] ?? 0) >= 1.5) && <div className="row" style={{ gap: 4, marginTop: 3 }}>{(s.magoa[p.id] ?? 0) > 8 && <span className="pill no">Ressentido</span>}{(s.fatura[p.id] ?? 0) >= 1.5 && <span className="pill wait">Cobra emendas</span>}</div>}</td>
              <td data-coluna="Ministérios" className="r num">{np}</td>
              <td data-coluna="Articulação" className="r">{p.id === s.partido ? <span className="pill">Seu partido</span> : <button className="btn ghost sm" disabled={s.cp < 5} onClick={() => onEmenda(p.id)}>Emendas · 5 CP</button>}</td>
            </tr>
          ); })}</tbody>
        </table></div>
      </section>
      <section className="card">
        <div className="head"><h2>Esplanada</h2><span className="muted" style={{ fontSize: 13 }}>Trocar ministro custa 4 CP</span></div>
        <div className="pastas">{PASTAS.map((pa) => { const mr = ministroReal(s.min, PASTAS.map((x) => x.id), pa.id, [s.nome, s.vice.nome, s.presCamara.nome, s.presSenado.nome]); const mi = mr ? { nome: mr.nome, fem: mr.fem } : ministro(s.seedParlamento, pa.id, s.min[pa.id]); return (
          <div className="campo-f" key={pa.id}>
            <div className="row" style={{ flexWrap: 'nowrap', gap: 10 }}>
              <Caricatura semente={`min:${mi.nome}`} fem={mi.fem} cor={P[s.min[pa.id]].cor} humor={(s.rel[s.min[pa.id]] - 50) / 30} tamanho={40} />
              <div style={{ minWidth: 0 }}><label htmlFor={`min-${pa.id}`}>{pa.nome}</label><div className="muted" style={{ fontSize: 12 }}>{mi.nome}</div></div>
            </div>
            <select id={`min-${pa.id}`} value={s.min[pa.id]} disabled={s.cp < 4} onChange={(e) => onMin(pa.id, e.target.value)}>
              {PARTIDOS.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.cad} dep.</option>)}
            </select></div>
        ); })}</div>
      </section>
    </>
  );
}

/* ===================== PAÍS ===================== */
export function Pais({ s, ultimaExplicacao }: { s: EstadoJogo; ultimaExplicacao: { nome: string; delta: number }[] | null }) {
  const gs = [...GRUPOS].sort((a, b) => s.op.ag[b.id] - s.op.ag[a.id]);
  const fat = FATORES.map((k) => ({ k, v: s.op.fatores[k] })).filter((x) => Math.abs(x.v) > 0.05).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  const maxF = Math.max(1, ...fat.map((x) => Math.abs(x.v)));
  return (
    <div className="g2">
      <div className="col">
        <CorridaEleitoral s={s} />
        <section className="card">
          <div className="head"><h2>Quem aprova o governo</h2><span className="num" style={{ fontSize: 24, fontWeight: 700 }}>{Math.round(s.op.aprov)}%</span></div>
          <p className="dim" style={{ fontSize: 12.5, marginTop: -8, marginBottom: 8 }}>Pesquisa simulada com 2.000 entrevistas · margem de erro de {f(s.op.margem)} pontos.</p>
          {s.op.aprov < 20 && <div className="decidido" style={{ borderColor: 'color-mix(in srgb, var(--red) 40%, transparent)', marginBottom: 10 }}>Aprovação abaixo de 20% há {s.baixa} {s.baixa === 1 ? 'mês' : 'meses'}. Com 3 meses seguidos, a oposição consegue abrir o impeachment.</div>}
          {gs.map((g) => { const v = s.op.ag[g.id]; const h = s.agHist[g.id]; const dv = h.length > 1 ? v - h[h.length - 2] : 0; return (
            <div className="grupo" key={g.id}>
              <div><b style={{ fontSize: 14 }}>{g.nome}</b><div className="muted" style={{ fontSize: 11 }}>{Math.round(g.peso * 100)}% do eleitorado</div></div>
              <div className="bar"><i style={{ width: `${v}%`, background: identidadePolitica(s).governo }} /></div>
              <div className="num" style={{ textAlign: 'right', fontWeight: 700 }}>{Math.round(v)}%<div className={dv > 0.4 ? 'up' : dv < -0.4 ? 'down' : 'muted'} style={{ fontSize: 10.5 }}>{dv >= 0 ? '+' : '−'}{f(Math.abs(dv), 0)}</div></div>
            </div>
          ); })}
        </section>
        <section className="card">
          <div className="head"><h2>Por que a aprovação está assim</h2></div>
          <p className="muted" style={{ fontSize: 13.5, marginBottom: 10 }}>Cada fator soma ou tira pontos de uma base de 40%. Os pesos são os mesmos para todos os jogadores.</p>
          <div className="decomp">{fat.map((x) => { const w = Math.min(50, (Math.abs(x.v) / maxF) * 50); return (
            <div className="decomp-l" key={x.k}><span>{NOME_FATOR[x.k]}</span><div className="decomp-b" aria-hidden="true"><i style={{ left: x.v >= 0 ? '50%' : `${50 - w}%`, width: `${w}%`, background: x.v >= 0 ? 'var(--verde)' : 'var(--red)' }} /></div><span className="num" style={{ textAlign: 'right' }}>{x.v >= 0 ? '+' : '−'}{f(Math.abs(x.v))}</span></div>
          ); })}</div>
          {ultimaExplicacao && ultimaExplicacao.length > 0 && (
            <><p className="lbl" style={{ marginTop: 16, marginBottom: 6 }}>O que mudou no último mês</p>
              <div className="chips-row">{ultimaExplicacao.slice(0, 5).map((x) => <span key={x.nome} className={`chipg ${x.delta > 0 ? 'g' : 'p'}`}>{x.delta > 0 ? '+' : '−'}{f(Math.abs(x.delta))} {x.nome}</span>)}</div></>
          )}
        </section>
      </div>
      <div className="col">
        <section className="card"><div className="head"><h2>Aprovação ao longo do mandato</h2></div><GraficoPro serie={{ hist: s.hist.aprov, rotulo: 'Aprovação do governo, % dos entrevistados', casas: 0, cor: 'var(--verde)', faixa: [45, 100] }} altura={200} /></section>
        <section className="card">
          <div className="head" style={{ marginBottom: 4 }}><h3>Calendário eleitoral</h3></div>
          <div className="prom"><div><b style={{ fontSize: 14 }}>Municipais</b><div className="muted" style={{ fontSize: 12.5 }}>Outubro de 2028 · acima de 42% fortalece a base</div></div>{s.st.municipal ? <span className={`pill ${s.st.municipal.bom ? 'ok' : 'no'}`}>{s.st.municipal.cap} capitais</span> : <span className="pill">Em {Math.max(0, MUNICIPAL - s.mes)} meses</span>}</div>
          <div className="prom"><div><b style={{ fontSize: 14 }}>Presidencial</b><div className="muted" style={{ fontSize: 12.5 }}>Outubro de 2030</div></div><span className="pill">{s.urna ? (s.urna.venceu ? 'Vitória' : 'Derrota') : `Em ${ELEICAO_MES - s.mes} meses`}</span></div>
        </section>
        <section className="card">
          <div className="head"><h3>Seu mandato</h3></div>
          <div className="deltas"><div><span>Aprovadas</span><b className="num">{s.st.aprovadas}</b></div><div><span>Derrotas</span><b className="num">{s.st.rejeitadas}</b></div><div><span>Em vigor</span><b className="num">{s.vig.length}</b></div><div><span>Prestígio externo</span><b className="num">{Math.round(s.mundo)}</b></div></div>
        </section>
      </div>
    </div>
  );
}

/* ===================== IMPRENSA ===================== */
export {default as Imprensa} from './ImprensaViva';

export { bancadasDivididas };
