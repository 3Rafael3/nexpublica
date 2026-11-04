'use client';
import { useEffect, useRef, useState } from 'react';

/** Respeita quem pediu menos movimento no sistema. */
export const menosMovimento = () => typeof window !== 'undefined' && (document.documentElement.dataset.efeitos==='reduzidos'||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** Valor que desliza até o alvo (easing cúbico) sempre que o alvo muda. */
export function useContador(alvo: number, dur = 750) {
  const [v, setV] = useState(alvo);
  const atual = useRef(alvo);
  useEffect(() => {
    const ini = atual.current;
    if (Math.abs(ini - alvo) < 1e-9 || menosMovimento()) { atual.current = alvo; setV(alvo); return; }
    let raf = 0;
    const t0 = performance.now();
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      const x = ini + (alvo - ini) * (1 - Math.pow(1 - k, 3));
      atual.current = x; setV(x);
      if (k < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [alvo, dur]);
  return v;
}

/** Número que conta até o novo valor e pisca em verde ou vermelho conforme a mudança é boa ou ruim. */
export function Num({ v, fmt, bom = 0 }: { v: number; fmt: (n: number) => string; bom?: 1 | -1 | 0 }) {
  const x = useContador(v);
  const ant = useRef(v);
  const [pisca, setPisca] = useState('');
  useEffect(() => {
    const d = v - ant.current;
    ant.current = v;
    if (Math.abs(d) < 1e-9) return;
    setPisca(bom === 0 ? 'pisca-n' : d * bom > 0 ? 'pisca-b' : 'pisca-m');
    const t = setTimeout(() => setPisca(''), 1200);
    return () => clearTimeout(t);
  }, [v, bom]);
  return <span className={`num-anim ${pisca}`}>{fmt(x)}</span>;
}
