#!/usr/bin/env python3
"""Exporta tecnicamente uma grade OpenArt de 2 colunas × 3 linhas. Não altera identidades.
Uso: python scripts/prepara-governadores.py atlas.png pasta-de-saida
As seis células devem ser conferidas antes de acrescentar caminhos ao registro do jogo.
"""
import sys
from pathlib import Path
from PIL import Image, ImageOps
ordem = ['BA','PE','MG','PR','AM','RO']
if len(sys.argv)!=3:
    raise SystemExit('uso: prepara-governadores.py atlas.png pasta-de-saida')
im=Image.open(sys.argv[1]).convert('RGB')
if abs(im.width/im.height-.75)>.04:
    raise SystemExit('A grade não tem a proporção 3:4 esperada. Conferir antes de recortar.')
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
contato=Image.new('RGB',(384*3,384*2),'#10261e')
for i,uf in enumerate(ordem):
    coluna,linha=i%2,i//2
    celula=im.crop((round(coluna*im.width/2),round(linha*im.height/3),round((coluna+1)*im.width/2),round((linha+1)*im.height/3)))
    retrato=ImageOps.fit(celula,(384,384),method=Image.Resampling.LANCZOS,centering=(.5,.43))
    retrato.save(out/(uf.lower()+'.webp'),quality=82,method=6)
    contato.paste(retrato,((i%3)*384,(i//3)*384))
contato.save(out/'conferencia.jpg',quality=90)
print('Células exportadas para revisão; registro de retratos do jogo não foi alterado.')
