# Continuidade e orientação jogável

Cinco acontecimentos existentes (enchente, seca, dengue, greve dos servidores e caminhoneiros) registram a resposta confirmada mesmo sem capítulo de IA. Dois meses depois, o governo pode receber uma cobrança ou oportunidade de acompanhamento, conforme a resposta anterior. O novo acontecimento só ocupa um mês sem evento: agendas fixas, crises sorteadas e legado têm precedência. O prazo pode, portanto, se estender; a interface o explica.

Abrir uma mesa custa 4 CP e modifica em +1 o humor do grupo envolvido. Gera uma revisão após pelo menos três meses. Publicar a avaliação custa 2 CP e modifica o humor em +1. Encerrar sem reunião não custa CP e modifica o humor em −1. As opções usam a confirmação e a exposição de efeitos do jogo; não aprovam leis, criam gastos ou certificam obras. A segunda resposta conclui o ciclo. Não há repetição infinita nem novo sorteio. A fila opcional conserva até 24 registros e segue no save, com origem, escolha, prazo e conclusão.

O contexto do próprio acontecimento chega ao narrador mensal existente. Não há novo endpoint, nova chamada paga ou geração extra automática. O texto generativo continua separado dos efeitos determinísticos.

Novos mandatos iniciados pela interface recebem quatro orientações: responder ao evento, conhecer as propostas, revisar o encerramento e ver resultados após avançar o mês. Conhecer propostas não consulta IA nem assina medida. A proposta é opcional. Pular é imediato; “Como jogar” reabre a orientação no mês atual. Mandatos antigos não são forçados ao tutorial. O progresso opcional é salvo com o mandato e não altera CP, RNG ou economia.

Transições curtas indicam seleção, confirmação e novo passo. Respeitam movimento reduzido do sistema e do menu. A navegação existente, os ritos e o fechamento mensal permanecem no mesmo fluxo.

## Verificação desta entrega

- 309 testes em 36 suítes, tipos e build de produção; sanidade de 36 mandatos incluída.
- Navegador com componentes reais e mandato fictício local: selecionar e confirmar resposta encadeada, conferir custo de 4 CP e prazo, abrir propostas sem IA, revisar e confirmar fechamento, ler balanço, concluir/pular/reabrir tutorial.
- Larguras 320, 390 e 1200 px: largura rolável igual à útil (305, 375 e 1185 px, descontada a barra), sem rolagem horizontal. Captura revisada em 390 px.
- `npm run auditar` não executa aqui porque o Chromium do Playwright não está instalado. A conferência visual acima foi feita no navegador disponível, sem instalar outro navegador.
- Nenhuma ação no mandato real, chamada paga adicional ou alteração no banco. O fluxo autenticado de IA não foi novamente executado: usa o narrador já publicado.
