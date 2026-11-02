'use client';
import { useId, useMemo, useRef, useState } from 'react';
import { dataCurta } from '@/engine/jogo';

export interface Serie {
  hist: number[];
  proj?: number[];
  /** faixa de referência, por exemplo a tolerância da meta de inflação */
  faixa?: [number, number];
  unidade?: string;
  casas?: number;
  rotulo: string;
  cor?: string;
  /** texto antes do número no balão, como "R$ " */
  prefixo?: string;
  /** mês do primeiro ponto (séries que começaram a ser gravadas depois da posse) */
  inicio?: number;
}

const W = 600, H = 230, PL = 46, PR = 14, PT = 16, PB = 28;

/**
 * Gráfico de linha interativo: histórico em traço contínuo, projeção tracejada sobre fundo próprio,
 * faixa de referência opcional e leitura do valor exato ao passar o dedo ou o mouse.
 */
export default function GraficoPro({ serie, altura = H }: { serie: Serie; altura?: number }) {
  const { hist, proj = [], faixa, unidade = '%', casas = 1, rotulo, cor = 'var(--ouro)', prefixo = '', inicio = 0 } = serie;
  const gid = useId().replace(/:/g, '');
  const ref = useRef<SVGSVGElement>(null);
  const [sel, setSel] = useState<number | null>(null);
  const h = altura;

  const g = useMemo(() => {
    const todos = [...hist, ...proj, ...(faixa ?? [])];
    let mn = Math.min(...todos), mx = Math.max(...todos);
    if (!isFinite(mn)) { mn = 0; mx = 1; }
    const plano = mx - mn < 1e-9;
    const pad = plano ? Math.max(0.5, Math.abs(mx) * 0.05) : (mx - mn) * 0.18;
    mn -= pad; mx += pad;
    const n = Math.max(2, hist.length + proj.length);
    const x = (i: number) => PL + (i / (n - 1)) * (W - PL - PR);
    const y = (v: number) => PT + (1 - (v - mn) / (mx - mn)) * (h - PT - PB);
    const linha = (arr: number[], off: number) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i + off).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
    // com todos os valores iguais, os rótulos ocupam a faixa com folga em vez de cair no mesmo ponto
    const [t0, t1] = plano ? [mn, mx] : [mn + pad, mx - pad];
    const ticksY = Array.from({ length: 4 }, (_, i) => t0 + ((t1 - t0) * i) / 3);
    const passoX = Math.max(1, Math.ceil(n / 6));
    const ticksX = Array.from({ length: n }, (_, i) => i).filter((i) => i % passoX === 0);
    return { mn, mx, n, x, y, linha, ticksY, ticksX };
  }, [hist, proj, faixa, h]);

  const fmt = (v: number) => `${prefixo}${v.toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: casas })}${unidade === '%' ? '%' : unidade ? ` ${unidade}` : ''}`;
  const ultimo = hist.length - 1;
  const valor = (i: number) => (i <= ultimo ? hist[i] : proj[i - ultimo - 1]);

  const mover = (ev: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect(); if (!r) return;
    const px = ((ev.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - PL) / (W - PL - PR)) * (g.n - 1));
    setSel(Math.max(0, Math.min(hist.length + proj.length - 1, i)));
  };

  const area = hist.length > 1 ? `${g.linha(hist, 0)} L${g.x(ultimo).toFixed(1)} ${h - PB} L${g.x(0).toFixed(1)} ${h - PB}Z` : '';
  const chave = `${rotulo}-${hist.length}`;
  const vs = sel != null ? valor(sel) : null;

  return (
    <figure className="gpro">
      <svg ref={ref} viewBox={`0 0 ${W} ${h}`} role="img" aria-label={`${rotulo}: ${hist.length ? fmt(hist[ultimo]) : 'sem dados'}`}
        onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setSel(null)} style={{ touchAction: 'pan-y' }}>
        <defs>
          <linearGradient id={`a${gid}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={cor} stopOpacity=".32" />
            <stop offset="1" stopColor={cor} stopOpacity="0" />
          </linearGradient>
          <filter id={`b${gid}`} x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="4" /></filter>
        </defs>

        {proj.length > 0 && <rect className="gpro-proj" x={g.x(ultimo)} y={PT} width={W - PR - g.x(ultimo)} height={h - PT - PB} />}
        {faixa && <rect className="gpro-faixa" x={PL} width={W - PL - PR} y={g.y(faixa[1])} height={Math.max(0, g.y(faixa[0]) - g.y(faixa[1]))} />}

        {g.ticksY.map((t, i) => (
          <g key={i}>
            <line x1={PL} x2={W - PR} y1={g.y(t)} y2={g.y(t)} className="gpro-grade" />
            <text x={PL - 8} y={g.y(t) + 4} textAnchor="end" className="gpro-eixo">{t.toLocaleString('pt-BR', { maximumFractionDigits: casas })}</text>
          </g>
        ))}
        {g.ticksX.map((i) => <text key={i} x={g.x(i)} y={h - 8} textAnchor="middle" className="gpro-eixo">{dataCurta(i + inicio)}</text>)}

        <g key={chave}>
          {area && <path d={area} fill={`url(#a${gid})`} className="gpro-area" />}
          {hist.length > 1 && <path d={g.linha(hist, 0)} fill="none" stroke={cor} strokeWidth="6" opacity=".35" filter={`url(#b${gid})`} className="gpro-linha" pathLength={1} />}
          {hist.length > 1 && <path d={g.linha(hist, 0)} fill="none" stroke={cor} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" className="gpro-linha" pathLength={1} />}
          {proj.length > 0 && hist.length > 0 && <path d={g.linha([hist[ultimo], ...proj], ultimo)} fill="none" stroke={cor} strokeWidth="2.2" strokeDasharray="5 6" opacity=".75" className="gpro-tracejado" />}
          {hist.length > 0 && (
            <g className="gpro-ponto" transform={`translate(${g.x(ultimo)} ${g.y(hist[ultimo])})`}>
              <circle r="9" fill={cor} opacity=".25" className="gpro-pulso" />
              <circle r="4.5" fill={cor} stroke="var(--bg2)" strokeWidth="2" />
            </g>
          )}
        </g>
        {proj.length > 0 && <text x={W - PR - 4} y={PT + 13} textAnchor="end" className="gpro-eixo gpro-tag">projeção · {proj.length} meses</text>}

        {sel != null && vs != null && (
          <g pointerEvents="none">
            <line x1={g.x(sel)} x2={g.x(sel)} y1={PT} y2={h - PB} className="gpro-guia" />
            <circle cx={g.x(sel)} cy={g.y(vs)} r="5" fill={cor} stroke="var(--bg2)" strokeWidth="2" />
          </g>
        )}
      </svg>
      {sel != null && vs != null && (
        <div className="gpro-balao" style={{ left: `${(g.x(sel) / W) * 100}%` }}>
          <span>{dataCurta(sel + inicio)}{sel > ultimo ? ' · projeção' : ''}</span>
          <b className="num">{fmt(vs)}</b>
        </div>
      )}
      <figcaption>{rotulo}</figcaption>
    </figure>
  );
}
