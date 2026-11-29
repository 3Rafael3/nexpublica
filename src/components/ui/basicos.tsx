'use client';
import { useEffect, useRef, useState } from 'react';
import {travarFundoDoDialogo} from './rolagemDialogo';

/**
 * Símbolo da NEXPÚBLICA: um N cujas torres terminam em orelhas de gato (Nexcat), cortado pela faixa presidencial.
 * `mono` desenha tudo na cor do texto, para papel e impressos. `cor` e `faixa` ficaram só por compatibilidade.
 */
export function Simbolo({ className, style, titulo, mono }: { className?: string; style?: React.CSSProperties; cor?: string; faixa?: string; titulo?: string; mono?: boolean }) {
  const ouro = mono ? 'currentColor' : 'url(#nx-ouro)', faixa = mono ? 'currentColor' : 'url(#nx-faixa)';
  return (
    <svg viewBox="0 0 64 64" className={`simbolo${className ? ` ${className}` : ''}`} style={style} role={titulo ? 'img' : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      {!mono && <defs>
        <linearGradient id="nx-ouro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F3DFAE" /><stop offset=".55" stopColor="#D6B26E" /><stop offset="1" stopColor="#9C7A3E" /></linearGradient>
        <linearGradient id="nx-faixa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor="#CFD0CD" /></linearGradient>
      </defs>}
      <path className="sb-orelha sb-esq" d="M14 52V11l11.2 12.5V52z" fill={ouro} />
      <path className="sb-orelha sb-dir" d="M50 52V11L38.8 23.5V52z" fill={ouro} />
      <path className="sb-faixa" d="M14 24.5h11.6L50 52H38.4z" fill={faixa} opacity={mono ? 0.55 : 1} />
    </svg>
  );
}

export function Logo({ href = '/', curto }: { href?: string; curto?: boolean }) {
  return (
    <a className="logo" href={href} aria-label="NEXPÚBLICA — início">
      <Simbolo />
      <span className={curto ? 'lg-t' : undefined}>Nex<span className="lg-pub">pública</span></span>
    </a>
  );
}

export function Anel({ v, cor }: { v: number; cor: string }) {
  const r = 10, c = 2 * Math.PI * r, o = c * (1 - Math.max(0, Math.min(100, v)) / 100);
  return (
    <svg viewBox="0 0 26 26" aria-hidden="true">
      <circle cx="13" cy="13" r={r} fill="none" stroke="var(--panel2)" strokeWidth="3" />
      <circle cx="13" cy="13" r={r} fill="none" stroke={cor} strokeWidth="3" strokeDasharray={c.toFixed(1)} strokeDashoffset={o.toFixed(1)} strokeLinecap="round" transform="rotate(-90 13 13)" />
    </svg>
  );
}

export function Spark({ dados }: { dados: number[] }) {
  const a = dados.slice(-24);
  if (a.length < 2) return <svg viewBox="0 0 100 30" aria-hidden="true" />;
  const mn = Math.min(...a), mx = Math.max(...a), rg = mx - mn || 1;
  const pts = a.map((v, i) => [(i / (a.length - 1)) * 100, 26 - ((v - mn) / rg) * 22]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const l = pts[pts.length - 1];
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${d} L100 30 L0 30Z`} fill="color-mix(in srgb, var(--ouro) 10%, transparent)" />
      <path d={d} fill="none" stroke="var(--ouro)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      <circle cx={l[0]} cy={l[1]} r="2.2" fill="var(--ouro)" />
    </svg>
  );
}

/** Gráfico de linha com histórico (sólido), projeção (tracejada) e faixa de referência opcional. */
export function Grafico({ hist, proj = [], faixa, unidade = '%', casas = 1, rotulo }: { hist: number[]; proj?: number[]; faixa?: [number, number]; unidade?: string; casas?: number; rotulo: string }) {
  const W = 320, H = 130, pl = 34, pr = 8, pt = 10, pb = 18;
  const todos = [...hist, ...proj, ...(faixa ?? [])];
  let mn = Math.min(...todos), mx = Math.max(...todos);
  const pad = (mx - mn) * 0.15 || 0.5; mn -= pad; mx += pad;
  const n = hist.length + proj.length;
  const x = (i: number) => pl + (i / Math.max(1, n - 1)) * (W - pl - pr);
  const y = (v: number) => pt + (1 - (v - mn) / (mx - mn)) * (H - pt - pb);
  const linha = (arr: number[], off: number) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i + off).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const ticks = mx - mn - 2 * pad < 1e-9 ? [mn, (mn + mx) / 2, mx] : [mn + pad, (mn + mx) / 2, mx - pad];
  const fmt = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: casas });
  return (
    <figure className="grafico" style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={rotulo}>
        {faixa && <rect x={pl} width={W - pl - pr} y={y(faixa[1])} height={y(faixa[0]) - y(faixa[1])} fill="color-mix(in srgb, var(--verde) 10%, transparent)" />}
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pl} x2={W - pr} y1={y(t)} y2={y(t)} stroke="var(--line)" />
            <text x={pl - 5} y={y(t) + 3.5} textAnchor="end" fontSize="9.5" fill="var(--muted)" fontFamily="var(--mono)">{fmt(t)}</text>
          </g>
        ))}
        {hist.length > 1 && <path d={linha(hist, 0)} fill="none" stroke="var(--ouro)" strokeWidth="2" />}
        {proj.length > 0 && <path d={linha([hist[hist.length - 1], ...proj], hist.length - 1)} fill="none" stroke="var(--ouro)" strokeWidth="2" strokeDasharray="4 4" opacity=".7" />}
        {hist.length > 0 && <circle cx={x(hist.length - 1)} cy={y(hist[hist.length - 1])} r="3.2" fill="var(--ouro)" />}
        <text x={pl} y={H - 4} fontSize="9.5" fill="var(--muted)" fontFamily="var(--mono)">jan/27</text>
        {proj.length > 0 && <text x={W - pr} y={H - 4} textAnchor="end" fontSize="9.5" fill="var(--muted)" fontFamily="var(--mono)">projeção {proj.length} meses</text>}
      </svg>
      <figcaption className="dim" style={{ fontSize: 11.5, marginTop: 2 }}>{rotulo}{unidade ? ` (${unidade})` : ''}</figcaption>
    </figure>
  );
}

export function TemaToggle() {
  const [tema, setTema] = useState<'light' | 'dark'>('dark');
  useEffect(() => {
    const t = document.documentElement.dataset.theme as 'light' | 'dark' | undefined;
    setTema(t === 'light' ? 'light' : 'dark');
  }, []);
  const troca = () => {
    const novo = tema === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = novo;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', novo === 'light' ? '#F1EDE3' : '#061310');
    try { localStorage.setItem('rep-tema-v2', novo); } catch {}
    setTema(novo);
  };
  return (
    <button className="xbtn" onClick={troca} aria-label={tema === 'light' ? 'Mudar para o tema escuro' : 'Mudar para o tema claro'} title="Tema claro ou escuro">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        {tema === 'light' ? <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /> : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>}
      </svg>
    </button>
  );
}

/* ---------- Hemiciclo ---------- */
function geraAssentos(N: number) {
  const rows = N > 200 ? 11 : 5, r0 = N > 200 ? 0.34 : 0.42, radii: number[] = [];
  for (let i = 0; i < rows; i++) radii.push(r0 + ((1 - r0) * i) / (rows - 1));
  const sum = radii.reduce((a, b) => a + b, 0);
  const n = radii.map((x) => Math.round((N * x) / sum));
  n[rows - 1] += N - n.reduce((a, b) => a + b, 0);
  const out: { x: number; y: number; a: number; r: number }[] = [];
  radii.forEach((rad, i) => { for (let j = 0; j < n[i]; j++) { const a = Math.PI - (Math.PI * j) / (n[i] - 1); out.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad, a, r: rad }); } });
  out.sort((p, q) => q.a - p.a || p.r - q.r);
  return out;
}
const ASSENTOS: Record<number, { x: number; y: number }[]> = {};
/** Posições das cadeiras no semicírculo (x de -1 a 1, y de 0 a 1), compartilhadas pelo plenário 2D e 3D. */
export const assentos = (n: number) => (ASSENTOS[n] ??= geraAssentos(n));

const cssv = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

/** `cores` recebe o índice do assento e devolve uma cor CSS (pode ser var(--x)). */
export function Hemiciclo({ cores, rotulo, sub, onToque, versao, corTexto, n = 513 }: { cores: (i: number) => string; rotulo?: string; sub?: string; onToque?: (i: number) => void; versao?: unknown; corTexto?: string; n?: number }) {
  const SEATS = assentos(n);
  const ref = useRef<HTMLCanvasElement>(null);
  const geo = useRef({ R: 0, cx: 0, cy: 0, dot: 0 });
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const desenha = () => {
      const w = cv.clientWidth || 600, h = Math.round(w * 0.54), dpr = window.devicePixelRatio || 1;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; }
      const c = cv.getContext('2d')!; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      const R = w * 0.47, cx = w / 2, cy = h - 4, dot = n > 200 ? Math.max(1.8, w * 0.0084) : Math.max(4, w * 0.02);
      geo.current = { R, cx, cy, dot };
      const cache = new Map<string, string>();
      const resolve = (v: string) => { if (!v.startsWith('var(')) return v; if (!cache.has(v)) cache.set(v, cssv(v.slice(4, -1))); return cache.get(v)!; };
      SEATS.forEach((s, i) => { c.fillStyle = resolve(cores(i)); c.beginPath(); c.arc(cx + s.x * R, cy - s.y * R, dot, 0, Math.PI * 2); c.fill(); });
      c.textAlign = 'center'; c.fillStyle = corTexto ?? cssv('--ink');
      const lb = rotulo ?? String(n);
      c.font = `700 ${Math.max(13, w * (lb.length > 5 ? 0.03 : 0.05))}px ${cssv('--number') || 'sans-serif'}`; c.fillText(lb, cx, cy - R * 0.12);
      // a legenda fica fora do desenho: dentro do arco ela invadia as cadeiras em telas estreitas
    };
    desenha();
    const ro = new ResizeObserver(desenha); ro.observe(cv);
    return () => ro.disconnect();
  }, [cores, rotulo, sub, versao, corTexto, SEATS]);
  const clique = (ev: React.MouseEvent<HTMLCanvasElement>) => {
    if (!onToque) return;
    const g = geo.current; const b = ev.currentTarget.getBoundingClientRect();
    const x = ev.clientX - b.left, y = ev.clientY - b.top;
    let best = -1, bd = 1e9;
    SEATS.forEach((s, i) => { const dx = g.cx + s.x * g.R - x, dy = g.cy - s.y * g.R - y, dd = dx * dx + dy * dy; if (dd < bd) { bd = dd; best = i; } });
    if (best >= 0 && bd < (g.dot * 3) ** 2) onToque(best);
  };
  const canvas = <canvas ref={ref} className="hc" onClick={clique} aria-label={n > 200 ? 'Plenário da Câmara com 513 deputados' : 'Plenário do Senado com 81 senadores'} />;
  if (!sub) return canvas;
  return <div className="hc-box">{canvas}<div className="hc-sub" style={corTexto ? { color: 'rgba(255,255,255,.75)' } : undefined}>{sub}</div></div>;
}

export function Modal({ children, onFechar, onVoltar, estreito, rotulo = 'Detalhes do jogo' }: { children: React.ReactNode; onFechar?: () => void; onVoltar?:()=>void; estreito?: boolean; rotulo?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const fechar = useRef(onFechar);
  fechar.current = onFechar;
  useEffect(() => {
    const anterior = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const liberarRolagem=travarFundoDoDialogo();
    const focaveis = () => Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,video[controls],[tabindex="0"]') ?? []).filter((el) => el.getClientRects().length > 0);
    if (!ref.current?.contains(document.activeElement)) (focaveis()[0] ?? ref.current)?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && fechar.current) { e.preventDefault(); fechar.current(); }
      if (e.key !== 'Tab') return;
      const itens = focaveis(), primeiro = itens[0], ultimo = itens[itens.length - 1];
      if (!primeiro) { e.preventDefault(); ref.current?.focus(); return; }
      if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === ref.current)) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    };
    window.addEventListener('keydown', k);
    return () => { liberarRolagem(); window.removeEventListener('keydown', k); if (anterior?.isConnected) anterior.focus({ preventScroll: true }); };
  }, []);
  return (
    <div className="ov" onClick={(e) => { if (e.target === e.currentTarget && onFechar) onFechar(); }}>
      <div ref={ref} tabIndex={-1} className={`md${estreito ? ' estreito' : ''}`} role="dialog" aria-modal="true" aria-label={rotulo}>
        {onFechar&&<nav className="modal-navegacao" aria-label="Navegação desta janela"><button onClick={onVoltar??onFechar} aria-label={onVoltar?'Voltar à etapa anterior':'Voltar à página anterior'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 5-7 7 7 7M7 12h14"/></svg><span>Voltar</span></button><span>{rotulo}</span><button onClick={onFechar} aria-label="Fechar janela"><span>Fechar</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></nav>}
        <div className="modal-conteudo">{children}</div>
      </div>
    </div>
  );
}

export const iniciais = (n?: string) => (n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
