'use client';
/** Comemoração discreta: lâminas douradas e prateadas caem uma vez quando o governo vence uma votação. Só enfeite. */
import { menosMovimento } from './anima';

const N = 34;
/** Valores fixos por índice (sem sorteio): a mesma queda a cada vez, e nada muda no motor. */
const fr = (i: number, k: number) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

export function ChuvaDourada() {
  if (menosMovimento()) return null;
  return (
    <div className="chuva-dourada" aria-hidden="true">
      {Array.from({ length: N }, (_, i) => (
        <i key={i} className={i % 4 === 0 ? 'prata' : undefined} style={{
          left: `${4 + fr(i, 1) * 92}%`, width: 4 + fr(i, 2) * 5, height: 9 + fr(i, 3) * 12,
          ['--atraso' as string]: `${fr(i, 4) * 0.7}s`, ['--dur' as string]: `${1.9 + fr(i, 5) * 1.5}s`,
          ['--desvio' as string]: `${(fr(i, 6) - 0.5) * 140}px`, ['--giro' as string]: `${(fr(i, 7) - 0.5) * 900}deg`,
        }} />
      ))}
    </div>
  );
}
