'use client';
/**
 * Landing page da NEXPÚBLICA, no padrão Nexium Prime: preto e dourado, uma só família de letra (Segoe UI e
 * equivalentes do sistema, sem fontes baixadas), títulos em peso 700 e sem caixa alta.
 * Descreve só o que o jogo já faz; o que está em construção aparece em "Em obras".
 * A votação da seção I é uma encenação visual guiada pela rolagem. O mapa usa os dados de partida do jogo
 * (TSE e IBGE, ver fontes.ts) e a seção IV roda o motor econômico real.
 */
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { menosMovimento } from '@/components/ui/anima';
import { Simbolo } from '@/components/ui/basicos';
import { PARTIDOS } from '@/engine/dados';
import { SIGLAS_UF, UF_DADOS } from '@/engine/eleicao';
import { dadosTerritoriais } from '@/engine/territorio';
import { f, novoJogo, projetarEstado } from '@/engine/jogo';
import type { LinksLanding } from './Landing';

const Plenario3D = dynamic(() => import('@/components/ui/Plenario3D'), { ssr: false });
const MapaBrasil3D = dynamic(() => import('@/components/ui/MapaBrasil3D'), { ssr: false });

const SETA = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6" /></svg>;
const limita = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function useWebGL() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => { try { const c = document.createElement('canvas'); setOk(!!(c.getContext('webgl2') || c.getContext('webgl'))); } catch { setOk(false); } }, []);
  return ok;
}

/** Liga quando o elemento entra na tela (uma vez). */
function useVisto<T extends Element>(margem = '0px 0px -15% 0px') {
  const ref = useRef<T>(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) { setVisto(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setVisto(true); io.disconnect(); } }, { rootMargin: margem });
    io.observe(el);
    return () => io.disconnect();
  }, [margem]);
  return [ref, visto] as const;
}

