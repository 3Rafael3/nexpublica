# Como gerar imagens e vídeos no mesmo estilo

A coleção inicial de ilustrações e retratos foi criada no OpenArt. Para manter o jogo coerente, use os mesmos modelos, formatos e textos-base.

## Cenários e crises (`public/arte/*.webp`)
- Modelo: **Seedream 4.5** (`byte-plus-seedream-4-5`), `text2image`, 2K, proporção **16:9** (cerca de 15 créditos).
- Final de prompt, sempre igual:
  > `deep midnight teal and emerald tones with warm gold accents, volumetric light, subtle film grain. No people, no text, no logos, no flags. Wide composition with dark negative space on the left third.`
- O lado esquerdo escuro é onde entra o título da cena.

## Caricaturas (`public/rostos/<id>.webp`)
- Mesmo modelo, proporção **1:1**.
- Modelo de prompt:
  > `3D Pixar-style cartoon caricature portrait of <Nome>, <cargo>: <idade, cabelo, rosto, óculos, barba, tom de pele>, <roupa>, head and shoulders, friendly exaggerated big head, soft studio lighting, smooth stylized 3D render like an animated film character, plain deep teal background with soft gold rim light. Respectful, good-humored political caricature. No text, no logos, no flags.`
- O modelo não reconhece rostos pelo nome: descreva os traços. **Confira o tom de pele** com fotos reais.
- Cadastre a pessoa em `src/engine/reais.ts` com o mesmo `id` do arquivo: a caricatura aparece sozinha onde o nome for usado.

## Vídeos (`public/arte/video/*.mp4`)
- Modelo: **PixVerse V6** (`pixverseV6`), `image2video`, 540p, 5 s, sem áudio (cerca de 50 créditos), partindo da
  ilustração da própria cena como primeiro quadro.
- Movimento lento, câmera estável, sem pessoas nem texto.

## Conversão (não suba os originais pesados)
```bash
python3 scripts/converte-imagens.py <pasta-com-jpgs> public/arte            # WebP 1600px, qualidade 70
python3 scripts/converte-imagens.py <pasta-com-jpgs> public/rostos --rosto  # recorte do rosto, 384px
sh scripts/otimiza-video.sh original.mp4 public/arte/video/nome.mp4         # ida e volta, 960px, H.264, sem áudio
```

## Interface de novembro de 2026
A revisão da agenda presidencial reutiliza as ilustrações, caricaturas e vídeos já existentes no OpenArt e no repositório. Não houve novas gerações nem gasto de créditos. Os títulos das seções ficam sobre superfície sólida; a arte tem sua própria área.

## Série de 20 caricaturas solicitada em 02/11/2026
As 20 gerações foram concluídas, importadas, conferidas e aplicadas em `public/rostos/2026/`. Modelo Seedream 4.5, originais 2K e formato quadrado, com custo estimado de 15 créditos por imagem (300 no total). Não houve geração adicional nesta integração.

IDs, recursos, prompts, hashes dos originais e parâmetros de exportação estão em `docs/arte/caricaturas-2026.json`. O download foi concluído pelo recurso de mídia do navegador. A exportação WebP em 384×384 usa `scripts/prepara-caricaturas-2026.py`, com enquadramento para avatar circular; não altera a fisionomia ou o tom de pele. Haddad e Marina têm enquadramentos próprios para evitar rostos pequenos na interface.

A série anterior foi preservada. `DESTAQUES_20` usa as novas caricaturas; os demais nomes reais continuam com avatares genéricos.

## Cenas com o presidente jogável

O plano rastreável está em `arte/videos-presidenciais-2026.json`: três momentos (posse, gabinete, pronunciamento) para Lula e Flávio Bolsonaro. Modelo Kling 3 Omni, referência de identidade das caricaturas OpenArt existentes, Pro, 16:9, cinco segundos, sem áudio. Estimativa consultada em 02/11/2026: 175 créditos/cena, 1.050 no lote. Outras configurações podem custar diferente.

A geração não equivale à publicação. Para cada recurso: registrar historyId/resourceId/URL/custo; baixar; conferir identidade, tom de pele, anatomia, cenário, ausência de texto e áudio; exportar H.264/yuv420p com faststart e sem loop reverso; registrar duração, dimensões, hash e tamanho. Somente depois inserir o caminho local em `CLIPES_PUBLICADOS` (`src/lib/cenas-presidenciais.ts`). Nunca colocar URL do fornecedor na sessão de jogo.

Enquanto não houver clipe revisado, o reprodutor mostra o retrato correto sobre o ambiente existente, com identificação explícita. Personagens próprios não recebem o rosto de outro político. O vídeo só é criado no DOM após clique e não executa ações do motor. Cenas não contêm declarações reais ou dublagem atribuída aos retratados.

### Primeiro lote aplicado

Posse e gabinete de Lula concluídos no OpenArt e revisados em cinco quadros por cena. Exportação reproduzível: `sh scripts/otimiza-cena-presidencial.sh entrada.mp4 public/arte/video/presidentes/id`. O script preserva a duração e a ordem dos gestos, sem reversão, remove áudio e gera pôster WebP. Registro de fontes, hashes e tamanhos no manifesto. Cenas estilizadas inspiradas em Brasília; não são reconstruções arquitetônicas nem registros de atos reais.

Os próximos envios serão individuais para respeitar o limite de gerações simultâneas. Cada novo envio deve ser anotado no manifesto; um pedido recusado com `PARALLEL_LIMIT_EXCEEDED` e `submit-failed` não é um vídeo em geração.


## Elenco ampliado em 3/11/2026

Oito novos retratos: Erika Hilton, Sâmia Bomfim, Natália Boulos, Guilherme Cortez, Lucas Pavanato, Tabata Amaral, Duda Salabert e André Janones. Boulos e Nikolas já tinham retratos e foram preservados. A galeria passou a reunir 28 personagens.

O OpenArt concluiu oito gerações Seedream4.5, text2image, 2K, 1:1 (15 créditos estimados por trabalho; 120 no lote). O download do CDN retornou 403 no executor e ERR_BLOCKED_BY_CLIENT no navegador. Essas imagens não foram aplicadas nem descritas como importadas. IDs, recursos, URLs e prompts permanecem no manifesto.

Para concluir o projeto, os ativos aplicados foram criados com o gerador integrado image_gen, uma imagem por pessoa. Referências individuais: retratos oficiais da Câmara para eleitos de 2026; estilo: caricatura de Boulos já publicada. Os originais PNG locais foram revisados e exportados para WebP384×384, qualidade80/método6. Nenhum retrato anterior foi sobrescrito.

`arte/elenco-ampliado-2026.json` distingue `estadoOpenArt` e `origemAplicada`, com prompts exatos, URLs das referências, hashes, enquadramentos, dimensões, tamanhos e revisão visual. Não substituir a procedência aplicada por OpenArt sem efetivamente importar e revisar aquela outra versão.
