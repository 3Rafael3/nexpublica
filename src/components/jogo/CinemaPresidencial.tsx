'use client';
import { useEffect, useRef, useState } from 'react';
import { Caricatura } from '@/components/ui/Caricatura';
import { Modal } from '@/components/ui/basicos';
import { dataMes, type EstadoJogo } from '@/engine/jogo';
import { RITOS } from '@/engine/processo';
import { cenaPresidencial, MOMENTOS, type MomentoPresidencial } from '@/lib/cenas-presidenciais';

export function AcessoCinema({ s, onAbrir }: { s: EstadoJogo; onAbrir: () => void }) {
  return <section className="acesso-cinema" aria-label="Cenas da Presidência">
    <Caricatura semente={`pres:${s.nome}`} fem={s.avatar.fem} variacao={s.avatar.variacao} tamanho={56} />
    <div><span className="lbl">Você na Presidência</span><h2>{s.nome}</h2><p>Reveja a posse, visite o gabinete e acompanhe os ritos do mandato.</p></div>
    <button className="btn ghost" onClick={onAbrir}>Cenas e ritos do mandato <span aria-hidden="true">↗</span></button>
  </section>;
}

export function CinemaPresidencial({ s, inicial, onFechar }: { s: EstadoJogo; inicial: MomentoPresidencial; onFechar: () => void }) {
  const [momento, setMomento] = useState(inicial);
  const disponiveis = MOMENTOS.filter((m) => m.id !== 'pronunciamento' || s.pronun >= 0);
  return <Modal onFechar={onFechar} rotulo="Cenas e ritos do mandato">
    <div className="cinema-cabecalho"><span className="lbl">República · cena de simulação</span><h2>A Presidência por dentro</h2><p className="muted">{s.nome} · {dataMes(s.mes)}. Animações ilustrativas, sem falas ou imagens de acontecimentos reais.</p></div>
    <div className="cinema-escolhas" role="group" aria-label="Escolher cena">
      {disponiveis.map((m) => <button key={m.id} className={`btn ${momento === m.id ? 'gold' : 'ghost'}`} aria-pressed={momento === m.id} onClick={() => setMomento(m.id)}>{m.titulo}</button>)}
    </div>
    <ReprodutorPresidencial key={`${s.nome}:${momento}`} s={s} momento={momento} />
    {s.pronun < 0 && <p className="cinema-nota">A cena de pronunciamento fica disponível depois que você realizar essa ação no Gabinete.</p>}
    <RitosDoMandato />
    <button className="btn gold wide" onClick={onFechar}>Voltar ao mandato</button>
  </Modal>;
}

function ReprodutorPresidencial({ s, momento }: { s: EstadoJogo; momento: MomentoPresidencial }) {
  const cena = cenaPresidencial(s.nome, momento);
  const dados = MOMENTOS.find((m) => m.id === momento)!;
  const [solicitado, setSolicitado] = useState(false);
  const [erro, setErro] = useState(false);
  const [pronto, setPronto] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const pausar = () => { if (document.hidden) ref.current?.pause(); };
    document.addEventListener('visibilitychange', pausar);
    return () => document.removeEventListener('visibilitychange', pausar);
  }, []);
  return <figure className="cinema-figura">
    <div className={`cinema-tela ${cena.video ? 'cinema-com-ator' : 'cinema-com-retrato'}`} style={{ backgroundImage: `url(${cena.poster})` }}>
      {!cena.video && <div className="cinema-identidade">
        <Caricatura semente={`pres:${s.nome}`} fem={s.avatar.fem} variacao={s.avatar.variacao} tamanho={104} />
        <strong>{s.nome}</strong><span>Presidência da República · simulação</span>
      </div>}
      {solicitado && !erro && <video ref={ref} src={cena.video ?? cena.ambiente} poster={cena.poster} controls autoPlay muted playsInline preload="none" aria-label={`${dados.titulo}: animação ilustrativa de ${s.nome}`} onCanPlay={() => setPronto(true)} onError={() => setErro(true)} />}
      {solicitado && !pronto && !erro && <span className="cinema-carregando" role="status">Carregando cena…</span>}
      {!solicitado && <button className="btn gold cinema-reproduzir" onClick={() => setSolicitado(true)}><span aria-hidden="true">▶</span> {cena.video ? 'Reproduzir cena' : 'Reproduzir ambiente'}</button>}
      {erro && <div className="cinema-erro" role="status"><p>O vídeo não carregou. Seu mandato continua disponível.</p><button className="btn ghost" onClick={() => { setErro(false); setPronto(false); setSolicitado(false); }}>Tentar novamente</button></div>}
      {!cena.video && <span className="cinema-retrato">Personagem representado pelo retrato</span>}
    </div>
    <figcaption><b>{dados.titulo}</b><p>{dados.descricao}</p>
      {momento === 'posse' && <p>Cena ilustrativa do início da partida em janeiro de 2027.</p>}
      {momento === 'pronunciamento' && <p>Última ação registrada em {dataMes(s.pronun)}. Rever a cena não gasta capital político nem repete seus efeitos.</p>}
      <small>Vídeo opcional e sem narração. Só carrega ao reproduzir. Você pode pausar ou voltar ao jogo a qualquer momento.</small>
    </figcaption>
  </figure>;
}

function RitosDoMandato() {
  return <details className="ritos-mandato"><summary>Como as instituições funcionam nesta partida</summary>
    <p>O presidente propõe e executa políticas, mas depende do Congresso e está sujeito ao controle judicial. Aprovação popular e votos futuros são projeções do jogo.</p>
    {Object.entries(RITOS).map(([id, rito]) => <details key={id} className="rito-item"><summary>{id} · {rito.nome}</summary>
      <p><b>Fundamento:</b> {rito.base}.</p><ol>{rito.caminho.map((etapa) => <li key={etapa}>{etapa}</li>)}</ol>
      <p><b>Votação:</b> {rito.quorum}</p><p><b>Após aprovação:</b> {rito.sancao}</p>
      {rito.prazos && <p><b>Prazos legais:</b> {rito.prazos}</p>}{rito.limites && <p><b>Limites:</b> {rito.limites}</p>}
    </details>)}
    <p><b>Escala do jogo:</b> cada rodada equivale a um mês. A capacidade mensal da agenda, os custos de capital político, o intervalo de quatro meses entre pronunciamentos e os efeitos sobre a opinião pública são regras de jogabilidade. Prazos em dias são aproximados por rodadas; debates, comissões e negociações são condensados. Uma votação animada pode reunir vários turnos do mesmo processo.</p>
    <p><b>Comunicação no período eleitoral:</b> a lei restringe pronunciamentos em cadeia nos três meses anteriores ao pleito, com exceção de matéria urgente e relevante reconhecida pela Justiça Eleitoral. A partida aplica a vedação sem simular esse pedido excepcional.</p>
    <p><b>Base histórica:</b> dados eleitorais e nomes de 2026. Desde janeiro de 2027, decisões, votações, falas e vídeos são ficcionais.</p>
    <div className="ritos-fontes"><a href="https://www4.planalto.gov.br/legislacao/legis-federal/constituicao" target="_blank" rel="noreferrer">Constituição Federal ↗</a><a href="https://www.planalto.gov.br/ccivil_03/leis/l9504.htm" target="_blank" rel="noreferrer">Lei das Eleições, art. 73 ↗</a></div>
  </details>;
}
