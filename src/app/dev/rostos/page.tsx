import { notFound } from 'next/navigation';
import { Caricatura } from '@/components/ui/Caricatura';
import { pessoa } from '@/engine/pessoas';
import { PARTIDOS } from '@/engine/dados';

/** Só em desenvolvimento: galeria para revisar o gerador de caricaturas. */
export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  const lista = Array.from({ length: 24 }, (_, i) => ({ ...pessoa(`galeria-${i}`), cor: PARTIDOS[i % PARTIDOS.length].cor, humor: [-1, -0.4, 0, 0.5, 1][i % 5] }));
  return (
    <main className="wrap" style={{ paddingBlock: 30, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 18 }}>
      {lista.map((p, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <Caricatura semente={`galeria-${i}`} fem={p.fem} cor={p.cor} humor={p.humor} tamanho={120} />
          <span>{p.nome}</span><span className="muted">humor {p.humor}</span>
        </div>
      ))}
    </main>
  );
}
