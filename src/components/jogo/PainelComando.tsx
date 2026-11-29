'use client';
/**
 * Painel de comando: a tela "Agora" como cabine do presidente. Tudo o que aparece aqui já é calculado pelo motor
 * (s.hist, previsao, dicas); o painel só organiza, desenha e dá atalhos. Nenhum número novo é inventado.
 */
import { useMemo } from 'react';
import { dataMes, f, previsao, type EstadoJogo } from '@/engine/jogo';
import { ELEICAO_MES, TOTAL_MESES } from '@/engine/dados';
import { Num } from '@/components/ui/anima';
import { NexAssessor } from './NexAssessor';
import type { AreaGabinete } from './AbasGabinete';

type ChaveHist = keyof EstadoJogo['hist'];
interface Indicador { k: ChaveHist; nome: string; un: string; casas: number; bom: 1 | -1; faixa?: [number, number] }
const INDICADORES: Indicador[] = [
  { k: 'aprov', nome: 'Aprovação', un: '%', casas: 0, bom: 1 },
  { k: 'ipca', nome: 'Inflação 12 meses', un: '%', casas: 1, bom: -1, faixa: [1.5, 4.5] },
  { k: 'pib', nome: 'PIB 12 meses', un: '%', casas: 1, bom: 1 },
  { k: 'desemprego', nome: 'Desemprego', un: '%', casas: 1, bom: -1 },
  { k: 'selic', nome: 'Selic', un: '%', casas: 2, bom: -1 },
  { k: 'cambio', nome: 'Dólar', un: 'R$', casas: 2, bom: -1 },
];

/** Linha fina com área: o histórico do indicador desde a posse. */
function Faixa({ serie, bom }: { serie: number[]; bom: 1 | -1 }) {
  const pts = serie.length > 1 ? serie : [serie[0] ?? 0, serie[0] ?? 0];
  const lo = Math.min(...pts), hi = Math.max(...pts), amp = hi - lo || 1;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * 100, 34 - ((v - lo) / amp) * 28 - 3] as const);
  const linha = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join('');
  const sobe = pts[pts.length - 1] >= pts[0];
  const cor = (sobe ? bom : -bom) > 0 ? 'var(--verde)' : 'var(--red)';
  return (
    <svg className="pc-faixa" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true" style={{ ['--cor' as string]: serie.length > 1 ? cor : 'var(--ouro)' }}>
      <path d={`${linha}L100,36L0,36Z`} className="area" />
      <path d={linha} className="linha" />
      <circle cx={xy[xy.length - 1][0]} cy={xy[xy.length - 1][1]} r="1.6" className="ponto" />
    </svg>
  );
}

function Medidor({ s, ind, destaque }: { s: EstadoJogo; ind: Indicador; destaque?: boolean }) {
  const hist = s.hist[ind.k] ?? [];
  // Aprovação: o valor de agora pode já ter mudado depois do último fechamento; os demais só mudam no fechamento.
  const aoVivo = ind.k === 'aprov';
  const serie = aoVivo ? [...hist, s.op.aprov] : hist;
  const atual = serie[serie.length - 1] ?? 0;
  const ant = serie.length > 1 ? serie[serie.length - 2] : undefined;
  const d = ant == null ? 0 : atual - ant;
  const sinal = Math.abs(d) < 10 ** -ind.casas / 2 ? 0 : d > 0 ? 1 : -1;
  const fmt = (n: number) => (ind.un === 'R$' ? `R$ ${f(n, ind.casas)}` : `${f(n, ind.casas)}${ind.un}`);
  const fora = ind.faixa && (atual < ind.faixa[0] || atual > ind.faixa[1]);
  return (
    <article className={`pc-medidor${destaque ? ' destaque' : ''}`} data-tendencia={sinal * ind.bom > 0 ? 'boa' : sinal * ind.bom < 0 ? 'ruim' : 'neutra'}>
      <header><span>{ind.nome}</span>{fora && <i className="pc-fora">fora da meta</i>}</header>
      <b className="num"><Num v={atual} fmt={fmt} bom={ind.bom} /></b>
      <small className="pc-delta">{ant == null ? 'primeiro mês' : sinal === 0 ? (aoVivo ? 'estável' : 'estável no mês') : `${d > 0 ? '▲' : '▼'} ${f(Math.abs(d), ind.casas)} ${aoVivo ? 'desde o fechamento' : 'no mês'}`}</small>
      <Faixa serie={serie} bom={ind.bom} />
    </article>
  );
}

