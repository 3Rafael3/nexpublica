import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Landing from '@/components/landing/Landing';
import JogoApp from '@/components/jogo/JogoApp';
import { FormCadastro, FormEntrar } from '@/components/auth/Formularios';

/** Prévia publicada: site, telas de entrada (sem servidor) e jogo salvando no navegador. */
const links = { entrar: '#entrar', cadastro: '#cadastro', jogo: '#jogo' };
const previa = { jogo: '#jogo', inicio: '#inicio', entrar: '#entrar', cadastro: '#cadastro' };
const SECOES = ['como', 'economia', 'dados', 'congresso', 'poderes', 'opiniao', 'crises', 'personagens', 'eleicoes', 'campos', 'conta', 'perguntas', 'topo'];

function App() {
  const ler = () => location.hash.replace('#', '');
  const [rota, setRota] = useState(ler());
  useEffect(() => {
    const f = () => {
      const r = ler();
      if (SECOES.includes(r)) { document.getElementById(r)?.scrollIntoView({ behavior: 'smooth' }); return; }
      setRota(r); window.scrollTo(0, 0);
    };
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f);
  }, []);
  if (rota === 'entrar') return <FormEntrar previa={previa} />;
  if (rota === 'cadastro') return <FormCadastro previa={previa} />;
  if (rota === 'jogo') return <JogoApp local usuario={{ id: 'previa', nome: 'Visitante', email: 'prévia do jogo' }} mandatos={[]} />;
  return <Landing logado={false} links={links} />;
}
createRoot(document.getElementById('raiz')!).render(<App />);
