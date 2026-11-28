'use client';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { GoogleG, Grafico, Hemiciclo, Simbolo, Modal } from '@/components/ui/basicos';
import { Caricatura } from '@/components/ui/Caricatura';
import { ELENCO_POLITICO } from '@/engine/reais';
import { ChipsEfeito } from '@/components/jogo/Telas';
import { aplicarEfeito, f, novoJogo, projetarEstado, type EstadoJogo } from '@/engine/jogo';
import { EVENTOS, GRUPOS, M, MEDIDAS, P, PARTIDOS, type OpcaoEvento } from '@/engine/dados';
import { CENARIOS, ELEICAO_2026 } from '@/engine/cenarios';
import { DADOS_REAIS } from '@/engine/fontes';

export interface LinksLanding { entrar: string; cadastro: string; jogo: string }

const ASSENTOS = (() => { const a: (typeof PARTIDOS)[number][] = []; [...PARTIDOS].sort((x, y) => x.ideo - y.ideo).forEach((p) => { for (let i = 0; i < p.cad; i++) a.push(p); }); return a; })();
const SETA = <svg className="seta" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const reduzMovimento = () => typeof window !== 'undefined' && (document.documentElement.dataset.efeitos==='reduzidos'||matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---------- efeitos de rolagem ---------- */
function useEfeitos(raiz: React.RefObject<HTMLDivElement>) {
  useEffect(() => {
    const el = raiz.current;
    if (!el || reduzMovimento() || !('IntersectionObserver' in window)) return;
    const alvos = Array.from(el.querySelectorAll<HTMLElement>('[data-rv]'));
    alvos.forEach((a) => { const r = a.getBoundingClientRect(); if (r.top < innerHeight * 0.95) a.classList.add('vis'); });
    el.classList.add('anima');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    alvos.forEach((a) => io.observe(a));
    return () => io.disconnect();
  }, [raiz]);
}

function useRolagem(fn: () => void) {
  useEffect(() => {
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fn); };
    on();
    addEventListener('scroll', on, { passive: true }); addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, [fn]);
}

/** Frase de destaque: as palavras acendem conforme a frase atravessa a tela. */
function Frase({ texto, destaque, assinatura }: { texto: string; destaque: string[]; assinatura?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const palavras = texto.split(' ');
  const [n, setN] = useState(palavras.length);
  const atualiza = useMemo(() => () => {
    if (reduzMovimento() || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3)));
    setN(Math.round(p * palavras.length * 1.2));
  }, [palavras.length]);
  useRolagem(atualiza);
  return (
    <div className="lp-frase">
      <p ref={ref}>{palavras.map((w, i) => <Fragment key={i}><span className={`pal${i < n ? ' on' : ''}${destaque.includes(w) ? ' dest' : ''}`}>{w}</span>{' '}</Fragment>)}</p>
      {assinatura && <div className="assin">{assinatura}</div>}
    </div>
  );
}

