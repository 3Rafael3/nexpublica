# Integração do pacote de experiências

## Base preservada

O ZIP enviado continha 17 páginas demonstrativas, sem package.json, store ou componentes importados. Muitas ações apenas alteravam useState ou aguardavam setTimeout; os personagens, resultados, datas e métricas eram exemplos fixos. A integração adapta essas experiências ao motor e à identidade existentes, sem introduzir uma segunda aplicação, Tailwind/shadcn/Zustand ou outro banco.

`/jogo` continua sendo a entrada autenticada. O menu Central reúne as experiências. As URLs `/jogo/<experiência>` e os atalhos mencionados no prompt redirecionam para `/jogo?secao=<experiência>`. `/dashboard` aponta para `/jogo`; `/jogo/social/fantasma` abre a área de legado. O jogador escolhe qual mandato retomar; não se abre nem abandona outro automaticamente.

## Correspondência com o pacote

| Área | Comportamento integrado |
|---|---|
| Justiça | Processos e composição atuais; argumentos ficcionais de cada ministro por IA; nomeação, defesa da AGU e julgamentos usam os controles de Poderes. Parecer não altera placar nem substitui julgamento. |
| Social | Aprovação real da simulação para os oito grupos; análise generativa de pressões; acesso a fatores e dados estaduais. Não inventa Gini/IDH, que o motor não calcula. |
| Fantasma | Efeitos diferidos e memória atual; consulta de até seis mandatos encerrados da própria conta. Um legado pode ser vinculado uma única vez para gerar um debate político em mês posterior tranquilo. Não mistura calendários ou transfere contas e políticas de outra partida. |
| Diário | Narrativa em primeira pessoa por IA e notas pessoais persistidas; notas não são enviadas automaticamente ao modelo. |
| Ministros | Escolha do titular atual, pergunta livre e resposta por pasta; até quatro trocas anteriores dessa pasta entram no contexto. Encaminhar proposta continua no gabinete completo, sujeito aos ritos do motor. |
| Cartas | Oito cartas ficcionais por mês, ligadas à avaliação dos grupos; resposta editável e salva no mandato, sem bônus arbitrário de aprovação. |
| Coalizão | Relação, mágoa e cobrança por partido da partida; acesso ao Congresso para ações reais de articulação. |
| Crises | Acontecimento corrente, resposta pendente ou realizada e memória de decisões; a escolha usa a revisão e o motor existentes. |
| Desafios | Metas de aprovação, emprego, primário e inflação calculadas no momento; seleção das metas acompanhadas é persistida. Progresso pode regredir; não há prêmio fictício. |
| Despachos | Atos registrados, projetos em curso e sanções; usa catálogo e Poderes existentes. |
| Ecos | Pendências do motor ordenadas por prazo e balanço observado, com distinção entre efeitos causais e variações. |
| Linha do tempo | Repercussões e decisões preservadas na partida, com filtro; sem cenas futuras inventadas. |
| Documentário | Navegação por registros reais da partida e roteiro generativo opcional. Não afirma que um vídeo foi produzido. |
| Podcast | Boletim textual gerado por IA e leitura opcional em voz alta pelo navegador. Não é arquivo de áudio gerado ou download de podcast. |
| Espectador | Cópia isolada processada pelo piloto de regras já usado nos testes, com pausa, avanço mensal e reinício. Não usa LLM, não custa créditos e não salva sobre o mandato original. |
| Mapa | Aprovação atual por UF e duas vistas, plana e perspectiva esférica em CSS 3D; controles de rotação e seleção, com acesso à Federação. Não usa Three.js nem altera a geografia dos dados. |
| Assinatura | Caneta e documento em CSS 3D/SVG após o ato confirmado, com vibração curta quando suportada. Não assina novamente. Movimento reduzido e preferência de efeitos são respeitados. |

## Persistência e IA

O campo opcional `vidaPresidencial` guarda notas, cartas, relatos, preferências, metas e vínculo de legado no próprio estado do mandato. Saves antigos não exigem migração. Os registros têm limites de tamanho/quantidade. Rascunhos de formulários ficam na sessão do navegador, por identificador de mandato.

`/api/relatos` oferece Justiça, Social, Diário, Ministro, Documentário e Podcast. O servidor valida origem, tamanho e contrato, autentica a conta e carrega exclusivamente o mandato do dono. Nenhum modelo, estado econômico ou nome de titular do navegador é aceito como contexto confiável. A resposta textual tem schema fechado, limites e participantes fornecidos pelo servidor. Não carrega comandos ou efeitos executáveis.

O cache usa operação determinística por dono, mandato, fotografia completa do contexto e pergunta. HMAC inclui dono, mandato, contexto e resposta. GET recupera somente leituras. Reserva, RLS e cotas são os mesmos do gabinete: 30 solicitações por conta/dia e 300 globais/dia, compartilhadas com a narrativa mensal. Não há nova tabela, privilégio ou migração. Um segundo slot manual só abre após falha confirmada; não há retry cobrado automático. Desativar a IA na Central impede novas gerações; recuperar textos salvos continua disponível. Uma chamada já enviada pode concluir.

O legado é uma referência contrafactual a outro jogo da mesma conta, explicitamente identificada. O debate não substitui crises ou agendas fixas, não faz novos sorteios e só aparece uma vez. Sua resposta pode produzir os efeitos políticos explícitos apresentados pelo motor. Não equivale a uma carreira contínua de 2031 em diante nem a herdar automaticamente o orçamento de outro save.

## Verificação e limites

Testes cobrem persistência sem efeitos econômicos, saves antigos, cartas de outro mês, freshness, assinatura por dono/contexto, participantes completos, cotas, recuperação sem geração, entrada hostil, falhas, legado único e isolamento do espectador. A verificação de sanidade dos 36 mandatos permanece exigida.

As mídias novas pendentes do OpenArt não foram substituídas por recursos remotos não verificados. A integração não altera fatos de 2026, credenciais ou a infraestrutura existente. A descrição do prompt sobre tabelas em inglês não corresponde ao banco do República; mantidas `perfis`, `mandatos` e `consultas_gabinete` reais.
