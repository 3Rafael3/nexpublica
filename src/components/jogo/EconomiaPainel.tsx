'use client';
import { useMemo, useState } from 'react';
import { Grafico, Spark } from '@/components/ui/basicos';
import {
  ALIQ_DECRETO, DOTACAO_DECRETO, LIMITE_DOTACAO, TETO_DESPESA_NOVA, comparar, dataMes, f, projetarEstado, type EstadoJogo, type Previa,
} from '@/engine/jogo';
import {
  DESPESAS, MESES_COPOM, NOME_DESPESA, NOME_RECEITA, RECEITAS, emReais, totalDespesa, totalReceita, type DespesaId, type ReceitaId,
} from '@/engine/economia';
import { DADOS_REAIS, MARCOS_LEGAIS } from '@/engine/fontes';

type Acoes = {
  aliquota: (k: ReceitaId, v: number) => void;
  dotacao: (k: DespesaId, v: number) => void;
  selic: (v: number | null) => void;
  reservas: (v: number) => void;
};

const sinal = (n: number, d = 1) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${f(Math.abs(n), d)}`;
const corDelta = (n: number, bom: 1 | -1) => (Math.abs(n) < 0.005 ? 'muted' : n * bom > 0 ? 'up' : 'down');

function Kpi({ rot, v, d, bom, hist, tag = 'simulado' }: { rot: string; v: string; d: number; bom: 1 | -1 | 0; hist: number[]; tag?: string }) {
  return (
    <div className="kpi">
      <div className="between"><span className="lbl">{rot}</span><span className="pill sim">{tag}</span></div>
      <span className="v">{v}</span>
      <span className={`d ${bom === 0 ? 'muted' : corDelta(d, bom)}`}>{sinal(d, 2)} no mês</span>
      <Spark dados={hist} />
    </div>
  );
}

function Decomposicao({ itens, escala, unidade }: { itens: { nome: string; v: number }[]; escala: number; unidade: string }) {
  return (
    <div className="decomp">
      {itens.map((x) => {
        const w = Math.min(50, (Math.abs(x.v) / escala) * 50);
        return (
          <div className="decomp-l" key={x.nome}>
            <span>{x.nome}</span>
            <div className="decomp-b" aria-hidden="true"><i style={{ left: x.v >= 0 ? '50%' : `${50 - w}%`, width: `${w}%`, background: x.v >= 0 ? 'var(--ouro)' : 'var(--azul)' }} /></div>
            <span className="num" style={{ textAlign: 'right' }}>{sinal(x.v, 2)}{unidade}</span>
          </div>
        );
      })}
    </div>
  );
}

function PreviaLinha({ p }: { p: Previa[] | null }) {
  if (!p) return null;
  const a = p[1];
  return (
    <div className="previa">
      <span className="lbl" style={{ fontSize: 10 }}>Em 12 meses, contra não mexer</span>
      <span>IPCA <b className={`num ${corDelta(a.ipca, -1)}`}>{sinal(a.ipca, 2)}</b></span>
      <span>PIB <b className={`num ${corDelta(a.pib, 1)}`}>{sinal(a.pib, 2)}</b></span>
      <span>Primário <b className={`num ${corDelta(a.primario, 1)}`}>{sinal(a.primario, 2)}</b></span>
      <span>Dívida <b className={`num ${corDelta(a.dbgg, -1)}`}>{sinal(a.dbgg, 2)}</b></span>
      <span className="dim" style={{ fontSize: 11.5 }}>em pontos percentuais · projeção sem choques</span>
    </div>
  );
}

function Alavanca({ titulo, nota, atual, min, max, usado, onAplicar, previa }: {
  titulo: string; nota: string; atual: number; min: number; max: number; usado: boolean; onAplicar: (v: number) => void; previa: (v: number) => Previa[];
}) {
  const [alvo, setAlvo] = useState(atual);
  const mudou = Math.abs(alvo - atual) > 0.001;
  const p = useMemo(() => (mudou ? previa(alvo) : null), [alvo, mudou, previa]);
  const passo = (d: number) => setAlvo((x) => Math.max(min, Math.min(max, Math.round((x + d) * 100) / 100)));
  return (
    <div className="alav">
      <div style={{ minWidth: 0 }}>
        <b style={{ fontSize: 14 }}>{titulo}</b>
        <div className="muted" style={{ fontSize: 12.5 }}>{nota}</div>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <div className="stepper">
          <button onClick={() => passo(-0.05)} disabled={usado || alvo <= min} aria-label={`Reduzir ${titulo}`}>−</button>
          <span>{Math.round(alvo * 100)}%</span>
          <button onClick={() => passo(0.05)} disabled={usado || alvo >= max} aria-label={`Aumentar ${titulo}`}>+</button>
        </div>
        <button className="btn gold sm" disabled={!mudou || usado} onClick={() => onAplicar(alvo)}>{usado ? 'Feito este mês' : 'Decretar'}</button>
      </div>
      <PreviaLinha p={p} />
    </div>
  );
}

export default function EconomiaPainel({ s, acoes }: { s: EstadoJogo; acoes: Acoes }) {
  const e = s.econ;
  const h = s.hist;
  const ult = (a: number[]) => (a.length > 1 ? a[a.length - 1] - a[a.length - 2] : 0);
  const proj = useMemo(() => projetarEstado(s, 12), [s]);
  const proxCopom = (() => { for (let i = s.mes + 1; i < s.mes + 13; i++) if (MESES_COPOM.includes(i % 12)) return i; return s.mes + 1; })();
  const taylor = e.neutroReal + e.expectativa + 1.5 * (e.expectativa - s.pol.meta) + 0.5 * e.hiato;
  const [pedido, setPedido] = useState(Math.round(e.selic * 4) / 4);
  const ci = e.causasInflacao, ca = e.causasAtividade;
  const R = totalReceita(e), D = totalDespesa(e);
  const prevAliq = (k: ReceitaId) => (v: number) => comparar(s, (c) => { c.pol.aliquota[k] = v; });
  const prevDot = (k: DespesaId) => (v: number) => comparar(s, (c) => { c.pol.dotacao[k] = v; });
  const notaAliq: Record<string, string> = {
    ipi: 'Indústria. Aumento só vale em 90 dias (noventena). Mexe em preço e atividade.',
    iof: 'Crédito, câmbio e seguros. Vale na hora. Encarece empréstimos.',
    importacao: 'Tarifas de importação. Vale na hora. Mexe em preços e na balança comercial.',
  };
  const notaDot: Record<string, string> = {
    saude: 'Piso constitucional: não pode cair abaixo do orçamento atual.',
    educacao: 'Piso constitucional: não pode cair abaixo do orçamento atual.',
    investimento: 'Obras federais. Acelera o PIB agora e amplia a capacidade depois.',
    outras: 'Custeio da máquina. Contingenciar ajuda a meta, desagrada servidores.',
  };

  return (
    <>
      <div className="kpis">
        <Kpi rot="PIB, 12 meses" v={`${f(e.crescimento)}%`} d={ult(h.pib)} bom={1} hist={h.pib} />
        <Kpi rot="Inflação (IPCA)" v={`${f(e.ipca)}%`} d={ult(h.ipca)} bom={-1} hist={h.ipca} />
        <Kpi rot="Selic" v={`${f(e.selic, 2)}%`} d={ult(h.selic)} bom={0} hist={h.selic} />
        <Kpi rot="Desemprego" v={`${f(e.desemprego)}%`} d={ult(h.desemprego)} bom={-1} hist={h.desemprego} />
        <Kpi rot="Dólar" v={`R$ ${f(e.cambio, 2)}`} d={ult(h.cambio)} bom={-1} hist={h.cambio} />
        <Kpi rot="Dívida bruta" v={`${f(e.dbgg)}%`} d={ult(h.dbgg)} bom={-1} hist={h.dbgg} />
        <Kpi rot="Primário" v={`${f(e.primario, 2)}%`} d={ult(h.primario)} bom={1} hist={h.primario} />
        <Kpi rot="Risco-país" v={`${Math.round(e.risco)} pts`} d={ult(h.risco)} bom={-1} hist={h.risco} />
      </div>

      <div className="g2e">
        <section className="card">
          <div className="head"><h2>Por que a inflação está em {f(e.ipca)}%</h2></div>
          <Grafico hist={h.ipca} proj={proj.map((x) => x.ipca)} faixa={[s.pol.meta - 1.5, s.pol.meta + 1.5]} rotulo="IPCA em 12 meses, com a faixa de tolerância da meta" />
          <p className="muted" style={{ fontSize: 13.5, margin: '12px 0 10px' }}>Para onde a inflação está sendo puxada neste mês, em pontos percentuais:</p>
          <Decomposicao escala={Math.max(1, ci.expectativas)} unidade="" itens={[
            { nome: 'Expectativas', v: ci.expectativas }, { nome: 'Atividade aquecida', v: ci.atividade }, { nome: 'Câmbio', v: ci.cambio },
            { nome: 'Choques de oferta', v: ci.choques }, { nome: 'Impostos sobre preços', v: ci.impostos }, { nome: 'Impulso fiscal', v: ci.fiscal },
          ]} />
          <details className="help"><summary>Como funciona</summary><p>A inflação caminha devagar em direção à soma desses fatores (curva de Phillips). Expectativas pesam mais: se o mercado acredita na meta, a inflação volta para ela. Economia acima do potencial, dólar subindo e choques de alimentos ou energia empurram para cima.</p></details>
        </section>

        <section className="card">
          <div className="head"><h2>O que move a atividade</h2></div>
          <Grafico hist={h.pib} proj={proj.map((x) => x.crescimento)} rotulo="PIB, crescimento em 12 meses" />
          <p className="muted" style={{ fontSize: 13.5, margin: '12px 0 10px' }}>Hiato do produto em {sinal(e.hiato, 2)}% · PIB potencial de {f(e.potencial, 2)}% ao ano · investimento em {f(e.fbcf)}% do PIB.</p>
          <Decomposicao escala={2} unidade="" itens={[
            { nome: 'Juros reais', v: ca.juros }, { nome: 'Política fiscal', v: ca.fiscal }, { nome: 'Confiança', v: ca.confianca },
            { nome: 'Commodities e mundo', v: ca.mundo }, { nome: 'Choques', v: ca.choques },
          ]} />
          <details className="help"><summary>Como funciona</summary><p>Juro real acima do neutro ({f(e.neutroReal)}%) esfria a economia; gasto público e corte de impostos aquecem. O crescimento de longo prazo depende do investimento, da informalidade e de reformas, que entram com defasagem.</p></details>
        </section>
      </div>

      <div className="g2e">
        <section className="card">
          <div className="head"><h2>Banco Central</h2><span className={`pill ${s.pol.bcAutonomo ? 'ok' : 'no'}`}>{s.pol.bcAutonomo ? 'Autônomo' : 'Sem autonomia'}</span></div>
          <div className="deltas">
            <div><span>Selic</span><b className="num">{f(e.selic, 2)}%</b></div>
            <div><span>Próximo Copom</span><b>{dataMes(proxCopom)}</b></div>
            <div><span>Os números pedem</span><b className="num">{f(Math.max(2, taylor), 2)}%</b></div>
            <div><span>Expectativa 12 meses</span><b className="num">{f(e.expectativa, 2)}%</b></div>
            <div><span>Meta (CMN)</span><b className="num">{f(s.pol.meta)}%</b></div>
            <div><span>Credibilidade</span><b className="num">{Math.round(e.credibilidadeBC)}/100</b></div>
          </div>
          {e.ultimoCopom && <p className="muted" style={{ fontSize: 13.5, marginTop: 12 }}>Última reunião ({dataMes(e.ultimoCopom.mes - 1)}): {f(e.ultimoCopom.de, 2)}% → {f(e.ultimoCopom.para, 2)}%. {e.ultimoCopom.motivo}.</p>}
          <div className="row" style={{ marginTop: 14 }}>
            <div className="stepper">
              <button onClick={() => setPedido((v) => Math.max(2, v - 0.25))} aria-label="Selic menor">−</button>
              <span>{f(pedido, 2)}%</span>
              <button onClick={() => setPedido((v) => Math.min(30, v + 0.25))} aria-label="Selic maior">+</button>
            </div>
            <button className="btn ghost sm" onClick={() => acoes.selic(pedido)} disabled={s.pol.pedidoSelic === pedido}>
              {s.pol.bcAutonomo ? 'Cobrar essa Selic do BC' : 'Definir a Selic'}
            </button>
            {s.pol.pedidoSelic !== null && <button className="btn ghost sm" onClick={() => acoes.selic(null)}>Retirar pedido</button>}
          </div>
          {s.pol.pedidoSelic !== null && <p className="dim" style={{ fontSize: 12.5, marginTop: 8 }}>Pedido em vigor: {f(s.pol.pedidoSelic, 2)}% para a reunião de {dataMes(proxCopom)}.</p>}
          <div className="row" style={{ marginTop: 14 }}>
            <span className="muted" style={{ fontSize: 13 }}>Sugerir venda de reservas:</span>
            {[10, 20, 30].map((v) => <button key={v} className="btn ghost sm" disabled={s.alavancasMes.includes('reservas')} onClick={() => acoes.reservas(v)}>US$ {v} bi</button>)}
          </div>
          <details className="help"><summary>Como funciona</summary><p>{MARCOS_LEGAIS.autonomiaBC} Cobrar juros menores em público sobe o risco-país e custa 3 de capital político; o BC raramente cede. Sem autonomia, a Selic é sua, e cortar abaixo do que os números pedem desancora as expectativas. Reservas seguram o dólar por um tempo, mas acabam.</p></details>
        </section>

        <section className="card">
          <div className="head"><h2>Contas públicas</h2><span className="pill sim">% do PIB, 12 meses</span></div>
          <div className="tblwrap"><table>
            <thead><tr><th>Receita da União</th><th className="r">% PIB</th><th className="r">R$ bi</th></tr></thead>
            <tbody>
              {RECEITAS.map((k) => <tr key={k}><td>{NOME_RECEITA[k]}</td><td className="r num">{f(e.receita[k], 2)}</td><td className="r num">{f(emReais(e, e.receita[k]), 0)}</td></tr>)}
              <tr className="total"><td>Total</td><td className="r num">{f(R, 2)}</td><td className="r num">{f(emReais(e, R), 0)}</td></tr>
            </tbody>
          </table></div>
          <div className="tblwrap" style={{ marginTop: 14 }}><table>
            <thead><tr><th>Despesa da União</th><th className="r">% PIB</th><th className="r">R$ bi</th></tr></thead>
            <tbody>
              {DESPESAS.map((k) => <tr key={k}><td>{NOME_DESPESA[k]}</td><td className="r num">{f(e.despesa[k], 2)}</td><td className="r num">{f(emReais(e, e.despesa[k]), 0)}</td></tr>)}
              <tr className="total"><td>Total</td><td className="r num">{f(D, 2)}</td><td className="r num">{f(emReais(e, D), 0)}</td></tr>
            </tbody>
          </table></div>
          <div className="deltas" style={{ marginTop: 14 }}>
            <div><span>Primário (setor público)</span><b className={`num ${e.primario >= e.metaPrimario - 0.25 ? 'up' : 'down'}`}>{f(e.primario, 2)}%</b></div>
            <div><span>Meta do ano</span><b className="num">{f(e.metaPrimario, 2)}%</b></div>
            <div><span>Juros da dívida</span><b className="num">{f(e.juros, 2)}%</b></div>
            <div><span>Resultado nominal</span><b className="num">{f(e.nominal, 2)}%</b></div>
            <div><span>Dívida bruta</span><b className="num">{f(e.dbgg)}%</b></div>
            <div><span>Dívida líquida</span><b className="num">{f(e.dlsp)}%</b></div>
          </div>
          <div style={{ marginTop: 12 }}>
            <div className="between" style={{ fontSize: 13.5 }}><span>Despesa nova criada em {2027 + Math.floor(s.mes / 12)}</span><b className={`num ${s.despesaNovaAno > TETO_DESPESA_NOVA ? 'down' : ''}`}>{f(s.despesaNovaAno, 2)}% de {f(TETO_DESPESA_NOVA, 2)}%</b></div>
            <div className="bar" style={{ marginTop: 6 }}><i style={{ width: `${Math.min(100, (Math.max(0, s.despesaNovaAno) / TETO_DESPESA_NOVA) * 100)}%`, background: s.despesaNovaAno > TETO_DESPESA_NOVA ? 'var(--red)' : s.despesaNovaAno > TETO_DESPESA_NOVA * 0.7 ? 'var(--ouro)' : 'var(--verde)' }} /></div>
            {s.furouTeto === 2027 + Math.floor(s.mes / 12) && <p className="down" style={{ fontSize: 13, marginTop: 6 }}>O limite deste ano já foi estourado.</p>}
          </div>
          <details className="help"><summary>Como funciona</summary><p>{MARCOS_LEGAIS.arcabouco} A dívida cresce com o déficit nominal (primário menos juros) e cai com o crescimento do PIB nominal. Com juro real alto, só um primário positivo estabiliza a dívida. Primário abaixo da meta e dívida subindo elevam o risco-país, que encarece o dólar e os juros longos.</p></details>
        </section>
      </div>

      <section className="card">
        <div className="head"><h2>O que o Executivo pode fazer por decreto</h2><span className="muted" style={{ fontSize: 13 }}>Uma mudança por instrumento por mês. Não gasta a assinatura do mês.</span></div>
        <div className="g2e" style={{ gap: 24 }}>
          <div>
            <h3 style={{ marginBottom: 4 }}>Tributos regulatórios</h3>
            <p className="dim" style={{ fontSize: 12.5, marginBottom: 6 }}>{MARCOS_LEGAIS.tributosExtrafiscais}</p>
            {ALIQ_DECRETO.map((k) => <Alavanca key={k} titulo={NOME_RECEITA[k]} nota={notaAliq[k]} atual={s.pol.aliquota[k]} min={0.7} max={1.4} usado={s.alavancasMes.includes(k)} onAplicar={(v) => acoes.aliquota(k, v)} previa={prevAliq(k)} />)}
          </div>
          <div>
            <h3 style={{ marginBottom: 4 }}>Programação do orçamento</h3>
            <p className="dim" style={{ fontSize: 12.5, marginBottom: 6 }}>Só despesas discricionárias. Imposto de Renda, Previdência, folha e Bolsa Família dependem de lei: estão no catálogo de medidas.</p>
            {DOTACAO_DECRETO.map((k) => <Alavanca key={k} titulo={NOME_DESPESA[k]} nota={notaDot[k]} atual={s.pol.dotacao[k]} min={LIMITE_DOTACAO[k][0]} max={LIMITE_DOTACAO[k][1]} usado={s.alavancasMes.includes(k)} onAplicar={(v) => acoes.dotacao(k, v)} previa={prevDot(k)} />)}
          </div>
        </div>
      </section>

      <div className="g2e">
        <section className="card">
          <div className="head"><h2>Trabalho e renda</h2></div>
          <div className="deltas">
            <div><span>Desemprego</span><b className="num">{f(e.desemprego)}%</b></div>
            <div><span>Informalidade</span><b className="num">{f(e.informalidade)}%</b></div>
            <div><span>Renda média real</span><b className="num">R$ {f(e.rendaMedia, 0)}</b></div>
            <div><span>Salário mínimo</span><b className="num">R$ {f(e.salarioMinimo, 0)}</b></div>
          </div>
          <p className="muted" style={{ fontSize: 13.5, marginTop: 12 }}>Regra do mínimo: {s.pol.regraMinimo === 'atual' ? 'inflação mais o crescimento de dois anos antes, limitado a 2,5% reais' : s.pol.regraMinimo === 'ganhoReal3' ? 'inflação mais 3% reais' : 'só inflação'}. O reajuste sai em janeiro e puxa Previdência e BPC.</p>
        </section>
        <section className="card">
          <div className="head"><h2>Setor externo</h2></div>
          <div className="deltas">
            <div><span>Reservas</span><b className="num">US$ {f(e.reservas, 0)} bi</b></div>
            <div><span>Balança comercial</span><b className="num">US$ {f(e.balanca, 0)} bi</b></div>
            <div><span>Transações correntes</span><b className="num">{f(e.transacoes, 2)}%</b></div>
            <div><span>Investimento direto</span><b className="num">{f(e.idp, 2)}%</b></div>
            <div><span>Commodities</span><b className="num">{f(e.commodities, 0)}</b></div>
            <div><span>Confiança</span><b className="num">{Math.round(e.confianca)}/100</b></div>
          </div>
          <p className="dim" style={{ fontSize: 12.5, marginTop: 10 }}>Balança em 12 meses; transações e investimento em % do PIB; commodities em índice (100 = nível de 2026).</p>
        </section>
      </div>

      <section className="card">
        <div className="head"><h2>Ponto de partida: dados oficiais</h2><span className="pill real">dado real</span></div>
        <p className="muted" style={{ fontSize: 13.5, marginBottom: 10 }}>O mandato começou com estes números. Tudo o que aparece acima a partir de janeiro de 2027 é simulação do motor do jogo.</p>
        <div className="tblwrap"><table className="largo">
          <thead><tr><th>Indicador</th><th className="r">Valor</th><th>Referência</th><th>Fonte</th></tr></thead>
          <tbody>{DADOS_REAIS.map((d) => (
            <tr key={d.id}><td>{d.rotulo}{d.tipo === 'projecao' && <span className="pill wait" style={{ marginLeft: 6 }}>projeção</span>}</td><td className="r num">{d.valor.toLocaleString('pt-BR')} {d.unidade}</td><td className="muted">{d.referencia}</td><td className="muted" style={{ fontSize: 13 }}>{d.fonte}, divulgado em {d.divulgacao}</td></tr>
          ))}</tbody>
        </table></div>
      </section>
    </>
  );
}
