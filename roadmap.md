# Tarefas (08/11/2026)
- [x] Diagnosticar falha de comunicação da Paradise e permitir rodízio após consulta autenticada confirmar que a referência não criou cobrança, sem repetir POST ambíguo. Três tentativas reais consultadas sem cobrança criada; conexão e chave válidas; testes de pagamento aprovados sem emitir novos Pix.
- [x] Atualizar TrackerOrders para create-order com Bearer, campos do checkout e código retornado; 28 testes simulados aprovados sem consumir TK, seleção de plataforma preservada.
- [x] Igualar a tela Pix ao projeto Remix of of da esteira: sem QR, copiar código e Ver pedido, mantendo botão vermelho; gateways e confirmação preservadas. Dois testes isolados aprovados com cópia completa, resumo, aprovação e comprovante legado, sem cobranças reais.
- [x] Integrar PantherPay ao Pix, painel e confirmação segura; chaves conectadas, testes isolados e painel verificados sem cobrança real. HideFy preservada como ativa; emissão real ainda não testada.
- [x] Gerar Pix Korvex de R$ 5 com o e-mail informado e nome Lucas Santos, sem criar pedido na loja; transação `cmx14eteb05zp01lh0gvsbmiz` emitida com código copia e cola. O código anterior com nome genérico foi descartado e não foi divulgado.
- [x] Corrigir reversões por MED da Korvex para a Vantra: conferir status/valor no provedor mesmo após pagamento, enviar contestação perdida como reversão idempotente e testar sem eventos reais; MED em análise não está documentado como evento de venda única.
- [x] Criar kit de 140 enfeites por R$ 29,90 como único order bump da árvore, com imagem enviada; ofertas dos demais produtos preservadas. 36 testes e checkout isolado de seleção/remoção aprovados; total de R$ 79,90 para R$ 109,80, sem cobranças reais.
- [x] Marcar os cinco depoimentos com 5 estrelas; manter ícones neutros para não atribuir fotos de outros compradores a esses autores.
- [x] Adicionar cinco depoimentos enviados com nove fotos e um vídeo; exibir 800/1.100/1.500 galhos por tamanho e ajustar avaliações conforme image-37 usando média real 5,0 de cinco depoimentos. Nove testes aprovados; fotos, vídeo e seleção verificados no computador e celular.
- [x] Importar avaliações e fotos reais da árvore: textos e mídias enviados pelo lojista após bloqueio dos anúncios; preservar origem, sem inventar autores, datas ou o total de 9.506 do exemplo.
- [x] Aplicar preços riscados da árvore por altura: R$ 379,99 / R$ 419,90 / R$ 449,90, preservando os preços de venda; seis testes e seleção das três alturas no preview aprovados.
- [x] Definir preços das três árvores e liberar o produto para compra: 1,80 m R$ 79,90, 2,10 m R$ 89,90, 2,40 m R$ 99,90, cada altura cobrando o próprio preço (testes de cobrança aprovados); sem preço riscado nem etiqueta de desconto porque não há desconto real; rascunho do editor atualizado com os mesmos preços e continuando escondido/sem compra.
- [x] Completar a árvore de 2,10 m no rascunho do editor: cinco fotos (montagem por encaixe, infográfico de medidas, montagem em 3 etapas, detalhe dos galhos e a foto enviada), descrição com 1.100 galhos, 210 cm de altura, diâmetro aproximado de 1,10 m, galhos de PVC com estrutura de ferro, base de ferro desmontável, peso aproximado de 4,8 kg e aviso de que luzes e enfeites não acompanham o produto. Produto segue escondido e sem compra liberada.
- [x] Filtrar resumo e lista de desvios por data original do pedido: Hoje, Ontem, 7 dias, 30 dias e intervalo personalizado em Brasília, sem alterar pagamentos; 22 testes passaram e todos os filtros foram verificados no painel autenticado com dados reais.
- [x] Automatizar auditoria Stone dos Pix: conferência periódica de hora em hora e botão administrativo; apenas avisar no admin quando a Stone indicar pagamento que não consta como pago na loja, sem confirmar, estornar ou alterar pedidos/valores automaticamente. Resposta JWS validada com chaves oficiais; 25 pedidos reais conferidos sem divergências/falhas e zero pedidos alterados.
- [x] Ordenar checkout: nome, telefone, e-mail e CPF primeiro; depois CEP com preenchimento automático e foco no número da residência.
- [x] Adicionar vendas por produto na visão geral do admin: unidades e pedidos separados, somente pagamentos verificados no período selecionado, variantes agrupadas e atualização automática existente preservada.
- [x] Ajustar tela Pix conforme referência, instruções em quatro passos e envio privado de comprovante associado ao pedido, sem confirmar pagamento pelo anexo. Limite 30 MB, JPG/PNG/WEBP/PDF; administrador consulta pelo botão nos últimos Pix. Testes isolados de envio e confirmação aprovados, sem emissão de cobrança real.

