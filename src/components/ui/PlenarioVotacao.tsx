'use client';
/**
 * Escolhe entre o plenário 3D e o Hemiciclo 2D. O 3D só entra no navegador, com WebGL disponível e sem
 * economia de dados; o jogador pode alternar e a escolha fica guardada neste aparelho.
 */
import dynamic from 'next/dynamic';
import { Component, useEffect, useState, type ReactNode } from 'react';
import { Hemiciclo } from './basicos';
import { menosMovimento } from './anima';

const Plenario3D = dynamic(() => import('./Plenario3D'), { ssr: false, loading: () => <div className="plenario-3d-cena plenario-3d-carregando" aria-hidden="true" /> });

const CHAVE = 'nex-plenario';

function temWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

function economiaDeDados() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !!conn?.saveData;
}

/** Se a cena 3D falhar (driver, memória), cai para o 2D sem derrubar a votação. */
class SemFalha extends Component<{ reserva: ReactNode; children: ReactNode; onErro: () => void }, { erro: boolean }> {
  state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  componentDidCatch() { this.props.onErro(); }
  render() { return this.state.erro ? this.props.reserva : this.props.children; }
}

export function PlenarioVotacao({ n = 513, cores, rotulo, sub, versao, onToque }: {
  n?: number; cores: (i: number) => string; rotulo?: string; sub?: string; versao?: unknown; onToque?: (i: number) => void;
}) {
  const [pode3d, setPode3d] = useState(false);
  const [modo, setModo] = useState<'3d' | '2d'>('3d');
  const [movimento, setMovimento] = useState(true);
  useEffect(() => {
    const ok = temWebGL() && !economiaDeDados();
    setPode3d(ok);
    setMovimento(!menosMovimento());
    try { if (localStorage.getItem(CHAVE) === '2d') setModo('2d'); } catch {}
  }, []);
  const trocar = () => {
    const novo = modo === '3d' ? '2d' : '3d';
    setModo(novo);
    try { localStorage.setItem(CHAVE, novo); } catch {}
  };
  const plano = <Hemiciclo n={n} cores={cores} rotulo={rotulo} sub={sub} versao={versao} onToque={onToque} />;
  if (!pode3d) return plano;
  return (
    <div className="plenario-votacao">
      {modo === '3d' ? (
        <SemFalha reserva={plano} onErro={() => setPode3d(false)}>
          <div className="plenario-3d" role="img" aria-label={`Plenário em 3D com ${n} cadeiras. ${rotulo ?? ''} ${sub ?? ''}`.trim()}>
            <Plenario3D n={n} cores={cores} versao={versao} onToque={onToque} movimento={movimento} />
            {rotulo && <div className="plenario-3d-placar" aria-hidden="true"><b className="num">{rotulo}</b>{sub && <small>{sub}</small>}</div>}
          </div>
        </SemFalha>
      ) : plano}
      <button type="button" className="plenario-modo" onClick={trocar} aria-pressed={modo === '3d'}>
        {modo === '3d' ? 'Ver em 2D' : 'Ver em 3D'}
      </button>
    </div>
  );
}
