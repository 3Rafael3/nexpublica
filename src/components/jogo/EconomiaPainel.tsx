'use client';
import { useMemo, useState } from 'react';
import { moeda, moedaBilhoes } from '@/lib/valores';
import { Spark } from '@/components/ui/basicos';
import GraficoPro, { type Serie } from '@/components/ui/GraficoPro';
import { Num } from '@/components/ui/anima';
import {
  ALIQ_DECRETO, DOTACAO_DECRETO, LIMITE_DOTACAO, comparar, despesaPrevista, folgaFiscal, limiteFiscal, dataMes, f, projetarEstado, type EstadoJogo, type Previa,
} from '@/engine/jogo';
import {
  DESPESAS, MESES_COPOM, NOME_DESPESA, NOME_RECEITA, RECEITAS, emReais, totalDespesa, totalReceita, type DespesaId, type ReceitaId,
} from '@/engine/economia';
import { DADOS_REAIS, MARCOS_LEGAIS } from '@/engine/fontes';
import { LINHA_DO_TEMPO, MES_REFORMA, REFORMA_INICIAL, TRAVA, aliquotaReferencia } from '@/engine/reforma';

type Acoes = {
  aliquota: (k: ReceitaId, v: number) => void;
  dotacao: (k: DespesaId, v: number) => void;
  selic: (v: number | null) => void;
  reservas: (v: number) => void;
};

type ChaveSerie = 'pib' | 'ipca' | 'selic' | 'desemprego' | 'cambio' | 'dbgg' | 'primario' | 'risco' | 'renda' | 'informalidade' | 'reservas' | 'balanca' | 'confianca' | 'juros';
const SERIES: Record<ChaveSerie, { titulo: string; explica: string }> = {
  pib: { titulo: 'Crescimento da economia', explica: 'Quanto o PIB cresceu nos últimos 12 meses. Acima de 2,5% a economia gera emprego e arrecadação; abaixo de zero é recessão.' },
  ipca: { titulo: 'Inflação', explica: 'Alta de preços em 12 meses. Fora da faixa da meta o Banco Central sobe os juros, e os mais pobres sentem primeiro.' },
  selic: { titulo: 'Juros básicos', explica: 'A Selic é decidida pelo Copom a cada 45 dias. Juro alto segura a inflação, mas esfria a economia e encarece a dívida.' },
  desemprego: { titulo: 'Desemprego', explica: 'Parte da força de trabalho sem ocupação. Reage à atividade com alguns meses de atraso.' },
  cambio: { titulo: 'Dólar', explica: 'Sobe com o risco-país e com juros baixos; dólar alto encarece combustível, comida e tudo o que é importado.' },
  dbgg: { titulo: 'Dívida pública', explica: 'Dívida bruta do governo em % do PIB. Sobe com déficit e juro alto; cai quando o país cresce e faz superávit.' },
  primario: { titulo: 'Resultado primário', explica: 'Receitas menos despesas, sem contar os juros. Abaixo da meta do arcabouço, o mercado cobra mais caro para financiar o governo.' },
  risco: { titulo: 'Risco-país', explica: 'Prêmio que o mercado pede para emprestar ao Brasil. Sobe com descontrole fiscal, crises e ataques ao Banco Central.' },
  renda: { titulo: 'Renda média real', explica: 'Rendimento médio do trabalho, em reais de 2026. Sobe com emprego e salário mínimo; inflação alta corrói.' },
  informalidade: { titulo: 'Informalidade', explica: 'Parte dos ocupados sem carteira ou CNPJ. Informalidade alta reduz arrecadação e o crescimento de longo prazo.' },
  reservas: { titulo: 'Reservas internacionais', explica: 'Dólares guardados pelo Banco Central, o colchão contra crises cambiais. Vender reservas segura o dólar por um tempo.' },
  balanca: { titulo: 'Balança comercial', explica: 'Exportações menos importações em 12 meses, em US$ bilhões. Commodities em alta e dólar caro ajudam.' },
  confianca: { titulo: 'Confiança', explica: 'Humor de empresários e consumidores, de 0 a 100. Confiança alta puxa investimento e consumo.' },
  juros: { titulo: 'Juros da dívida', explica: 'Quanto o governo gasta com juros em 12 meses, em % do PIB. Sobe com a Selic e com o tamanho da dívida.' },
};
const CORES_REC = ['#F2C14E', '#2FD483', '#6E96FF', '#E98AFF', '#4FD1C5', '#FF9F5A', '#A3B18A'];
const CORES_DESP = ['#FF5E54', '#F2C14E', '#6E96FF', '#2FD483', '#E98AFF', '#4FD1C5', '#FF9F5A', '#A3B18A'];