/** Termômetro da Câmara: votos previstos para o governo contra as linhas de maioria (257) e PEC (308). */
function Congresso({ s, onIr }: { s: EstadoJogo; onIr: (t: string) => void }) {
  const base = Math.round(previsao(s, s.ideo, 'PL').camara.mean);
  const nivel = base >= 308 ? 'Maioria para PEC' : base >= 257 ? 'Maioria simples' : 'Sem maioria';
  return (
    <button className="pc-bloco pc-congresso" onClick={() => onIr('congresso')}>
      <span className="lbl">Câmara · votos previstos</span>
      <div className="pc-congresso-num"><b className="num"><Num v={base} fmt={(n) => `${Math.round(n)}`} bom={1} /></b><span>de 513 · {nivel}</span></div>
      <div className="pc-regua" role="img" aria-label={`${base} votos previstos; maioria simples 257, PEC 308`}>
        <i style={{ width: `${(base / 513) * 100}%` }} />
        <span style={{ left: `${(257 / 513) * 100}%` }}><em>257</em></span>
        <span style={{ left: `${(308 / 513) * 100}%` }}><em>308</em></span>
      </div>
      <small>Capital político <b className="num">{Math.round(s.cp)}</b>/100 · ver Congresso →</small>
    </button>
  );
}

/** Linha do tempo dos 48 meses, com a eleição marcada. */
function Linha({ s }: { s: EstadoJogo }) {
  const marcos: [number, string][] = [[0, 'Posse'], [12, '2028'], [24, '2029'], [36, '2030'], [ELEICAO_MES, 'Eleição']];
  return (
    <div className="pc-linha" role="img" aria-label={`Mês ${s.mes + 1} de ${TOTAL_MESES}; eleição no mês ${ELEICAO_MES + 1}`}>
      <div className="pc-linha-trilho">
        <i style={{ width: `${((s.mes + 0.5) / TOTAL_MESES) * 100}%` }} />
        {Array.from({ length: TOTAL_MESES }, (_, m) => <b key={m} className={m < s.mes ? 'passado' : m === s.mes ? 'agora' : m === ELEICAO_MES ? 'eleicao' : ''} style={{ left: `${((m + 0.5) / TOTAL_MESES) * 100}%` }} />)}
      </div>
      <div className="pc-linha-marcos">{marcos.map(([m, t]) => <span key={t} style={{ left: `${((m + 0.5) / TOTAL_MESES) * 100}%` }}>{t}</span>)}</div>
    </div>
  );
}

export function PainelComando({ s, area, onArea, onIr, onEncerrar }: { s: EstadoJogo; area: AreaGabinete; onArea: (v: AreaGabinete) => void; onIr: (v: string) => void; onEncerrar: () => void }) {
  const pendente = !!s.ev && s.evRes == null;
  const mesNome = dataMes(s.mes).replace(/^./, (c) => c.toUpperCase());
  const faltam = ELEICAO_MES - s.mes;
  const grupos = useMemo(() => Object.keys(s.op.ag ?? {}).length, [s.op]);
  return (
    <section className="pc" aria-label="Painel de comando do mandato">
      <header className="pc-cab">
        <div className="pc-cena" aria-hidden="true" />
        <div className="pc-cab-txt">
          <span className="lbl">Painel de comando · mês {s.mes + 1} de {TOTAL_MESES}</span>
          <h1>{mesNome}</h1>
          <p>{s.urna ? 'Transição de governo até 5 de janeiro de 2031.' : faltam > 0 ? `${faltam} ${faltam === 1 ? 'mês' : 'meses'} até a eleição.` : faltam === 0 ? 'Mês da eleição.' : 'Eleição encerrada.'}{grupos ? ` ${grupos} grupos sociais acompanham cada decisão.` : ''}</p>
        </div>
        <div className="pc-cab-acao" data-pendente={pendente}>
          <span className="pc-estado"><i />{pendente ? 'Decisão esperando você' : 'Mesa livre'}</span>
          {pendente
            ? <button className="btn gold" onClick={() => { onArea('agora'); requestAnimationFrame(() => document.getElementById('decisao-crise')?.scrollIntoView({ block: 'center' })); }}>Decidir agora <span aria-hidden="true">→</span></button>
            : <button className="btn gold" onClick={onEncerrar}>Encerrar {dataMes(s.mes).split(' ')[0]} <span aria-hidden="true">→</span></button>}
        </div>
        <Linha s={s} />
      </header>

      <div className="pc-grade">
        <div className="pc-medidores">{INDICADORES.map((ind, i) => <Medidor key={ind.k} s={s} ind={ind} destaque={i === 0} />)}</div>
        <aside className="pc-lateral">
          <NexAssessor s={s} />
          <Congresso s={s} onIr={onIr} />
        </aside>
      </div>

      <nav className="pc-comandos" aria-label="Ações do mês">
        {([['agora', '01', pendente ? 'Decidir' : 'Decisão do mês', 'O acontecimento e a sua mesa'], ['ia', '02', 'Propor medida', 'Escreva ou escolha no catálogo'], ['indicadores', '03', 'Resultados', 'O que mudou e por quê']] as const).map(([id, n, t, d]) => (
          <button key={id} id={`gabinete-aba-${id}`} aria-controls={`gabinete-area-${id}`} aria-pressed={area === id} onClick={() => onArea(id)}><small>{n}</small><b>{t}</b><span>{d}</span></button>
        ))}
        <button onClick={() => onIr('governo')}><small>04</small><b>Governar</b><span>Investir, negociar, nomear</span></button>
        <button onClick={() => onIr('pais')}><small>05</small><b>O país</b><span>Estados e governadores</span></button>
      </nav>
    </section>
  );
}
