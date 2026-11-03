'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * Vídeo curto em loop atrás de uma cena (gerado no OpenArt a partir da ilustração da própria cena).
 * Sem som, sem controles. Não toca com "reduzir movimento" nem com economia de dados: fica só a imagem.
 */
export default function FundoVideo({ src, poster }: { src: string; poster: string }) {
  const [ok, setOk] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
    const movimento = window.matchMedia('(prefers-reduced-motion: reduce)');
    const atualizar = () => setOk(!movimento.matches && !conn?.saveData && document.documentElement.dataset.efeitos!=='reduzidos');
    atualizar();
    movimento.addEventListener('change', atualizar);
    conn?.addEventListener('change', atualizar);
    window.addEventListener('republica-efeitos',atualizar);
    return () => { movimento.removeEventListener('change', atualizar); conn?.removeEventListener('change', atualizar); window.removeEventListener('republica-efeitos',atualizar); };
  }, []);
  useEffect(() => {
    const video = ref.current;
    if (!ok || !video) return;
    let visivel = false;
    const atualizar = () => {
      if (visivel && !document.hidden) {
        if (!video.getAttribute('src')) { video.src = src; video.load(); }
        void video.play().catch(() => { /* O pôster continua visível se o navegador bloquear. */ });
      } else video.pause();
    };
    const observer = new IntersectionObserver(([entrada]) => { visivel = entrada.isIntersecting; atualizar(); });
    observer.observe(video);
    document.addEventListener('visibilitychange', atualizar);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', atualizar); video.pause(); };
  }, [ok, src]);
  if (!ok) return null;
  return <video ref={ref} className="fundo-video" poster={poster} muted loop playsInline preload="none" aria-hidden="true" onError={() => setOk(false)} />;
}