/** Número que conta até o valor quando aparece. */
function Contador({ valor, sufixo = '' }: { valor: number; sufixo?: string }) {
  const ref = useRef<HTMLElement>(null);
  const [v, setV] = useState(valor);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduzMovimento() || !('IntersectionObserver' in window)) return;
    if (el.getBoundingClientRect().top < innerHeight) return;
    setV(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const passo = (t: number) => { const k = Math.min(1, (t - t0) / 1400); setV(Math.round(valor * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(passo); };
      requestAnimationFrame(passo);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [valor]);
  return <b ref={ref}>{v.toLocaleString('pt-BR')}{sufixo}</b>;
}

/* ---------- plenário ao vivo ---------- */
const PAUTAS = [
  { t: 'PEC 15/2027 · Reforma da Previdência', need: 308 },
  { t: 'PL 2.338/2027 · Correção da tabela do IR', need: 0 },
  { t: 'PLP 41/2028 · Arcabouço fiscal', need: 257 },
  { t: 'MP 1.104 · Imposto zero para alimentos', need: 0 },
];
function Plenario() {
  const [k, setK] = useState(0);
  const [idx, setIdx] = useState(0);
  const votos = useRef<string[]>([]);
  const ordem = useRef<number[]>([]);
  const pauta = PAUTAS[k % PAUTAS.length];
  useEffect(() => {
    const lean = Math.random() * 2 - 1;
    votos.current = ASSENTOS.map((p) => { if (Math.random() < 0.03) return 'a'; const q = 1 / (1 + Math.exp(-(1.3 - Math.abs(p.ideo - lean) * 0.9 + p.fis * 0.6 + (Math.random() - 0.5)))); return Math.random() < q ? 's' : 'n'; });
    ordem.current = votos.current.map((_, i) => i).sort(() => Math.random() - 0.5);
    setIdx(0);
  }, [k]);
  useEffect(() => {
    if (reduzMovimento()) { setIdx(513); return; }
    let raf = 0, hold = 0;
    const tick = () => { setIdx((i) => { if (i < 513) return Math.min(513, i + 3); if (++hold > 170) setK((x) => x + 1); return i; }); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [k]);
  const vistos = useMemo(() => new Set(ordem.current.slice(0, idx)), [idx]);
  const c = { s: 0, n: 0, a: 0 } as Record<string, number>;
  vistos.forEach((i) => c[votos.current[i]]++);
  const ok = pauta.need ? c.s >= pauta.need : c.s > c.n;
  const cores = (i: number) => (vistos.has(i) ? (votos.current[i] === 's' ? '#FFD514' : votos.current[i] === 'n' ? '#FF6B5E' : '#FFFFFF') : 'rgba(255,255,255,.16)');
  return (
    <div className="lp-plenario" aria-label="Demonstração de uma votação na Câmara">
      <div className="cab"><span><span className="ao-vivo">● AO VIVO</span> · Câmara dos Deputados</span><b>{pauta.t}</b></div>
      <Hemiciclo cores={cores} rotulo={idx < 513 ? String(513 - idx) : ok ? 'APROVADA' : 'REJEITADA'} sub={idx < 513 ? 'faltam votar' : pauta.need ? `precisava de ${pauta.need}` : 'maioria dos presentes'} corTexto="#FFFFFF" versao={idx} />
      <div className="lp-placar">
        <div><b style={{ color: '#FFD514' }}>{c.s}</b><span>Sim</span></div>
        <div><b style={{ color: '#FF8A7F' }}>{c.n}</b><span>Não</span></div>
        <div><b>{c.a}</b><span>Abstenção</span></div>
      </div>
    </div>
  );
}

const MANCHETES = [
  ['Copom corta a Selic para 13,50%', 'mar/27'], ['Câmara aprova PEC da segurança em 2º turno', 'mai/27'], ['Centrão quer o Ministério da Saúde', 'jun/27'],
  ['Dólar fecha o mês a R$ 5,41', 'jul/27'], ['Pesquisa: governo tem 47% de aprovação', 'set/27'], ['Greve dos caminhoneiros bloqueia 14 estados', 'out/27'],
  ['STF suspende decreto do Planalto', 'jan/28'], ['Agência rebaixa a nota de crédito do Brasil', 'abr/28'], ['Desemprego cai para 5,2%', 'jul/28'],
  ['MP do Bolsa Família caduca no Senado', 'set/28'], ['Aliados vencem em 11 capitais', 'out/28'], ['Presidente da Câmara engaveta reforma', 'mar/29'],
];

/* ---------- simulador ---------- */
function Simulador({ base }: { base: EstadoJogo }) {
  const [gasto, setGasto] = useState(1);
  const [imposto, setImposto] = useState(1);
  const [bc, setBc] = useState<'auto' | 'planalto'>('auto');
  const [minimo, setMinimo] = useState<'atual' | 'ganhoReal3'>('atual');
  const ref = useMemo(() => projetarEstado(base, 24), [base]);
  const alt = useMemo(() => {
    let s = structuredClone(base);
    s.pol.dotacao.investimento = gasto; s.pol.dotacao.outras = gasto; s.pol.aliquota.contrib = imposto; s.pol.aliquota.ipi = imposto; s.pol.regraMinimo = minimo;
    if (bc === 'planalto') s.pol.bcAutonomo = false;
    const out: typeof ref = [];
    for (let i = 0; i < 24; i++) { if (bc === 'planalto') s.pol.pedidoSelic = 8; const p = projetarEstado(s, 1)[0]; s = { ...s, econ: p, mes: s.mes + 1 }; out.push(p); }
    return out;
  }, [base, gasto, imposto, bc, minimo]);
  const fim = alt[23], r = ref[23];
  const delta = (a: number, b: number, bom: 1 | -1) => { const x = a - b; return <small className={Math.abs(x) < 0.05 ? '' : x * bom > 0 ? 'up' : 'down'}>{Math.abs(x) < 0.05 ? 'igual ao cenário base' : `${x > 0 ? '+' : '−'}${f(Math.abs(x))} contra o base`}</small>; };
  const pct = (v: number) => `${v > 1 ? '+' : v < 1 ? '−' : ''}${Math.round(Math.abs(v - 1) * 100)}%`;
  return (
    <div className="lp-demo">
      <div className="lp-painel" data-rv="">
        <div className="lp-ctl"><label htmlFor="sb-gasto"><span>Gasto do governo</span><span className="num">{pct(gasto)}</span></label><input id="sb-gasto" type="range" min={0.85} max={1.25} step={0.05} value={gasto} onChange={(e) => setGasto(+e.target.value)} /></div>
        <div className="lp-ctl"><label htmlFor="sb-imp"><span>Impostos sobre consumo</span><span className="num">{pct(imposto)}</span></label><input id="sb-imp" type="range" min={0.9} max={1.15} step={0.05} value={imposto} onChange={(e) => setImposto(+e.target.value)} /></div>
        <div className="lp-ctl"><span className="rt">Quem decide os juros</span><div className="lp-alt"><button aria-pressed={bc === 'auto'} onClick={() => setBc('auto')}>Banco Central</button><button aria-pressed={bc === 'planalto'} onClick={() => setBc('planalto')}>Planalto, Selic a 8%</button></div></div>
        <div className="lp-ctl"><span className="rt">Salário mínimo</span><div className="lp-alt"><button aria-pressed={minimo === 'atual'} onClick={() => setMinimo('atual')}>Regra atual</button><button aria-pressed={minimo === 'ganhoReal3'} onClick={() => setMinimo('ganhoReal3')}>Inflação + 3%</button></div></div>
      </div>
      <div className="stack" style={{ gap: 16 }} data-rv="2">
        <div className="lp-saida">
          <div><span>Inflação</span><b>{f(fim.ipca)}%</b>{delta(fim.ipca, r.ipca, -1)}</div>
          <div><span>PIB</span><b>{f(fim.crescimento)}%</b>{delta(fim.crescimento, r.crescimento, 1)}</div>
          <div><span>Dólar</span><b>R$ {f(fim.cambio, 2)}</b>{delta(fim.cambio, r.cambio, -1)}</div>
          <div><span>Dívida</span><b>{f(fim.dbgg)}%</b>{delta(fim.dbgg, r.dbgg, -1)}</div>
        </div>
        <div className="lp-painel" style={{ padding: 18 }}><Grafico hist={[base.econ.ipca]} proj={alt.map((x) => x.ipca)} faixa={[1.5, 4.5]} rotulo="Inflação nos próximos 24 meses, com a faixa da meta" /></div>
        <p style={{ fontSize: 14, color: 'rgba(255,255,255,.65)' }}>Em 24 meses: Selic em <b className="num" style={{ color: '#fff' }}>{f(fim.selic, 2)}%</b>, risco-país em <b className="num" style={{ color: '#fff' }}>{Math.round(fim.risco)}</b> pontos, desemprego em <b className="num" style={{ color: '#fff' }}>{f(fim.desemprego)}%</b>. Simulação a partir dos dados oficiais de 2026.</p>
      </div>
    </div>
  );
}

/* ---------- opinião ---------- */
const DEMO_MEDIDAS = ['bolsa', 'previdencia', 'fortunas', 'pecseg', 'desmat', 'ipi'];
function Opiniao({ base }: { base: EstadoJogo }) {
  const [id, setId] = useState('previdencia');
  const depois = useMemo(() => { const c = structuredClone(base); aplicarEfeito(c, { g: M[id].ef.g }); return c.op; }, [base, id]);
  return (
    <div className="lp-demo">
      <div className="stack" style={{ gap: 20 }} data-rv="">
        <div className="lp-chips">{DEMO_MEDIDAS.map((m) => <button key={m} className="lp-chip" aria-pressed={id === m} onClick={() => setId(m)}>{M[m].n}</button>)}</div>
        <div key={id} className="lp-troca">
          <span className="num" style={{ fontSize: 12.5, color: 'var(--v)' }}>{M[id].tipo.toUpperCase()}</span>
          <h3 style={{ fontFamily: 'var(--display)', fontSize: 28, letterSpacing: '-.02em', margin: '6px 0 10px' }}>{M[id].n}</h3>
          <p style={{ color: 'var(--tx2)', fontSize: 16, marginBottom: 14 }}>{M[id].d}</p>
          <p style={{ fontSize: 15 }}>Aprovação geral <b className="num">{Math.round(base.op.aprov)}%</b> → <b className="num">{Math.round(depois.aprov)}%</b></p>
        </div>
      </div>
      <div className="lp-painel" data-rv="2">
        {GRUPOS.map((g) => { const a = base.op.ag[g.id], b = depois.ag[g.id], dv = b - a; return (
          <div className="lp-barra" key={g.id}>
            <span>{g.nome}</span>
            <div className="t"><i style={{ width: `${b}%`, background: dv > 0.5 ? 'var(--v)' : dv < -0.5 ? '#C4372D' : 'var(--az)' }} /></div>
            <span className="v">{Math.round(b)}%<small className={dv > 0.5 ? 'up' : dv < -0.5 ? 'down' : ''} style={dv <= 0.5 && dv >= -0.5 ? { color: 'var(--tx2)' } : undefined}>{dv >= 0 ? '+' : '−'}{Math.abs(Math.round(dv))}</small></span>
          </div>
        ); })}
      </div>
    </div>
  );
}

/* ---------- crises ---------- */
const DEMO_CRISES = ['caminhoneiros', 'enchente', 'dolar', 'rebaixamento', 'petroleo', 'queimadas'];
function Crises() {
  const lista = DEMO_CRISES.map((id) => EVENTOS.find((e) => e.id === id)!).filter(Boolean);
  const [i, setI] = useState(0);
  const ev = lista[i];
  return (
    <>
      <div className="lp-crise-tabs" data-rv="">{lista.map((e, k) => <button key={e.id} aria-pressed={i === k} onClick={() => setI(k)}>{e.t}</button>)}</div>
      <article className="lp-jornal" data-rv="2">
        <div className="topo-j"><b>DIÁRIO DO PLANALTO</b><span>EDIÇÃO EXTRA · simulação do jogo</span></div>
        <div key={ev.id} className="lp-troca">
          <h3>{ev.t}</h3>
          <p className="lead">{ev.x}</p>
          <div className="lp-opcoes">{ev.o!.map((o: OpcaoEvento) => <div key={o.t}><b>{o.t}</b><span className="muted">{o.d}</span><ChipsEfeito ef={o.ef} /></div>)}</div>
        </div>
      </article>
    </>
  );
}

/* ---------- personagens ---------- */
function Personagens() {
  const [humor, setHumor] = useState(0.3);
  const gente = useMemo(() => ELENCO_POLITICO.map((r) => ({ nome: r.nome, fem: r.fem, pa: PARTIDOS.find((p) => p.id === r.partido) ?? PARTIDOS[0], papel: r.papel, sigla: r.sigla??r.partido })), []);
  return (
    <>
      <div className="lp-rostos">{gente.map((g, i) => (
        <div className="lp-rosto" key={i} data-rv={String((i % 4) + 1)}><Caricatura semente={`vitrine:${g.nome}`} fem={g.fem} cor={g.pa.cor} humor={humor + ((i % 3) - 1) * 0.25} tamanho={108} /><b>{g.nome}</b><small>{g.papel} · {g.sigla}</small></div>
      ))}</div>
      <div className="lp-ctl" style={{ maxWidth: 560, margin: '48px auto 0', borderBottom: 0 }}>
        <label htmlFor="humor"><span>Relação com o seu governo</span><span style={{ color: 'var(--am)' }}>{humor < -0.3 ? 'Rompidos' : humor > 0.4 ? 'Aliados' : 'Desconfiados'}</span></label>
        <input id="humor" type="range" min={-1} max={1} step={0.1} value={humor} onChange={(e) => setHumor(+e.target.value)} />
      </div>
    </>
  );
}

/* ---------- linha do tempo ---------- */
function Tempo() {
  const ref = useRef<HTMLDivElement>(null);
  const atualiza = useMemo(() => () => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const p = reduzMovimento() ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.8 - r.top) / (r.height + innerHeight * 0.3)));
    el.style.setProperty('--p', String(p));
  }, []);
  useRolagem(atualiza);
  const marcos = [
    ['jan/2027', 'Posse', 'Campo político, dificuldade e três promessas de campanha.'],
    ['2027', 'Lua de mel', 'Aprovação alta e Congresso disposto a aprovar reformas.'],
    ['out/2028', 'Municipais', 'Aprovação alta vira prefeitos aliados e base maior.'],
    ['jan/2030', 'Ano eleitoral', 'A lei proíbe criar ou ampliar programas de benefícios.'],
    ['jul/2030', 'Defeso', 'Pronunciamentos em rede nacional ficam vedados.'],
    ['out/2030', 'Urna', 'O eleitor julga os últimos meses e as promessas.'],
  ];
  return (
    <div className="lp-tempo" ref={ref}>
      <div className="trilha"><i /></div>
      {marcos.map(([q, t, d], i) => <div className="lp-marco2" key={q} data-rv={String((i % 4) + 1)}><span className="q">{q}</span><b>{t}</b><p>{d}</p></div>)}
    </div>
  );
}