- [x] Corrigir /acompanhar-pedido: busca central por e-mail normalizado somente entre pagamentos verificados, sem armazenamento local; pedidos antigos incluídos, múltiplas compras separadas, acesso HMAC revogável e limite real de 5 tentativas/e-mail/hora + 40/IP/hora sem salvar dados brutos. Novos pedidos sempre recebem hash no servidor. 93/93 pedidos pagos recuperáveis e com código; Ana encontrada em sessão limpa com LA925440148BR/Nova Lima-MG, e-mail inexistente e duas compras reais separadas validados; 27 testes unitários, 4 e2e, typecheck e build OK.

- [x] Corrigir /acompanhar-pedido: e-mail da compra salva na aba abre /rastreio diretamente, sem enviar e-mail; pagamento, acesso e e-mail conferidos no servidor. 11 testes unitários e 2 e2e isolados passaram. Outro aparelho usa o link privado já recebido.
- [x] Pedido de acesso em qualquer aparelho apenas pelo e-mail analisado: não remover a proteção que impede terceiros de consultar dados pessoais; manter link privado existente para outro aparelho.

- [x] Após a aprovação da compra principal da esteira, abrir /obrigado diretamente, sem passar pelo upsell; campanha, pedido salvo e botão individual de rastreio validados em teste isolado, sem cobrança real.

- [x] Checkout 02: QR Code reduzido, código Pix completo visível logo abaixo e botão de copiar em seguida; botão vermelho/verde e cópia idêntica validados em e2e isolado, sem cobrança real.

- [x] Enviar venda externa quando um Pix HideFy for confirmado como pago: POST para `https://stepup1.lovable.app/api/public/external-sale` com somente `charge_id`, `email` e `name`; ligado à confirmação atômica para não repetir em webhooks/consultas, sem envio para outras gateways ou cobranças pendentes. 18 testes aprovados; nenhum POST real de teste emitido.

- [x] Gerar uma venda de teste na HideFy com os dados de pagador já autorizados, sem inserir pedido ou conversão no painel: Pix de R$ 1,00 emitido com nome STEPUP e consulta confirmou `pending`, valor R$ 1,00 e não pago; ID `78c6fc50-0023-4c9a-a82b-d7cacada12fd`.

- [x] Enviar **STEPUP** como nome comercial de todos os produtos em todas as gateways, sem alterar os nomes reais na loja, no painel ou nos e-mails; payloads e 31 testes aprovados, build OK.

- [x] Tornar a /verificacao03 (consulta de estoque) a pré-sell em uso: ela agora abre na home, no endereço por onde o anúncio chega, e continua em /verificacao03. A pré-sell antiga de cupom + deslize foi preservada em /verificacao01. 16 testes unitários + 2 e2e aprovados; arraste confirmado nas três páginas no preview, chegando a /produto com os parâmetros da campanha.

- [ ] Implementar sandbox LulaPay somente com ambiente e dados oficiais de teste, sem cobranças reais nem dados de compradores — bloqueado: documentação oficial não informa sandbox, credenciais de teste, dados oficiais de pagador nem garantia de ausência de cobrança real. Necessário obter essas informações da LulaPay; nenhum POST de cobrança executado.

- [x] Adicionar Ontem após Últimas 2 horas na visão geral: dia anterior completo em Brasília, limites inclusivo/exclusivo compartilhados em consultas e totais. 20 testes aprovados, build OK, painel autenticado confere com registros: 412 visitantes, 40 checkouts, 20 Pix gerados, 6 pagos, R$ 538,30.

- [x] Corrigir os horários dos cinco pagamentos recuperados: paid_at atualizado com payedAt consultado na Kirvus (07/11 Brasília: 13:34:03, 14:29:20, 14:30:57, 15:33:24, 15:40:04), valores e status conferidos. Preservado payment_verified_at como momento da confirmação no site. Continuam 6 pagos ontem; Vantra 50, histórico de e-mail 9 e eventos de pagamento 10, sem duplicações.

