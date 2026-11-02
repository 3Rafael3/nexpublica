'use client';
import { useEffect, useState } from 'react';

/**
 * Vídeo curto em loop atrás de uma cena (gerado no OpenArt a partir da ilustração da própria cena).
 * Sem som, sem controles. Não toca com "reduzir movimento" nem com economia de dados: fica só a imagem.
 */
export default function FundoVideo({ src, poster }: { src: string; poster: string }) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const reduz = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setOk(!reduz && !conn?.saveData);
  }, []);
  if (!ok) return null;
  return <video className="fundo-video" src={src} poster={poster} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />;
}
