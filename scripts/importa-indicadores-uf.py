"""Importa recortes completos do Censo 2022; falha em dado ausente, sem preencher por estimativa."""
import json, urllib.request, hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
CODIGOS=dict(zip('11 12 13 14 15 16 17 21 22 23 24 25 26 27 28 29 31 32 33 35 41 42 43 50 51 52 53'.split(),'RO AC AM RR PA AP TO MA PI CE RN PB PE AL SE BA MG ES RJ SP PR SC RS MS MT GO DF'.split()))
FONTES={'alfabetizacao':'https://apisidra.ibge.gov.br/values/t/9543/n3/all/v/2513/p/2022','esgotoRede':'https://apisidra.ibge.gov.br/values/t/6805/n3/all/v/1000381/p/2022/c11558/46290'}
def gerar(respostas):
 dados={uf:{'codigoIbge':codigo} for codigo,uf in CODIGOS.items()}
 fontes={}
 for chave,(url,raw) in respostas.items():
  linhas=json.loads(raw)[1:]
  assert len(linhas)==27 and len({r['D1C'] for r in linhas})==27
  for r in linhas:
   assert r['D3C']=='2022' and r['MN'] in ('%','Percentual')
   valor=float(r['V']);assert 0<=valor<=100
   dados[CODIGOS[r['D1C']]][chave]=valor
  fontes[chave]={'url':url,'referencia':2022,'consulta':'2026-11-03','sha256':hashlib.sha256(raw).hexdigest()}
 return {'fontes':fontes,'estados':dados}
if __name__=='__main__':
 respostas={}
 for chave,url in FONTES.items():
  raw=urllib.request.urlopen(url,timeout=30).read();respostas[chave]=(url,raw)
  (ROOT/'docs/dados/ibge'/f'{chave}-2022.json').write_bytes(raw)
 (ROOT/'docs/dados/indicadores-uf.json').write_text(json.dumps(gerar(respostas),ensure_ascii=False,indent=2)+'\n')
