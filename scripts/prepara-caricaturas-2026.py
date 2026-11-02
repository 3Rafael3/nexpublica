"""Exporta os originais concluídos do OpenArt para os avatares leves do jogo.
Uso: python scripts/prepara-caricaturas-2026.py <diretorio-dos-jpegs>
Os originais devem usar os IDs do manifesto, como lula.jpeg. Não faz download nem altera a fisionomia.
"""
import hashlib, json, sys
from pathlib import Path
from PIL import Image
raiz = Path(__file__).resolve().parent.parent
origem = Path(sys.argv[1])
plano = json.loads((raiz / 'docs/arte/caricaturas-2026.json').read_text())
for p in plano['personagens']:
    arquivo = origem / (p['id'] + '.jpeg')
    assert hashlib.sha256(arquivo.read_bytes()).hexdigest() == p['sha256Original'], p['id']
    im = Image.open(arquivo).convert('RGB')
    w,h = im.size
    caixa = tuple(round(v * (w if i % 2 == 0 else h)) for i,v in enumerate(p['recorteNormalizado']))
    im = im.crop(caixa).resize((384,384), Image.Resampling.LANCZOS)
    destino = raiz / p['arquivoAtual']
    destino.parent.mkdir(parents=True, exist_ok=True)
    im.save(destino, 'WEBP', quality=80, method=6)
    print(p['id'], destino.stat().st_size)