/** Verdadeiro enquanto o elemento está na tela: usado para pausar as cenas 3D fora de vista. */
function useNaTela<T extends Element>(ref: React.RefObject<T>) {
  const [na, setNa] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => setNa(es[es.length - 1].isIntersecting), { rootMargin: '120px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return na;
}

/* ============ I · Plenário guiado pela rolagem ============ */
const BANCADAS = (() => { const a: (typeof PARTIDOS)[number][] = []; [...PARTIDOS].sort((x, y) => x.ideo - y.ideo).forEach((p) => { for (let i = 0; i < p.cad; i++) a.push(p); }); return a.slice(0, 513); })();
/** Encenação fixa (semente constante): a mesma votação a cada visita, para a rolagem poder ir e voltar. */
const ENCENACAO = (() => {
  let s = 20270201;
  const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const votos = BANCADAS.map((p) => (r() < 0.035 ? 'a' : r() < 1 / (1 + Math.exp(-(0.78 - Math.abs(p.ideo - 0.35) * 0.55 + p.fis * 0.5))) ? 's' : 'n') as 's' | 'n' | 'a');
  const ordem = votos.map((_, i) => i).map((i) => [r(), i] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const vez = new Array<number>(513); ordem.forEach((i, k) => { vez[i] = k; });
  const acum = { s: [0], n: [0], a: [0] };
  ordem.forEach((i, k) => { (['s', 'n', 'a'] as const).forEach((t) => acum[t].push(acum[t][k] + (votos[i] === t ? 1 : 0))); });
  return { votos, vez, acum };
})();
const COR_VOTO = { s: '#4fd18b', n: '#e5484d', a: '#e9b851' } as const;
const QUORUM = 308;

const ETAPAS: [string, string][] = [
  ['513 cadeiras', 'Cada deputado tem nome, partido, estado e uma relação com o seu governo que muda a cada mês.'],
  ['Votação nominal', 'Os votos entram um a um. Emenda liberada, ministério entregue e ressentimento antigo pesam em cada cadeira.'],
  ['O painel fecha', `Uma PEC precisa de ${QUORUM} votos em dois turnos na Câmara, e depois de 49 no Senado.`],
];

function PlenarioRolagem() {
  const secao = useRef<HTMLElement>(null);
  const progresso = useRef(0);
  const [idx, setIdx] = useState(0);
  const [etapa, setEtapa] = useState(0);
  const webgl = useWebGL();
  const naTela = useNaTela(secao);
  useEffect(() => {
    let raf = 0;
    const medir = () => {
      const el = secao.current; if (!el) return;
      const r = el.getBoundingClientRect(), p = limita(-r.top / Math.max(1, r.height - innerHeight));
      progresso.current = p;
      setIdx(Math.round(513 * limita((p - 0.22) / 0.5)));
      setEtapa(p < 0.2 ? 0 : p < 0.74 ? 1 : 2);
    };
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(medir); };
    medir();
    addEventListener('scroll', on, { passive: true }); addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, []);
  const cores = useMemo(() => (i: number) => (ENCENACAO.vez[i] < idx ? COR_VOTO[ENCENACAO.votos[i]] : '#3b2e19'), [idx]);
  const c = { s: ENCENACAO.acum.s[idx], n: ENCENACAO.acum.n[idx], a: ENCENACAO.acum.a[idx] };
  const fim = idx >= 513, aprovada = c.s >= QUORUM;
  return (
    <section className="np-plenario" id="plenario" ref={secao} aria-label="O plenário: encenação de uma votação na Câmara">
      <div className="np-plenario-fixo">
        {webgl ? <Plenario3D n={513} cores={cores} versao={idx} movimento={false} tema="ouro" progresso={progresso} classe="np-plenario-cena" ativo={naTela} /> : <div className="np-plenario-cena np-plenario-sem3d" aria-hidden="true" />}
        <div className="np-plenario-veu" aria-hidden="true" />
        <div className="np-wrap np-plenario-texto">
          <span className="np-rotulo"><b>I</b> O Plenário</span>
          <div className="np-etapas">{ETAPAS.map(([t, d], i) => <div key={t} className={i === etapa ? 'ativa' : ''} aria-hidden={i !== etapa}><Titulo t={t} /><p>{d}</p></div>)}</div>
        </div>
        <div className="np-wrap np-painel" aria-live="off">
          <div className="np-painel-pauta"><small>Câmara dos Deputados · encenação</small><b>PEC da reforma administrativa · 1º turno</b></div>
          <div className="np-painel-barra" role="img" aria-label={`${c.s} votos sim de ${QUORUM} necessários`}><i style={{ width: `${(c.s / 513) * 100}%` }} /><span style={{ left: `${(QUORUM / 513) * 100}%` }}><em>{QUORUM}</em></span></div>
          <dl className="np-painel-nums">
            <div><dt>Sim</dt><dd style={{ color: COR_VOTO.s }}>{c.s}</dd></div>
            <div><dt>Não</dt><dd style={{ color: COR_VOTO.n }}>{c.n}</dd></div>
            <div><dt>Abstenções</dt><dd>{c.a}</dd></div>
            <div className={fim ? (aprovada ? 'ok' : 'no') : ''}><dt>{fim ? 'Resultado' : 'Faltam votar'}</dt><dd>{fim ? (aprovada ? 'Aprovada' : 'Rejeitada') : 513 - idx}</dd></div>
          </dl>
        </div>
        <div className="np-rolar" aria-hidden="true" data-fim={fim}><span />Role para votar</div>
      </div>
    </section>
  );
}

/* ============ II · Federação ============ */
type Metrica = 'eleitores' | 'alfabetizacao' | 'esgotoRede';
const METRICAS: { id: Metrica; nome: string; fonte: string }[] = [
  { id: 'eleitores', nome: 'Eleitorado', fonte: 'TSE, eleição de 2026' },
  { id: 'alfabetizacao', nome: 'Alfabetização', fonte: 'IBGE, Censo 2022' },
  { id: 'esgotoRede', nome: 'Rede de esgoto', fonte: 'IBGE, Censo 2022' },
];
const MAX_ELEITORES = Math.max(...SIGLAS_UF.map((k) => UF_DADOS[k].eleitores));
function valorUF(k: string, m: Metrica) {
  if (m === 'eleitores') return Math.sqrt(UF_DADOS[k].eleitores / MAX_ELEITORES);
  const d = dadosTerritoriais(k);
  return m === 'alfabetizacao' ? limita((d.alfabetizacao - 80) / 20) : limita(d.esgotoRede / 100);
}

function Federacao() {
  const [metrica, setMetrica] = useState<Metrica>('eleitores');
  const [uf, setUf] = useState('SP');
  const [ref, visto] = useVisto<HTMLDivElement>('200px');
  const [movimento, setMovimento] = useState(true);
  const webgl = useWebGL();
  const naTela = useNaTela(ref);
  useEffect(() => setMovimento(!menosMovimento()), []);
  const valores = useMemo(() => Object.fromEntries(SIGLAS_UF.map((k) => [k, valorUF(k, metrica)])), [metrica]);
  const d = dadosTerritoriais(uf), u = UF_DADOS[uf];
  return (
    <section className="np-sec" id="federacao"><div className="np-wrap np-fed">
      <div className="np-fed-txt">
        <span className="np-rotulo"><b>II</b> A Federação</span>
        <Titulo t="Vinte e sete estados, *vinte e sete pressões.*" />
        <p>O jogo começa com o país como ele é: eleitorado, alfabetização e saneamento de cada estado vêm de bases oficiais. A partir da posse, governadores cobram, bancadas negociam e a eleição de 2030 é decidida estado por estado.</p>
        <div className="np-seletor" role="group" aria-label="Indicador exibido no mapa">{METRICAS.map((m) => <button key={m.id} type="button" aria-pressed={metrica === m.id} onClick={() => setMetrica(m.id)}>{m.nome}</button>)}</div>
        <div className="np-ficha" aria-live="polite">
          <header><b>{u.nome}</b><span>{uf} · {u.regiao}</span></header>
          <dl>
            <div data-ativa={metrica === 'eleitores'}><dt>Eleitorado</dt><dd>{f(u.eleitores)} mi</dd></div>
            <div data-ativa={metrica === 'alfabetizacao'}><dt>Alfabetização</dt><dd>{f(d.alfabetizacao)}%</dd></div>
            <div data-ativa={metrica === 'esgotoRede'}><dt>Rede de esgoto</dt><dd>{f(d.esgotoRede)}%</dd></div>
          </dl>
          <small>Fontes: TSE (eleitorado, 2026) e IBGE (Censo 2022). Altura no mapa: {METRICAS.find((m) => m.id === metrica)!.nome.toLowerCase()}.</small>
        </div>
      </div>
      <div className="np-fed-mapa" ref={ref}>
        {webgl && visto ? <MapaBrasil3D valores={valores} selecionada={uf} onSelecionar={setUf} movimento={movimento} ativo={naTela} /> : <div className="np-mapa-cena" aria-hidden="true" />}
        <label className="np-fed-select">Estado<select value={uf} onChange={(e) => setUf(e.target.value)}>{SIGLAS_UF.map((k) => <option key={k} value={k}>{UF_DADOS[k].nome}</option>)}</select></label>
      </div>
    </div></section>
  );
}

/* ============ III · Despacho ============ */
const TEXTO_DESPACHO = 'Investir R$ 20 bilhões por ano em educação e saneamento, cortando custeio e sem aumentar o Imposto de Renda.';
const TRAMITE: [string, string][] = [['Instrumento', 'Projeto de lei'], ['Pareceres', '12 ministérios e AGU'], ['Rito', 'Câmara, Senado, sanção'], ['Efeito', 'Só depois de aprovado']];

function Despacho() {
  const [ref, visto] = useVisto<HTMLElement>();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!visto) return;
    if (menosMovimento()) { setN(TEXTO_DESPACHO.length); return; }
    // Pelo relógio, não por contagem de quadros: não atrasa em aparelho lento.
    const t0 = performance.now();
    const t = setInterval(() => { const x = Math.min(TEXTO_DESPACHO.length, Math.floor((performance.now() - t0) / 28)); setN(x); if (x >= TEXTO_DESPACHO.length) clearInterval(t); }, 28);
    return () => clearInterval(t);
  }, [visto]);
  const pronto = n >= TEXTO_DESPACHO.length;
  return (
    <section className="np-sec np-sec-papel" id="despacho"><div className="np-wrap np-desp">
      <div>
        <span className="np-rotulo"><b>III</b> O Despacho</span>
        <Titulo t="Escreva a medida *com as suas palavras.*" />
        <p>Além do catálogo de medidas, o gabinete aceita texto livre. Doze ministérios e a AGU devolvem pareceres, riscos e até quatro minutas. A inteligência artificial orienta; os efeitos são calculados pelo motor, com as regras de cada instrumento.</p>
        <ul className="np-regras"><li>Decreto não cria despesa nem tributo.</li><li>Imposto novo exige lei complementar.</li><li>Em ano eleitoral, ampliar benefício é vedado.</li></ul>
      </div>
      <figure className="np-papel" ref={ref} data-pronto={pronto}>
        <header><Simbolo mono /><div><b>Presidência da República</b><span>Despacho do Presidente · exemplo</span></div><time>Brasília, 4 de março de 2027</time></header>
        <blockquote aria-label={TEXTO_DESPACHO}><span aria-hidden="true">{TEXTO_DESPACHO.slice(0, n)}</span><i className="np-cursor" aria-hidden="true" /></blockquote>
        <dl>{TRAMITE.map(([a, b], i) => <div key={a} style={{ ['--i' as string]: i }}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        <div className="np-carimbo" aria-hidden="true">Protocolado</div>
      </figure>
    </div></section>
  );
}

/* ============ IV · Conta (motor econômico real) ============ */
function Conta() {
  const base = useMemo(() => novoJogo({ nome: 'Demonstração', modo: 'livre', partido: 'PSD', dif: 'normal', comp: ['inflacao', 'pib', 'divida'] }, 2026), []);
  const [gasto, setGasto] = useState(1);
  const [imposto, setImposto] = useState(1);
  const [juros, setJuros] = useState<'bc' | 'planalto'>('bc');
  const ref = useMemo(() => projetarEstado(base, 24), [base]);
  const alt = useMemo(() => {
    let s = structuredClone(base);
    s.pol.dotacao.investimento = gasto; s.pol.dotacao.outras = gasto; s.pol.aliquota.contrib = imposto; s.pol.aliquota.ipi = imposto;
    if (juros === 'planalto') s.pol.bcAutonomo = false;
    const out: typeof ref = [];
    for (let i = 0; i < 24; i++) { if (juros === 'planalto') s.pol.pedidoSelic = 8; const p = projetarEstado(s, 1)[0]; s = { ...s, econ: p, mes: s.mes + 1 }; out.push(p); }
    return out;
  }, [base, gasto, imposto, juros]);
  const a = alt[23], r = ref[23];
  const pct = (v: number) => (v === 1 ? 'sem mudança' : `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`);
  const linhas: [string, string, number, 1 | -1][] = [
    ['Inflação (IPCA, 12 meses)', `${f(a.ipca)}%`, a.ipca - r.ipca, -1],
    ['Crescimento do PIB', `${f(a.crescimento)}%`, a.crescimento - r.crescimento, 1],
    ['Dólar', `R$ ${f(a.cambio, 2)}`, a.cambio - r.cambio, -1],
    ['Dívida bruta (% do PIB)', `${f(a.dbgg)}%`, a.dbgg - r.dbgg, -1],
    ['Selic', `${f(a.selic, 2)}%`, a.selic - r.selic, -1],
    ['Desemprego', `${f(a.desemprego)}%`, a.desemprego - r.desemprego, -1],
  ];
  const serie = alt.map((x) => x.ipca), baseS = ref.map((x) => x.ipca);
  const lo = Math.min(...serie, ...baseS, 1.5) - 0.3, hi = Math.max(...serie, ...baseS, 4.5) + 0.3;
  const pt = (v: number, i: number) => `${(i / 23) * 600},${160 - ((v - lo) / (hi - lo)) * 160}`;
  const Y = (v: number) => 160 - ((v - lo) / (hi - lo)) * 160;
  return (
    <section className="np-sec" id="conta"><div className="np-wrap">
      <header className="np-cab"><span className="np-rotulo"><b>IV</b> A Conta</span><Titulo t="Teste uma decisão *antes de assinar.*" /><p>Estes controles rodam o motor econômico do jogo, a partir dos dados oficiais do fim de 2026. Mexa e veja onde o país estaria em 24 meses.</p></header>
      <div className="np-conta">
        <div className="np-controles">
          <label><span>Gasto do governo <b>{pct(gasto)}</b></span><input type="range" min={0.85} max={1.25} step={0.05} value={gasto} onChange={(e) => setGasto(+e.target.value)} /></label>
          <label><span>Impostos sobre consumo <b>{pct(imposto)}</b></span><input type="range" min={0.9} max={1.15} step={0.05} value={imposto} onChange={(e) => setImposto(+e.target.value)} /></label>
          <fieldset><legend>Quem decide os juros</legend><div className="np-seletor"><button type="button" aria-pressed={juros === 'bc'} onClick={() => setJuros('bc')}>Banco Central</button><button type="button" aria-pressed={juros === 'planalto'} onClick={() => setJuros('planalto')}>Planalto, Selic a 8%</button></div></fieldset>
          <figure className="np-grafico">
            <svg viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label={`Inflação projetada em 24 meses: de ${f(serie[0])}% para ${f(serie[23])}%`}>
              <rect x="0" width="600" y={Y(4.5)} height={Y(1.5) - Y(4.5)} className="faixa" />
              <polyline points={baseS.map(pt).join(' ')} className="base" />
              <polyline points={serie.map(pt).join(' ')} className="linha" />
            </svg>
            <figcaption><span><i className="l1" />Sua decisão</span><span><i className="l2" />Sem mudança</span><span><i className="l3" />Faixa da meta de inflação</span></figcaption>
          </figure>
        </div>
        <table className="np-razao">
          <caption>Em 24 meses</caption>
          <tbody>{linhas.map(([nome, v, dlt, bom]) => <tr key={nome}><th scope="row">{nome}</th><td>{v}</td><td className={Math.abs(dlt) < 0.05 ? '' : dlt * bom > 0 ? 'bom' : 'ruim'}>{Math.abs(dlt) < 0.05 ? '—' : `${dlt > 0 ? '+' : '−'}${f(Math.abs(dlt), 2)}`}</td></tr>)}</tbody>
        </table>
      </div>
    </div></section>
  );
}

/* ============ conteúdo estático ============ */
const MANCHETES = ['Copom mantém a Selic e cita risco fiscal', 'Câmara aprova PEC em segundo turno', 'Partido da base cobra ministério', 'Dólar fecha o mês em alta', 'Governadores pedem renegociação de dívidas', 'STF suspende decreto presidencial', 'Agência revisa a nota de crédito do país', 'Desemprego recua pelo terceiro trimestre', 'Medida provisória perde a validade no Senado', 'Presidente da Câmara segura a pauta do governo'];
const CRISES: [string, string, string][] = [['ev-enchente', 'Enchentes', 'Socorro imediato ou obra de prevenção: o caixa não cobre os dois.'], ['ev-caminhoneiros', 'Greve dos caminhoneiros', 'Subsidiar o diesel acalma a estrada e pesa no primário.'], ['ev-apagao', 'Apagão', 'Racionar, importar energia ou culpar o governo anterior.'], ['ev-mercado', 'Pânico no mercado', 'O dólar dispara e o Copom se reúne em duas semanas.'], ['ev-seca', 'Seca', 'Safra menor, comida mais cara e bancada ruralista na porta.'], ['ev-stf', 'Crise com o Supremo', 'Uma liminar derruba a sua medida. Recorrer tem custo político.']];
const NUMEROS: [number, string][] = [[513, 'deputados'], [81, 'senadores'], [27, 'governadores'], [48, 'meses de mandato']];
const OBRAS: [string, string, boolean][] = [
  ['Plenário em 3D', 'As votações da Câmara e do Senado já acontecem num plenário tridimensional dentro do jogo.', true],
  ['Mapa do Brasil em 3D', 'A aba País com os 27 estados em relevo, respondendo à aprovação e às crises do mandato.', false],
  ['NEX, assessor de gabinete', 'Um assessor que lê a medida antes de você assinar e aponta quem vai reagir.', false],
  ['Ranking e conquistas', 'Nota do mandato conferida no servidor e coleção de feitos.', false],
  ['Modo multiplayer', 'Governo, Congresso e oposição disputados entre jogadores.', false],
];
const FAQ: [string, string][] = [
  ['Quanto custa?', 'Nada por enquanto. Basta criar a conta.'],
  ['Quanto dura um mandato?', 'Quarenta e oito meses, da posse em janeiro de 2027 a dezembro de 2030, com eleição em outubro. Cada mês leva de um a três minutos.'],
  ['O que é real e o que é simulação?', 'São reais os partidos, as bancadas eleitas em 2026, as instituições, as regras e os dados do ponto de partida. Tudo o que acontece durante o mandato, incluindo falas e votos, é simulação.'],
  ['Dá para ganhar sempre?', 'Não. Quem assina tudo sem estratégia costuma perder a eleição. É preciso equilibrar economia, Congresso e promessas.'],
  ['Funciona no celular?', 'Sim. O jogo foi desenhado primeiro para o celular. Em aparelhos sem suporte a 3D, o plenário aparece em duas dimensões.'],
  ['Meu progresso fica salvo?', 'Sim, a cada decisão. Cada conta guarda até seis mandatos em andamento.'],
];

function Contador({ ate }: { ate: number }) {
  const [ref, visto] = useVisto<HTMLElement>();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!visto) return;
    if (menosMovimento()) { setV(ate); return; }
    let raf = 0; const t0 = performance.now();
    const passo = (t: number) => { const p = Math.min(1, (t - t0) / 1400); setV(Math.round(ate * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(passo); };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [visto, ate]);
  return <b ref={ref}>{v}</b>;
}

/**
 * Título com as palavras subindo uma a uma. `t` aceita "|" para quebra de linha e *asteriscos* para o
 * trecho com brilho metálico. Leitores de tela recebem o texto inteiro pelo aria-label.
 */
function Titulo({ t, como: Como = 'h2' }: { t: string; como?: 'h1' | 'h2' }) {
  let i = 0;
  const limpo = t.replace(/[*|]/g, (c) => (c === '|' ? ' ' : ''));
  return (
    <Como className="np-tit" aria-label={limpo}>
      {t.split('|').map((linha, l) => (
        <span className="np-tit-linha" key={l} aria-hidden="true">
          {linha.split(/(\*[^*]+\*)/).filter(Boolean).flatMap((parte) => { const metal = parte.startsWith('*'); return parte.replace(/\*/g, '').trim().split(/\s+/).map((w) => ({ w, metal })); }).map(({ w, metal }) => { const k = i++; return <span className="np-pal" key={k}><span className={metal ? 'np-metal' : undefined} style={{ ['--i' as string]: k }}>{w}</span>{' '}</span>; })}
        </span>
      ))}
    </Como>
  );
}

function Marca() {
  return <span className="np-marca"><Simbolo /><span>Nex<i>pública</i></span></span>;
}

export default function LandingNex({ logado, links }: { logado: boolean; links: LinksLanding }) {
  const raiz = useRef<HTMLDivElement>(null);
  const [solida, setSolida] = useState(false);
  const [video, setVideo] = useState(false);
  useEffect(() => {
    const el = raiz.current; if (!el) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    setVideo(!menosMovimento() && !conn?.saveData);
    requestAnimationFrame(() => el.querySelector('.np-hero')?.classList.add('pronta'));
    const on = () => setSolida(scrollY > 40); on();
    addEventListener('scroll', on, { passive: true });
    let io: IntersectionObserver | undefined;
    if (!menosMovimento() && 'IntersectionObserver' in window) {
      el.classList.add('np-anima');
      io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vis'); io!.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
      el.querySelectorAll('.np-sec .np-tit, .np-sec .np-tit + p, .np-sec .np-rotulo, .np-crises li, .np-obras li, .np-faq, .np-numeros li, .np-final .np-tit').forEach((a) => io!.observe(a));
    }
    return () => { removeEventListener('scroll', on); io?.disconnect(); };
  }, []);
  const cta = logado ? { href: links.jogo, t: 'Voltar ao gabinete' } : { href: links.cadastro, t: 'Tomar posse' };
  return (
    <div className="np" ref={raiz}>
      <a className="np-pular" href="#plenario">Pular para o conteúdo</a>
      <nav className={`np-nav${solida ? ' solida' : ''}`} aria-label="Principal"><div className="np-wrap">
        <a href="#topo" aria-label="NEXPÚBLICA, início"><Marca /></a>
        <div className="np-nav-links"><a href="#plenario">Plenário</a><a href="#federacao">Federação</a><a href="#despacho">Despacho</a><a href="#conta">Economia</a><a href="#obras">Em obras</a></div>
        <div className="np-nav-acoes">{!logado && <a className="np-nav-entrar" href={links.entrar}>Entrar</a>}<a className="np-btn np-btn-sm" href={cta.href}>{logado ? 'Gabinete' : 'Jogar'}</a></div>
      </div></nav>

      <header className="np-hero" id="topo">
        <div className="np-hero-fundo" aria-hidden="true">
          <img src="/arte/congresso.webp" alt="" />
          {video && <video src="/arte/video/congresso.mp4" autoPlay muted loop playsInline poster="/arte/congresso.webp" />}
        </div>
        <div className="np-wrap np-hero-in">
          <p className="np-sobre">Simulador da Presidência da República <span>2027 — 2030</span></p>
          <Titulo como="h1" t="A caneta é sua.|A conta *também.*" />
          <p className="np-hero-sub">Assuma o Planalto em janeiro de 2027. Negocie com o Congresso voto a voto, responda ao Banco Central, ao Supremo e a 27 governadores, e tente chegar a 2030 com o país de pé.</p>
          <div className="np-ctas"><a className="np-btn" href={cta.href}>{cta.t}{SETA}</a><a className="np-btn-linha" href="#plenario">Conhecer o jogo</a></div>
        </div>
        <div className="np-ticker" aria-label="Manchetes simuladas do jogo"><span className="np-ticker-rot">Manchetes da simulação</span><div className="np-ticker-faixa"><ul>{[...MANCHETES, ...MANCHETES].map((m, i) => <li key={i} aria-hidden={i >= MANCHETES.length}>{m}</li>)}</ul></div></div>
      </header>

      <ul className="np-wrap np-numeros">{NUMEROS.map(([n, t]) => <li key={t}><Contador ate={n} /><span>{t}</span></li>)}</ul>

      <main>
        <PlenarioRolagem />
        <Federacao />
        <Despacho />
        <Conta />

        <section className="np-sec np-sec-crises" id="imprevisto">
          <div className="np-wrap"><header className="np-cab"><span className="np-rotulo"><b>V</b> O Imprevisto</span><Titulo t="O mandato *não espera* o seu plano." /><p>Crises chegam no meio do mês, com opções que custam dinheiro, apoio ou as duas coisas. A resposta fica registrada e volta para cobrar.</p></header></div>
          <ul className="np-crises">{CRISES.map(([img, t, d]) => <li key={img}><img src={`/arte/${img}.webp`} alt="" loading="lazy" /><div><h3>{t}</h3><p>{d}</p></div></li>)}</ul>
        </section>

        <section className="np-sec" id="obras"><div className="np-wrap np-duas">
          <header className="np-cab"><span className="np-rotulo"><b>VI</b> Em obras</span><Titulo t="O que está pronto e *o que vem a seguir.*" /><p>O motor de simulação está completo e jogável. A NEXPÚBLICA está ganhando a camada visual, uma etapa por vez.</p></header>
          <ol className="np-obras">{OBRAS.map(([t, d, pronto]) => <li key={t} data-pronto={pronto}><span>{pronto ? 'No ar' : 'Em desenvolvimento'}</span><div><h3>{t}</h3><p>{d}</p></div></li>)}</ol>
        </div></section>

        <section className="np-sec" id="perguntas"><div className="np-wrap np-duas">
          <header className="np-cab"><span className="np-rotulo"><b>VII</b> Perguntas</span><Titulo t="Antes de subir *a rampa.*" /></header>
          <div className="np-faq">{FAQ.map(([q, r]) => <details key={q}><summary>{q}</summary><p>{r}</p></details>)}</div>
        </div></section>

        <section className="np-final">
          <img src="/arte/posse.webp" alt="" loading="lazy" />
          <div className="np-wrap"><Titulo t="Brasília espera|*o seu nome.*" /><div className="np-ctas"><a className="np-btn" href={cta.href}>{cta.t}{SETA}</a>{!logado && <a className="np-btn-linha" href={links.entrar}>Já tenho conta</a>}</div></div>
        </section>
      </main>

      <footer className="np-rodape"><div className="np-wrap">
        <div className="np-rodape-topo"><Marca /><p className="np-producao"><img src="/marca/nexium-prime.webp" alt="" width="30" height="30" />Uma produção <b>Nexium Prime</b></p></div>
        <nav aria-label="Rodapé"><a href="#plenario">Plenário</a><a href="#federacao">Federação</a><a href="#despacho">Despacho</a><a href="#conta">Economia</a><a href="#perguntas">Perguntas</a><a href={links.entrar}>Entrar</a><a href={links.cadastro}>Criar conta</a></nav>
        <p className="np-legal">Partidos, bancadas, instituições e dados de partida são reais. Acontecimentos, votos e falas durante o mandato são simulação e não representam posições de pessoas reais. © 2026 NEXPÚBLICA.</p>
      </div></footer>
    </div>
  );
}
