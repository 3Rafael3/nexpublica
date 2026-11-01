/**
 * Jogador automático usado nos testes: assina o que pedirem e deixa o Congresso, o STF e o TCU agirem.
 * Reproduz a ordem do fim de mês da interface.
 */
import {
  agendaCongresso, aplicarDenuncia, aplicarImpeachment, aplicarMP, aplicarPDL, aplicarSabatina, aplicarTramitacao, aplicarVeto, assinar, avancarMes,
  deveTerminar, eleicao, impedimento, prepararMes, resolverEvento, sancionar, tramitar, tramitarEspecial, type EstadoJogo,
} from './jogo';
import { M } from './dados';

export function jogarMes(s0: EstadoJogo, id: string | null, opts: { vetaAcrescimos?: boolean } = {}): EstadoJogo {
  let s = s0;
  if (s.ev && s.evRes == null) { const i = s.ev.o.findIndex((o) => !o.cpMin || s.cp >= o.cpMin); s = resolverEvento(s, Math.max(0, i)); }
  for (const ind of [...s.indicacoes]) {
    const c = ind.candidatos[1];
    s = aplicarSabatina(s, ind.cargo, 1, tramitarEspecial(s, 'SAB', c.ideo, c.vies));
  }
  if (id && !impedimento(s, id) && !s.medida) {
    const r = assinar(s, id); s = r.s;
    if (r.precisaVotar) s = aplicarTramitacao(s, id, tramitar(s, M[id].ideo, M[id].tipo, id));
  }
  for (const a of [...s.autografos]) s = sancionar(s, a.n, opts.vetaAcrescimos ? a.acrescimos.map((d) => d.id) : [], false, 'interesse');
  const ag = agendaCongresso(s); s = ag.s;
  for (const it of ag.itens) {
    if (it.k === 'mp') s = aplicarMP(s, it.id, tramitar(s, M[it.id].ideo, 'MPV', it.id));
    else if (it.k === 'veto') { const v = s.vetos.find((x) => x.n === it.n); if (v) s = aplicarVeto(s, it.n, tramitarEspecial(s, 'VETO', v.ideo, v.vies)); }
    else s = aplicarPDL(s, it.id, tramitarEspecial(s, 'PDL', M[it.id].ideo, 0.3));
  }
  const r = avancarMes(s); s = r.s;
  if (r.fech.pedeImpeachment) s = aplicarImpeachment(s, tramitarEspecial(s, 'IMP', s.ideo));
  else if (r.fech.pedeDenuncia) s = aplicarDenuncia(s, tramitarEspecial(s, 'DEN', s.ideo));
  if (s.fim) return s;
  if (deveTerminar(s)) return eleicao(s);
  return prepararMes(s);
}
