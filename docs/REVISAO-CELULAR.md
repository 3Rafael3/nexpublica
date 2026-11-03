# Revisão de celular — 3 de novembro de 2026

A interface usa os componentes reais do projeto e os mesmos estilos da versão Next.js. A revisão visual foi feita em uma prévia estática com mandato sintético e persistência local, sem gravar no banco do usuário ou realizar chamadas pagas de IA.

## O que mudou

- Menu do governo em grade: as seis áreas, resumo dos três indicadores e quatro atalhos. Menu público com seções e acesso à conta.
- Voltar/avançar por histórico de interface; posição de leitura e detalhes abertos reaparecem ao retornar. Nova navegação descarta apenas o caminho futuro. Histórico limitado a 30 visitas e reiniciado ao trocar de mandato.
- Janelas com barra fixa de voltar/fechar, uma área de rolagem, foco recuperado e trava compartilhada de fundo. Voltar no catálogo recua da confirmação à proposta antes de fechar. Votações mantêm o processamento indivisível.
- Tabelas de receita, despesa, partidos, consequências e fontes viram cartões rotulados abaixo de 600 px. Indicadores econômicos ficam em grade; textos e valores longos quebram linha.
- Alvos de toque maiores, campos com fonte de 16 px, áreas seguras, ajustes em paisagem e altura útil por VisualViewport. O teclado esconde a doca enquanto há edição, se o navegador informa a redução de altura.
- Transições de entrada, retorno e pressão de botões; movimento reduzido desativa as animações e a rolagem suave. Botão Topo surge em páginas longas. Alertas de erro de salvamento permanecem visíveis.

## Verificação realizada

| Contexto | Conferência |
| --- | --- |
| 320 × 850 e 390 × 850 | Seis seções, nomes longos, menu, catálogo e confirmação de decreto; largura do documento e elementos de texto sem excesso lateral nas áreas examinadas |
| 768 × 850 | Gabinete e menu |
| 1366 × 850 | Seis seções e navegação por abas |
| 844 × 390 | Gabinete e janela do menu em paisagem |
| Formulários | Login e cadastro nos dois tamanhos de celular, em modo prévia sem envio |
| Outras janelas | Resumo mensal, consequências expandidas, resultado final e cinema em 320 px |
| Histórico | Voltar/avançar, mudança pelo menu, fechamento com recuperação de foco e rolagem; orçamento reaberto em sua posição com os dois detalhes ainda expandidos |

A largura útil inclui a barra de rolagem do Chrome de computador: um quadro de 320 px oferece 305 px ao conteúdo. Cabeçalhos de tabelas ocultados visualmente permanecem no DOM; imagens decorativas e letreiros que ultrapassam sua máscara são intencionais.

`npm run verificar`: tipos, 237 testes e build de produção aprovados. Os seis testes novos verificam histórico, limites, imutabilidade e descarte do caminho futuro.

`npm run auditar` foi tentado: o script não iniciou porque o executável Chromium do Playwright não está instalado neste ambiente. A conferência de geometria foi realizada pelo navegador disponível, junto à revisão visual e funcional dos casos acima. O script foi atualizado para o novo nome acessível do menu.

## Limites

Não foi realizada validação em iPhone/Safari ou Android físicos, teclado virtual físico, leitor de tela ou zoom de texto do sistema. A prévia estática não valida autenticação real, persistência na nuvem, envio de parecer ou streaming da API. Esses fluxos não tiveram sua lógica alterada nesta entrega. A publicação na produção depende da revisão da prévia pelo proprietário, conforme o fluxo do repositório.
