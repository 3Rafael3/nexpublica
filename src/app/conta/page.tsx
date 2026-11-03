import { redirect } from 'next/navigation';
import { Logo, TemaToggle } from '@/components/ui/basicos';
import { criaClienteServidor } from '@/lib/supabase/server';
import { dataMes } from '@/engine/jogo';

export const metadata = { title: 'Sua conta' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  const sb = criaClienteServidor();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect('/entrar?destino=/conta');
  const [{ data: perfil }, { data: mandatos }, { data: conquistas }, { data: decisoes }] = await Promise.all([
    sb.from('perfis').select('nome,criado_em').eq('id', user.id).maybeSingle(),
    sb.from('mandatos').select('id,nome_presidente,status,resultado,nota,letra,mes').order('atualizado_em', { ascending: false }),
    sb.from('conquistas').select('codigo,obtida_em').order('obtida_em', { ascending: false }),
    sb.from('decisoes').select('mes,tipo,descricao,mandato_id').order('id', { ascending: false }).limit(40),
  ]);
  const encerrados = (mandatos ?? []).filter((m) => m.status === 'encerrado');
  const melhor = encerrados.reduce((a, m) => Math.max(a, m.nota ?? 0), 0);
  const nomeMandato = Object.fromEntries((mandatos ?? []).map((m) => [m.id, m.nome_presidente]));
  return (
    <>
      <header className="apptop"><div className="wrap"><Logo /><div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}><TemaToggle /><a className="btn gold sm" href="/jogo">Voltar ao jogo</a></div></div></header>
      <main className="wrap app conta-pagina">
        <section className="card">
          <div className="head"><div><h2>{perfil?.nome ?? user.email}</h2><p className="muted" style={{ fontSize: 13 }}>{user.email} · conta criada em {new Date(perfil?.criado_em ?? user.created_at).toLocaleDateString('pt-BR')}</p></div></div>
          <div className="deltas d4">
            <div><span>Mandatos</span><b className="num">{(mandatos ?? []).filter((m) => m.status !== 'abandonado').length}</b></div>
            <div><span>Encerrados</span><b className="num">{encerrados.length}</b></div>
            <div><span>Melhor nota</span><b className="num">{melhor || '—'}</b></div>
            <div><span>Conquistas</span><b className="num">{(conquistas ?? []).length}</b></div>
          </div>
        </section>
        <div className="g2e">
          <section className="card">
            <div className="head"><h2>Conquistas</h2></div>
            {(conquistas ?? []).length ? <div className="carimbos">{conquistas!.map((c) => <span key={c.codigo} className="carimbo ouro">{c.codigo}</span>)}</div> : <p className="muted">Termine um mandato para ganhar os primeiros carimbos.</p>}
          </section>
          <section className="card">
            <div className="head"><h2>Segurança</h2></div>
            <p className="muted" style={{ fontSize: 14, marginBottom: 12 }}>Esqueceu a senha ou acha que alguém usou sua conta? Troque a senha e encerre as outras sessões.</p>
            <div className="stack" style={{ gap: 8 }}>
              <a className="btn ghost wide" href="/recuperar">Trocar a senha por e-mail</a>
              <form action="/auth/sair?todos=1" method="post"><button className="btn ghost wide">Sair em todos os aparelhos</button></form>
              <form action="/auth/sair" method="post"><button className="btn ghost wide">Sair só deste aparelho</button></form>
            </div>
          </section>
        </div>
        <section className="card">
          <div className="head"><h2>Últimas decisões</h2><span className="muted" style={{ fontSize: 13 }}>Histórico permanente de todos os mandatos</span></div>
          {(decisoes ?? []).length ? <div className="feed">{decisoes!.map((d, i) => (
            <div className="item" key={i}><span className="when">{nomeMandato[d.mandato_id] ?? 'Mandato'} · {dataMes(d.mes)}</span><div>{d.descricao}</div></div>
          ))}</div> : <p className="muted">Nenhuma decisão registrada ainda.</p>}
        </section>
      </main>
    </>
  );
}