/* ===================== PÁGINA ===================== */
export default function Landing({ links, logado }: { links: LinksLanding; logado: boolean }) {
  const raiz = useRef<HTMLDivElement>(null);
  const formas = useRef<HTMLDivElement>(null);
  const [solido, setSolido] = useState(false);
  const [menuAberto,setMenuAberto]=useState(false);
  useEfeitos(raiz);
  const rolar = useMemo(() => () => {
    setSolido(scrollY > 40);
    if (formas.current && !reduzMovimento()) formas.current.style.transform = `translateY(${scrollY * 0.25}px)`;
  }, []);
  useRolagem(rolar);
  const base = useMemo(() => novoJogo({ nome: 'Demonstração', modo: 'livre', partido: 'PSD', dif: 'normal', comp: ['inflacao', 'pib', 'divida'] }, 2026), []);
  const cta = logado ? { href: links.jogo, t: 'Ir para o gabinete' } : { href: links.cadastro, t: 'Tomar posse grátis' };
  const destaque = ['selic', 'ipca', 'desemprego', 'informalidade', 'dbgg', 'primario', 'nominal', 'reservas'];
  const fmt = (v: number, u: string) => { const c = Math.abs(v) >= 1000 ? 0 : Math.abs(v) < 10 ? 2 : 1; const n = v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }); return u.startsWith('US$') ? `US$ ${n} bi` : `${n}%`; };
  const letreiro = [...MANCHETES, ...MANCHETES];

  return (
    <div className="lp" ref={raiz}>
      <nav className={`lp-nav${solido ? ' solido' : ''}`}><div className="wrap">
        <a className="logo" href="#topo"><Simbolo cor="#FFFFFF" faixa="#FFD514" />NEXPÚBLICA</a>
        <div className="lp-menu"><a href="#como">Como funciona</a><a href="#economia">O país</a><a href="#personagens">Personagens</a><a href="#perguntas">Perguntas</a></div>
        <div className="acts">{logado ? <a className="lp-btn am sm" href={links.jogo}>Ir para o gabinete</a> : <><a className="lp-btn lin sm" href={links.entrar}>Entrar</a><a className="lp-btn am sm" href={links.cadastro}>Criar conta</a></>}</div>
        <button className="lp-menu-abrir" aria-label="Abrir menu do site" aria-expanded={menuAberto} aria-haspopup="dialog" onClick={()=>setMenuAberto(true)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Menu</span></button>
      </div></nav>
      {menuAberto&&<Modal onFechar={()=>setMenuAberto(false)} rotulo="Menu do site" estreito><h2>Conheça a NEXPÚBLICA</h2><div className="menu-site-movel">{[['como','Como funciona'],['economia','Economia'],['personagens','Personagens'],['congresso','Congresso'],['perguntas','Perguntas frequentes']].map(([id,n])=><a key={id} href={`#${id}`} onClick={()=>{setMenuAberto(false);requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start',behavior:reduzMovimento()?'auto':'smooth'}));}}>{n}<span aria-hidden="true">→</span></a>)}</div><a className="btn gold wide" href={logado?links.jogo:links.cadastro}>{logado?'Ir para o gabinete':'Criar minha conta'}</a>{!logado&&<a className="btn ghost wide" href={links.entrar}>Já tenho conta · entrar</a>}</Modal>}

      <header className="lp-hero" id="topo">
        <div ref={formas} style={{ position: 'absolute', inset: 0 }} aria-hidden="true"><div className="forma grade" /><div className="forma esfera" /><div className="forma losango" /></div>
        <div className="wrap lp-abertura">
          <div className="lp-abertura-texto">
            <span className="lp-kicker"><span className="ponto" />Seu mandato começa aqui</span>
            <h1 className="lp-titulo">O Brasil nas<br /><span className="am">suas mãos.</span></h1>
            <p className="lp-intro">Governe, negocie e deixe sua marca. Cada decisão muda a economia, o Congresso e a relação com milhões de brasileiros.</p>
            <div className="ctas"><a className="lp-btn am" href={cta.href}>{cta.t}{SETA}</a><a className="lp-btn lin" href="#como">Conhecer o jogo</a></div>
            <div className="lp-selos"><span>48 meses de mandato</span><span>Gratuito</span><span>Seu progresso salvo</span></div>
            <div className="lp-chamada"><div className="lp-avatar-grupo">{['lula', 'tarcisio', 'haddad'].map((id) => <img key={id} src={`/rostos/${id}.webp`} alt="" width="38" height="38" />)}</div><p>Política brasileira, personagens reais.<br /><b>O futuro é a sua simulação.</b></p></div>
          </div>
          <div className="lp-previa-mandato">
            <div className="lp-janela-cab"><span><i /> NEXPÚBLICA</span><small>Exemplo de partida</small></div>
            <div className="lp-previa-capa"><img src="/arte/gabinete.webp" alt="Ilustração do gabinete presidencial, criada no OpenArt" width="800" height="450" fetchPriority="high" /><span>Seu lugar no Planalto.</span></div>
            <div className="lp-previa-corpo"><div className="between"><div><small>JANEIRO · 2027</small><h3>Bom dia, presidente.</h3></div><span className="lp-status">Mandato iniciado</span></div>
              <div className="lp-previa-kpis"><div><span>Aprovação</span><b>{f(base.op.aprov)}<small>%</small></b></div><div><span>Inflação</span><b>{f(base.econ.ipca)}<small>%</small></b></div><div><span>Congresso</span><b>594<small>parlamentares</small></b></div></div>
              <div className="lp-previa-acao"><span className="lp-previa-num">01</span><div><b>Uma decisão pode mudar tudo.</b><p>Defina sua prioridade e compare os efeitos.</p></div>{SETA}</div>
            </div>
          </div>
        </div>
      </header>

      <section className="lp-amostra" aria-label="Demonstração de votação"><div className="wrap"><div><span className="lp-kicker">A política acontece</span><h2>Você propõe.<br />O Congresso decide.</h2><p>Conte os votos, construa alianças e acompanhe cada etapa da sua proposta.</p><a className="lp-link" href="#congresso">Conhecer o Congresso {SETA}</a></div><Plenario /></div></section>

      <div className="lp-letreiro" aria-label="Manchetes de exemplo do jornal do jogo"><div className="trilho">{letreiro.map(([t, d], i) => <span key={i}>{t} <small>{d}</small></span>)}</div></div>

      <section className="lp-verde"><div className="wrap">
        <Frase texto="Você assina. Quinhentos e treze deputados decidem. O país inteiro reage." destaque={['decidem.', 'reage.']} />
        <div className="lp-numeros" style={{ paddingBottom: 90 }}>
          <div data-rv=""><Contador valor={594} /><span>parlamentares com nome, partido, estado e voto próprio</span></div>
          <div data-rv="2"><Contador valor={MEDIDAS.length} /><span>medidas, de decreto a emenda constitucional</span></div>
          <div data-rv="3"><Contador valor={EVENTOS.length} /><span>crises, várias nascidas das suas próprias escolhas</span></div>
          <div data-rv="4"><Contador valor={48} /><span>meses de mandato, com a eleição de 2030 no meio do caminho</span></div>
        </div>
      </div></section>

      <section className="lp-claro lp-cap" id="como"><div className="wrap">
        <div className="lp-cap-cab"><div data-rv=""><span className="lp-num-cap">01 / Como se joga</span><h2>Um mês no Planalto cabe em <span className="am">quatro movimentos.</span></h2></div><p data-rv="2">Nada de lista de botões mágicos. Distribua a agenda entre despachos, negociações e estados. Resolva os imprevistos e acompanhe a conta que chega.</p></div>
        <div className="lp-passos">
          {[['Despacho', 'Escolha o que assinar: decreto, medida provisória, projeto de lei, lei complementar ou PEC. Antes, veja o custo e o efeito projetado em 12 meses.'],
            ['Articulação', 'Conte os votos, libere emendas, negocie a pauta ou peça urgência constitucional. Aprovado, o texto volta para você sancionar ou vetar.'],
            ['Crise', 'Greve, enchente, escândalo, dólar disparando. Cada resposta mexe na economia, no Congresso e na rua.'],
            ['Fechamento', 'O Copom decide os juros, a imprensa repercute, os grupos sociais reagem. Você vê o que mudou e por quê.']].map(([t, d], i) => (
            <div className="lp-passo" key={t} data-rv={String(i + 1)}><span className="n">{String(i + 1).padStart(2, '0')}</span><h3>{t}</h3><p>{d}</p></div>
          ))}
        </div>
      </div></section>

      <section className="lp-cap" id="economia"><div className="wrap">
        <div className="lp-cap-cab"><div data-rv=""><span className="lp-num-cap">02 / Economia</span><h2>Mexa nos juros. <span className="am">Veja o país responder.</span></h2></div><p data-rv="2">Este é o motor do jogo funcionando aqui, sem atalhos: gastar acelera o PIB e pesa na dívida, juro na marra vira inflação e dólar caro. Arraste e compare com o cenário base.</p></div>
        <Simulador base={base} />
      </div></section>

      <section className="lp-azul"><div className="wrap">
        <Frase texto="Toda decisão tem um preço. Algumas só cobram depois." destaque={['preço.', 'depois.']} assinatura="Regra número um do Palácio" />
      </div></section>

      <section className="lp-verde lp-cap" id="congresso"><div className="wrap">
        <div className="lp-cap-cab"><div data-rv=""><span className="lp-num-cap">03 / Congresso</span><h2>O presidente propõe. <span className="am">O Congresso dispõe.</span></h2></div><p data-rv="2">Cada deputado decide pela relação do partido com você, pela distância ideológica da proposta e pela sua popularidade. As regras de votação são as da Constituição.</p></div>
        <div className="lp-demo" style={{ alignItems: 'center' }}>
          <div data-rv=""><Hemiciclo cores={(i) => ASSENTOS[i].cor} rotulo="513" sub="deputados federais" corTexto="#FFFFFF" />
            <div className="legend" style={{ color: 'rgba(255,255,255,.7)' }}>{[...PARTIDOS].sort((a, b) => a.ideo - b.ideo).map((p) => <span key={p.id}><i style={{ background: p.cor }} />{p.id} {p.cad}</span>)}</div></div>
          <div className="lp-quoruns" data-rv="2">
            {[['Projeto de lei', 'maioria simples', 'Câmara, Senado e a sua sanção ou veto em 15 dias úteis'], ['Lei complementar', '257 · 41', 'Maioria absoluta nas duas Casas'], ['Emenda constitucional', '308 · 49', 'Dois turnos em cada Casa; promulgada sem sanção'], ['Medida provisória', '120 dias', 'Vale na hora; depois de 45 dias, tranca a pauta'], ['Derrubar um veto', '257 · 41', 'Sessão conjunta, votos contados em cada Casa'], ['Impeachment', '342 · 54', 'Dois terços na Câmara para abrir, no Senado para condenar']].map(([t, v, d]) => (
              <div className="lp-quorum" key={t}><b>{t}<small>{d}</small></b><span>{v}</span></div>
            ))}
          </div>
        </div>
        <div className="lp-memoria">
          {[['Mágoa', 'Tirou um ministério de um partido? Ele vota contra você por meses.'], ['Fatura', 'Emenda liberada vira dívida política. O partido volta para cobrar.'], ['Gaveta', 'Presidente da Câmara insatisfeito não põe seu projeto em votação.'], ['Lua de mel', 'Reforma difícil passa no primeiro ano. Depois, custa caro.']].map(([t, d], i) => (
            <div key={t} data-rv={String(i + 1)}><h4>{t}</h4><p>{d}</p></div>
          ))}
        </div>
      </div></section>

      <section className="lp-azul lp-cap" id="poderes"><div className="wrap">
        <div className="lp-cap-cab"><div data-rv=""><span className="lp-num-cap">04 / Freios e contrapesos</span><h2>Aprovar a lei <span className="am">é só o começo.</span></h2></div><p data-rv="2">Depois do Congresso vem a sua caneta: sancionar, vetar o que os parlamentares enfiaram no texto e torcer para o veto não cair. E ainda há quem possa desfazer tudo.</p></div>
        <div className="lp-memoria">
          {[['Supremo', 'Onze ministros. Partidos, OAB e governadores levam suas medidas ao STF; uma liminar suspende tudo, e o plenário decide se mantém.'], ['TCU', 'Todo junho, o tribunal dá parecer sobre as suas contas. Pela rejeição, vira munição para o impeachment.'], ['PGR', 'Você escolhe o procurador-geral. Independente, a imprensa aplaude, e ele pode investigar o seu governo.'], ['Senado', 'Aprova seus indicados ao Supremo e à PGR em voto secreto, preside o Congresso e julga o impeachment.']].map(([t, d], i) => (
            <div key={t} data-rv={String(i + 1)}><h4>{t}</h4><p>{d}</p></div>
          ))}
        </div>
      </div></section>

      <section className="lp-claro"><div className="wrap">
        <Frase texto="Em Brasília, ninguém esquece. Nem o eleitor." destaque={['ninguém', 'esquece.', 'eleitor.']} />
      </div></section>

      <section className="lp-claro lp-cap" id="opiniao" style={{ paddingTop: 0 }}><div className="wrap">
        <div className="lp-cap-cab"><div data-rv=""><span className="lp-num-cap">05 / Opinião pública</span><h2>Oito Brasis. <span className="am">Nenhum unânime.</span></h2></div><p data-rv="2">Escolha uma medida e veja cada grupo reagir. Agradar o mesmo grupo de novo rende menos, e a raiva dura mais que a gratidão.</p></div>
        <Opiniao base={base} />
      </div></section>

      <section className="lp-cap" id="crises"><div className="wrap">
        <div className="lp-cap-cab"><div data-rv=""><span className="lp-num-cap">06 / Crises</span><h2>O Brasil não espera <span className="am">você estar pronto.</span></h2></div><p data-rv="2">Algumas crises chegam do nada. Outras nascem das suas escolhas: dívida demais traz rebaixamento, economia parada derruba a arrecadação, emenda não paga vira cobrança.</p></div>
        <Crises />
      </div></section>

      <section className="lp-verde lp-cap" id="personagens"><div className="wrap">
        <div className="lp-cap-cab"><div data-rv=""><span className="lp-num-cap">07 / Personagens</span><h2>Cada um com rosto, partido <span className="am">e memória.</span></h2></div><p data-rv="2">Uma seleção de 20 políticos conhecidos do país aparecem em caricatura 3D, e o anel em volta do rosto muda com a relação. Arraste a barra. O que eles fazem e dizem no jogo é simulação.</p></div>
        <Personagens />
      </div></section>

      <section className="lp-claro lp-cap" id="eleicoes"><div className="wrap">
        <div className="lp-cap-cab"><div data-rv=""><span className="lp-num-cap">08 / O relógio</span><h2>O tempo também <span className="am">é adversário.</span></h2></div><p data-rv="2">O que passa fácil em 2027 vira impossível em 2030. Planejar a ordem das reformas é metade do jogo.</p></div>
        <Tempo />
      </div></section>

      <section className="lp-azul lp-cap" id="dados"><div className="wrap">
        <div className="lp-cap-cab"><div data-rv=""><span className="lp-num-cap">09 / Ponto de partida</span><h2>Começa no Brasil real. <span className="am">O resto é com você.</span></h2></div><p data-rv="2">O mandato abre com os números mais recentes do IBGE e do Banco Central. Daí em diante, tudo é simulação, e o jogo sempre diz o que é dado oficial e o que é projeção do motor.</p></div>
        <div className="tblwrap" data-rv=""><table className="lp-dados tabela-movel tabela-fontes"><tbody>{DADOS_REAIS.filter((d) => destaque.includes(d.id)).map((d) => (
          <tr key={d.id}><td data-coluna="Indicador">{d.rotulo}</td><td data-coluna="Valor" className="v">{fmt(d.valor, d.unidade)}{d.unidade.includes('PIB') ? ' do PIB' : ''}</td><td data-coluna="Fonte e referência" className="f">{d.fonte} · {d.referencia}</td></tr>
        ))}</tbody></table></div>
      </div></section>

      <section className="lp-claro lp-cap" id="campos"><div className="wrap">
        <div className="lp-cap-cab"><div data-rv=""><span className="lp-num-cap">10 / Seu lado</span><h2>Três jeitos de <span className="am">subir a rampa.</span></h2></div><p data-rv="2">Todos começam em {ELEICAO_2026.posse}, com o Congresso eleito em 2026: PL com {P.PL.cad} deputados e {P.PL.sen} senadores, a federação do PT com {P.PT.cad}, União e PP com {P['União-PP'].cad}.</p></div>
        <div className="lp-campos lp-modos">
          {[
            { t: CENARIOS.eleito.titulo, k: CENARIOS.eleito.sub, d: `${CENARIOS.eleito.chapa}, ${CENARIOS.eleito.turno2.toLocaleString('pt-BR')}% no 2º turno. Segundo mandato seguido: em 2030, você elege um sucessor.`, ps: CENARIOS.eleito.coligacao },
            { t: CENARIOS.derrotado.titulo, k: CENARIOS.derrotado.sub, d: `${CENARIOS.derrotado.chapa}, ${CENARIOS.derrotado.turno2.toLocaleString('pt-BR')}% no 2º turno. Você governa como se o resultado fosse o inverso.`, ps: [...CENARIOS.derrotado.coligacao, ...CENARIOS.derrotado.apoio] },
            { t: 'Do zero', k: 'Personagem próprio', d: 'Escolha nome, partido, vice e até quatro partidos para a coligação. A bancada de cada um é a real.', ps: [] as string[] },
          ].map((c, i) => (
            <div className="lp-campo2" key={c.t} data-rv={String(i + 1)}><span className="num" style={{ fontSize: 12, color: 'var(--v)' }}>{c.k.toUpperCase()}</span><b>{c.t}</b><p>{c.d}</p>
              {c.ps.length > 0 && <span className="num" style={{ fontSize: 12.5, color: 'var(--tx2)' }}>{c.ps.join(' · ')} · {c.ps.reduce((a, id) => a + P[id].cad, 0)} deputados</span>}
            </div>
          ))}
        </div>
        <p data-rv="" style={{ marginTop: 18, fontSize: 13.5, color: 'var(--tx2)' }}>O jogo começa com a chapa real eleita em 2026 e traz políticos reais em caricatura. Tudo o que acontece durante o mandato, inclusive as falas atribuídas a eles, é simulação.</p>
      </div></section>

      <section className="lp-cap" id="conta"><div className="wrap">
        <div className="lp-conta">
          <div>
            <div className="lp-cap-cab" style={{ gridTemplateColumns: '1fr', marginBottom: 32 }}><div data-rv=""><span className="lp-num-cap">11 / Sua conta</span><h2>Seu mandato não <span className="am">se perde.</span></h2></div></div>
            <div className="lp-lista" data-rv="2">
              {['Entre com Google ou com e-mail e senha', 'Salvamento automático a cada decisão', 'Até seis mandatos em andamento', 'Histórico de decisões, notas e conquistas', 'Recuperação de senha e saída em todos os aparelhos'].map((t, i) => <div key={t}><span>{String(i + 1).padStart(2, '0')}</span>{t}</div>)}
            </div>
          </div>
          <div className="lp-cartao" data-rv="3">
            <span className="logo" style={{ fontSize: 15, color: 'var(--tx)' }}><Simbolo cor="#0B1A12" faixa="#E2AC2E" />NEXPÚBLICA</span>
            <b style={{ fontFamily: 'var(--display)', fontSize: 26, letterSpacing: '-.02em' }}>Tome posse</b>
            <a className="btn-google" href={links.cadastro}><GoogleG />Continuar com Google</a>
            <div className="ou" style={{ color: 'var(--tx2)' }}>ou</div>
            <a className="lp-btn esc" style={{ justifyContent: 'center' }} href={links.cadastro}>Criar conta com e-mail</a>
            <p style={{ fontSize: 13.5, textAlign: 'center', color: 'var(--tx2)' }}>Já tem conta? <a href={links.entrar} style={{ textDecoration: 'underline' }}>Entrar</a></p>
          </div>
        </div>
      </div></section>

      <section className="lp-claro lp-cap" id="perguntas"><div className="wrap">
        <div className="lp-faq">
          <div className="lp-cap-cab" style={{ gridTemplateColumns: '1fr', alignSelf: 'start' }}><div data-rv=""><span className="lp-num-cap">12 / Perguntas</span><h2>Antes de subir <span className="am">a rampa.</span></h2></div></div>
          <div data-rv="2">
            {[['Quanto custa?', 'Nada. Basta criar a conta.'],
              ['Quanto tempo dura um mandato?', 'São 48 meses, da posse em 5 de janeiro de 2027 até dezembro de 2030. A eleição é em outubro, com 1º e 2º turno; depois dela, ainda há dois meses de transição. Cada mês leva de um a três minutos.'],
              ['Os números são reais?', 'O ponto de partida, sim, com fonte e data de divulgação. A partir de janeiro de 2027, o motor do jogo produz os valores, e eles aparecem marcados como simulados.'],
              ['O que é real e o que é ficção?', 'São reais os partidos e as bancadas eleitas em 2026, o resultado da eleição, as instituições, as regras e os dados econômicos. Uma seleção de 20 políticos conhecidos aparecem com nome e caricatura; os demais parlamentares também têm nomes reais, com retratos genéricos. Tudo o que acontece durante o mandato, e o que os políticos dizem no jogo, é simulação.'],
              ['Dá para ganhar sempre?', 'Não. Um jogador automático que assina tudo sem estratégia perde a maioria das eleições. Para ser reeleito, é preciso equilibrar economia, Congresso e promessas.'],
              ['Funciona no celular?', 'Sim. O jogo foi desenhado primeiro para o celular, com tema claro ou escuro.'],
              ['O que vem por aí?', 'Mapa dos 27 estados com eleição regional, adversários com nome em 2030, assessores com inteligência artificial e medidas escritas com as suas palavras.']].map(([q, r]) => (
              <details key={q}><summary>{q}</summary><p>{r}</p></details>
            ))}
          </div>
        </div>
      </div></section>

      <section className="lp-fim"><div className="losango" aria-hidden="true" /><div className="wrap">
        <h2 data-rv="">Brasília está esperando <span className="am">o seu nome.</span></h2>
        <div className="ctas" data-rv="2"><a className="lp-btn am" href={cta.href}>{logado ? 'Voltar ao gabinete' : 'Criar conta e tomar posse'}{SETA}</a>{!logado && <a className="lp-btn lin" href={links.entrar}>Já tenho conta</a>}</div>
      </div></section>

      <footer className="lp-rodape">
        <div className="wrap">
          <div><span className="logo" style={{ color: '#fff' }}><Simbolo cor="#FFFFFF" faixa="#FFD514" />NEXPÚBLICA</span><p style={{ marginTop: 12, maxWidth: '36ch', lineHeight: 1.6 }}>Simulador da Presidência do Brasil. Sátira e simulação construídas sobre dados reais.</p></div>
          <div><h4>O jogo</h4><a href="#como">Como se joga</a><a href="#economia">Economia</a><a href="#congresso">Congresso</a><a href="#crises">Crises</a></div>
          <div><h4>Mais</h4><a href="#personagens">Personagens</a><a href="#eleicoes">Calendário</a><a href="#campos">Campos políticos</a><a href="#dados">Dados oficiais</a></div>
          <div><h4>Conta</h4><a href={links.entrar}>Entrar</a><a href={links.cadastro}>Criar conta</a><a href="#perguntas">Perguntas</a></div>
        </div>
        <div className="wrap base"><span>NEXPÚBLICA · uma produção Nexium Prime · 2026</span><span>Partidos, bancadas e políticos são reais; os acontecimentos e as falas do jogo são simulação.</span></div>
      </footer>
    </div>
  );
}

export { GoogleG } from '@/components/ui/basicos';
