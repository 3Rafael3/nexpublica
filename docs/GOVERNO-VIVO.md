# Governo vivo e elenco ampliado

## Experiência implementada

O Gabinete mostra o presidente da partida, identidade partidária e ambiente opcional, com atalhos para escrever ao conselho e abrir cenas existentes. As fichas do conselho usam os titulares do mandato. Abrir uma ficha não gera parecer nem consome créditos.

Depois de um despacho bem-sucedido, a interface apresenta um recibo de registro com assinatura ilustrativa, selo e percurso institucional. Projetos recebem o selo “Protocolado”, MPs “MP editada” e decretos “Decreto assinado”. O recibo só lê o resultado do motor; fechar, rever ou acompanhar não repete a execução. As minutas geradas pela IA usam o mesmo recibo após confirmação.

O mapa aproxima a UF escolhida e atualiza os detalhes. O resumo estadual apresenta prioridades já calculadas, acordos e programas próprios com destino explícito. Em tramitação e em vigor são estados diferentes; nenhum deles é apresentado como obra entregue.

As votações mostram o andamento da apuração e três votos recentes, além dos placares existentes. A ordem de revelação é determinística e não sorteia votos novos. Em escrutínio secreto, a lista individual não é mostrada. É possível pular a animação e continuar por etapa.

A imprensa usa os registros da própria partida, com filtros para manchetes, reações e atos. A galeria tem 28 retratos, busca, filtro partidário e fichas com referências de 2026. Os nomes solicitados têm prioridade editorial na galeria.

Há transições em documentos, pareceres, resultados, fichas e botões, com notificações breves de rodada. O timer da notificação é pausado enquanto há janela aberta. Movimento reduzido do sistema e a opção manual do menu são respeitados; vídeos de fundo também respeitam economia de dados. A preferência manual entra antes da primeira pintura.

## Personagens e imagens

Novos retratos: Erika Hilton, Sâmia Bomfim, Natália Boulos, Guilherme Cortez, Lucas Pavanato, Tabata Amaral, Duda Salabert e André Janones. Guilherme Boulos e Nikolas Ferreira já existiam e não foram duplicados. As siglas individuais dos novos nomes correspondem à Câmara, enquanto o motor conserva a federação PSOL-Rede.

O OpenArt concluiu oito gerações 2K quadradas; a importação do CDN foi bloqueada neste ambiente. Os arquivos aplicados vieram de geração local image_gen com referências oficiais e estilo da coleção, revisados individualmente, em WebP384×384. Oito arquivos somam104.820 bytes. Rastreabilidade e prompts exatos: `arte/elenco-ampliado-2026.json`.

## Validação

- `npm run verificar`: tipos,240 testes em26 suítes e build aprovados. Três testes novos conferem aliases, identidade com a base nominal, siglas e disponibilidade dos ativos.
- Revisão no navegador com componentes reais em prévia estática, mandato sintético e persistência local: gabinete e conselho, catálogo e recibo de decreto, mapa e troca de UF, preferência de movimento, imprensa, busca e ficha de retrato.
- Votação de teste com resultados calculados pelo motor: Câmara513 cadeiras, passagem ao Senado81 cadeiras e botão de pular contagem.
- Larguras de celular320/390px e computador1366px, com conferência de limites laterais dos textos; modo paisagem844×390px.
- `npm run auditar` foi tentado, mas o executável Chromium do Playwright não está instalado. A inspeção de geometria usou o navegador disponível.

Não foi feita validação em aparelhos físicos, Safari móvel, leitor de tela ou teclado virtual físico. A prévia estática não exercita autenticação nem uma chamada paga de IA. A entrega não modifica o modelo econômico, o RNG ou a composição do Congresso.
