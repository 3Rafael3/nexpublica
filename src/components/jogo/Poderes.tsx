'use client';
import { Caricatura } from '@/components/ui/Caricatura';
import { congressoVotando, dataMes, f, folgaFiscal, mpTrancando, situacaoJustica, type EstadoJogo } from '@/engine/jogo';
import { GRUPOS, M, P } from '@/engine/dados';
import { apoioAnistia } from '@/engine/justica';
import { RITOS, emRecesso, juridico, rotuloRisco } from '@/engine/processo';
import { deferenciaSTF, PERFIS_PGR } from '@/engine/instituicoes';
import { primarioMeta } from '@/engine/economia';
import { ehFeminino } from '@/engine/pessoas';

const pct = (v: number) => `${Math.round(v * 100)}%`;
const ESPECIAIS: [string, string, string][] = [
  ['Veto', 'Art. 66, §§4º a 6º', 'Sessão conjunta em até 30 dias. Derrubar exige 257 deputados e 41 senadores, contados em separado. Vencido o prazo, tranca a pauta das sessões do Congresso.'],
  ['Decreto legislativo', 'Art. 49, V', 'Susta decreto do presidente que exorbite do poder de regulamentar. Maioria simples nas duas Casas, sem sanção.'],
  ['Sabatina', 'Art. 52, III', 'Ministros do STF, PGR, diretores do Banco Central e ministros do TCU indicados pelo presidente passam pela comissão e precisam de 41 votos no Senado, em voto secreto.'],
  ['Impeachment', 'Arts. 51, I, 52, I, 85 e 86', 'Crime de responsabilidade. O presidente da Câmara aceita o pedido; 342 deputados autorizam; o Senado instaura por maioria simples (afastamento por até 180 dias) e condena com 54 votos, em sessão presidida pelo presidente do STF.'],
  ['Denúncia por crime comum', 'Art. 86', 'Oferecida pela PGR ao STF. Só segue com autorização de 342 deputados; recebida pelo STF, o presidente é suspenso por até 180 dias.'],
  ['Contas do presidente', 'Arts. 71, I, e 49, IX', 'O TCU dá parecer prévio em 60 dias; quem julga é o Congresso. Contas rejeitadas viram base para pedido de impeachment.'],
  ['Controle de constitucionalidade', 'Arts. 102 e 103', 'Partidos com representação, OAB, PGR, confederações, governadores e o próprio presidente podem propor ADI, ADC ou ADPF. Liminar de um ministro precisa ser referendada pelo plenário.'],
];

