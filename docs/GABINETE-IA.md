# Gabinete generativo

## O que o jogador faz

1. Abre um mandato salvo e escreve até 10.000 caracteres.
2. O jogo salva as decisões pendentes e consulta o servidor, que lê o estado autorizado no Supabase.
3. O GPT-6 Astra produz um diagnóstico, premissas, riscos, perguntas, pareceres das 12 pastas e da AGU e até quatro minutas.
4. O jogador lê os pareceres, discute ajustes, arquiva sem efeitos ou revisa o encaminhamento de uma minuta.
5. Somente a confirmação chama o motor. Leis entram no Congresso; decretos e MPs passam por seus impedimentos. Gastos, tributos, anterioridades e riscos não são definidos por código livre da IA.

Cada nova pergunta é uma nova análise da proposta, com a discussão anterior como contexto e os dados atuais do mandato. Não existe personagem com acesso a informações secretas, decisão automática nem garantia de constitucionalidade ou de aprovação no Congresso.

## Modelo e fontes

- Modelo padrão: `gpt-6-astra`, confirmado no endpoint de modelos da conta e em uma resposta real em 03/11/2026. A escolha é configurável somente no servidor; não há fallback silencioso para outro modelo.
- Documentação oficial: https://developers.openai.com/api/docs/models e https://developers.openai.com/api/docs/guides/structured-outputs.
- Nomeações são as que a simulação já calcula, com base nominal de 2026. Os nomes, partidos, números e normas vigentes são enviados no contexto; não são pesquisados nem inventados pelo modelo.
- Ritos de referência: Constituição, arts. 60, 62, 65, 66, 84, 150, 153, 154 e 167. O jogo continua sendo uma abstração mensal, com regras de capacidade administrativa próprias.

## Contrato de efeitos

| Entrada | Unidade | Limite por minuta |
|---|---|---|
| Gastos | Variação anual em pontos percentuais do PIB | -1 a +2 por rubrica; soma positiva até 3 |
| Tributos | Variação percentual relativa da carga da rubrica agregada | -30% a +30% |
| Destino | Uma UF ou âmbito nacional | Sigla validada |
| Revogação | ID de norma vigente | Minuta separada, com instrumento compatível |

O motor ainda verifica disponibilidade da rubrica, cortes já comprometidos, limites de carga, ano eleitoral, capacidade de agenda, recesso e impedimentos existentes. Valores no parecer são estimativas e premissas de cenário; não equivalem a uma estimativa oficial de impacto orçamentário. A interface apresenta ampliação bruta, cortes e saldo de despesas separadamente.

Não há execução automática de texto, SQL, JavaScript, arquivos, comandos, ferramentas ou URLs da resposta. Uma ideia sem efeito modelado não se transforma em bônus genérico de aprovação. O campo de limitações identifica a parte que ainda não pode ser executada, inclusive entregas físicas, contratações específicas e resultados sociais não implementados.

## Acesso e recuperação

- `POST /api/gabinete`: sessão validada, origem correspondente, mandato próprio ativo, corpo limitado a 18 KB e texto de 10 a 10.000 caracteres.
- O estado não vem do navegador. O servidor consulta o mandato e sua revisão antes de reservar a operação.
- Reservas em schema privado, sem acesso direto do cliente; transação curta impede corrida entre instâncias. O wrapper público é `SECURITY INVOKER`; a função privada verifica identidade e propriedade.
- O navegador só pode ler suas consultas e concluir os campos permitidos de uma reserva própria. Não pode mudar dono, horário, texto, mandato, cota nem apagar reservas.
- A resposta guardada recebe HMAC e vínculo com usuário e mandato. Leituras e discussões posteriores recusam respostas alteradas.
- `GET /api/gabinete?mandato=...`: recupera a última consulta concluída, sem chamada de geração. A chave de IA não é devolvida.
- A mesma operação não é cobrada por uma repetição automática do servidor. Uma nova operação explícita pode gerar nova cobrança, inclusive depois de um timeout; por isso a interface orienta recuperar primeiro.
- Rotacionar a chave invalida a assinatura de recuperação das consultas anteriores; o histórico já salvo continua legível no jogo. Nenhum dado de conta ou e-mail é enviado ao modelo; contexto contém presidente, gabinete e informações da simulação.

## Validação realizada

Análise real sobre R$20 bilhões anuais para educação e saneamento, com redução de custeio e sem aumento de IR: 13 pareceres, uma minuta de PL, conversão para pontos do PIB e limitações explícitas. Na interface, protocolar consumiu uma vaga e criou o projeto sem antecipar a despesa.

Testes cobrem validação, instrumentos, pureza, decisões repetidas, saves antigos, contexto desatualizado, tributos múltiplos, falhas da API, assinatura, limites da rota, cotas concorrentes, idempotência e RLS. A migração foi testada em PostgreSQL isolado e por uma transação revertida no projeto correto.
