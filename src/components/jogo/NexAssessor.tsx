'use client';
/**
 * NEX, assessor de gabinete: dá corpo (um gato em 3D) aos conselhos que o motor já calcula em `dicas(s)`.
 * Não inventa texto nem altera a partida; só apresenta, um conselho por vez.
 */
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { dicas, type EstadoJogo } from '@/engine/jogo';
import { Simbolo } from '@/components/ui/basicos';
import { menosMovimento } from '@/components/ui/anima';
import type { HumorNex } from '@/components/ui/Nex3D';

const Nex3D = dynamic(() => import('@/components/ui/Nex3D'), { ssr: false });
const TOM: Record<HumorNex, string> = { alerta: 'Atenção, presidente', bom: 'Boa notícia', neutro: 'Para o seu radar' };

export function NexAssessor({ s }: { s: EstadoJogo }) {
  const D = useMemo(() => dicas(s), [s]);
  const [i, setI] = useState(0);
  const [tem3d, setTem3d] = useState(false), [movimento, setMovimento] = useState(true), [naTela, setNaTela] = useState(true);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { setI(0); }, [s.mes]);
  useEffect(() => {
    try { const c = document.createElement('canvas'); setTem3d(!!(c.getContext('webgl2') || c.getContext('webgl'))); } catch {}
    setMovimento(!menosMovimento());
    const el = ref.current; if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => setNaTela(es[es.length - 1].isIntersecting)); io.observe(el);
    return () => io.disconnect();
  }, []);
  const atual = D.length ? D[i % D.length] : null;
  const humor: HumorNex = atual ? (atual[0] || 'neutro') : 'bom';
  return (
    <section className="nex" ref={ref} aria-label="NEX, assessor de gabinete">
      <div className="nex-figura" aria-hidden="true">{tem3d ? <Nex3D humor={humor} movimento={movimento} ativo={naTela} /> : <Simbolo />}</div>
      <div className="nex-fala" data-humor={humor}>
        <span className="lbl">NEX · assessor de gabinete</span>
        <b>{atual ? TOM[humor] : 'Mesa em ordem'}</b>
        <p key={`${s.mes}:${i}`} aria-live="polite">{atual ? atual[1] : 'Nada urgente por aqui. Aproveite para preparar a próxima proposta.'}</p>
        {D.length > 1 && <div className="nex-acoes"><button type="button" className="btn ghost sm" onClick={() => setI((x) => (x + 1) % D.length)}>Próximo conselho</button><span className="dim">{(i % D.length) + 1} de {D.length}</span></div>}
      </div>
    </section>
  );
}
