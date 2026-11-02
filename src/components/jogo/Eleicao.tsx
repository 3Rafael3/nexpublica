'use client';
import { Caricatura } from '@/components/ui/Caricatura';
import GraficoPro from '@/components/ui/GraficoPro';
import { REGIOES, SIGLAS_UF, UF_DADOS, porRegiao } from '@/engine/eleicao';
import { ELEICAO_MES, P } from '@/engine/dados';
import { candidatos2030, f, mapaEleitoral, type EstadoJogo } from '@/engine/jogo';

/** Cor de um estado: verde quando o governo vence, vermelho quando perde; mais forte com margem maior. */
const corUF = (v: number) => {
  const m = Math.min(1, Math.abs(v - 50) / 25);
  return `color-mix(in srgb, ${v >= 50 ? 'var(--verde)' : 'var(--red)'} ${Math.round(28 + m * 62)}%, var(--panel2))`;
};

/** Mapa do Brasil em quadrados (um por UF, na posição aproximada), com a votação do governo. */
export function MapaUF({ uf, rotulo }: { uf: Record<string, number>; rotulo: string }) {
  const ganha = SIGLAS_UF.filter((k) => uf[k] >= 50).length;
  return (
    <figure className="mapa-uf" aria-label={`${rotulo}: governo vence em ${ganha} de 27 estados`}>
      <div className="mapa-grade">
        {SIGLAS_UF.map((k, i) => {
          const u = UF_DADOS[k];
          return (
            <div key={k} className="mapa-q" title={`${u.nome}: ${f(uf[k])}% para o governo`}
              style={{ gridColumn: u.pos[0] + 1, gridRow: u.pos[1] + 1, background: corUF(uf[k]), animationDelay: `${i * 25}ms` }}>
              <b>{k}</b><small className="num">{Math.round(uf[k])}</small>
            </div>
          );
        })}
      </div>
      <figcaption>{rotulo} · governo vence em {ganha} de 27 estados · números em % dos votos válidos</figcaption>
    </figure>
  );
}

function Regioes({ uf }: { uf: Record<string, number> }) {
  const r = porRegiao(uf);
  return (
    <div className="regioes">
      {REGIOES.map((g) => (
        <div key={g} className="regiao">
          <span>{g}</span>
          <div className="regiao-b"><i style={{ width: `${r[g]}%` }} /><span className="meio" /></div>
          <b className={`num ${r[g] >= 50 ? 'up' : 'down'}`}>{f(r[g])}%</b>
        </div>
      ))}
    </div>
  );
}

function Duelo({ s, gov, nomeGov, nomeOpo, partidoOpo }: { s: EstadoJogo; gov: number; nomeGov: string; nomeOpo: string; partidoOpo: string }) {
  return (
    <div className="duelo">
      <div className="duelo-l">
        <Caricatura semente={`cand:${nomeGov}`} cor={P[s.partido]?.cor} humor={(gov - 50) / 10} tamanho={64} />
        <b>{nomeGov}</b><small>{s.partido}</small>
        <span className={`num duelo-v ${gov >= 50 ? 'up' : ''}`}>{f(gov)}%</span>
      </div>
      <span className="duelo-x">×</span>
      <div className="duelo-l">
        <Caricatura semente={`cand:${nomeOpo}`} cor={P[partidoOpo]?.cor} humor={(50 - gov) / 10} tamanho={64} />
        <b>{nomeOpo}</b><small>{partidoOpo}</small>
        <span className={`num duelo-v ${gov < 50 ? 'up' : ''}`}>{f(100 - gov)}%</span>
      </div>
    </div>
  );
}

/** Aba País: a corrida de 2030, com pesquisas mensais e o mapa projetado pela última pesquisa. */
export function CorridaEleitoral({ s }: { s: EstadoJogo }) {
  const ps = s.pesquisas ?? [];
  if (s.urna || !ps.length) return null;
  const c = candidatos2030(s);
  const ult = ps[ps.length - 1];
  const uf = mapaEleitoral(s, ult.gov);
  return (
    <section className="card">
      <div className="head"><h2>Corrida de 2030</h2><span className="pill sim">pesquisa simulada · margem de 2 pontos</span></div>
      <p className="muted" style={{ fontSize: 13.5, marginBottom: 10 }}>2º turno, votos válidos. Eleição em {ELEICAO_MES - s.mes} {ELEICAO_MES - s.mes === 1 ? 'mês' : 'meses'}. {s.podeReeleger ? 'Você disputa a reeleição.' : `Você não pode concorrer ao terceiro mandato seguido (art. 14, §5º): o candidato do governo é ${c.candidato.nome}.`}</p>
      <Duelo s={s} gov={ult.gov} nomeGov={c.candidato.nome} nomeOpo={c.oponente.nome} partidoOpo={c.oponente.partido} />
      <GraficoPro serie={{ hist: ps.map((x) => x.gov), rotulo: `${c.candidato.nome} no 2º turno · faixa: empate técnico`, casas: 0, faixa: [48, 52], cor: 'var(--verde)', inicio: ps[0].mes }} altura={170} />
      <MapaUF uf={uf} rotulo="Projeção pela última pesquisa" />
      <Regioes uf={uf} />
      <details className="help"><summary>Como funciona</summary><p>O mapa parte do resultado real do 2º turno de 2022 em cada estado (TSE) e soma a força do governo: aprovação dos últimos meses, crescimento, inflação e promessas cumpridas. Regiões onde os grupos que mais pesam ali (os mais pobres no Nordeste, o agro no Centro-Oeste, a classe média no Sudeste) aprovam você acima da média se inclinam a seu favor.</p></details>
    </section>
  );
}

/** Tela final: os dois turnos e o mapa do turno decisivo. */
export function ResultadoEleicao({ s }: { s: EstadoJogo }) {
  const u = s.urna;
  if (!u || !u.uf || !u.oponente) return null;
  const gov = u.turno2 ?? u.turno1;
  return (
    <div className="resultado-el">
      <div className="lbl">1º turno · 6 de outubro de 2030</div>
      <div className="turno1">
        <div><span>{u.candidato}</span><i style={{ width: `${u.turno1}%`, background: 'var(--verde)' }} /><b className="num">{f(u.turno1)}%</b></div>
        <div><span>{u.oponente}</span><i style={{ width: `${u.opo1 ?? 0}%`, background: 'var(--red)' }} /><b className="num">{f(u.opo1 ?? 0)}%</b></div>
        <div><span>Outros candidatos</span><i style={{ width: `${100 - u.turno1 - (u.opo1 ?? 0)}%`, background: 'var(--dim)' }} /><b className="num">{f(100 - u.turno1 - (u.opo1 ?? 0))}%</b></div>
      </div>
      {u.turno2 != null && <><div className="lbl" style={{ marginTop: 10 }}>2º turno · 27 de outubro de 2030</div><Duelo s={s} gov={u.turno2} nomeGov={u.candidato!} nomeOpo={u.oponente} partidoOpo={u.oponentePartido ?? ''} /></>}
      <MapaUF uf={u.uf} rotulo={u.turno2 != null ? 'Resultado do 2º turno por estado' : 'Resultado do 1º turno por estado'} />
      <Regioes uf={u.uf} />
      <p className="dim" style={{ fontSize: 12 }}>{gov >= 50 ? 'Vitória' : 'Derrota'} simulada pelo jogo, a partir do mapa real de 2022.</p>
    </div>
  );
}
