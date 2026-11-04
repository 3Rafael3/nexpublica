# O mandato como jogo de decisões

## Ciclo implementado

1. Ao abrir um mandato salvo ou entrar em outro mês, a interface solicita um capítulo de IA para aquele mês. O servidor carrega o estado autorizado; não aceita economia, escolha de modelo, nomes nem efeitos enviados pelo navegador.
2. O capítulo descreve o acontecimento do motor, o dilema e até três vozes do gabinete, com os titulares congelados no momento da análise. Nos meses sem crise, propõe uma prioridade de governo e caminhos para preparar política pública ou acompanhar projetos.
3. O jogador toca numa alternativa, vê seus efeitos modelados e confirma. Somente a confirmação chama o motor. Título/descrição narrativos não carregam deltas nem código.
4. A decisão entra na memória do mandato. Ao encerrar o mês, o motor processa economia, Congresso e pendências; a tela retorna a Agora. A IA do novo mês recebe memória, balanço anterior, efeitos pendentes, projetos e atos recentes.
5. O jogador pode levar o tema à assessoria generativa. Acrescentar o tema preserva o rascunho existente; minutas continuam exigindo confirmação e os ritos já implementados.

## Limites que ficam explícitos

Esta é uma direção narrativa generativa sobre acontecimentos e efeitos do motor. **Não é um gerador livre de regras ou eventos com deltas arbitrários.** As opções preservam a ação e o índice do acontecimento-base. Não há nova mecânica econômica, entrega automática de obra ou aprovação presumida pelo Congresso. Decisões de eventos que já tinham efeitos diretos continuam com essa mecânica; não receberam uma tramitação legislativa nova por meio do texto da IA.

A memória registra a direção assumida, não resultados futuros já realizados. O balanço contém variações observadas; a IA recebe instrução para não apresentá-las como causalidade isolada. Nenhum resultado eleitoral é decidido pela narração. A aplicação preserva RNG, orçamento e equilíbrio do motor.

Os rótulos de ajuda/crédito no evento de enchentes deixam de fixar valores nominais divergentes dos efeitos calculados a partir do PIB, inclusive na apresentação de saves antigos. O valor modelado aparece na revisão da escolha.

## Persistência, recuperação e custo

O endpoint `/api/capitulo` reutiliza a tabela e a reserva durável da assessoria, com RLS por dono, sem migração ou nova permissão. Prefixo interno `::capitulo-mensal::` separa capítulos de pedidos do gabinete. A recuperação do gabinete filtra esses registros.

Uma operação derivada de usuário/mandato/mês torna recarregamentos idempotentes. Capítulo concluído é recuperado antes de qualquer nova reserva. A resposta é assinada e validada para o usuário, mandato, mês e acontecimento. Existe um segundo slot apenas para repetição manual após falha ou expiração da primeira tentativa; não há repetição automática cobrada.

As cotas atuais permanecem compartilhadas: até30 chamadas por conta/dia e300 globais, contando assessoria e narrativa. Assim, um mandato de48 meses pode atingir a cota diária. O jogo continua com os acontecimentos do motor quando a API/cota estiver indisponível; não apresenta o fallback como geração de IA. Nenhuma chamada paga ocorre na prévia local. As cotas não foram alteradas; publicação em produção segue a revisão prévia prevista no repositório.

A chave continua exclusivamente no servidor. Na inspeção feita, a variável `OPENAI_API_KEY` não estava listada no ambiente de prévia da Vercel. A integração foi testada com a chave local já autorizada; ativação da prévia depende dessa configuração. Não afirmar que o fluxo autenticado da Vercel foi validado antes disso.

## Celular

Agora, Gabinete IA e Indicadores são áreas distintas. Trocar entre elas preserva o formulário e não muda a simulação. Pareceres anteriores ficam recolhidos e os novos abrem quando chegam. Ministros, compromissos, assessoria, agenda detalhada e ritos ficam disponíveis sob controles de expansão. A decisão do mês vem antes do painel de despacho.

No celular, a abertura decorativa dá lugar ao acontecimento; o menu inferior ocupa uma única faixa com ação de responder/encerrar. Alvos de toque permanecem com pelo menos44px, campos mantêm16px para evitar zoom automático do iPhone, e rótulos podem quebrar linha. Não há redução geral de escala do site.

## Verificação

Testes de contrato, assinatura/isolamento, quota sem chamada paga, idempotência, origem, tamanho de corpo, autenticação, posse do mandato, recuperação, memória, save antigo, índices de decisão e igualdade dos efeitos/RNG com e sem narrativa. Geração real de um capítulo e teste de continuidade no mês seguinte com a API configurada, sem expor credenciais. Prévia no navegador em320/390/computador para decisão, confirmação, avanço, abas e preservação de rascunho. Banco existente consultado: RLS ativo em mandatos/consultas e reserva pública invoker, trecho privilegiado privado.

Referências técnicas: https://developers.openai.com/api/docs/guides/structured-outputs e https://supabase.com/docs/reference/javascript/not .
