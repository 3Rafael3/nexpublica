"""Converte ilustrações do OpenArt para WebP leve.

Uso:
  python3 scripts/converte-imagens.py <pasta-com-jpg> public/arte            # cenas: 1600px, qualidade 70
  python3 scripts/converte-imagens.py <pasta-com-jpg> public/rostos --rosto  # caricaturas: recorte do rosto, 384px
Não sobrescreve arquivos que já existem (apague antes para refazer).
"""
import os
import sys
from PIL import Image

def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    origem, destino = sys.argv[1], sys.argv[2]
    rosto = '--rosto' in sys.argv
    os.makedirs(destino, exist_ok=True)
    for nome in sorted(os.listdir(origem)):
        if not nome.lower().endswith(('.jpg', '.jpeg', '.png')):
            continue
        saida = os.path.join(destino, os.path.splitext(nome)[0] + '.webp')
        if os.path.exists(saida):
            continue
        im = Image.open(os.path.join(origem, nome)).convert('RGB')
        if rosto:
            w, h = im.size
            im = im.crop((int(w * .12), int(h * .04), int(w * .88), int(h * .80))).resize((384, 384), Image.LANCZOS)
            im.save(saida, 'WEBP', quality=74, method=6)
        else:
            im.thumbnail((1600, 1600), Image.LANCZOS)
            im.save(saida, 'WEBP', quality=70, method=6)
        print(f'{nome} -> {saida} ({os.path.getsize(saida) // 1024} KB)')

if __name__ == '__main__':
    main()
