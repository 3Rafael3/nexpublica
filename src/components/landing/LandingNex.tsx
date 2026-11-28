'use client';
/**
 * Landing page da NEXPÚBLICA. Descreve só o que o jogo já faz; o que ainda está em construção aparece
 * marcado em "O que vem aí". A votação da abertura é uma demonstração visual, não uma partida.
 */
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Hemiciclo } from '@/components/ui/basicos';
import { menosMovimento } from '@/components/ui/anima';
import { PARTIDOS } from '@/engine/dados';
import type { LinksLanding } from './Landing';

const Plenario3D = dynamic(() => import('@/components/ui/Plenario3D'), { ssr: false, loading: () => <div className="plenario-3d-cena plenario-3d-carregando" aria-hidden="true" /> });

const SETA = <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

/* ---------- votação de demonstração ---------- */
const BANCADAS = (() => { const a: (typeof PARTIDOS)[number][] = []; [...PARTIDOS].sort((x, y) => x.ideo - y.ideo).forEach((p) => { for (let i = 0; i < p.cad; i++) a.push(p); }); return a.slice(0, 513); })();
const PAUTAS = [
  { t: 'PEC · Reforma administrativa', need: 308, rito: 'Três quintos, dois turnos' },
  { t: 'PL · Correção da tabela do IR', need: 0, rito: 'Maioria dos presentes' },
  { t: 'PLP · Novo limite de despesas', need: 257, rito: 'Maioria absoluta' },
  { t: 'MP · Imposto zero para alimentos', need: 0, rito: 'Maioria dos presentes' },
];
const COR = { s: '#39F5A0', n: '#FF4D6D', a: '#FFD166' } as const;
/** Cor da bancada bem apagada: mostra os blocos partidários antes de cada voto. */
const apagada = (hex: string) => { const v = parseInt(hex.slice(1), 16); const k = 0.22; return `rgb(${Math.round(((v >> 16) & 255) * k)},${Math.round(((v >> 8) & 255) * k)},${Math.round((v & 255) * k)})`; };

function temWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

