'use client';
/** Mapa do Brasil em relevo (3D) na aba País: a altura de cada estado é a aprovação já calculada pela partida. */
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState } from 'react';
import { menosMovimento } from '@/components/ui/anima';

const MapaBrasil3D = dynamic(() => import('@/components/ui/MapaBrasil3D'), { ssr: false });
const CHAVE = 'nex-mapa-relevo';

export function MapaRelevo({ valores, uf, onSelecionar }: { valores: Record<string, number>; uf: string; onSelecionar: (uf: string) => void }) {
  const [pode, setPode] = useState(false), [aberto, setAberto] = useState(true), [movimento, setMovimento] = useState(true), [naTela, setNaTela] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try { const c = document.createElement('canvas'); setPode(!!(c.getContext('webgl2') || c.getContext('webgl'))); } catch {}
    setMovimento(!menosMovimento());
    try { if (localStorage.getItem(CHAVE) === 'fechado') setAberto(false); } catch {}
  }, []);
  useEffect(() => {
    const el = ref.current; if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => setNaTela(es[es.length - 1].isIntersecting), { rootMargin: '100px' }); io.observe(el);
    return () => io.disconnect();
  }, [aberto, pode]);
  // 20% de aprovação fica rente ao chão; 75% ou mais, no topo.
  const alturas = useMemo(() => Object.fromEntries(Object.entries(valores).map(([k, v]) => [k, Math.min(1, Math.max(0, (v - 20) / 55))])), [valores]);
  if (!pode) return null;
  const trocar = () => { const n = !aberto; setAberto(n); try { localStorage.setItem(CHAVE, n ? 'aberto' : 'fechado'); } catch {} };
  return (
    <div className="mapa-relevo">
      <div className="between"><span className="lbl">Relevo da aprovação · quanto mais alto, mais aprovado</span><button type="button" className="btn ghost sm" aria-expanded={aberto} onClick={trocar}>{aberto ? 'Ocultar relevo 3D' : 'Ver relevo 3D'}</button></div>
      {aberto && <div ref={ref} className="mapa-relevo-cena" role="img" aria-label="Mapa do Brasil em relevo: a altura de cada estado representa a aprovação do governo. Os mesmos números estão no mapa e na lista abaixo."><MapaBrasil3D valores={alturas} selecionada={uf} onSelecionar={onSelecionar} movimento={movimento} ativo={naTela} zoom={1.5} /></div>}
    </div>
  );
}