- [x] Conferir os períodos Hoje/2h/7d/30d após a meia-noite de São Paulo: painel autenticado e consultas reais coincidem. Hoje/2h = 0 visitantes, checkout, Pix e pagos; 10 acessos desde 23h classificados como bots, nenhum visitante elegível ativo. 7d = 1511 visitantes/184 checkouts/56 Pix/9 pagos/R$ 935,80; 30d = 1801/217/66/9/R$ 935,80. Quatro respostas 200, sem erro de página; 20 testes de período/identidade/jornada aprovados. Nenhuma alteração de contagem necessária neste diagnóstico.

- [x] Informar o endereço publicado do webhook HideFy — endpoint responde no site publicado.
- [x] Conectar as chaves protegidas; conexões FreePay/HideFy/Kirvus aprovadas; troca FreePay → HideFy testada e Kirvus restaurada como ativa.
- [ ] Emitir um Pix de cada plataforma sem inserir pedidos/conversões no painel — teste de R$ 79,90 em 08/11 com dados autorizados: Kirvus emitiu e consulta confirmou PENDING/R$ 79,90; FreePay recusou HTTP 400 (categoria genérica); HideFy retornou HTTP 502 (adquirente indisponível). Sem repetir POSTs, sem pagamento, sem gravações no painel. Bloqueado pelas recusas das duas plataformas; emissão não verifica confirmação de pagamento/conversão.

- [x] Reenviar os 5 e-mails pagos pendentes — todos aceitos às 23:27 (evento "sent" confirmado); correção: reenvio de falha usa chave nova (API rejeita reuso de run falha com 409).
- [x] Substituir a aba "Pedidos e rastreio" pelo painel "Domínio de envio" (remetente, saúde 7/30 dias, semáforo, risco de spam, recomendação de troca, alertas com reenvio). Modelos/Preview/Histórico intactos.
- [x] Auditoria da visão geral: 412 visitantes/494 sessões (exato no banco), 20 Pix gerados, 6 pagos de 5 clientes, R$ 538,30, conversão 1,2% = 5/412, ticket R$ 89,72. Jornada = funil da pré-sell (por isso 34/17/4 vs 40/20/6 globais).
- [x] Pente fino Vantra: 50/50 entregues, 0 pendentes; schedule de retry pausado por design (fila vazia); entrega imediata ~3s por venda.
- [x] Publicado: loja no ar HTTP 200 e webhook Kirvus ativo (400 em payload inválido, como esperado). Produção agora tem: webhook sem trava de 60s, Vantra com redirect manual, reenvio com chave nova e painel Domínio de envio.
- [x] Trocar o ícone de presente da barra de deslizar pela imagem enviada (caixa rosa com check) em todas as pré-sells; deslize testado até a loja.
- [x] Editor da loja — Etapa 1 (rascunho, publicação, histórico, abas)
- [x] Correção completa do editor visual: cinco abas funcionais com dados reais, prévia ao vivo e edição pelo lápis, produtos/imagens/preços/cores/cupons, carrinho isolado, checkout fictício sem chamadas, persistência do rascunho e trava comercial de publicação. Oito testes do documento aprovados no navegador, seis testes de regras aprovados, loja publicada intacta e dados temporários restaurados.
- [x] Prévia do editor usa a loja original (loja, produto, carrinho, checkout) recebendo o rascunho, isolada de compras e rastreadores
- [ ] Editor — loja no ar passa a ler a versão publicada (etapa separada; não iniciada nesta correção)

- [x] Galeria do produto: arrastar, puxar além da última foto ou segurar o dedo nunca abre a imagem em tela cheia; ampliação passa a ser pelo botão "Ampliar foto" (6 testes e2e).
- [x] HideFy instável; gateway trocada para Kirvus
- [x] Colocar a arte enviada na garantia estendida e deixá-la em primeiro na lista de ofertas do checkout; ordem, imagem e total validados em 236 testes unitários e 1 e2e.
- [x] Bicicleta spinning com o mesmo preço da esteira: R$ 89,90, riscado R$ 625,00 e 86% OFF; catálogo, testes e rascunho do editor sincronizados.
- [x] Corrigir a informação sobre pagamentos e comprovantes: hoje (14/11 em São Paulo) há 21 aprovados, todos verificados; 215 é o acumulado de pedidos marcados como pagos desde 04/11, não o total diário. Nenhum comprovante anexado.
- [x] Explicar por que alguns destinos não são reconhecidos e capturar a tela real do rastreio nesse estado: a busca exige cidade + UF compatíveis com a lista de municípios; captura feita com resposta isolada, sem consultar ou alterar pedidos.
- [x] Voltar o percurso do /rastreio ao comportamento anterior à consulta por CEP, preservando o endereço /rastreio e os links privados dos pedidos já pagos. 37 testes unitários e fluxo privado de rastreio aprovados; nenhum pedido ou acesso alterado.