function VotacaoDemo() {
  const [k, setK] = useState(0);
  const [idx, setIdx] = useState(0);
  const [modo3d, setModo3d] = useState<boolean | null>(null);
  const [movimento, setMovimento] = useState(true);
  const votos = useRef<('s' | 'n' | 'a')[]>([]);
  const ordem = useRef<number[]>([]);
  const pauta = PAUTAS[k % PAUTAS.length];
  useEffect(() => { setModo3d(temWebGL()); setMovimento(!menosMovimento()); }, []);
  useEffect(() => {
    // Demonstração visual: sorteio simples no navegador, fora do motor do jogo.
    const lado = Math.random() * 2 - 1;
    votos.current = BANCADAS.map((p) => { if (Math.random() < 0.03) return 'a'; const q = 1 / (1 + Math.exp(-(1.2 - Math.abs(p.ideo - lado) * 0.9 + p.fis * 0.6 + (Math.random() - 0.5)))); return Math.random() < q ? 's' : 'n'; });
    ordem.current = votos.current.map((_, i) => i).sort(() => Math.random() - 0.5);
    setIdx(0);
  }, [k]);
  useEffect(() => {
    if (menosMovimento()) { setIdx(513); return; }
    let raf = 0, espera = 0;
    const passo = () => { setIdx((i) => { if (i < 513) return Math.min(513, i + 3); if (++espera > 200) setK((x) => x + 1); return i; }); raf = requestAnimationFrame(passo); };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [k]);
  const vistos = useMemo(() => new Set(ordem.current.slice(0, idx)), [idx]);
  const c = { s: 0, n: 0, a: 0 };
  vistos.forEach((i) => c[votos.current[i]]++);
  const fim = idx >= 513;
  const aprovada = pauta.need ? c.s >= pauta.need : c.s > c.n;
  const cores = useMemo(() => { const v = new Set(vistos); return (i: number) => (v.has(i) ? COR[votos.current[i]] : apagada(BANCADAS[i].cor)); }, [vistos]);
  return (
    <div className="nx-demo" aria-label="Demonstração de uma votação na Câmara">
      <div className="nx-demo-cab">
        <span className="nx-ao-vivo"><i aria-hidden="true" />{fim ? 'Resultado' : 'Em votação'} · Câmara</span>
        <b>{pauta.t}</b>
        <small>{pauta.rito}{pauta.need ? ` · precisa de ${pauta.need}` : ''}</small>
      </div>
      {modo3d ? <div className="nx-demo-cena"><Plenario3D n={513} cores={cores} versao={idx} movimento={movimento} /></div>
        : modo3d === false ? <Hemiciclo cores={cores} rotulo={fim ? (aprovada ? 'APROVADA' : 'REJEITADA') : String(513 - idx)} sub={fim ? '' : 'faltam votar'} corTexto="#E9FBFF" versao={idx} />
        : <div className="plenario-3d-cena plenario-3d-carregando" aria-hidden="true" />}
      <div className="nx-placar" aria-live="off">
        <div><b style={{ color: COR.s }}>{c.s}</b><span>Sim</span></div>
        <div><b style={{ color: COR.n }}>{c.n}</b><span>Não</span></div>
        <div><b style={{ color: COR.a }}>{c.a}</b><span>Abst.</span></div>
        <div className={fim ? (aprovada ? 'ok' : 'no') : ''}><b>{fim ? (aprovada ? 'Aprovada' : 'Rejeitada') : 513 - idx}</b><span>{fim ? 'Resultado' : 'Faltam'}</span></div>
      </div>
      <p className="nx-demo-nota">Demonstração visual. No jogo, cada voto vem do motor de simulação.</p>
    </div>
  );
}

/* ---------- conteúdo ---------- */
const NUMEROS: [string, string][] = [['513', 'deputados com nome, partido e UF'], ['81', 'senadores'], ['27', 'estados com governador'], ['48', 'meses de mandato']];

const PASSOS: [string, string, string][] = [
  ['Escreva', 'Descreva a medida com as suas palavras ou escolha no catálogo.', 'O gabinete com IA devolve pareceres dos 12 ministérios e da AGU e até quatro minutas.'],
  ['O motor confere', 'Decreto, MP, projeto de lei, lei complementar ou PEC.', 'Custo, tributo, anterioridade, ano eleitoral e risco no STF são calculados pelas regras, não inventados.'],
  ['O Congresso vota', 'Câmara e Senado votam parlamentar por parlamentar.', 'Emendas, ministérios e ressentimentos mudam votos. O presidente da Câmara pode engavetar.'],
  ['O país responde', 'Economia, grupos sociais, estados e imprensa reagem.', 'Os efeitos chegam com atraso, e a raiva do eleitor dura mais que a gratidão.'],
];

const RITOS: [string, string, string][] = [
  ['Decreto', 'Vale na hora', 'Não cria despesa nem tributo. O Congresso pode sustar.'],
  ['Medida provisória', '60 + 60 dias', 'Tranca a pauta depois de 45 dias e caduca se não for votada.'],
  ['Projeto de lei', 'Maioria simples', 'Câmara inicia, Senado revisa, você sanciona ou veta.'],
  ['Lei complementar', '257 deputados · 41 senadores', 'Exigida para criar imposto novo.'],
  ['PEC', '308 deputados · 49 senadores', 'Três quintos, dois turnos em cada Casa, sem sanção.'],
  ['Veto', 'Derrubada: 257 + 41', 'Sessão conjunta em 30 dias; veto parado atrasa o Orçamento.'],
];

const ECONOMIA: [string, string][] = [
  ['Copom e regra de Taylor', 'Oito reuniões por ano, inflação com expectativas e câmbio reagindo aos juros.'],
  ['Arcabouço fiscal (LC 200/2023)', 'Limite de despesa por ano, bloqueios bimestrais e risco-país quando a regra estoura.'],
  ['Reforma tributária (EC 132/2023)', 'CBS em 2027, transição do ICMS e do ISS para o IBS de 2029 a 2032, cada etapa uma decisão.'],
  ['Contas públicas completas', 'Sete rubricas de receita, oito de despesa, dívida bruta e líquida, juros e reservas.'],
  ['Prévia antes de assinar', 'O jogo projeta o efeito em 6 e 12 meses sobre IPCA, PIB, primário e dívida.'],
  ['Dados oficiais de partida', 'O ponto de partida tem fonte e data; depois de janeiro de 2027, tudo é simulação marcada.'],
];

const PAIS: [string, string][] = [
  ['Opinião por grupo', 'Aprovação separada por grupo social, decomposta por fator e com margem de erro.'],
  ['27 governadores', 'Eleitos em 2026 (fonte TSE), com humor próprio, acordos técnicos e prazos.'],
  ['Eleição de 2030 por UF', 'O mapa parte do 2º turno de 2026 em cada estado e soma a força do seu governo.'],
  ['Poderes que controlam', 'STF com onze ministros, PGR, TCU e AGU: ADI, liminares, parecer das contas e denúncia.'],
];

const CRISES: [string, string][] = [['ev-enchente', 'Enchentes'], ['ev-caminhoneiros', 'Greve dos caminhoneiros'], ['ev-apagao', 'Apagão'], ['ev-mercado', 'Pânico no mercado']];

const ROADMAP: [string, string, boolean][] = [
  ['Plenário 3D', 'A contagem de votos acontece num anfiteatro 3D, com cada cadeira acendendo.', true],
  ['Mapa holográfico do Brasil', 'Os 27 estados em relevo: aprovação, crise e economia em altura e cor.', false],
  ['NEX, o assessor', 'Um gato holográfico no gabinete que lê a sua medida e avisa quem vai reclamar.', false],
  ['Ranking e conquistas', 'Nota de cada mandato conferida no servidor e coleção de feitos raros.', false],
  ['Multiplayer', 'Governo, Câmara e oposição disputados por jogadores de verdade.', false],
];

const FAQ: [string, string][] = [
  ['Quanto custa?', 'Nada por enquanto. Basta criar a conta.'],
  ['Quanto dura um mandato?', 'São 48 meses, da posse em 5 de janeiro de 2027 até dezembro de 2030, com eleição em outubro. Cada mês leva de um a três minutos.'],
  ['O que é real e o que é ficção?', 'São reais os partidos, as bancadas eleitas em 2026, as instituições, as regras e os dados econômicos do ponto de partida. Tudo o que acontece durante o mandato, e o que os políticos dizem no jogo, é simulação.'],
  ['Dá para ganhar sempre?', 'Não. Assinar tudo sem estratégia costuma perder a eleição. É preciso equilibrar economia, Congresso e promessas.'],
  ['Funciona no celular?', 'Sim. O jogo foi desenhado primeiro para o celular. Sem suporte a 3D, o plenário aparece em 2D.'],
  ['Meu progresso fica salvo?', 'Sim. Salvamento automático a cada decisão, até seis mandatos em andamento por conta.'],
];

function useRevelar(raiz: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const el = raiz.current;
    if (!el || menosMovimento() || !('IntersectionObserver' in window)) return;
    el.classList.add('nx-anima');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    el.querySelectorAll('[data-rv]').forEach((a) => io.observe(a));
    return () => io.disconnect();
  }, [raiz]);
}

