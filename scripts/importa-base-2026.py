"""Prepara somente nomes públicos, partidos, UFs e resultados agregados de fontes oficiais.
Uso: python scripts/importa-base-2026.py <consulta_cand_2026.zip> <senado.json> <diretorio-UFs>
Nenhum CPF, e-mail, telefone, data de nascimento ou endereço é exportado.
"""
import csv, io, json, sys, zipfile, hashlib, unicodedata
from pathlib import Path
from collections import Counter
zip_path, sen_path, uf_dir = map(Path, sys.argv[1:])
z = zipfile.ZipFile(zip_path)
rows = list(csv.DictReader(io.TextIOWrapper(z.open('consulta_cand_2026_BRASIL.csv'), encoding='latin1'), delimiter=';'))
partidos = {'PCDOB':'PT', 'PV':'PT', 'PSOL':'PSOL-Rede', 'REDE':'PSOL-Rede', 'UNIÃO':'União-PP', 'PP':'União-PP', 'PODE':'Podemos', 'SOLIDARIEDADE':'PRD', 'REPUBLICANOS':'Republicanos', 'AVANTE':'Avante', 'NOVO':'Novo', 'MISSÃO':'Missão', 'CIDADANIA':'PSDB', 'S/Partido':'Sem partido'}
def partido(p): return partidos.get(p,p)
def norm(s): return ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c))
def nome(s):
    n = ' '.join(w.lower() if w in ['DA','DE','DO','DAS','DOS','E'] else w.title() for w in s.split())
    return {'Hugo':'Hugo Motta', 'Rogerio Marinho':'Rogério Marinho', 'Sergio Moro':'Sergio Moro'}.get(n,n)
def eleito(r): return r['DS_SIT_TOT_TURNO'] in ['ELEITO','ELEITO POR QP','ELEITO POR MÉDIA']
def registro(r): return {'codigo':r['SQ_CANDIDATO'], 'nome':nome(r['NM_URNA_CANDIDATO']), 'nomeCompleto':nome(r['NM_CANDIDATO']), 'p':partido(r['SG_PARTIDO']), 'sigla':r['SG_PARTIDO'], 'uf':r['SG_UF'], 'fem':r['DS_GENERO']=='FEMININO', 'origem':'eleito2026'}
dep = [registro(r) for r in rows if r['DS_CARGO']=='DEPUTADO FEDERAL' and eleito(r)]
sen = [registro(r) for r in rows if r['DS_CARGO']=='SENADOR' and eleito(r)]
assert len(dep)==513 and len(sen)==54
for s in json.loads(sen_path.read_text())['ListaParlamentarEmExercicio']['Parlamentares']['Parlamentar']:
    if s['Mandato']['SegundaLegislaturaDoMandato']['DataFim'] != '2031-01-31': continue
    i=s['IdentificacaoParlamentar']
    sen.append({'codigo':'senado:'+i['CodigoParlamentar'], 'nome':i['NomeParlamentar'], 'nomeCompleto':i['NomeCompletoParlamentar'], 'p':partido(i['SiglaPartidoParlamentar']), 'sigla':i['SiglaPartidoParlamentar'], 'uf':i['UfParlamentar'], 'fem':i['SexoParlamentar']=='Feminino', 'origem':'mandato2031'})
assert len(sen)==81 and set(Counter(r['uf'] for r in sen).values())=={3}
for a in [dep,sen]:
    assert len({norm(r['nome']) for r in a})==len(a)
    a.sort(key=lambda r:(r['p'],r['uf'],r['nome']))
meta={'dataCorte':'2026-11-02','camaraEleicao':2026,'senadoEleitos':54,'senadoRemanescentes':27,'fontes':['https://dadosabertos.tse.jus.br/dataset/candidatos-2026','https://legis.senado.leg.br/dadosabertos/senador/lista/atual.json'], 'sha256Candidatos':hashlib.sha256(zip_path.read_bytes()).hexdigest(),'sha256Senado':hashlib.sha256(sen_path.read_bytes()).hexdigest()}
Path('src/engine/parlamentares2026.ts').write_text('/** Base nominal oficial. Gerada por scripts/importa-base-2026.py. Votos e negociações são simulados. */\nexport interface MandatoReal { codigo: string; nome: string; nomeCompleto: string; p: string; sigla: string; uf: string; fem: boolean; origem: string }\nexport const BASE_CONGRESSO_2026 = '+json.dumps(meta,ensure_ascii=False)+';\nexport const DEPUTADOS_2026: MandatoReal[] = '+json.dumps(dep,ensure_ascii=False,indent=2)+';\nexport const SENADORES_2027: MandatoReal[] = '+json.dumps(sen,ensure_ascii=False,indent=2)+';\n')
ufs={}
for f in sorted(uf_dir.glob('*.json')):
    j=json.loads(f.read_text()); assert j['ele']=='6258' and j['t']=='2' and j['and']=='f' and j['f']=='o'
    cand=[c for a in j['carg'][0]['agr'] for p in a['par'] for c in p['cand']]
    lula=next(c for c in cand if c['n']=='13'); ufs[j['cdabr'].upper()]={'eleitores':int(j['e']['te'])/1_000_000,'esq2026':float(lula['pvapn'].replace(',','.')),'votosValidos':int(j['v']['vv'])}
assert len(ufs)==27
Path('src/engine/resultado2026.ts').write_text('/** TSE: 2º turno presidencial, 25/10/2026, totalização final por UF. */\nexport const RESULTADO_UF_2026: Record<string, { eleitores: number; esq2026: number; votosValidos: number }> = '+json.dumps(ufs,ensure_ascii=False,indent=2)+';\nexport const FONTE_RESULTADO_2026 = { ano: 2026, turno: 2, data: "25/10/2026", candidato: "Lula", percentualNacional: 51.79, url: "https://resultados.tse.jus.br/oficial/ele2026/6258/dados/br/br-c0001-e006258-u.json", consultadoEm: "2026-11-02" } as const;\n')
print('Preparados',len(dep),'deputados,',len(sen),'senadores e',len(ufs),'UFs. Bancadas do Senado:',dict(Counter(r['p'] for r in sen)))
