'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Hemiciclo, Modal } from '@/components/ui/basicos';
import { Caricatura } from '@/components/ui/Caricatura';
import FundoVideo from '@/components/ui/FundoVideo';
import { ResultadoEleicao } from './Eleicao';
import { ChipsEfeito } from './Telas';
import {
  bancadasDivididas, chanceGaveta, chanceGavetaSenado, custoTeto, dataMes, f, impedimento, notaFinal, parlamento, previaMedida, previsao, primeiraVotacao,
  type Autografo, type EstadoJogo, type FechamentoMes, type Tramitacao,
} from '@/engine/jogo';
import { RITOS, juridico, rotuloRisco } from '@/engine/processo';
import type { Indicacao } from '@/engine/instituicoes';
import { AREAS, GRUPOS, INSTR, M, MEDIDAS, P, type Instrumento } from '@/engine/dados';
import { probSim } from '@/engine/congresso';

const sinal = (n: number, d = 2) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${f(Math.abs(n), d)}`;
const cor = (n: number, bom: 1 | -1) => (Math.abs(n) < 0.01 ? 'muted' : n * bom > 0 ? 'up' : 'down');
const corChance = (c: number) => (c >= 0.65 ? 'var(--verde)' : c >= 0.4 ? 'var(--ouro)' : 'var(--red)');

/* ===================== CATÁLOGO ===================== */
export function Catalogo({ s, onFechar, onAssinar }: { s: EstadoJogo; onFechar: () => void; onAssinar: (id: string) => void }) {
  const [area, setArea] = useState<string>('Todas');
  const [sel, setSel] = useState<string | null>(null);
  const lista = MEDIDAS.filter((m) => area === 'Todas' || m.a === area);
  const previa = useMemo(() => (sel ? previaMedida(s, sel) : null), [s, sel]);
  return (
    <Modal onFechar={onFechar}>
      <div className="between" style={{ alignItems: 'flex-start' }}>
        <div><div className="lbl">Medida do mês · {dataMes(s.mes)}</div><h2 style={{ marginTop: 6 }}>O que o governo assina?</h2></div>
        <button className="xbtn" onClick={onFechar} aria-label="Fechar">✕</button>
      </div>
      <div className="fchips">{AREAS.map((a) => <button key={a} className="fchip" aria-pressed={area === a} onClick={() => { setArea(a); setSel(null); }}>{a}</button>)}</div>
      <div className="stack" style={{ gap: 8 }}>
        {lista.map((m) => {
          const imp = impedimento(s, m.id);
          const bloq = imp != null;
          const aberto = sel === m.id && !bloq;
          const vota = m.tipo !== 'Decreto';
          const prev = aberto && vota ? previsao(s, m.ideo, m.tipo === 'MP' ? 'MPV' : m.tipo) : null;
          const jur = juridico(m.id);
          const rito = RITOS[m.tipo];
          const chance = prev ? prev.camara.chance * prev.senado.chance : null;
          return (
            <div key={m.id} className="medc" aria-expanded={aberto} style={{ opacity: bloq ? 0.45 : 1 }}>
              <button style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 5, width: '100%' }} disabled={bloq} onClick={() => setSel(aberto ? null : m.id)} aria-expanded={aberto}>
                <span className="between" style={{ width: '100%' }}><span className="t">{m.n}</span><span className={`pill ${m.tipo}`}>{m.tipo}</span></span>
                <span className="muted" style={{ fontSize: 13.5 }}>{imp ?? m.d}</span>
              </button>
              {aberto && (
                <>
                  <div className="ficha">
                    <div><span className="lbl">Instrumento · {rito.base}</span><b>{INSTR[m.tipo].nome}</b><small>{rito.quorum} {rito.sancao}</small></div>
                    <div><span className="lbl">Em 12 meses</span>
                      {previa && <small style={{ color: 'var(--ink)', fontSize: 13 }}>
                        IPCA <b className={`num ${cor(previa[1].ipca, -1)}`}>{sinal(previa[1].ipca)}</b> · PIB <b className={`num ${cor(previa[1].pib, 1)}`}>{sinal(previa[1].pib)}</b><br />
                        Primário <b className={`num ${cor(previa[1].primario, 1)}`}>{sinal(previa[1].primario)}</b> · Dívida <b className={`num ${cor(previa[1].dbgg, -1)}`}>{sinal(previa[1].dbgg)}</b>
                      </small>}
                      <small>Projeção do motor, sem choques, em pontos percentuais</small>
                    </div>
                    <div><span className="lbl">Congresso</span>
                      {chance === null ? <b>Não passa por votação</b> : <>
                        <b className="num">{Math.round(chance * 100)}% de aprovar</b>
                        <div className="chance"><i style={{ width: `${chance * 100}%`, background: corChance(chance) }} /></div>
                        <small>Câmara {Math.round(prev!.camara.chance * 100)}% · Senado {Math.round(prev!.senado.chance * 100)}%{m.tipo === 'MP' ? ' · conversão em até 120 dias' : ''}</small>
                      </>}
                    </div>
                  </div>
                  <div className="rito"><span className="lbl">Caminho</span><ol>{rito.caminho.map((c) => <li key={c}>{c}</li>)}</ol>{rito.prazos && <small>{rito.prazos}</small>}</div>
                  <p style={{ fontSize: 13 }}><b>Parecer da AGU:</b> risco jurídico <b className={jur.risco >= 0.25 ? 'down' : jur.risco >= 0.12 ? '' : 'up'}>{rotuloRisco(jur.risco)}</b>. <span className="muted">{jur.motivo}{jur.pdl ? ' O Congresso pode sustar o decreto (art. 49, V).' : ''}{jur.tcu ? ' Passa pelo crivo do TCU.' : ''}</span></p>
                  {m.base && <p className="dim" style={{ fontSize: 12.5 }}>{m.base}</p>}
                  {(() => { const t = custoTeto(s, m.id); return t.custo > 0 ? (
                    <p style={{ fontSize: 13 }} className={t.estoura ? 'down' : 'muted'}>{t.estoura ? `Estoura o limite de despesas: cria ${f(t.custo, 2)}% do PIB em gasto e ${t.folga > 0 ? `só restam ${f(t.folga, 2)}%` : 'não há folga'} neste ano. O risco-país vai subir.` : `Cabe no limite de despesas: usa ${f(t.custo, 2)}% do PIB dos ${f(t.folga, 2)}% de folga deste ano.`}</p>
                  ) : null; })()}
                  {(m.tipo === 'PEC' || m.tipo === 'PLP') && s.mes < 12 && <p className="up" style={{ fontSize: 13 }}>Lua de mel: até dezembro de 2027 o Congresso dá apoio extra a reformas.</p>}
                  {(chanceGaveta(s, m.tipo) > 0.1 || chanceGavetaSenado(s, m.tipo) > 0.1) && <p className="muted" style={{ fontSize: 13 }}>Chance de ficar sem pauta: <b className="num">{Math.round(chanceGaveta(s, m.tipo) * 100)}%</b> na Câmara ({s.presCamara.p}) e <b className="num">{Math.round(chanceGavetaSenado(s, m.tipo) * 100)}%</b> no Senado ({s.presSenado.p}).</p>}
                  <ChipsEfeito ef={m.ef} />
                  <button className="btn gold wide" onClick={() => onAssinar(m.id)}>{m.tipo === 'Decreto' || m.tipo === 'MP' ? 'Assinar' : 'Assinar e articular os votos'}</button>
                </>
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/* ===================== ARTICULAÇÃO ===================== */
export function Articulacao({ s, id, onEmenda, onVotar, onRetirar }: { s: EstadoJogo; id: string; onEmenda: (p: string) => void; onVotar: () => void; onRetirar: () => void }) {
  const m = M[id];
  const tipo = m.tipo as Instrumento;
  const prev = previsao(s, m.ideo, tipo);
  const ind = bancadasDivididas(s, m.ideo, tipo).slice(0, 5);
  const { dep } = parlamento(s);
  const probs = useMemo(() => dep.map((d) => probSim(d, m.ideo, tipo, { rel: s.rel, aprov: s.op.aprov })), [dep, m.ideo, tipo, s.rel, s.op.aprov]);
  const cores = useCallback((i: number) => (probs[i] > 0.62 ? 'var(--sim)' : probs[i] < 0.38 ? 'var(--nao)' : 'var(--abst)'), [probs]);
  const chance = prev.camara.chance * prev.senado.chance;
  return (
    <Modal>
      <div className="between" style={{ alignItems: 'flex-start' }}>
        <div><div className="lbl">Articulação · antes do plenário</div><h2 style={{ marginTop: 6 }}>{m.n}</h2></div>
        <span className={`pill ${m.tipo}`}>{m.tipo}</span>
      </div>
      <Hemiciclo cores={cores} rotulo={String(Math.round(prev.camara.mean))} sub={prev.camara.quorum.maioriaSimples ? 'sim previstos · maioria dos presentes' : `sim previstos · precisa de ${prev.camara.quorum.minSim}`} versao={s.rel} />
      <div className="legend" style={{ marginTop: 0 }}><span><i style={{ background: 'var(--sim)' }} />Provável sim</span><span><i style={{ background: 'var(--abst)' }} />Indeciso</span><span><i style={{ background: 'var(--nao)' }} />Provável não</span></div>
      <div className="deltas">
        <div><span>Câmara</span><b className="num" style={{ color: corChance(prev.camara.chance) }}>{Math.round(prev.camara.chance * 100)}%</b></div>
        <div><span>Senado</span><b className="num" style={{ color: corChance(prev.senado.chance) }}>{Math.round(prev.senado.chance * 100)}%</b></div>
        <div><span>Regra</span><b style={{ fontSize: 13 }}>{prev.camara.quorum.rotulo}</b></div>
        <div><span>Chance total</span><b className="num" style={{ color: corChance(chance) }}>{Math.round(chance * 100)}%</b></div>
      </div>
      <div>
        <div className="between" style={{ marginBottom: 2 }}><h3>Bancadas divididas</h3><span className="num muted" style={{ fontSize: 13 }}>Capital político: {Math.round(s.cp)}</span></div>
        {ind.length ? ind.map((x) => (
          <div className="swing" key={x.p.id}>
            <div><span className="dot" style={{ background: x.p.cor }} /><b>{x.p.id}</b> <span className="muted" style={{ fontSize: 13 }}>≈ {Math.round(x.sim)} de {x.p.cad} votam sim · {x.p.sen} senadores</span></div>
            <button className="btn ghost sm" disabled={s.cp < 5} onClick={() => onEmenda(x.p.id)}>Emendas · 5 CP</button>
          </div>
        )) : <p className="muted" style={{ fontSize: 14, padding: '8px 0' }}>Nenhuma bancada em cima do muro: os votos já estão definidos.</p>}
      </div>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn ghost" onClick={onRetirar}>Retirar de pauta</button>
        <button className="btn gold" onClick={onVotar}>Levar ao plenário</button>
      </div>
    </Modal>
  );
}

/* ===================== VOTAÇÃO ===================== */
const NOME_VOTO = { s: 'SIM', n: 'NÃO', a: 'abstenção', x: 'ausente' } as const;
export function Votacao({ s, titulo, sub, t, onFim }: { s: EstadoJogo; titulo: string; sub?: string; t: Tramitacao; onFim: () => void }) {
  const r = primeiraVotacao(t)!;
  const casa = r.casa;
  const N = casa === 'camara' ? 513 : 81;
  const parl = casa === 'camara' ? parlamento(s).dep : parlamento(s).sen;
  const votos = r.votos;
  const ordem = useMemo(() => votos.map((_, i) => i).sort(() => Math.random() - 0.5), [votos]);
  const [idx, setIdx] = useState(0);
  const [tip, setTip] = useState('');
  const raf = useRef(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setIdx(N); return; }
    const inicio = setTimeout(() => {
      const passo = () => { setIdx((i) => { const n = Math.min(N, i + (N > 200 ? 7 : 2)); if (n < N) raf.current = requestAnimationFrame(passo); return n; }); };
      raf.current = requestAnimationFrame(passo);
    }, 400);
    return () => { clearTimeout(inicio); cancelAnimationFrame(raf.current); };
  }, [N]);
  const mostrados = useMemo(() => new Set(ordem.slice(0, idx)), [ordem, idx]);
  const cont = { s: 0, n: 0, a: 0, x: 0 };
  mostrados.forEach((i) => cont[votos[i]]++);
  const cores = useCallback((i: number) => (mostrados.has(i) ? (votos[i] === 's' ? 'var(--sim)' : votos[i] === 'n' ? 'var(--nao)' : votos[i] === 'a' ? 'var(--abst)' : 'var(--line2)') : 'var(--vazio)'), [mostrados, votos]);
  const fim = idx >= N;
  const secreto = r.quorum.secreto;
  const primeira = t.etapas.find((e) => e.r === r)!;
  return (
    <Modal>
      <div><div className="lbl" style={{ color: 'var(--red)' }}>● {t.tipo === 'IMP' || t.tipo === 'DEN' ? 'Votação histórica' : 'Em votação'}</div><h2 style={{ marginTop: 6 }}>{titulo}</h2><div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{sub ? `${sub} · ` : ''}{primeira.nome} · {r.quorum.rotulo}</div></div>
      <Hemiciclo n={N} cores={cores} rotulo={fim ? String(cont.s) : String(N - idx)} sub={fim ? 'votos sim' : 'faltam votar'} versao={idx} onToque={fim && !secreto ? (i) => { const d = parl[i]; setTip(`${d.nome} (${d.p}-${d.uf}) · ${NOME_VOTO[votos[i]]}`); } : undefined} />
      <div className="placar"><div className="s"><b>{cont.s}</b><span className="lbl">Sim</span></div><div className="n"><b>{cont.n}</b><span className="lbl">Não</span></div><div className="a"><b>{cont.a}</b><span className="lbl">Abst.</span></div></div>
      <div className="tip">{tip || (fim ? (secreto ? 'Votação secreta: os votos individuais não são divulgados.' : `Toque num${casa === 'camara' ? ' deputado' : ' senador'} para ver o voto.`) : `Faltam ${N - idx} ${casa === 'camara' ? 'deputados' : 'senadores'}.`)}</div>
      {fim && (
        <>
          <div className="etapas">{t.etapas.map((e, i) => (
            <div className="etapa" key={i}>
              <span>{e.nome}</span>
              {e.r ? <span className="num"><b className={e.ok ? 'up' : 'down'}>{e.ok ? 'Aprovada' : 'Rejeitada'}</b> · {e.r.sim} a {e.r.nao}{e.r.ausentes ? ` · ${e.r.ausentes} ausentes` : ''}</span> : <span className="muted" style={{ fontSize: 12.5, textAlign: 'right', maxWidth: '62%' }}>{e.txt}</span>}
            </div>
          ))}</div>
          <div className={`resultado ${t.favoravel ? 'ok' : 'no'}`}>{t.rotulo}</div>
          {!t.aprovada && t.parouEm && <p className="muted" style={{ textAlign: 'center', fontSize: 13 }}>Parou em: {t.parouEm}.</p>}
        </>
      )}
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        {!fim ? <button className="btn ghost" onClick={() => { cancelAnimationFrame(raf.current); setIdx(N); }}>Pular contagem</button> : <button className="btn gold" onClick={onFim} autoFocus>Continuar</button>}
      </div>
    </Modal>
  );
}

/* ===================== SANÇÃO OU VETO ===================== */
export function Sancao({ s, a, onDecidir, onDepois }: { s: EstadoJogo; a: Autografo; onDecidir: (vetados: string[], total: boolean, motivo: 'inconst' | 'interesse') => void; onDepois: () => void }) {
  const [vet, setVet] = useState<string[]>(() => a.acrescimos.filter((d) => d.inconst).map((d) => d.id));
  const [motivo, setMotivo] = useState<'inconst' | 'interesse'>('interesse');
  const prazo = dataMes(a.mes + 1);
  const origem = a.origem === 'governo' ? 'Projeto do governo' : a.origem === 'mp' ? 'Projeto de lei de conversão de MP' : 'Projeto de iniciativa do Congresso';
  const toggle = (id: string) => setVet((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  return (
    <Modal>
      <div><div className="lbl">Sanção ou veto · art. 66</div><h2 style={{ marginTop: 6 }}>{a.titulo}</h2><div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{origem} · prazo de 15 dias úteis, até {prazo}. Sem decisão, vale a sanção tácita.</div></div>
      <p className="muted" style={{ fontSize: 14 }}>{a.d}</p>
      {a.ef && <ChipsEfeito ef={a.ef} />}
      {a.inconst && <p style={{ fontSize: 13 }}><b>AGU:</b> <span className="muted">{a.inconst}</span></p>}
      {a.acrescimos.length > 0 ? (
        <div className="stack" style={{ gap: 8 }}>
          <div className="lbl">Dispositivos incluídos pelo Congresso · marque o que vetar</div>
          {a.acrescimos.map((d) => (
            <label key={d.id} className={`opt disp${vet.includes(d.id) ? ' vetado' : ''}`}>
              <span className="row" style={{ gap: 10, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <input type="checkbox" checked={vet.includes(d.id)} onChange={() => toggle(d.id)} style={{ marginTop: 4 }} />
                <span className="stack" style={{ gap: 4 }}><b>{d.t}</b><small>{d.d}</small>{d.inconst && <small className="down">AGU recomenda vetar: {d.inconst}</small>}<ChipsEfeito ef={d.ef} /></span>
              </span>
            </label>
          ))}
          <p className="dim" style={{ fontSize: 12.5 }}>O veto parcial só alcança artigo, parágrafo, inciso ou alínea inteiros (art. 66, §2º). Cada veto irrita a base, e o Congresso pode derrubá-lo com 257 deputados e 41 senadores.</p>
        </div>
      ) : <p className="muted" style={{ fontSize: 14 }}>O Congresso aprovou o texto sem incluir dispositivos novos.</p>}
      <div className="lp-alt-j"><span className="lbl">Fundamento do veto</span>
        <div className="row" style={{ gap: 6 }}>
          <button className={`fchip`} aria-pressed={motivo === 'interesse'} onClick={() => setMotivo('interesse')}>Contrário ao interesse público</button>
          <button className={`fchip`} aria-pressed={motivo === 'inconst'} onClick={() => setMotivo('inconst')}>Inconstitucional</button>
        </div>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn ghost" onClick={onDepois}>Decidir depois</button>
        {a.origem !== 'mp' && <button className="btn ghost" onClick={() => onDecidir([], true, motivo)}>Vetar tudo</button>}
        <button className="btn gold" onClick={() => onDecidir(vet, false, motivo)}>{vet.length ? `Sancionar com ${vet.length} veto${vet.length > 1 ? 's' : ''}` : 'Sancionar'}</button>
      </div>
    </Modal>
  );
}

/* ===================== INDICAÇÃO E SABATINA ===================== */
export function IndicacaoModal({ s, ind, onIndicar, onFechar }: { s: EstadoJogo; ind: Indicacao; onIndicar: (i: number) => void; onFechar: () => void }) {
  const cargo = ind.cargo === 'STF' ? 'Ministro do Supremo Tribunal Federal' : 'Procurador-Geral da República';
  const regra = ind.cargo === 'STF' ? 'Brasileiro nato, de 35 a 70 anos, com notável saber jurídico e reputação ilibada (art. 101). Fica até os 75 anos.' : 'Integrante da carreira do Ministério Público da União, com mais de 35 anos. Mandato de dois anos, com recondução permitida (art. 128, §1º).';
  return (
    <Modal onFechar={onFechar}>
      <div className="between" style={{ alignItems: 'flex-start' }}>
        <div><div className="lbl">Indicação · {ind.vaga}</div><h2 style={{ marginTop: 6 }}>{cargo}</h2></div>
        <button className="xbtn" onClick={onFechar} aria-label="Fechar">✕</button>
      </div>
      <p className="muted" style={{ fontSize: 14 }}>{regra} O nome passa por sabatina na CCJ e precisa de 41 votos no plenário do Senado, em votação secreta.{ind.tentativa ? ' O Senado já rejeitou uma indicação sua para esta vaga.' : ''}</p>
      <div className="stack" style={{ gap: 8 }}>
        {ind.candidatos.map((c, i) => {
          const ch = previsao(s, c.ideo, 'SAB', c.vies).senado.chance;
          return (
            <button key={i} className="opt" onClick={() => onIndicar(i)}>
              <span className="row" style={{ gap: 12, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <Caricatura semente={`cand:${c.nome}`} fem={c.fem} cor="#8a8f98" humor={0.2} tamanho={48} />
                <span className="stack" style={{ gap: 3 }}><b>{c.nome}</b><small style={{ color: 'var(--ink)' }}>{c.perfil}</small><small>{c.d}</small><small className="num" style={{ color: corChance(ch) }}>Chance no Senado: {Math.round(ch * 100)}%</small></span>
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}

/* ===================== FECHAMENTO DO MÊS ===================== */
export function Resumo({ s, fech, onFechar }: { s: EstadoJogo; fech: FechamentoMes; onFechar: () => void }) {
  const e = s.econ, a = fech.antes.econ;
  const L: [string, number, number, 1 | -1][] = [['Aprovação', s.op.aprov - fech.antes.aprov, 1, 1], ['PIB', e.crescimento - a.crescimento, 2, 1], ['Inflação', e.ipca - a.ipca, 2, -1], ['Desemprego', e.desemprego - a.desemprego, 2, -1], ['Dólar', e.cambio - a.cambio, 2, -1], ['Dívida bruta', e.dbgg - a.dbgg, 2, -1]];
  const mov = GRUPOS.map((g) => ({ g, d: s.op.ag[g.id] - fech.antes.ag[g.id] })).filter((x) => Math.abs(x.d) >= 1).sort((p, q) => Math.abs(q.d) - Math.abs(p.d)).slice(0, 4);
  const news = s.feed.filter((i) => i.mes === fech.fechado && i.k === 'm').slice(0, 3);
  return (
    <Modal>
      <div><div className="lbl">Fechamento do mês</div><h2 style={{ marginTop: 6 }}>{dataMes(fech.fechado).replace(/^./, (c) => c.toUpperCase())}</h2></div>
      <div className="deltas">{L.map(([n, d, c, b]) => <div key={n}><span>{n}</span><b className={`num ${cor(d, b)}`}>{sinal(d, c)}</b></div>)}</div>
      {fech.explicacao.length > 0 && <div><div className="lbl" style={{ marginBottom: 6 }}>Por que a aprovação mudou</div><div className="chips-row">{fech.explicacao.slice(0, 4).map((x) => <span key={x.fator} className={`chipg ${x.delta > 0 ? 'g' : 'p'}`}>{sinal(x.delta, 1)} {x.nome}</span>)}</div></div>}
      {mov.length > 0 && <div><div className="lbl" style={{ marginBottom: 6 }}>Quem sentiu</div><div className="chips-row">{mov.map((x) => <span key={x.g.id} className={`chipg ${x.d > 0 ? 'g' : 'p'}`}>{sinal(x.d, 0)} {x.g.nome}</span>)}</div></div>}
      {fech.copom && <p>Copom: Selic {fech.copom.para < fech.copom.de ? 'cai para' : fech.copom.para > fech.copom.de ? 'sobe para' : 'fica em'} <b className="num">{f(fech.copom.para, 2)}%</b>. {fech.copom.motivo}.</p>}
      {fech.muni && <div className="decidido"><b>Eleições municipais:</b> {fech.muni.bom ? `aliados vencem em ${fech.muni.cap} capitais. A base ganha força e você recebe 10 de capital político.` : `derrota, com só ${fech.muni.cap} capitais. Os aliados esfriam.`}</div>}
      {fech.avisos.length > 0 && <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, display: 'flex', flexDirection: 'column', gap: 4 }}>{fech.avisos.map((t, i) => <li key={i}>{t}</li>)}</ul>}
      {news.length > 0 && <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, display: 'flex', flexDirection: 'column', gap: 4 }} className="muted">{news.map((n, i) => <li key={i}>{n.txt}</li>)}</ul>}
      {s.ev && <div className="decidido" style={{ borderColor: 'color-mix(in srgb, var(--red) 40%, transparent)' }}><b style={{ color: 'var(--red)' }}>Nova crise:</b> {s.ev.t}</div>}
      <button className="btn gold wide" onClick={onFechar} autoFocus>Começar {dataMes(s.mes)}</button>
    </Modal>
  );
}

/* ===================== FIM DE MANDATO ===================== */
export function Final({ s, onNovo, onLista }: { s: EstadoJogo; onNovo: () => void; onLista: () => void }) {
  const n = notaFinal(s);
  const e = s.econ;
  const u = s.urna;
  const turno = u ? (u.foiAo2 ? ' no 2º turno' : ' no 1º turno') : '';
  const t = s.fim!.tipo === 'impeachment' ? `Afastado em ${dataMes(s.mes)}`
    : u?.sucessor ? (u.venceu ? `Seu sucessor venceu${turno}, com ${f(s.fim!.pct!)}%` : `Seu campo perdeu${turno}: ${f(s.fim!.pct!)}%`)
    : s.fim!.tipo === 'eleito' ? `Reeleito${turno} com ${f(s.fim!.pct!)}% dos votos válidos` : `Derrotado${turno}: ${f(s.fim!.pct!)}% dos votos válidos`;
  return (
    <Modal>
      <div className="final-img" style={{ ['--img' as string]: `url(/arte/${s.fim!.tipo === 'impeachment' ? 'congresso' : 'eleicao'}.webp)` }} aria-hidden="true">
        <FundoVideo src={`/arte/video/${s.fim!.tipo === 'impeachment' ? 'congresso' : 'eleicao'}.mp4`} poster={`/arte/${s.fim!.tipo === 'impeachment' ? 'congresso' : 'eleicao'}.webp`} />
      </div>
      <div className="lbl">Fim de mandato · {s.nome} ({s.partido}) · 5 de janeiro de 2031</div>
      <h2>{t}</h2>
      {s.fim!.motivo && <p className="muted" style={{ fontSize: 14 }}>{s.fim!.motivo}</p>}
      <div className="row" style={{ alignItems: 'flex-end', gap: 18 }}><div className="nota">{n.letra}</div><div><div className="num" style={{ fontSize: 24, fontWeight: 700 }}>{n.nota} pontos</div><div className="muted" style={{ fontSize: 13 }}>Aprovação final {Math.round(s.op.aprov)}% · PIB médio {f(n.pibM)}%</div></div></div>
      <div className="deltas d4"><div><span>Inflação</span><b className="num">{f(e.ipca)}%</b></div><div><span>Desemprego</span><b className="num">{f(e.desemprego)}%</b></div><div><span>Dívida</span><b className="num">{f(e.dbgg)}%</b></div><div><span>Promessas</span><b className="num">{n.cumpridos}/{s.comp.length}</b></div></div>
      <ResultadoEleicao s={s} />
      <div className="carimbos">{n.carimbos.map(([c, k]) => <span key={c} className={`carimbo ${k}`}>{c}</span>)}</div>
      <div className="row"><button className="btn ghost" onClick={onLista}>Meus mandatos</button><button className="btn gold" style={{ flex: 1 }} onClick={onNovo}>Novo mandato</button></div>
    </Modal>
  );
}

export { P };