function Marca() {
  return <span className="nx-marca"><span className="nx-marca-nex">NEX</span>PÚBLICA</span>;
}

function Cabeca({ n, kicker, titulo, texto }: { n: string; kicker: string; titulo: React.ReactNode; texto?: string }) {
  return <header className="nx-cab" data-rv=""><span className="nx-kicker"><b>{n}</b> {kicker}</span><h2>{titulo}</h2>{texto && <p>{texto}</p>}</header>;
}

export default function LandingNex({ logado, links }: { logado: boolean; links: LinksLanding }) {
  const raiz = useRef<HTMLDivElement>(null);
  useRevelar(raiz);
  const [solida, setSolida] = useState(false);
  useEffect(() => { const on = () => setSolida(scrollY > 24); on(); addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on); }, []);
  const cta = logado ? { href: links.jogo, t: 'Ir para o gabinete' } : { href: links.cadastro, t: 'Começar meu mandato' };
  return (
    <div className="nx" ref={raiz}>
      <a className="nx-pular" href="#conteudo">Pular para o conteúdo</a>
      <nav className={`nx-nav${solida ? ' solida' : ''}`} aria-label="Principal">
        <div className="nx-wrap">
          <a href="#topo" aria-label="NEXPÚBLICA, início"><Marca /></a>
          <div className="nx-nav-links"><a href="#como">Como funciona</a><a href="#congresso">Congresso</a><a href="#economia">Economia</a><a href="#vem-ai">O que vem aí</a><a href="#perguntas">Perguntas</a></div>
          <div className="nx-nav-acoes">{!logado && <a className="nx-link" href={links.entrar}>Entrar</a>}<a className="nx-btn nx-btn-p nx-btn-sm" href={cta.href}>{logado ? 'Gabinete' : 'Jogar grátis'}</a></div>
        </div>
      </nav>

      <header className="nx-hero" id="topo">
        <div className="nx-grade" aria-hidden="true" />
        <div className="nx-wrap nx-hero-in">
          <div className="nx-hero-txt">
            <span className="nx-selo">Simulador da Presidência do Brasil · 2027–2030</span>
            <h1>Governe o Brasil.<br /><em>Sobreviva ao Congresso.</em></h1>
            <p>Você escreve a medida. O motor calcula o custo e o rito, 513 deputados votam um a um, e a economia, os estados e a imprensa respondem. Quarenta e oito meses para chegar inteiro a 2030.</p>
            <div className="nx-ctas"><a className="nx-btn nx-btn-p" href={cta.href}>{cta.t}{SETA}</a><a className="nx-btn nx-btn-g" href="#como">Ver como funciona</a></div>
            <small className="nx-hero-nota">Grátis · no navegador e no celular · progresso salvo na nuvem</small>
          </div>
          <VotacaoDemo />
        </div>
        <div className="nx-wrap" id="conteudo"><ul className="nx-numeros">{NUMEROS.map(([n, t]) => <li key={t}><b>{n}</b><span>{t}</span></li>)}</ul></div>
      </header>

      <main>
        <section className="nx-sec" id="como"><div className="nx-wrap">
          <Cabeca n="01" kicker="Como funciona" titulo={<>Cada mês, uma rodada.<br /><em>Cada decisão, uma conta.</em></>} texto="O mandato anda mês a mês. Você decide, negocia e encerra o mês; o país inteiro reage ao que você fez e ao que deixou de fazer." />
          <ol className="nx-passos">{PASSOS.map(([t, a, b], i) => <li key={t} data-rv="" style={{ ['--i' as string]: i }}><span className="nx-passo-n">{String(i + 1).padStart(2, '0')}</span><h3>{t}</h3><p>{a}</p><p className="nx-dim">{b}</p></li>)}</ol>
        </div></section>

        <section className="nx-sec nx-sec-alt" id="congresso"><div className="nx-wrap">
          <Cabeca n="02" kicker="Congresso" titulo={<>Maioria não se ganha.<br /><em>Se constrói, voto a voto.</em></>} texto="Bancadas reais eleitas em 2026, ritos da Constituição e um Congresso com memória: partido que perde ministério fica ressentido por meses, e emenda prometida vira fatura." />
          <div className="nx-ritos">{RITOS.map(([t, q, d]) => <article key={t} className="nx-card" data-rv=""><h3>{t}</h3><b className="nx-quorum">{q}</b><p>{d}</p></article>)}</div>
        </div></section>

        <section className="nx-sec" id="economia"><div className="nx-wrap">
          <Cabeca n="03" kicker="Economia" titulo={<>Gastar hoje é fácil.<br /><em>A conta chega com juros.</em></>} texto="Um modelo macroeconômico mensal com PIB potencial, inflação, Copom, câmbio, dívida e emprego. Cada mês mostra por que a inflação e a atividade mudaram." />
          <div className="nx-grade-cards">{ECONOMIA.map(([t, d]) => <article key={t} className="nx-card" data-rv=""><h3>{t}</h3><p>{d}</p></article>)}</div>
        </div></section>

        <section className="nx-sec nx-sec-alt" id="pais"><div className="nx-wrap nx-duas">
          <div>
            <Cabeca n="04" kicker="O país e os poderes" titulo={<>O Brasil não é um número.<br /><em>São 27.</em></>} />
            <div className="nx-lista">{PAIS.map(([t, d]) => <div key={t} data-rv=""><h3>{t}</h3><p>{d}</p></div>)}</div>
          </div>
          <div className="nx-crises" data-rv="">
            <span className="nx-kicker">Crises que chegam sem avisar</span>
            <div className="nx-crises-grade">{CRISES.map(([img, t]) => <figure key={img}><img src={`/arte/${img}.webp`} alt="" loading="lazy" /><figcaption>{t}</figcaption></figure>)}</div>
          </div>
        </div></section>

        <section className="nx-sec" id="gabinete"><div className="nx-wrap nx-gabinete">
          <Cabeca n="05" kicker="Gabinete com IA" titulo={<>O catálogo é só o começo.<br /><em>A caneta é sua.</em></>} texto="Escreva a proposta livremente. Os ministérios e a AGU dão pareceres, apontam riscos e preparam minutas. A IA orienta; quem aplica as consequências é o motor, com as regras do jogo." />
          <figure className="nx-despacho" data-rv="">
            <figcaption>Despacho do Presidente · exemplo</figcaption>
            <blockquote>Investir R$ 20 bilhões por ano em educação e saneamento, cortando custeio e sem aumentar o Imposto de Renda.</blockquote>
            <dl><div><dt>Vira</dt><dd>Projeto de lei</dd></div><div><dt>Pareceres</dt><dd>12 ministérios + AGU</dd></div><div><dt>Efeito</dt><dd>Só depois do rito</dd></div></dl>
          </figure>
        </div></section>

        <section className="nx-sec nx-sec-alt" id="vem-ai"><div className="nx-wrap">
          <Cabeca n="06" kicker="O que vem aí" titulo={<>A NEXPÚBLICA está<br /><em>em construção, ao vivo.</em></>} texto="O motor completo já está pronto. Agora o jogo ganha o visual que merece, uma etapa por vez." />
          <ol className="nx-roadmap">{ROADMAP.map(([t, d, pronto]) => <li key={t} className={pronto ? 'pronto' : ''} data-rv=""><span className="nx-status">{pronto ? 'Disponível' : 'Em desenvolvimento'}</span><h3>{t}</h3><p>{d}</p></li>)}</ol>
        </div></section>

        <section className="nx-sec" id="perguntas"><div className="nx-wrap nx-duas">
          <Cabeca n="07" kicker="Perguntas" titulo={<>Antes de subir<br /><em>a rampa.</em></>} />
          <div className="nx-faq" data-rv="">{FAQ.map(([q, r]) => <details key={q}><summary>{q}</summary><p>{r}</p></details>)}</div>
        </div></section>

        <section className="nx-final"><div className="nx-grade" aria-hidden="true" /><div className="nx-wrap">
          <h2 data-rv="">Brasília está esperando<br /><em>o seu nome.</em></h2>
          <div className="nx-ctas" data-rv=""><a className="nx-btn nx-btn-p" href={cta.href}>{cta.t}{SETA}</a>{!logado && <a className="nx-btn nx-btn-g" href={links.entrar}>Já tenho conta</a>}</div>
        </div></section>
      </main>

      <footer className="nx-rodape"><div className="nx-wrap">
        <div className="nx-rodape-topo">
          <div><Marca /><p>Simulador da Presidência do Brasil. Sátira e simulação construídas sobre dados reais.</p></div>
          <div className="nx-producao"><img src="/marca/nexium-prime.webp" alt="" width="44" height="44" /><span>Uma produção<br /><b>Nexium Prime</b></span></div>
        </div>
        <nav className="nx-rodape-links" aria-label="Rodapé"><a href="#como">Como funciona</a><a href="#congresso">Congresso</a><a href="#economia">Economia</a><a href="#vem-ai">O que vem aí</a><a href={links.entrar}>Entrar</a><a href={links.cadastro}>Criar conta</a></nav>
        <p className="nx-legal">Partidos, bancadas e instituições são reais; os acontecimentos e as falas do jogo são simulação. © 2026 NEXPÚBLICA.</p>
      </div></footer>
    </div>
  );
}
