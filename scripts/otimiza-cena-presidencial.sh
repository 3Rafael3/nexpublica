#!/bin/sh
# Cena narrativa: reprodução única, quadro inteiro, sem som e sem reversão de gestos.
# Uso: sh scripts/otimiza-cena-presidencial.sh entrada.mp4 public/arte/video/presidentes/id
set -eu
[ "$#" -eq 2 ] || { echo "uso: $0 entrada.mp4 caminho-sem-extensao"; exit 1; }
mkdir -p "$(dirname "$2")"
ffmpeg -y -loglevel error -i "$1" -map 0:v:0 -an \
  -vf "scale=1280:-2,fps=24" -c:v libx264 -preset slow -crf 25 \
  -pix_fmt yuv420p -movflags +faststart "$2.mp4"
ffmpeg -y -loglevel error -i "$1" -map 0:v:0 -an \
  -vf "scale=1280:-2" -frames:v 1 -c:v libwebp -quality 80 "$2.webp"
