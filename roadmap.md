# Tarefas (08/11/2026)

- [x] Reenviar os 5 e-mails pagos pendentes — todos aceitos às 23:27 (evento "sent" confirmado); correção: reenvio de falha usa chave nova (API rejeita reuso de run falha com 409).
- [x] Substituir a aba "Pedidos e rastreio" pelo painel "Domínio de envio" (remetente, saúde 7/30 dias, semáforo, risco de spam, recomendação de troca, alertas com reenvio). Modelos/Preview/Histórico intactos.
- [x] Auditoria da visão geral: 412 visitantes/494 sessões (exato no banco), 20 Pix gerados, 6 pagos de 5 clientes, R$ 538,30, conversão 1,2% = 5/412, ticket R$ 89,72. Jornada = funil da pré-sell (por isso 34/17/4 vs 40/20/6 globais).
- [x] Pente fino Vantra: 50/50 entregues, 0 pendentes; schedule de retry pausado por design (fila vazia); entrega imediata ~3s por venda.
- [ ] Publicar para produção receber: webhook Kirvus sem trava de 60s, Vantra com redirect manual, reenvios e painel novo. SEM ISSO, amanhã repete as vendas travadas.
