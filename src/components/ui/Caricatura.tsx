'use client';
import { useId, useMemo } from 'react';
import { Rng } from '@/engine/rng';
import { hashTexto } from '@/engine/pessoas';
import { fotoReal, realPorNome, TEM_CARICATURA_3D } from '@/engine/reais';

/**
 * Caricatura gerada por código: cabeça grande, corpo pequeno, volume por luz e sombra.
 * A mesma semente sempre gera o mesmo rosto. `humor` vai de -1 (bravo) a 1 (sorrindo).
 */
const PELES = ['#F6D3B8', '#EBBE9A', '#D9A27C', '#C68863', '#A86B48', '#8A5235', '#6B3D26', '#4F2C1C'];
const CABELOS = ['#1D1410', '#2E1D14', '#4A2E1C', '#6B4426', '#9A6B3E', '#C9A46A', '#B8B3AA', '#E6E2DA', '#7A2E1E'];
const TERNOS = ['#1B2433', '#232A24', '#2B2B2E', '#3A2E28', '#1E2B3F', '#3B3F46', '#4A1F24', '#24323A'];

const r2 = (n: number) => Math.round(n * 100) / 100;

function tom(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

export interface TracosRosto {
  pele: string; cabelo: string; terno: string; fem: boolean;
  rosto: 0 | 1 | 2; penteado: number; nariz: number; olhos: number; oculos: boolean; barba: 0 | 1 | 2; orelha: number; idade: number;
}

export function tracos(semente: string, fem: boolean, variacao = 0): TracosRosto {
  const r = new Rng(hashTexto(semente) + variacao * 7919);
  const idade = r.next();
  return {
    pele: r.pick(PELES),
    cabelo: idade > 0.78 ? r.pick(CABELOS.slice(6, 8)) : r.pick(CABELOS.slice(0, 7)),
    terno: r.pick(TERNOS),
    fem,
    rosto: Math.floor(r.next() * 3) as 0 | 1 | 2,
    penteado: Math.floor(r.next() * 4),
    nariz: 0.8 + r.next() * 0.7,
    olhos: 0.85 + r.next() * 0.4,
    oculos: r.next() < 0.3,
    barba: fem ? 0 : (r.next() < 0.22 ? 1 : r.next() < 0.18 ? 2 : 0) as 0 | 1 | 2,
    orelha: 0.85 + r.next() * 0.35,
    idade,
  };
}

type PropsRosto = { semente: string; fem?: boolean; cor?: string; humor?: number; tamanho?: number; variacao?: number; titulo?: string; fundo?: boolean };

/**
 * Rosto de qualquer personagem. Se a semente traz o nome de um político real ("dep:Arthur Lira", "pres:Lula"),
 * mostra a caricatura 3D dele; senão, desenha um rosto por código. O anel muda de cor com o humor.
 */
export function Caricatura(props: PropsRosto) {
  const real = realPorNome(props.semente.split(':')[1]);
  if (!real || !TEM_CARICATURA_3D.has(real.id)) return <CaricaturaDesenho {...props} />;
  const { tamanho = 56, humor = 0, cor = '#F2C14E', titulo } = props;
  const anel = humor > 0.25 ? 'var(--verde)' : humor < -0.25 ? 'var(--red)' : 'var(--ouro)';
  return (
    <span className="rosto-real" style={{ width: tamanho, height: tamanho, ['--anel' as string]: anel, ['--partido' as string]: cor }} title={titulo ?? real.nome}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={fotoReal(real)} alt={titulo ?? `Caricatura de ${real.nome}`} width={tamanho} height={tamanho} loading="lazy" decoding="async" />
    </span>
  );
}

function CaricaturaDesenho({ semente, fem = false, cor = '#F2C14E', humor = 0, tamanho = 56, variacao = 0, titulo, fundo = true }: {
  semente: string; fem?: boolean; cor?: string; humor?: number; tamanho?: number; variacao?: number; titulo?: string; fundo?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const t = useMemo(() => tracos(semente, fem, variacao), [semente, fem, variacao]);
  const id = (n: string) => `${n}${uid}`;
  const h = Math.max(-1, Math.min(1, humor));
  const pele = t.pele, sombra = tom(pele, -0.28), luz = tom(pele, 0.35);
  // formato da cabeça
  const rx = t.rosto === 0 ? 31 : t.rosto === 1 ? 34 : 29;
  const ry = t.rosto === 2 ? 39 : 36;
  const cy = 54;
  const queixo = t.rosto === 1
    ? `M${60 - rx} ${cy} Q${60 - rx} ${cy + ry} 60 ${cy + ry + 2} Q${60 + rx} ${cy + ry} ${60 + rx} ${cy} A${rx} ${ry} 0 0 0 ${60 - rx} ${cy} Z`
    : `M${60 - rx} ${cy} Q${60 - rx * 0.95} ${cy + ry * 1.02} 60 ${cy + ry + 4} Q${60 + rx * 0.95} ${cy + ry * 1.02} ${60 + rx} ${cy} A${rx} ${ry} 0 0 0 ${60 - rx} ${cy} Z`;
  // expressão
  const sob = -h * 3; // sobrancelha: bravo abaixa o lado de dentro
  const boca = h > 0.35
    ? <path d={`M48 ${cy + 21} Q60 ${cy + 21 + 10 * h} 72 ${cy + 21} Q60 ${cy + 25} 48 ${cy + 21} Z`} fill="#5A1E1A" stroke="#3A1210" strokeWidth="1" />
    : <path d={`M49 ${cy + 23} Q60 ${cy + 23 + 7 * h} 71 ${cy + 23}`} fill="none" stroke="#4A1A16" strokeWidth="2.4" strokeLinecap="round" />;
  const olhoR = 4.6 * t.olhos;
  const cabelo = t.cabelo, cabeloS = tom(cabelo, -0.3), cabeloL = tom(cabelo, 0.25);

  const penteados = t.fem ? [
    // chanel
    <path key="f0" d={`M${60 - rx - 4} ${cy + 18} Q${60 - rx - 8} ${cy - ry - 6} 60 ${cy - ry - 8} Q${60 + rx + 8} ${cy - ry - 6} ${60 + rx + 4} ${cy + 18} L${60 + rx - 2} ${cy + 18} Q${60 + rx - 4} ${cy - 18} 60 ${cy - 26} Q${60 - rx + 4} ${cy - 18} ${60 - rx + 2} ${cy + 18} Z`} fill={`url(#${id('cab')})`} />,
    // longo
    <path key="f1" d={`M${60 - rx - 6} ${cy + 40} Q${60 - rx - 12} ${cy - ry - 4} 60 ${cy - ry - 9} Q${60 + rx + 12} ${cy - ry - 4} ${60 + rx + 6} ${cy + 40} L${60 + rx - 3} ${cy + 22} Q${60 + rx - 2} ${cy - 20} 60 ${cy - 24} Q${60 - rx + 2} ${cy - 20} ${60 - rx + 3} ${cy + 22} Z`} fill={`url(#${id('cab')})`} />,
    // coque
    <g key="f2"><circle cx="60" cy={cy - ry - 8} r="11" fill={`url(#${id('cab')})`} /><path d={`M${60 - rx - 2} ${cy - 2} Q${60 - rx} ${cy - ry - 4} 60 ${cy - ry - 4} Q${60 + rx} ${cy - ry - 4} ${60 + rx + 2} ${cy - 2} Q60 ${cy - 26} ${60 - rx - 2} ${cy - 2} Z`} fill={`url(#${id('cab')})`} /></g>,
    // cacheado
    <g key="f3" fill={`url(#${id('cab')})`}>{Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (0.95 + (i / 12) * 1.1); return <circle key={i} cx={r2(60 + Math.cos(a) * (rx + 4))} cy={r2(cy - 6 + Math.sin(a) * (ry + 2))} r="10" />; })}</g>,
  ] : [
    // repartido de lado
    <path key="m0" d={`M${60 - rx} ${cy - 4} Q${60 - rx - 2} ${cy - ry - 4} ${60 - 4} ${cy - ry - 3} Q${60 + rx + 3} ${cy - ry - 2} ${60 + rx} ${cy - 4} Q${60 + rx - 4} ${cy - 22} ${60 + 6} ${cy - 25} Q${60 - 12} ${cy - 20} ${60 - rx} ${cy - 4} Z`} fill={`url(#${id('cab')})`} />,
    // calvo com laterais
    <g key="m1" fill={`url(#${id('cab')})`}><path d={`M${60 - rx - 1} ${cy + 6} Q${60 - rx - 3} ${cy - 14} ${60 - rx + 8} ${cy - 22} L${60 - rx + 6} ${cy + 4} Z`} /><path d={`M${60 + rx + 1} ${cy + 6} Q${60 + rx + 3} ${cy - 14} ${60 + rx - 8} ${cy - 22} L${60 + rx - 6} ${cy + 4} Z`} /></g>,
    // topete
    <path key="m2" d={`M${60 - rx + 1} ${cy - 10} Q${60 - rx - 2} ${cy - ry - 8} ${60 - 6} ${cy - ry - 13} Q${60 + rx + 10} ${cy - ry - 12} ${60 + rx - 1} ${cy - 10} Q${60 + rx - 8} ${cy - 27} ${60 + 4} ${cy - 29} Q${60 - rx + 8} ${cy - 27} ${60 - rx + 1} ${cy - 10} Z`} fill={`url(#${id('cab')})`} />,
    // black power
    <g key="m3" fill={`url(#${id('cab')})`}>{Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1 + i / 10); return <circle key={i} cx={r2(60 + Math.cos(a) * (rx - 2))} cy={r2(cy - 8 + Math.sin(a) * (ry - 2))} r="12" />; })}</g>,
  ];

  return (
    <svg viewBox="0 0 120 120" width={tamanho} height={tamanho} role={titulo ? 'img' : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true} style={{ flex: 'none', display: 'block' }}>
      <defs>
        <radialGradient id={id('pele')} cx="0.38" cy="0.32" r="0.75"><stop offset="0" stopColor={luz} /><stop offset="0.55" stopColor={pele} /><stop offset="1" stopColor={sombra} /></radialGradient>
        <radialGradient id={id('cab')} cx="0.35" cy="0.25" r="0.9"><stop offset="0" stopColor={cabeloL} /><stop offset="0.6" stopColor={cabelo} /><stop offset="1" stopColor={cabeloS} /></radialGradient>
        <linearGradient id={id('terno')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={tom(t.terno, 0.18)} /><stop offset="1" stopColor={tom(t.terno, -0.35)} /></linearGradient>
        <radialGradient id={id('bg')} cx="0.5" cy="0.35" r="0.75"><stop offset="0" stopColor={tom(cor, 0.35)} /><stop offset="1" stopColor={tom(cor, -0.25)} /></radialGradient>
        <clipPath id={id('clip')}><circle cx="60" cy="60" r="60" /></clipPath>
      </defs>
      <g clipPath={fundo ? `url(#${id('clip')})` : undefined}>
        {fundo && <circle cx="60" cy="60" r="60" fill={`url(#${id('bg')})`} />}
        {/* corpo */}
        <path d="M14 124 Q16 98 40 94 L80 94 Q104 98 106 124 Z" fill={`url(#${id('terno')})`} />
        {t.fem
          ? <><path d="M48 94 L60 112 L72 94 Z" fill={tom(pele, -0.08)} /><circle cx="60" cy="106" r="2.2" fill={tom(cor, 0.2)} /></>
          : <><path d="M49 94 L60 110 L71 94 Z" fill="#F4F2EC" /><path d="M57.5 96 L62.5 96 L64 112 L60 118 L56 112 Z" fill={cor} stroke={tom(cor, -0.35)} strokeWidth=".8" /></>}
        <path d="M49 94 L56 116 L44 100 Z M71 94 L64 116 L76 100 Z" fill={tom(t.terno, -0.45)} opacity=".55" />
        {/* pescoço */}
        <path d={`M51 ${cy + ry - 8} L51 96 Q60 100 69 96 L69 ${cy + ry - 8} Z`} fill={sombra} />
        {/* cabelo de trás (longo) */}
        {t.fem && t.penteado === 1 && penteados[1]}
        {/* orelhas */}
        <ellipse cx={60 - rx - 1} cy={cy + 4} rx={5.5 * t.orelha} ry={8 * t.orelha} fill={sombra} />
        <ellipse cx={60 + rx + 1} cy={cy + 4} rx={5.5 * t.orelha} ry={8 * t.orelha} fill={sombra} />
        {/* cabeça */}
        <path d={queixo} fill={`url(#${id('pele')})`} />
        <ellipse cx="60" cy={cy + ry + 1} rx={rx * 0.55} ry="3" fill={sombra} opacity=".35" />
        {/* bochechas */}
        <ellipse cx={60 - rx * 0.55} cy={cy + 12} rx="6" ry="3.5" fill="#E07A6A" opacity=".22" />
        <ellipse cx={60 + rx * 0.55} cy={cy + 12} rx="6" ry="3.5" fill="#E07A6A" opacity=".22" />
        {/* barba */}
        {t.barba === 1 && <path d={`M${60 - rx + 3} ${cy + 8} Q${60 - rx + 6} ${cy + ry + 6} 60 ${cy + ry + 6} Q${60 + rx - 6} ${cy + ry + 6} ${60 + rx - 3} ${cy + 8} Q60 ${cy + 30} ${60 - rx + 3} ${cy + 8} Z`} fill={`url(#${id('cab')})`} opacity=".92" />}
        {t.barba === 2 && <path d={`M47 ${cy + 18} Q60 ${cy + 13} 73 ${cy + 18} Q60 ${cy + 21} 47 ${cy + 18} Z`} fill={cabeloS} />}
        {/* boca */}
        {boca}
        {/* nariz */}
        <path d={`M60 ${cy - 2} Q${60 - 5 * t.nariz} ${cy + 10 * t.nariz} ${60 - 6 * t.nariz} ${cy + 12} Q60 ${cy + 15 * t.nariz} ${60 + 6 * t.nariz} ${cy + 12}`} fill={tom(pele, -0.12)} stroke={sombra} strokeWidth="1.2" strokeLinecap="round" />
        <ellipse cx={60 - 1.5} cy={cy + 6} rx="1.6" ry="3.5" fill={luz} opacity=".7" />
        {/* olhos */}
        {[-1, 1].map((l) => (
          <g key={l}>
            <ellipse cx={60 + l * 12} cy={cy - 3} rx={olhoR * 1.25} ry={olhoR} fill="#FBFAF6" stroke={sombra} strokeWidth=".8" />
            <circle cx={60 + l * 12 + h * 0.6} cy={cy - 2.5} r={olhoR * 0.62} fill="#2B1C14" />
            <circle cx={60 + l * 12 - 1.2} cy={cy - 4.2} r={olhoR * 0.22} fill="#fff" />
            <path d={`M${60 + l * 12 - 7} ${cy - 11 + (l < 0 ? -sob : sob) * 0} Q${60 + l * 12} ${cy - 14 + (h < 0 ? 1 : 0)} ${60 + l * 12 + 7} ${cy - 11}`} transform={`rotate(${l * sob * 5} ${60 + l * 12} ${cy - 11})`} fill="none" stroke={t.idade > 0.78 ? '#9A948A' : cabeloS} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        ))}
        {/* óculos */}
        {t.oculos && <g fill="none" stroke="#1A1A1A" strokeWidth="1.8"><circle cx="48" cy={cy - 3} r="8" /><circle cx="72" cy={cy - 3} r="8" /><path d={`M56 ${cy - 3} L64 ${cy - 3} M40 ${cy - 4} L${60 - rx} ${cy - 6} M80 ${cy - 4} L${60 + rx} ${cy - 6}`} /></g>}
        {/* cabelo da frente */}
        {!(t.fem && t.penteado === 1) && penteados[t.penteado]}
        {t.fem && t.penteado === 1 && <path d={`M${60 - rx + 2} ${cy - 8} Q${60 - 8} ${cy - ry - 2} ${60 + rx - 2} ${cy - 12} Q60 ${cy - 24} ${60 - rx + 2} ${cy - 8} Z`} fill={`url(#${id('cab')})`} />}
        {/* brilho de volume na testa */}
        <ellipse cx={60 - rx * 0.35} cy={cy - ry * 0.45} rx="7" ry="4" fill="#fff" opacity=".18" />
      </g>
    </svg>
  );
}