/** Processos do 8 de janeiro, os Bolsonaro e a anistia. */
function OitoDeJaneiro({ s, onCatalogo }: { s: EstadoJogo; onCatalogo: (area: string) => void }) {
  const sit = situacaoJustica(s);
  const direita = s.ideo > 0;
  const apoio = GRUPOS.map((g) => ({ g, v: apoioAnistia(g.lean, s.op.ag[g.id], direita) }));
  const nacional = apoio.reduce((a, x) => a + x.v * x.g.peso, 0) / GRUPOS.reduce((a, g) => a + g.peso, 0);
  const estado = (id: string) => {
    if (s.vig.some((v) => v.id === id)) return s.acoes.some((a) => a.medida === id) ? ['wait', 'em vigor, contestada no STF'] : ['ok', 'em vigor'];
    if (s.acoes.some((a) => a.medida === id && a.suspensa) || s.bloq[id] === 999) return ['no', 'derrubada pelo STF'];
    if (s.mps.some((x) => x.id === id) || s.autografos.some((a) => a.medida === id) || s.medida?.id === id) return ['wait', 'tramitando'];
    return ['', 'disponível no catálogo'];
  };
  const casos: [string, string, string, string][] = [
    ['Jair Bolsonaro', sit.bolsonaro === 'preso' ? 'Preso' : sit.bolsonaro === 'domiciliar' ? 'Prisão domiciliar' : 'Anistiado, solto', 'Condenado pelo STF em setembro de 2025 a 27 anos e 3 meses, inclusive por tentativa de golpe de Estado; preso desde novembro de 2025. Inelegível por decisão do TSE de 2023.', sit.bolsonaro === 'preso' ? 'no' : 'wait'],
    ['Eduardo Bolsonaro', sit.eduardo === 'nos EUA' ? 'Nos Estados Unidos' : 'De volta ao Brasil', 'Mudou-se para os EUA em 2025 e foi denunciado pela PGR por coação no curso do processo.', sit.eduardo === 'nos EUA' ? 'wait' : 'ok'],
    ['Condenados do 8 de janeiro', sit.oitoJan.replace(/^./, (c) => c.toUpperCase()), 'Centenas condenados pelo STF pelos atos de 8 de janeiro de 2023, com penas de até 17 anos; outras centenas fizeram acordo.', sit.oitoJan === 'cumprindo pena' ? 'no' : 'wait'],
  ];
  return (
    <section className="card">
      <div className="head"><h3>8 de janeiro e anistia</h3><span className="pill sim">fatos reais até 2026 · depois, simulação</span></div>
      <div className="casos">{casos.map(([nome, st, txt, cls]) => (
        <div className="caso" key={nome}>
          {nome.startsWith('Condenados') ? <span className="caso-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 21h18M5 21V9M19 21V9M9 21V9M15 21V9M2 9l10-6 10 6" /></svg></span> : <Caricatura semente={`caso:${nome}`} fem={false} cor="#5a3d2b" humor={0} tamanho={48} />}
          <div style={{ minWidth: 0 }}><div className="between"><b style={{ fontSize: 14 }}>{nome}</b><span className={`pill ${cls}`}>{st}</span></div><p className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>{txt}</p></div>
        </div>
      ))}</div>
      <div className="lbl" style={{ marginTop: 14 }}>Apoio à anistia ampla · estimativa do jogo</div>
      <div className="between" style={{ marginTop: 4 }}><span className="muted" style={{ fontSize: 13 }}>Média nacional</span><b className="num">{Math.round(nacional)}% a favor</b></div>
      <div className="apoio">{apoio.map(({ g, v }) => (
        <div key={g.id}><span>{g.nome}</span><div className="bar"><i style={{ width: `${v}%`, background: v >= 50 ? 'var(--ouro)' : 'var(--azul)' }} /></div><b className="num">{Math.round(v)}%</b></div>
      ))}</div>
      <div className="lbl" style={{ marginTop: 14 }}>Medidas sobre o tema</div>
      {['anistiaAmpla', 'anistia8jan', 'dosimetria', 'indulto8jan', 'pecMonocratica', 'mandatoSTF', 'defesaDemocracia'].map((id) => { const [c, t] = estado(id); return (
        <div className="prom" key={id}><div><b style={{ fontSize: 13.5 }}>{M[id].n}</b><div className="muted" style={{ fontSize: 12 }}>{M[id].tipo} · risco no STF {rotuloRisco(juridico(id).risco)}</div></div><span className={`pill ${c}`}>{t}</span></div>
      ); })}
      <button className="btn gold wide" style={{ marginTop: 12 }} onClick={() => onCatalogo('Justiça')}>Propor medida sobre o tema</button>
      <details className="help"><summary>Como funciona</summary><p>Anistia é lei aprovada pelo Congresso (art. 48, VIII); indulto é decreto do presidente (art. 84, XII). As duas podem ser derrubadas pelo STF, e a anistia a crimes contra a democracia tende a ser contestada no dia seguinte. Para ela ficar de pé, conta a composição do tribunal: três vagas abrem no mandato, com Luiz Fux (abril de 2028), Cármen Lúcia (abril de 2029) e Gilmar Mendes (dezembro de 2030), e cada indicação passa pelo Senado. A revisão das penas (dosimetria) corre menos risco porque não perdoa os crimes.</p></details>
    </section>
  );
}