- [x] Trocar o nome enviado às gateways de STEPUP para **WALKON** (títulos de itens e metadados de todas as plataformas); 223 testes aprovados, build OK e Pix de teste na Paradise confirmou `description: "WALKON"`.
- [x] Enviar toda nova confirmação paga de qualquer gateway ao endpoint walkon1 com token exclusivamente no servidor e sem repetir em confirmações concorrentes; 225 testes aprovados. As 450 vendas pagas existentes foram tentadas uma a uma com 150 ms de pausa, sem alterar pagamentos ou gerar cobranças: 0 aceitas e 450 recusadas pelo WALKON (400 recusas HTTP 402 confirmadas na retomada; as 50 primeiras já tinham falhado). Reenvio depende de o WALKON aceitar a senha compartilhada.
- [x] Reenvio histórico ao WALKON concluído em 24/11/2026: 458 vendas pagas enviadas individualmente em 11 lotes, 458 aceitas e 0 falhas. Nenhum pagamento foi alterado e nenhuma cobrança foi criada. Os alunos passam a aparecer no admin do WALKON, em Alunos e acessos, no filtro Só ativos; a tela do outro projeto não foi verificada nesta execução.
- [ ] Revisão do alerta crítico de segurança: verificação básica concluída sem problemas; análise profunda iniciada e ainda em andamento, com resultado na aba Segurança.
- [x] Copiar do Lojateste012 a importação de produtos pela extensão, preservando o visual, os preços e o checkout atuais; extensão 2.4.0, download e rota protegida testados, painel administrativo aberto com a conta real, sem publicar produtos de teste.
- [x] Adicionar o ar-condicionado do Lojateste012 como produto novo na vitrine, mantendo todos os produtos atuais; oito fotos, descrição, ficha, garantia, cinco avaliações e variantes 9000/12000 BTUs por R$ 129,90/R$ 149,90 recuperados da origem sem consultar seu banco.
- [x] Reduzir abandono no checkout: aviso bloqueante removido, formulário abre no CEP com preenchimento automático e progresso, nome sem sobrenome aceito, opção Sem número, CPF validado durante a correção e total/segurança no botão fixo. Jornada Android/TikTok isolada até o Pix fictício aprovada; 41 testes unitários e 8 fluxos E2E passaram. Permanecem duas falhas E2E antigas e não relacionadas no funil pós-compra e no link de rastreio.
- [x] Frete: Correio 1º, Sedex R$ 9,57, JadLog R$ 16,92 por último

- [x] Ar-condicionado: 9000 BTUs R$ 97,90 e 12000 BTUs R$ 109,90 (riscados R$ 1.590,00 / R$ 1.690,00 mantidos), com catálogo do banco, oferta do checkout e testes sincronizados.
- [x] Botão de copiar o Pix em #FD2C54 e símbolo do Pix trocado pelo logo oficial (pétalas + palavra "pix") na linha de pagamento e na tela do Pix.

- [x] Preparar TrackerOrders com confirmação verificada, ID estável, fila privada e tentativas de hora em hora somente com pendências; 38 testes simulados, sem cobranças ou rastreios reais.
- [x] Adicionar seleção exclusiva de plataforma de rastreio em E-mails e rastreio → Plataformas; Trackr BR preservada como ativa, TrackerOrders disponível, seleção administrativa atômica e plataforma fixa por compra confirmada. 44 testes aprovados; manutenção da seleção real validada no admin autenticado e troca completa simulada sem envios reais, no computador e celular.

- [ ] Conectar suportiktkk.shop apenas como remetente dos e-mails de rastreio, sem alterar o endereço da loja nem o domínio principal — infraestrutura configurada em notify.suportiktkk.shop, modelos validados e 11 testes aprovados sem envios reais; aguardando somente a verificação do DNS, que pode levar até 72 horas.

- [x] Reescrever a confirmação de reembolso no assistente de entrega: a tela deixa de dizer que nada foi enviado e passa a confirmar a intenção recebida, sem registrar pedido nem prometer prazo de estorno; texto conferido na prévia.
