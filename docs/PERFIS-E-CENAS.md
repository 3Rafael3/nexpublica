# Perfis, números e cenas presidenciais

## Correções do código

- Todos os personagens passam pelo resolvedor de retratos 3D. Os nomes reais com caricatura publicada mantêm seu rosto; nomes personalizados usam uma coleção fictícia. O papel (presidente, ministro, conta) não muda o retrato. Gênero e variação do avatar salvo continuam funcionando, sem migração nem sorteios no motor.
- A imagem de conta também usa retrato 3D. Uma falha no retrato real troca para um fallback 3D local, sem retornar ao desenho SVG antigo.
- Instrument Sans substitui JetBrains Mono nos números, índices, placares, eixos e rótulos. O token legado `--mono` aponta para a nova família; algarismos tabulares mantêm o alinhamento das comparações.
- Posse e pronunciamento bem-sucedidos abrem o registro do ato, sem a galeria de escolhas. O recibo de despacho tem um ponto de integração próprio para sua cena. Abrir a galeria, pausar ou rever nunca executa ações do motor.
- Clipe publicado toca uma única vez, mudo e inline, sem retrato flutuante nem controles nativos sobre a imagem. Há pausa, repetição e retorno imediato ao jogo. Vídeo para quando sai da tela ou a aba fica oculta.
- Movimento reduzido, preferência manual e economia de dados impedem a carga automática; o jogador pode solicitar a reprodução. Falha de vídeo preserva o registro e não impede continuar.
- Identidade sem clipe publicado recebe um registro do ato. Não é substituída por Lula, nem por um ambiente vazio apresentado como animação do personagem.

## OpenArt e pendência de importação

Após a solicitação de usar OpenArt, foram gerados seis retratos fictícios (3 masculinos e 3 femininos, 2K quadrado) e geradas duas cenas de cinco segundos em 1080p, sem áudio. Cenas: assinatura administrativa em primeira pessoa, sem rosto identificável; início de pronunciamento visto de trás do púlpito, sem presidente visível. Essas composições permitem ilustrar atos sem atribuir o rosto de outro político ao presidente personalizado.

Os parâmetros, prompts, IDs e recursos estão em `docs/arte/perfis-atos-openart.json`. O ambiente retornou HTTP 403 (`error code: 1010`) ao baixar um retrato e `net::ERR_BLOCKED_BY_CLIENT` no navegador. A causa exata não foi confirmada. Não foram alteradas permissões de rede nem usados proxies.

Os novos arquivos OpenArt ainda não foram baixados/revisados/otimizados e **não estão publicados no jogo**. Para concluir, é necessário receber esses originais por um caminho de arquivo autorizado, revisar cada retrato e cinco momentos de cada vídeo, exportar retratos WebP384 e vídeos H.264 720p com pôster, e só então registrar as cenas disponíveis. Não usar URLs remotas não verificadas como se fossem arquivos publicados.

A prévia de trabalho usa provisoriamente seis retratos 3D criados antes da exigência de exclusividade do OpenArt. Sua origem está registrada separadamente em `docs/arte/perfis-genericos-3d.json`. Eles não são apresentados como gerações OpenArt. A substituição pelos novos arquivos OpenArt permanece pendente; a entrega fica em rascunho.

Os clipes Lula/posse e Lula/gabinete já publicados no projeto vieram do OpenArt e continuam restritos à identidade Lula. Nenhuma cena pendente foi registrada como disponível.

## Verificação

Tipos, testes do motor/salvamento/IA e build de produção. Revisão pelo navegador em 320px, 390px e computador: consistência do perfil, fonte dos dados, reprodução automática uma vez, pausa e repetição, ausência de retrato sobreposto, movimento reduzido e continuidade do jogo. A importação de novas mídias permanece o limite da entrega. `npm run auditar` não pôde iniciar: o executável Chromium do Playwright não está instalado. A verificação visual e de larguras foi feita no navegador conectado, sem instalar outro navegador.