export function Poderes({ s, onAGU, onAjuizar, onSancao, onIndicacao, onVotarMP, onCatalogo }: {
  s: EstadoJogo; onCatalogo: (area: string) => void; onAGU: (n: number) => void; onAjuizar: (i: number) => void; onSancao: (n: number) => void; onIndicacao: (cargo: 'STF' | 'PGR') => void; onVotarMP: (id: string) => void;
}) {
  const def = deferenciaSTF(s.stf, s.ideo);
  const y = Math.floor(s.mes / 12);
  const tranca = mpTrancando(s);
  const pres = [{ cargo: 'Presidente da Câmara', ...s.presCamara }, { cargo: 'Presidente do Senado e do Congresso', ...s.presSenado }];
  return (
    <div className="g2">
      <div className="col">
        <section className="card">
          <div className="head"><h3>Congresso Nacional</h3><span className={`pill ${congressoVotando(s) ? 'ok' : 'wait'}`}>{emRecesso(s.mes) ? (s.convocado === s.mes ? 'Convocação extraordinária' : 'Recesso') : 'Sessão legislativa'}</span></div>
          <div className="pres2">{pres.map((p) => (
            <div key={p.cargo} className="row" style={{ gap: 10, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
              <Caricatura semente={`dep:${p.nome}`} fem={ehFeminino(p.nome)} cor={P[p.p]?.cor ?? '#888'} humor={((s.rel[p.p] ?? 50) - 50) / 30} tamanho={46} />
              <div><b style={{ fontSize: 14 }}>{p.nome}</b><div className="muted" style={{ fontSize: 12.5 }}>{p.cargo} · {p.p}-{p.uf} · relação {Math.round(s.rel[p.p] ?? 0)}/100</div></div>
            </div>
          ))}</div>
          <p className="dim" style={{ fontSize: 12.5, marginTop: 8 }}>Mandato de dois anos, sem reeleição na mesma legislatura. Próxima eleição das Mesas: {s.mes < 1 ? 'fevereiro de 2027, com a posse da nova legislatura' : s.mes < 25 ? 'fevereiro de 2029' : 'fevereiro de 2031'}.</p>

          <div className="lbl" style={{ marginTop: 14 }}>Medidas provisórias</div>
          {s.mps.length ? s.mps.map((mp) => (
            <div className="prom" key={mp.id}>
              <div><b style={{ fontSize: 14 }}>{M[mp.id].n}</b><div className="muted" style={{ fontSize: 12.5 }}>Editada em {dataMes(mp.ed)} · {mp.tranca <= s.mes ? 'tranca a pauta' : `tranca em ${dataMes(mp.tranca)}`} · perde a validade em {dataMes(mp.vota)}</div></div>
              {tranca?.id === mp.id ? <button className="btn ghost sm" onClick={() => onVotarMP(mp.id)}>Votar já</button> : <span className="pill wait">Em vigor</span>}
            </div>
          )) : <p className="muted" style={{ fontSize: 13.5 }}>Nenhuma MP tramitando.</p>}

          <div className="lbl" style={{ marginTop: 14 }}>Vetos à espera da sessão conjunta</div>
          {s.vetos.length ? s.vetos.map((v) => (
            <div className="prom" key={v.n}>
              <div><b style={{ fontSize: 14 }}>{v.total ? 'Veto total' : `Veto parcial (${v.itens.length})`}: {v.titulo}</b><div className="muted" style={{ fontSize: 12.5 }}>{v.motivo === 'inconst' ? 'Por inconstitucionalidade' : 'Por contrariar o interesse público'} · {v.mes < s.mes ? 'prazo de 30 dias vencido: tranca a pauta do Congresso' : `prazo até ${dataMes(v.mes + 1)}`}</div></div>
              <span className={`pill ${v.mes < s.mes ? 'no' : 'wait'}`}>{v.mes < s.mes ? 'Sobrestando' : 'No prazo'}</span>
            </div>
          )) : <p className="muted" style={{ fontSize: 13.5 }}>Nenhum veto pendente.</p>}

          {s.autografos.length > 0 && <>
            <div className="lbl" style={{ marginTop: 14 }}>Aguardando sua sanção</div>
            {s.autografos.map((a) => <div className="prom" key={a.n}><div><b style={{ fontSize: 14 }}>{a.titulo}</b><div className="muted" style={{ fontSize: 12.5 }}>Prazo até {dataMes(a.mes + 1)}</div></div><button className="btn gold sm" onClick={() => onSancao(a.n)}>Decidir</button></div>)}
          </>}
          {s.leis.length > 0 && <p className="dim" style={{ fontSize: 12.5, marginTop: 10 }}>Leis de iniciativa do Congresso sancionadas ou promulgadas: {s.leis.map((l) => l.titulo).join('; ')}.</p>}
        </section>

        <OitoDeJaneiro s={s} onCatalogo={onCatalogo} />

        <section className="card">
          <div className="head"><h3>Supremo Tribunal Federal</h3><span className="num muted" style={{ fontSize: 13 }}>Deferência ao governo: {pct(def)}</span></div>
          <div className="stf-grid">{s.stf.map((m, i) => (
            <div key={i} className={`stf-m${m.vaga ? ' vaga' : ''}${m.voce ? ' voce' : ''}`}>
              {m.vaga ? <div className="cadeira">Vaga</div> : <Caricatura semente={`stf:${m.nome}`} fem={m.fem} cor="#2b2f36" humor={m.voce ? 0.4 : 0.1 - Math.abs(m.ideo - s.ideo) * 0.15} tamanho={56} />}
              <small>{m.vaga ? 'Cadeira vaga' : m.nome}</small>
              {m.voce && <span className="pill ok">Indicad{m.fem ? 'a' : 'o'} por você</span>}
              {m.aposenta != null && !m.vaga && <span className="dim" style={{ fontSize: 11 }}>Aposenta em {dataMes(m.aposenta)}</span>}
            </div>
          ))}</div>
          {s.indicacoes.some((i) => i.cargo === 'STF') && <button className="btn gold wide" style={{ marginTop: 10 }} onClick={() => onIndicacao('STF')}>Indicar para a vaga no STF</button>}
          <div className="lbl" style={{ marginTop: 14 }}>Ações contra normas do governo</div>
          {s.acoes.length ? s.acoes.map((a) => (
            <div className="prom" key={a.n}>
              <div>
                <b style={{ fontSize: 14 }}>{a.classe} {a.n} · {a.titulo}</b>
                <div className="muted" style={{ fontSize: 12.5 }}>Autor: {a.autor} · relator: {a.relator} · {a.liminar === 'pendente' ? 'pedido de liminar em análise' : a.liminar === 'deferida' ? 'norma suspensa por liminar' : 'sem liminar'} · julgamento previsto para {dataMes(a.julga)}</div>
              </div>
              {a.doGoverno ? <span className="pill">Ação do governo</span> : a.agu ? <span className="pill ok">AGU reforçada</span> : <button className="btn ghost sm" disabled={s.cp < 4} onClick={() => onAGU(a.n)}>Defesa da AGU · 4 CP</button>}
            </div>
          )) : <p className="muted" style={{ fontSize: 13.5 }}>Nenhuma ação em julgamento.</p>}
          {s.contestaveis.length > 0 && <>
            <div className="lbl" style={{ marginTop: 14 }}>O governo pode ir ao Supremo</div>
            {s.contestaveis.map((c, i) => (
              <div className="prom" key={i}><div><b style={{ fontSize: 14 }}>{c.titulo}</b><div className="muted" style={{ fontSize: 12.5 }}>{c.k === 'pdl' ? 'Ação declaratória de constitucionalidade para restabelecer o decreto' : 'Ação direta contra trecho promulgado após a derrubada do veto'}</div></div><button className="btn ghost sm" disabled={s.cp < 3} onClick={() => onAjuizar(i)}>Ajuizar · 3 CP</button></div>
            ))}
          </>}
        </section>
      </div>

      <div className="col">
        <section className="card">
          <div className="head"><h3>Tribunal de Contas da União</h3></div>
          <div className="deltas">
            <div><span>Meta de {2027 + y}</span><b className="num">{f(s.orc.metas[y] ?? 1, 2)}%</b></div>
            <div><span>Primário para a meta</span><b className={`num ${primarioMeta(s.econ) >= (s.orc.metas[y] ?? 1) - 0.25 ? 'up' : 'down'}`}>{f(primarioMeta(s.econ), 2)}%</b></div>
            <div><span>Alertas no ano</span><b className="num">{s.tcu.alertas[y] ?? 0}</b></div>
            <div><span>Folga no limite de despesas</span><b className={`num ${folgaFiscal(s) >= 0 ? 'up' : 'down'}`}>{f(folgaFiscal(s), 2)}%</b></div>
          </div>
          {s.orc.gatilho === 2027 + y && <p className="down" style={{ fontSize: 13 }}>Gatilho acionado: a meta do ano passado foi descumprida, e o limite deste ano cresceu só 50% da alta da receita, não 70% (LC 200/2023).</p>}
          {s.orc.duodecimo && <p className="down" style={{ fontSize: 13 }}>Orçamento ainda não votado: o governo gasta por duodécimos.</p>}
          <div className="lbl" style={{ marginTop: 10 }}>Pareceres sobre as suas contas</div>
          {s.tcu.pareceres.length ? s.tcu.pareceres.map((p) => (
            <div className="prom" key={p.ano}><div><b style={{ fontSize: 14 }}>Contas de {p.ano}</b>{p.motivos.length > 0 && <div className="muted" style={{ fontSize: 12.5 }}>{p.motivos.join('; ')}</div>}</div><span className={`pill ${p.resultado === 'regular' ? 'ok' : p.resultado === 'ressalvas' ? 'wait' : 'no'}`}>{p.resultado === 'regular' ? 'Regulares' : p.resultado === 'ressalvas' ? 'Com ressalvas' : 'Pela rejeição'}</span></div>
          )) : <p className="muted" style={{ fontSize: 13.5 }}>O primeiro parecer, sobre as contas de 2027, sai em junho de 2028.</p>}
          {s.crimes.length > 0 && <p className="down" style={{ fontSize: 13, marginTop: 8 }}>A oposição já aponta base para impeachment: {s.crimes.join('; ')}.</p>}
        </section>

        <section className="card">
          <div className="head"><h3>Procuradoria-Geral da República</h3></div>
          <div className="row" style={{ gap: 10, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <Caricatura semente={`pgr:${s.pgr.nome}`} fem={s.pgr.fem} cor="#5a3d2b" humor={0} tamanho={46} />
            <div><b style={{ fontSize: 14 }}>{s.pgr.nome}</b><div className="muted" style={{ fontSize: 12.5 }}>{PERFIS_PGR[s.pgr.perfil].nome} · mandato até {dataMes(s.pgr.ate)}</div></div>
          </div>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 8 }}>{PERFIS_PGR[s.pgr.perfil].d} Pode propor ações no STF e denunciar o presidente por crime comum.{s.escandalos >= 2 ? ` Há ${s.escandalos} escândalos no radar da Procuradoria.` : ''}</p>
          {s.indicacoes.some((i) => i.cargo === 'PGR') && <button className="btn gold wide" style={{ marginTop: 8 }} onClick={() => onIndicacao('PGR')}>Indicar o procurador-geral</button>}
        </section>

        <section className="card">
          <div className="head"><h3>Advocacia-Geral da União</h3></div>
          <p className="muted" style={{ fontSize: 13.5 }}>Representa a União na Justiça e dá o parecer jurídico antes de cada medida (art. 131). No STF, defende as normas questionadas (art. 103, §3º) e pode propor ações em nome do presidente. O risco jurídico de cada medida aparece no catálogo.</p>
        </section>

        <section className="card">
          <div className="head"><h3>Como cada instrumento funciona</h3></div>
          <div className="stack" style={{ gap: 10 }}>
            {Object.entries(RITOS).map(([k, r]) => (
              <details key={k} className="rito-d"><summary><b>{r.nome}</b> <span className="dim">{r.base}</span></summary>
                <p><b>Quem propõe:</b> {r.iniciativa}</p><p><b>Votação:</b> {r.quorum}</p><p><b>Depois:</b> {r.sancao}</p>{r.prazos && <p><b>Prazos:</b> {r.prazos}</p>}{r.limites && <p><b>Limites:</b> {r.limites}</p>}
                <ol>{r.caminho.map((c) => <li key={c}>{c}</li>)}</ol>
              </details>
            ))}
            {ESPECIAIS.map(([n, b, d]) => <details key={n} className="rito-d"><summary><b>{n}</b> <span className="dim">{b}</span></summary><p>{d}</p></details>)}
          </div>
        </section>
      </div>
    </div>
  );
}
