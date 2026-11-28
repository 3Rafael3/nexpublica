import type { Metadata, Viewport } from 'next';
import './globals.css';
import ExperienciaMobile from '@/components/ui/ExperienciaMobile';

export const metadata: Metadata = {
  title: { default: 'NEXPÚBLICA — Simulador da Presidência do Brasil', template: '%s · NEXPÚBLICA' },
  description: 'Governe o Brasil de 2027 a 2030: economia calibrada com dados oficiais, 513 deputados e 81 senadores que votam um a um, crises e eleições.',
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#061310',
};

/** Escuro desde o HTML; claro apenas por escolha explícita na nova preferência. */
const scriptTema = `document.documentElement.dataset.theme='dark';try{var t=localStorage.getItem('rep-tema-v2');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='light'?'#F1EDE3':'#061310');document.documentElement.dataset.efeitos=localStorage.getItem('rep-efeitos')==='reduzidos'?'reduzidos':'completos'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-theme="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700;900&family=Instrument+Sans:wght@400;500;600;700&display=swap" />
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body>{children}<ExperienciaMobile /></body>
    </html>
  );
}
