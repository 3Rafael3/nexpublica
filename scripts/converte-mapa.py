"""Converte a malha BR_UF_2025.zip do IBGE em caminhos SVG leves.
Uso: python scripts/converte-mapa.py caminho/BR_UF_2025.zip
Dependência de preparação: pyshp. Nenhuma dependência geográfica no navegador.
Fonte: https://geoftp.ibge.gov.br/organizacao_do_territorio/malhas_territoriais/malhas_municipais/municipio_2025/Brasil/BR_UF_2025.zip
"""
import io
import json
import math
from pathlib import Path
import sys
import zipfile
import shapefile


def simplificar(pontos, tolerancia=0.025):
    if len(pontos) <= 2:
        return pontos
    a, b = pontos[0], pontos[-1]
    dx, dy = b[0] - a[0], b[1] - a[1]
    denom = dx * dx + dy * dy
    melhor, indice = 0, 0
    for i, p in enumerate(pontos[1:-1], 1):
        t = max(0, min(1, ((p[0]-a[0])*dx+(p[1]-a[1])*dy)/denom)) if denom else 0
        distancia = math.hypot(p[0]-a[0]-t*dx, p[1]-a[1]-t*dy)
        if distancia > melhor:
            melhor, indice = distancia, i
    if melhor <= tolerancia:
        return [a, b]
    return simplificar(pontos[:indice+1])[:-1] + simplificar(pontos[indice:])


def area_centro(pontos):
    duplo = cx = cy = 0
    for a, b in zip(pontos, pontos[1:]):
        v = a[0]*b[1]-b[0]*a[1]
        duplo += v
        cx += (a[0]+b[0])*v
        cy += (a[1]+b[1])*v
    if abs(duplo) < 1e-12:
        return 0, pontos[0]
    return abs(duplo)/2, (cx/(3*duplo), cy/(3*duplo))


def projetar(p):
    return [round(18+(p[0]+74)*12, 1), round(14+(5.5-p[1])*12, 1)]


z = zipfile.ZipFile(sys.argv[1])
base = next(n[:-4] for n in z.namelist() if n.endswith('.shp'))
r = shapefile.Reader(**{ext: io.BytesIO(z.read(base+'.'+ext)) for ext in ['shp', 'shx', 'dbf']}, encoding='utf-8')
ufs = {}
for sr in r.iterShapeRecords():
    sigla = sr.record.as_dict()['SIGLA_UF']
    pontos, partes = sr.shape.points, list(sr.shape.parts)+[len(sr.shape.points)]
    aneis = [pontos[a:b] for a, b in zip(partes, partes[1:])]
    areas = [area_centro(a) for a in aneis]
    centro = max(areas, key=lambda x: x[0])[1]
    caminhos = []
    for anel, (area, _) in zip(aneis, areas):
        if area < 0.002:
            continue
        pts = simplificar(anel)
        if len(pts) < 4:
            continue
        caminhos.append('M'+'L'.join(','.join(map(str, projetar(p))) for p in pts)+'Z')
    x, y = projetar(centro)
    ufs[sigla] = {'d': ''.join(caminhos), 'x': x, 'y': y}
assert len(ufs) == 27 and all(v['d'] for v in ufs.values())
saida = Path('src/components/jogo/malha-uf.ts')
saida.write_text('/** Malha IBGE 2025, SIRGAS 2000, simplificada para exibição. Gerada por scripts/converte-mapa.py. */\nexport const MALHA_UF: Record<string, { d: string; x: number; y: number }> = '+json.dumps(ufs, ensure_ascii=False, separators=(',', ':'))+';\n')
print('27 UFs preparadas:', saida.stat().st_size, 'bytes')