const sinal = (n: number, d = 1) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${f(Math.abs(n), d)}`;
const corDelta = (n: number, bom: 1 | -1) => (Math.abs(n) < 0.005 ? 'muted' : n * bom > 0 ? 'up' : 'down');

function Kpi({ rot, val, fmt, d, bom, hist, ativo, onClick }: { rot: string; val: number; fmt: (n: number) => string; d: number; bom: 1 | -1 | 0; hist: number[]; ativo?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className={`kpi kpi-b ${ativo ? 'on' : ''}`} onClick={onClick} aria-pressed={ativo}>
      <span className="lbl">{rot}</span>
      <span className="v"><Num v={val} fmt={fmt} bom={bom} /></span>
      <span className={`d ${bom === 0 ? 'muted' : corDelta(d, bom)}`}>{d > 0.005 ? '▲' : d < -0.005 ? '▼' : '•'} {sinal(d, 2)} no mês</span>
      <Spark dados={hist} />
    </button>
  );
}

/** Barras de composição: cada fatia é uma rubrica do orçamento, com largura proporcional ao valor. */
function Composicao({ titulo, itens, total, cores }: { titulo: string; itens: { nome: string; v: number; rs: number }[]; total: number; cores: string[] }) {
  const [foco, setFoco] = useState<number | null>(null);
  const ord = [...itens].sort((a, b) => b.v - a.v);
  return (
    <div className="compo">
      <div className="between"><b style={{ fontSize: 14 }}>{titulo}</b><span className="num" style={{ fontSize: 13 }}>{f(total, 2)}% do PIB</span></div>
      <div className="compo-barra" role="img" aria-label={`${titulo}: ${ord.map((x) => `${x.nome} ${f(x.v, 1)}%`).join(', ')}`}>
        {ord.map((x, i) => (
          <i key={x.nome} style={{ flexGrow: Math.max(0.01, x.v), background: cores[i % cores.length], animationDelay: `${i * 60}ms`, opacity: foco == null || foco === i ? 1 : 0.35 }}
            onPointerEnter={() => setFoco(i)} onPointerLeave={() => setFoco(null)} />
        ))}
      </div>
      <ul className="compo-leg">
        {ord.map((x, i) => (
          <li key={x.nome} className={foco === i ? 'on' : ''} onPointerEnter={() => setFoco(i)} onPointerLeave={() => setFoco(null)}>
            <span className="dot" style={{ background: cores[i % cores.length] }} />
            <span className="nm">{x.nome}</span>
            <span className="num">{f(x.v, 1)}%</span>
            <span className="num dim">{moedaBilhoes(x.rs)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Decomposicao({ itens, escala, unidade }: { itens: { nome: string; v: number }[]; escala: number; unidade: string }) {
  return (
    <div className="decomp">
      {itens.map((x) => {
        const w = Math.min(50, (Math.abs(x.v) / escala) * 50);
        return (
          <div className="decomp-l" key={x.nome} style={{ ['--i' as string]: itens.indexOf(x) }}>
            <span>{x.nome}</span>
            <div className="decomp-b" aria-hidden="true"><i className={x.v >= 0 ? 'pos' : 'neg'} style={{ left: x.v >= 0 ? '50%' : `${50 - w}%`, width: `${w}%`, background: x.v >= 0 ? 'var(--ouro)' : 'var(--azul)' }} /></div>
            <span className="num" style={{ textAlign: 'right' }}>{sinal(x.v, 2)}{unidade}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Limite de despesas da LC 200/2023: de onde vem o limite do ano e quanto ainda cabe. */
function Arcabouco({ s }: { s: EstadoJogo }) {
  const l = limiteFiscal(s), d = despesaPrevista(s.econ, s.pol), folga = folgaFiscal(s);
  const uso = Math.min(100, (d / l.limite) * 100);
  const cor = folga < 0 ? 'var(--red)' : folga < 0.1 ? 'var(--ouro)' : 'var(--verde)';
  return (
    <div className="arcab">
      <div className="between"><b style={{ fontSize: 14 }}>Limite de despesas de {l.ano}</b><span className="pill sim">LC 200/2023</span></div>
      <div className="arcab-barra" role="img" aria-label={`Despesa prevista de ${f(d, 2)}% do PIB para um limite de ${f(l.limite, 2)}%`}>
        <i style={{ width: `${uso}%`, background: cor }} />
        <span className="arcab-marca" style={{ left: '100%' }} />
      </div>
      <div className="deltas" style={{ marginTop: 10 }}>
        <div><span>Limite do ano</span><b className="num">{f(l.limite, 2)}%</b></div>
        <div><span>Despesa prevista</span><b className="num">{f(d, 2)}%</b></div>
        <div><span>{folga >= 0 ? 'Folga para gasto novo' : 'Acima do limite'}</span><b className={`num ${folga >= 0.1 ? 'up' : 'down'}`}>{f(Math.abs(folga), 2)}%</b></div>
        <div><span>Crescimento real do limite</span><b className="num">{f(l.cresc)}%</b></div>
      </div>
      <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>
        {l.receitaReal == null
          ? `Em ${l.ano}, o limite veio do Orçamento aprovado antes do mandato: inflação mais ${f(l.cresc)}% reais (estimativa do jogo).`
          : `O limite de ${l.ano} é o de ${l.ano - 1} corrigido pela inflação, mais ${Math.round(l.fator * 100)}% da alta real da receita até junho (${f(l.receitaReal)}%), dentro da faixa de 0,6% a 2,5%${l.fator < 0.7 ? '. A meta do ano anterior foi descumprida, por isso só 50%' : ''}.`}
        {' '}Valores em % do PIB. Arrecadar mais amplia o limite do ano seguinte; a despesa obrigatória (Previdência e BPC, puxados pelo salário mínimo e pelo envelhecimento) cresce sozinha e espreme custeio e obras.
      </p>
      {s.furouTeto === l.ano && <p className="down" style={{ fontSize: 13, marginTop: 6 }}>Você já criou despesa acima do limite em {l.ano}.</p>}
    </div>
  );
}

/** Reforma tributária do consumo: cronograma real, decisões tomadas e alíquota de referência contra a trava. */
function Reforma({ s }: { s: EstadoJogo }) {
  const r = s.reforma ?? REFORMA_INICIAL;
  const anoAtual = 2027 + Math.floor(s.mes / 12);
  const aliq = aliquotaReferencia(r);
  const escolhas: [string, string, number][] = [
    ['Imposto Seletivo', r.seletivo ? { baixo: 'alíquotas baixas', moderado: 'alíquotas moderadas', alto: 'alíquotas altas' }[r.seletivo] : 'a decidir', MES_REFORMA.seletivo],
    ['Regimes favorecidos', { lei: 'como na LC 214/2025', ampliadas: 'ampliados', enxutas: 'enxugados' }[r.excecoes], MES_REFORMA.excecoes],
    ['Cashback', r.cashback === 'ampliado' ? 'ampliado' : 'como na lei', MES_REFORMA.cashback],
    ['Transição do ICMS e ISS', r.transicao ? (r.transicao === 'cronograma' ? 'no cronograma' : 'adiada') : 'começa em 2029', MES_REFORMA.transicao],
  ];
  return (
    <section className="card">
      <div className="head"><h2>Reforma tributária do consumo</h2><span className="pill real">EC 132/2023 · LC 214/2025</span></div>
      <ol className="linha-tempo">
        {LINHA_DO_TEMPO.map((x) => (
          <li key={x.ano} className={x.ano < anoAtual ? 'feito' : x.ano === anoAtual || (anoAtual >= 2029 && anoAtual <= 2032 && x.ano === 2029) ? 'agora' : ''}>
            <b className="num">{x.ano}</b><span>{x.t}</span><small>{x.d}</small>
          </li>
        ))}
      </ol>
      <div className="deltas" style={{ marginTop: 14 }}>
        {escolhas.map(([n, v, mes]) => <div key={n}><span>{n}</span><b className={s.mes < mes ? 'dim' : ''} style={{ fontSize: 13, textAlign: 'right' }}>{v}</b></div>)}
      </div>
      <div className="arcab" style={{ marginTop: 12 }}>
        <div className="between"><b style={{ fontSize: 14 }}>Alíquota de referência (CBS + IBS)</b><b className={`num ${aliq > TRAVA ? 'down' : 'up'}`}>{f(aliq)}%</b></div>
        <div className="arcab-barra"><i style={{ width: `${Math.min(100, (aliq / 30) * 100)}%`, background: aliq > TRAVA ? 'var(--ouro)' : 'var(--verde)' }} /><span className="arcab-marca" style={{ left: `${(TRAVA / 30) * 100}%` }} /></div>
        <p className="muted" style={{ fontSize: 12.5, marginTop: 8 }}>A marca é a trava de {f(TRAVA)}%: acima dela, a revisão de 2030 obriga o governo a propor menos benefícios. Estimativa do jogo; cada regime favorecido a mais sobe a alíquota de todos.</p>
      </div>
      <details className="help"><summary>Como funciona</summary><p>A CBS (federal) e o IBS (de estados e municípios) formam um IVA dual: o imposto é cobrado no destino, sem cumulatividade, e cada etapa abate o que foi pago antes. A reforma foi desenhada para manter a arrecadação; o ganho vem da produtividade, com menos litígio e menos distorção entre setores. No jogo, as receitas mostradas são as da União.</p></details>
    </section>
  );
}

function PreviaLinha({ p }: { p: Previa[] | null }) {
  if (!p) return null;
  const a = p[1];
  return (
    <div className="previa">
      <span className="lbl" style={{ fontSize: 10 }}>Em 12 meses, contra não mexer</span>
      <span>IPCA <b className={`num ${corDelta(a.ipca, -1)}`}>{sinal(a.ipca, 2)}</b></span>
      <span>PIB <b className={`num ${corDelta(a.pib, 1)}`}>{sinal(a.pib, 2)}</b></span>
      <span>Primário <b className={`num ${corDelta(a.primario, 1)}`}>{sinal(a.primario, 2)}</b></span>
      <span>Dívida <b className={`num ${corDelta(a.dbgg, -1)}`}>{sinal(a.dbgg, 2)}</b></span>
      <span className="dim" style={{ fontSize: 11.5 }}>em pontos percentuais · projeção sem choques</span>
    </div>
  );
}

function Alavanca({ titulo, nota, atual, min, max, usado, onAplicar, previa }: {
  titulo: string; nota: string; atual: number; min: number; max: number; usado: boolean; onAplicar: (v: number) => void; previa: (v: number) => Previa[];
}) {
  const [alvo, setAlvo] = useState(atual);
  const mudou = Math.abs(alvo - atual) > 0.001;
  const p = useMemo(() => (mudou ? previa(alvo) : null), [alvo, mudou, previa]);
  const passo = (d: number) => setAlvo((x) => Math.max(min, Math.min(max, Math.round((x + d) * 100) / 100)));
  return (
    <div className="alav">
      <div style={{ minWidth: 0 }}>
        <b style={{ fontSize: 14 }}>{titulo}</b>
        <div className="muted" style={{ fontSize: 12.5 }}>{nota}</div>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <div className="stepper">
          <button onClick={() => passo(-0.05)} disabled={usado || alvo <= min} aria-label={`Reduzir ${titulo}`}>−</button>
          <span>{Math.round(alvo * 100)}%</span>
          <button onClick={() => passo(0.05)} disabled={usado || alvo >= max} aria-label={`Aumentar ${titulo}`}>+</button>
        </div>
        <button className="btn gold sm" disabled={!mudou || usado} onClick={() => onAplicar(alvo)}>{usado ? 'Feito este mês' : 'Decretar'}</button>
      </div>
      <PreviaLinha p={p} />
    </div>
  );
}

export default function EconomiaPainel({ s, acoes }: { s: EstadoJogo; acoes: Acoes }) {
  const e = s.econ;
  const h = s.hist;
  const ult = (a: number[]) => (a.length > 1 ? a[a.length - 1] - a[a.length - 2] : 0);
  const proj = useMemo(() => projetarEstado(s, 12), [s]);
  const [serie, setSerie] = useState<ChaveSerie>('ipca');
  const series: Record<ChaveSerie, Serie> = {
    pib: { hist: h.pib, proj: proj.map((x) => x.crescimento), rotulo: 'PIB, crescimento em 12 meses' },
    ipca: { hist: h.ipca, proj: proj.map((x) => x.ipca), faixa: [s.pol.meta - 1.5, s.pol.meta + 1.5], rotulo: `IPCA em 12 meses · faixa verde: meta de ${f(s.pol.meta)}% ± 1,5`, cor: 'var(--red)' },
    selic: { hist: h.selic, proj: proj.map((x) => x.selic), casas: 2, rotulo: 'Selic, taxa básica de juros', cor: 'var(--azul)' },
    desemprego: { hist: h.desemprego, proj: proj.map((x) => x.desemprego), rotulo: 'Taxa de desemprego', cor: 'var(--azul)' },
    cambio: { hist: h.cambio, proj: proj.map((x) => x.cambio), unidade: '', prefixo: 'R$ ', casas: 2, rotulo: 'Dólar comercial, em reais' },
    dbgg: { hist: h.dbgg, proj: proj.map((x) => x.dbgg), rotulo: 'Dívida bruta do governo geral, % do PIB', cor: 'var(--red)' },
    primario: { hist: h.primario, proj: proj.map((x) => x.primario), casas: 2, faixa: [e.metaPrimario - 0.25, e.metaPrimario + 0.25], rotulo: `Resultado primário em 12 meses, % do PIB · faixa verde: meta de ${f(e.metaPrimario, 2)}%`, cor: 'var(--verde)' },
    risco: { hist: h.risco, proj: proj.map((x) => x.risco), unidade: 'pts', casas: 0, rotulo: 'Risco-país, em pontos-base', cor: 'var(--red)' },
    renda: { hist: h.renda ?? [], proj: proj.map((x) => x.rendaMedia), unidade: '', prefixo: 'R$ ', casas: 0, rotulo: 'Renda média real do trabalho, em reais de 2026', cor: 'var(--verde)', inicio: s.mes + 1 - (h.renda?.length ?? 0) },
    informalidade: { hist: h.informalidade ?? [], proj: proj.map((x) => x.informalidade), rotulo: 'Informalidade, % dos ocupados', cor: 'var(--azul)', inicio: s.mes + 1 - (h.informalidade?.length ?? 0) },
    reservas: { hist: h.reservas ?? [], proj: proj.map((x) => x.reservas), unidade: 'bi', prefixo: 'US$ ', casas: 0, rotulo: 'Reservas internacionais, US$ bilhões', inicio: s.mes + 1 - (h.reservas?.length ?? 0) },
    balanca: { hist: h.balanca ?? [], proj: proj.map((x) => x.balanca), unidade: 'bi', prefixo: 'US$ ', casas: 0, rotulo: 'Balança comercial em 12 meses, US$ bilhões', cor: 'var(--verde)', inicio: s.mes + 1 - (h.balanca?.length ?? 0) },
    confianca: { hist: h.confianca ?? [], proj: proj.map((x) => x.confianca), unidade: '', casas: 0, rotulo: 'Confiança de empresários e consumidores, 0 a 100', cor: 'var(--verde)', inicio: s.mes + 1 - (h.confianca?.length ?? 0) },
    juros: { hist: h.juros ?? [], proj: proj.map((x) => x.juros), casas: 2, rotulo: 'Juros da dívida em 12 meses, % do PIB', cor: 'var(--red)', inicio: s.mes + 1 - (h.juros?.length ?? 0) },
  };
  const proxCopom = (() => { for (let i = s.mes + 1; i < s.mes + 13; i++) if (MESES_COPOM.includes(i % 12)) return i; return s.mes + 1; })();
  const taylor = e.neutroReal + e.expectativa + 1.5 * (e.expectativa - s.pol.meta) + 0.5 * e.hiato;
  const [pedido, setPedido] = useState(Math.round(e.selic * 4) / 4);
  const ci = e.causasInflacao, ca = e.causasAtividade;
  const R = totalReceita(e), D = totalDespesa(e);
  const prevAliq = (k: ReceitaId) => (v: number) => comparar(s, (c) => { c.pol.aliquota[k] = v; });
  const prevDot = (k: DespesaId) => (v: number) => comparar(s, (c) => { c.pol.dotacao[k] = v; });
  const notaAliq: Record<string, string> = {
    ipi: 'Indústria. Aumento só vale em 90 dias (noventena). Mexe em preço e atividade.',
    iof: 'Crédito, câmbio e seguros. Vale na hora. Encarece empréstimos.',
    importacao: 'Tarifas de importação. Vale na hora. Mexe em preços e na balança comercial.',
  };
  const notaDot: Record<string, string> = {
    saude: 'Piso constitucional: não pode cair abaixo do orçamento atual.',
    educacao: 'Piso constitucional: não pode cair abaixo do orçamento atual.',
    investimento: 'Obras federais. Acelera o PIB agora e amplia a capacidade depois.',
    outras: 'Custeio da máquina. Contingenciar ajuda a meta, desagrada servidores.',
  };

  return (
    <>
      <section className="card painel-ind">
        <div className="head">
          <div><span className="lbl">Painel de indicadores</span><h2 style={{ marginTop: 4 }}>{SERIES[serie].titulo}</h2></div>
          <span className="pill sim">simulado</span>
        </div>
        <p className="muted painel-txt">{SERIES[serie].explica}</p>
        <GraficoPro serie={series[serie]} />
        <div className="kpis kpis-sel">
          <Kpi rot="PIB, 12 meses" val={e.crescimento} fmt={(n) => `${f(n)}%`} d={ult(h.pib)} bom={1} hist={h.pib} ativo={serie === 'pib'} onClick={() => setSerie('pib')} />
          <Kpi rot="Inflação (IPCA)" val={e.ipca} fmt={(n) => `${f(n)}%`} d={ult(h.ipca)} bom={-1} hist={h.ipca} ativo={serie === 'ipca'} onClick={() => setSerie('ipca')} />
          <Kpi rot="Selic" val={e.selic} fmt={(n) => `${f(n, 2)}%`} d={ult(h.selic)} bom={0} hist={h.selic} ativo={serie === 'selic'} onClick={() => setSerie('selic')} />
          <Kpi rot="Desemprego" val={e.desemprego} fmt={(n) => `${f(n)}%`} d={ult(h.desemprego)} bom={-1} hist={h.desemprego} ativo={serie === 'desemprego'} onClick={() => setSerie('desemprego')} />
          <Kpi rot="Dólar" val={e.cambio} fmt={(n) => `R$ ${f(n, 2)}`} d={ult(h.cambio)} bom={-1} hist={h.cambio} ativo={serie === 'cambio'} onClick={() => setSerie('cambio')} />
          <Kpi rot="Dívida bruta" val={e.dbgg} fmt={(n) => `${f(n)}%`} d={ult(h.dbgg)} bom={-1} hist={h.dbgg} ativo={serie === 'dbgg'} onClick={() => setSerie('dbgg')} />
          <Kpi rot="Primário" val={e.primario} fmt={(n) => `${f(n, 2)}%`} d={ult(h.primario)} bom={1} hist={h.primario} ativo={serie === 'primario'} onClick={() => setSerie('primario')} />
          <Kpi rot="Risco-país" val={e.risco} fmt={(n) => `${Math.round(n)} pts`} d={ult(h.risco)} bom={-1} hist={h.risco} ativo={serie === 'risco'} onClick={() => setSerie('risco')} />
          <Kpi rot="Renda média" val={e.rendaMedia} fmt={(n) => `R$ ${f(n, 0)}`} d={ult(h.renda ?? [])} bom={1} hist={h.renda ?? []} ativo={serie === 'renda'} onClick={() => setSerie('renda')} />
          <Kpi rot="Informalidade" val={e.informalidade} fmt={(n) => `${f(n)}%`} d={ult(h.informalidade ?? [])} bom={-1} hist={h.informalidade ?? []} ativo={serie === 'informalidade'} onClick={() => setSerie('informalidade')} />
          <Kpi rot="Juros da dívida" val={e.juros} fmt={(n) => `${f(n, 2)}%`} d={ult(h.juros ?? [])} bom={-1} hist={h.juros ?? []} ativo={serie === 'juros'} onClick={() => setSerie('juros')} />
          <Kpi rot="Reservas" val={e.reservas} fmt={(n) => moedaBilhoes(n,'US$')} d={ult(h.reservas ?? [])} bom={1} hist={h.reservas ?? []} ativo={serie === 'reservas'} onClick={() => setSerie('reservas')} />
          <Kpi rot="Balança comercial" val={e.balanca} fmt={(n) => moedaBilhoes(n,'US$')} d={ult(h.balanca ?? [])} bom={1} hist={h.balanca ?? []} ativo={serie === 'balanca'} onClick={() => setSerie('balanca')} />
          <Kpi rot="Confiança" val={e.confianca} fmt={(n) => `${Math.round(n)}/100`} d={ult(h.confianca ?? [])} bom={1} hist={h.confianca ?? []} ativo={serie === 'confianca'} onClick={() => setSerie('confianca')} />
        </div>
      </section>

      <div className="g2e">
        <section className="card">
          <div className="head"><h2>Por que a inflação está em {f(e.ipca)}%</h2></div>
          <GraficoPro serie={series.ipca} altura={190} />
          <p className="muted" style={{ fontSize: 13.5, margin: '12px 0 10px' }}>Para onde a inflação está sendo puxada neste mês, em pontos percentuais:</p>
          <Decomposicao escala={Math.max(1, ci.expectativas)} unidade="" itens={[
            { nome: 'Expectativas', v: ci.expectativas }, { nome: 'Atividade aquecida', v: ci.atividade }, { nome: 'Câmbio', v: ci.cambio },
            { nome: 'Choques de oferta', v: ci.choques }, { nome: 'Impostos sobre preços', v: ci.impostos }, { nome: 'Impulso fiscal', v: ci.fiscal },
          ]} />
          <details className="help"><summary>Como funciona</summary><p>A inflação caminha devagar em direção à soma desses fatores (curva de Phillips). Expectativas pesam mais: se o mercado acredita na meta, a inflação volta para ela. Economia acima do potencial, dólar subindo e choques de alimentos ou energia empurram para cima.</p></details>
        </section>

        <section className="card">
          <div className="head"><h2>O que move a atividade</h2></div>
          <GraficoPro serie={series.pib} altura={190} />
          <p className="muted" style={{ fontSize: 13.5, margin: '12px 0 10px' }}>Hiato do produto em {sinal(e.hiato, 2)}% · PIB potencial de {f(e.potencial, 2)}% ao ano · investimento em {f(e.fbcf)}% do PIB.</p>
          <Decomposicao escala={2} unidade="" itens={[
            { nome: 'Juros reais', v: ca.juros }, { nome: 'Política fiscal', v: ca.fiscal }, { nome: 'Confiança', v: ca.confianca },
            { nome: 'Commodities e mundo', v: ca.mundo }, { nome: 'Choques', v: ca.choques },
          ]} />
          <details className="help"><summary>Como funciona</summary><p>Juro real acima do neutro ({f(e.neutroReal)}%) esfria a economia; gasto público e corte de impostos aquecem. O crescimento de longo prazo depende do investimento, da informalidade e de reformas, que entram com defasagem.</p></details>
        </section>
      </div>

      <div className="g2e">
        <section className="card">
          <div className="head"><h2>Banco Central</h2><span className={`pill ${s.pol.bcAutonomo ? 'ok' : 'no'}`}>{s.pol.bcAutonomo ? 'Autônomo' : 'Sem autonomia'}</span></div>
          <div className="deltas">
            <div><span>Selic</span><b className="num">{f(e.selic, 2)}%</b></div>
            <div><span>Próximo Copom</span><b>{dataMes(proxCopom)}</b></div>
            <div><span>Os números pedem</span><b className="num">{f(Math.max(2, taylor), 2)}%</b></div>
            <div><span>Expectativa 12 meses</span><b className="num">{f(e.expectativa, 2)}%</b></div>
            <div><span>Meta (CMN)</span><b className="num">{f(s.pol.meta)}%</b></div>
            <div><span>Credibilidade</span><b className="num">{Math.round(e.credibilidadeBC)}/100</b></div>
          </div>
          {e.ultimoCopom && <p className="muted" style={{ fontSize: 13.5, marginTop: 12 }}>Última reunião ({dataMes(e.ultimoCopom.mes - 1)}): {f(e.ultimoCopom.de, 2)}% → {f(e.ultimoCopom.para, 2)}%. {e.ultimoCopom.motivo}.</p>}
          <div className="row" style={{ marginTop: 14 }}>
            <div className="stepper">
              <button onClick={() => setPedido((v) => Math.max(2, v - 0.25))} aria-label="Selic menor">−</button>
              <span>{f(pedido, 2)}%</span>
              <button onClick={() => setPedido((v) => Math.min(30, v + 0.25))} aria-label="Selic maior">+</button>
            </div>
            <button className="btn ghost sm" onClick={() => acoes.selic(pedido)} disabled={s.pol.pedidoSelic === pedido}>
              {s.pol.bcAutonomo ? 'Cobrar essa Selic do BC' : 'Definir a Selic'}
            </button>
            {s.pol.pedidoSelic !== null && <button className="btn ghost sm" onClick={() => acoes.selic(null)}>Retirar pedido</button>}
          </div>
          {s.pol.pedidoSelic !== null && <p className="dim" style={{ fontSize: 12.5, marginTop: 8 }}>Pedido em vigor: {f(s.pol.pedidoSelic, 2)}% para a reunião de {dataMes(proxCopom)}.</p>}
          <div className="row" style={{ marginTop: 14 }}>
            <span className="muted" style={{ fontSize: 13 }}>Sugerir venda de reservas:</span>
            {[10, 20, 30].map((v) => <button key={v} className="btn ghost sm" disabled={s.alavancasMes.includes('reservas')} onClick={() => acoes.reservas(v)}>{moedaBilhoes(v,'US$')}</button>)}
          </div>
          <details className="help"><summary>Como funciona</summary><p>{MARCOS_LEGAIS.autonomiaBC} Cobrar juros menores em público sobe o risco-país e custa 3 de capital político; o BC raramente cede. Sem autonomia, a Selic é sua, e cortar abaixo do que os números pedem desancora as expectativas. Reservas seguram o dólar por um tempo, mas acabam.</p></details>
        </section>

        <section className="card">
          <div className="head"><h2>Contas públicas</h2><span className="pill sim">% do PIB, 12 meses</span></div>
          <div className="lab-indices fiscal-sumario"><div><small>PIB nominal da partida</small><strong>{moedaBilhoes(e.pibNominal)}</strong><span>Referência anual simulada</span></div><div><small>Receitas da União</small><strong>{moedaBilhoes(emReais(e,R))}</strong><span>Fluxo anual estimado</span></div><div><small>Despesas primárias da União</small><strong>{moedaBilhoes(emReais(e,D))}</strong><span>Sem juros da dívida</span></div></div><Composicao titulo="Receitas da União" total={R} cores={CORES_REC} itens={RECEITAS.map((k) => ({ nome: NOME_RECEITA[k], v: e.receita[k], rs: emReais(e, e.receita[k]) }))} />
          <Composicao titulo="Despesas da União" total={D} cores={CORES_DESP} itens={DESPESAS.map((k) => ({ nome: NOME_DESPESA[k], v: e.despesa[k], rs: emReais(e, e.despesa[k]) }))} />
          <div className={`saldo ${R - D >= 0 ? 'up' : 'down'}`}><span>Receita menos despesa da União</span><b className="num"><Num v={R - D} fmt={(n) => `${sinal(n, 2)}% do PIB`} bom={1} /></b></div>
          <details className="help"><summary>Ver a tabela completa</summary>
          <div className="tblwrap"><table className="tabela-movel">
            <thead><tr><th>Receita da União</th><th className="r">% PIB</th><th className="r">Valor anual</th></tr></thead>
            <tbody>
              {RECEITAS.map((k) => <tr key={k}><td data-coluna="Receita">{NOME_RECEITA[k]}</td><td data-coluna="% do PIB" className="r num">{f(e.receita[k], 2)}</td><td data-coluna="Valor anual" className="r num">{moedaBilhoes(emReais(e, e.receita[k]))}</td></tr>)}
              <tr className="total"><td data-coluna="Consolidado">Total</td><td data-coluna="% do PIB" className="r num">{f(R, 2)}</td><td data-coluna="Valor anual" className="r num">{moedaBilhoes(emReais(e, R))}</td></tr>
            </tbody>
          </table></div>
          <div className="tblwrap" style={{ marginTop: 14 }}><table className="tabela-movel">
            <thead><tr><th>Despesa da União</th><th className="r">% PIB</th><th className="r">Valor anual</th></tr></thead>
            <tbody>
              {DESPESAS.map((k) => <tr key={k}><td data-coluna="Despesa">{NOME_DESPESA[k]}</td><td data-coluna="% do PIB" className="r num">{f(e.despesa[k], 2)}</td><td data-coluna="Valor anual" className="r num">{moedaBilhoes(emReais(e, e.despesa[k]))}</td></tr>)}
              <tr className="total"><td data-coluna="Consolidado">Total</td><td data-coluna="% do PIB" className="r num">{f(D, 2)}</td><td data-coluna="Valor anual" className="r num">{moedaBilhoes(emReais(e, D))}</td></tr>
            </tbody>
          </table></div>
          </details>
          <div className="deltas" style={{ marginTop: 14 }}>
            <div><span>Primário (setor público)</span><b className={`num ${e.primario >= e.metaPrimario - 0.25 ? 'up' : 'down'}`}>{f(e.primario, 2)}%</b></div>
            <div><span>Meta do ano</span><b className="num">{f(e.metaPrimario, 2)}%</b></div>
            <div><span>Juros da dívida</span><b className="num">{f(e.juros, 2)}%</b></div>
            <div><span>Resultado nominal</span><b className="num">{f(e.nominal, 2)}%</b></div>
            <div><span>Dívida bruta</span><b className="num">{f(e.dbgg)}%</b></div>
            <div><span>Dívida líquida</span><b className="num">{f(e.dlsp)}%</b></div>
          </div>
          <Arcabouco s={s} />
          <details className="help"><summary>Como funciona</summary><p>{MARCOS_LEGAIS.arcabouco} A dívida cresce com o déficit nominal (primário menos juros) e cai com o crescimento do PIB nominal. Com juro real alto, só um primário positivo estabiliza a dívida. Primário abaixo da meta e dívida subindo elevam o risco-país, que encarece o dólar e os juros longos.</p></details>
        </section>
      </div>

      <Reforma s={s} />

      <section className="card">
        <div className="head"><h2>O que o Executivo pode fazer por decreto</h2><span className="muted" style={{ fontSize: 13 }}>Uma mudança por instrumento por mês. Não gasta a assinatura do mês.</span></div>
        <div className="g2e" style={{ gap: 24 }}>
          <div>
            <h3 style={{ marginBottom: 4 }}>Tributos regulatórios</h3>
            <p className="dim" style={{ fontSize: 12.5, marginBottom: 6 }}>{MARCOS_LEGAIS.tributosExtrafiscais}</p>
            {ALIQ_DECRETO.map((k) => <Alavanca key={k} titulo={NOME_RECEITA[k]} nota={notaAliq[k]} atual={s.pol.aliquota[k]} min={0.7} max={1.4} usado={s.alavancasMes.includes(k)} onAplicar={(v) => acoes.aliquota(k, v)} previa={prevAliq(k)} />)}
          </div>
          <div>
            <h3 style={{ marginBottom: 4 }}>Programação do orçamento</h3>
            <p className="dim" style={{ fontSize: 12.5, marginBottom: 6 }}>Só despesas discricionárias. Imposto de Renda, Previdência, folha e Bolsa Família dependem de lei: estão no catálogo de medidas.</p>
            {DOTACAO_DECRETO.map((k) => <Alavanca key={k} titulo={NOME_DESPESA[k]} nota={notaDot[k]} atual={s.pol.dotacao[k]} min={LIMITE_DOTACAO[k][0]} max={LIMITE_DOTACAO[k][1]} usado={s.alavancasMes.includes(k)} onAplicar={(v) => acoes.dotacao(k, v)} previa={prevDot(k)} />)}
          </div>
        </div>
      </section>

      <div className="g2e">
        <section className="card">
          <div className="head"><h2>Trabalho e renda</h2></div>
          <div className="deltas">
            <div><span>Desemprego</span><b className="num">{f(e.desemprego)}%</b></div>
            <div><span>Informalidade</span><b className="num">{f(e.informalidade)}%</b></div>
            <div><span>Renda média real</span><b className="num">R$ {f(e.rendaMedia, 0)}</b></div>
            <div><span>Salário mínimo</span><b className="num">R$ {f(e.salarioMinimo, 0)}</b></div>
          </div>
          <div style={{ marginTop: 12 }}><GraficoPro serie={series.desemprego} altura={170} /></div>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 12 }}>Regra do mínimo: {s.pol.regraMinimo === 'atual' ? 'inflação mais o crescimento de dois anos antes, limitado a 2,5% reais' : s.pol.regraMinimo === 'ganhoReal3' ? 'inflação mais 3% reais' : 'só inflação'}. O reajuste sai em janeiro e puxa Previdência e BPC.</p>
        </section>
        <section className="card">
          <div className="head"><h2>Setor externo</h2></div>
          <div className="deltas">
            <div><span>Reservas</span><b className="num">{moedaBilhoes(e.reservas,'US$')}</b></div>
            <div><span>Balança comercial</span><b className="num">{moedaBilhoes(e.balanca,'US$')}</b></div>
            <div><span>Transações correntes</span><b className="num">{f(e.transacoes, 2)}%</b></div>
            <div><span>Investimento direto</span><b className="num">{f(e.idp, 2)}%</b></div>
            <div><span>Commodities</span><b className="num">{f(e.commodities, 0)}</b></div>
            <div><span>Confiança</span><b className="num">{Math.round(e.confianca)}/100</b></div>
          </div>
          <div style={{ marginTop: 12 }}><GraficoPro serie={series.cambio} altura={170} /></div>
          <p className="dim" style={{ fontSize: 12.5, marginTop: 10 }}>Balança em 12 meses; transações e investimento em % do PIB; commodities em índice (100 = nível de 2026).</p>
        </section>
      </div>

      <section className="card">
        <div className="head"><h2>Ponto de partida: dados oficiais</h2><span className="pill real">dado real</span></div>
        <p className="muted" style={{ fontSize: 13.5, marginBottom: 10 }}>O mandato começou com estes números. Tudo o que aparece acima a partir de janeiro de 2027 é simulação do motor do jogo.</p>
        <div className="tblwrap"><table className="largo tabela-movel tabela-fontes">
          <thead><tr><th>Indicador</th><th className="r">Valor</th><th>Referência</th><th>Fonte</th></tr></thead>
          <tbody>{DADOS_REAIS.map((d) => (
            <tr key={d.id}><td data-coluna="Indicador">{d.rotulo}{d.tipo === 'projecao' && <span className="pill wait" style={{ marginLeft: 6 }}>projeção</span>}</td><td data-coluna="Valor" className="r num">{d.unidade==='R$ bi'?moedaBilhoes(d.valor):d.unidade==='US$ bi'?moedaBilhoes(d.valor,'US$'):d.unidade==='R$'?moeda(d.valor):`${d.valor.toLocaleString('pt-BR')} ${d.unidade}`}</td><td data-coluna="Referência" className="muted">{d.referencia}</td><td data-coluna="Fonte e divulgação" className="muted" style={{ fontSize: 13 }}>{d.fonte}, divulgado em {d.divulgacao}</td></tr>
          ))}</tbody>
        </table></div>
      </section>
    </>
  );
}
