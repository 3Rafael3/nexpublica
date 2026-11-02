#!/bin/sh
# Vídeo de fundo: ida e volta (o loop não dá pulo), 960px, H.264, sem áudio, faststart.
# Uso: sh scripts/otimiza-video.sh original.mp4 public/arte/video/nome.mp4
set -e
[ $# -eq 2 ] || { echo "uso: $0 entrada.mp4 saida.mp4"; exit 1; }
ffmpeg -y -loglevel error -i "$1" \
  -filter_complex "[0:v]scale=960:-2,fps=24,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[v]" \
  -map "[v]" -an -c:v libx264 -preset slow -crf 31 -pix_fmt yuv420p -movflags +faststart "$2"
ls -la "$2"
