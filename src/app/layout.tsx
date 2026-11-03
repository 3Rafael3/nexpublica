import type { Metadata, Viewport } from 'next';
import './globals.css';
import ExperienciaMobile from '@/components/ui/ExperienciaMobile';

export const metadata: Metadata = {
  title: { default: 'República — Simulador da Presidência do Brasil', template: '%s · República' },
  description: 'Governe o Brasil de 2027 a 2030: economia calibrada com dados oficiais, 513 deputados e 81 senadores que votam um a um, crises e eleições.',
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [{ media: '(prefers-color-scheme: dark)', color: '#061310' }, { media: '(prefers-color-scheme: light)', color: '#F1EDE3' }],
};

/** Aplica o tema salvo antes da primeira pintura, sem piscar. */
const scriptTema = `try{var t=localStorage.getItem('rep-tema');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;document.documentElement.dataset.efeitos=localStorage.getItem('rep-efeitos')==='reduzidos'?'reduzidos':'completos'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700;900&family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap" />
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body>{children}<ExperienciaMobile /></body>
    </html>
  );
}
