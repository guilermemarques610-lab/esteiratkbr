# Confirmação, rastreamento e e-mails de pedidos

## O que será entregue
- Página de confirmação após pagamento realmente aprovado, com o botão **ACOMPANHAR MEU PEDIDO**.
- Página individual **Rastrear pedido**, baseada no vídeo: fundo claro, informações da transportadora, código copiável e linha do tempo vertical com data, hora e localização. A atualização mais recente fica destacada.
- Previsão de entrega e comprovante/foto somente quando houver dados reais. Mapa com percurso e localizações informados pela transportadora; sem dados, mostrar que o rastreamento está sendo preparado, sem inventar trajeto.
- Gestão do envio e rastreamento na seção existente **E-mails e rastreio**, mantendo a estrutura e o visual do painel.
- E-mail de confirmação para o comprador após pagamento aprovado, com link privado para acompanhar o pedido; avisos de envio vinculados a atualizações reais.

## Preservar a loja atual
Não redesenhar vitrine, produtos, checkout ou tela do Pix. A única mudança no fluxo será abrir a nova confirmação depois do pagamento verificado. Pagamentos pendentes e recusados continuam na tela atual. Preservar Kirvus, demais integrações, pixels, UTMs e o identificador de conversão existente, sem marcar outra venda ao abrir o rastreamento.

## E-mails com domínio na GoDaddy
Ainda não há domínio de envio configurado nesta loja. Usaremos um domínio seu registrado na GoDaddy como remetente, configurado pelo assistente de e-mails da Lovable. A GoDaddy administra o domínio; a Lovable fará o envio dos e-mails da loja. Isso não conecta uma transportadora.

O envio começa somente após a verificação do domínio. Os modelos existentes serão aproveitados, com envio individual e proteção contra mensagens duplicadas. O envio antigo será substituído sem executar simultaneamente dois sistemas. O histórico deve refletir o resultado real do envio, sem indicar entrega ou abertura que o serviço não informa.

## Rastreamento real
Nenhuma transportadora/API de rastreamento foi identificada ainda. A primeira entrega permitirá cadastrar no painel dados reais de envio e consultar o link oficial da transportadora. A linha do tempo exibirá apenas fatos registrados: pedido realizado, pagamento confirmado e movimentações reais fornecidas.

A conexão automática com a transportadora fica pendente do nome do serviço, sua documentação e acesso autorizado. Sem essa conexão, não prometer atualização automática. As etapas de preparação, trânsito e entrega não serão preenchidas por tempo decorrido.

## Segurança e detalhes técnicos
- Reutilizar os pedidos e campos de rastreamento existentes; adicionar somente acesso privado, comprovação da origem do pagamento e registros de envio necessários.
- Criar acesso individual por segredo aleatório, revogável, armazenando apenas seu hash. ID do pedido, e-mail, sessão de analytics e token da Kirvus não dão acesso ao rastreamento.
- Validar o acesso e o pagamento no servidor antes de mostrar confirmação ou detalhes; nunca confiar em parâmetros de URL. Não expor CPF, endereço completo, dados do Pix ou credenciais.
- Diferenciar confirmação verificada pela plataforma de marcação manual no painel, sem mudar o botão administrativo existente: marcação manual sozinha não libera esse novo fluxo de pagamento aprovado.
- Novas páginas separadas de confirmação e rastreamento, com metadados próprios e sem indexação. Links privados não entram em eventos de analytics, URLs de terceiros ou referrers.
- Reutilizar a confirmação dos provedores e validação de valor. TikTok e e-mails não podem atrasar nem desfazer a confirmação de pagamento.
- Para os e-mails, usar o envio gerenciado e modelos registrados, sem criar novas filas, agendadores ou tabelas de e-mail; desativar os caminhos antigos de envio ao conectar o novo.

## Verificação antes de concluir
- Testar pagamento pendente, recusado, valor divergente e aprovação real; somente a aprovação verificada libera a confirmação.
- Testar acesso de outro pedido, link inválido/revogado, recarga e aviso de pagamento recebido antes da consulta.
- Conferir celular e computador: rolagem, código copiável, linha do tempo e estados sem informações de envio.
- Testar o painel com administrador autorizado e conferir que as informações salvas aparecem no rastreamento correto.
- Confirmar que o evento de venda mantém o mesmo identificador e que abrir acompanhamento não duplica conversão.
- Conferir envio de teste após verificação do domínio; pagamento real de teste depende de comprador autorizado, sem inventar dados nem marcar pedido como pago para simular.

## Dependências externas
1. Configurar e verificar seu domínio da GoDaddy para habilitar os e-mails.
2. Informar a transportadora/API para habilitar movimentações automáticas.
3. Ter uma compra legítima autorizada para verificar o fluxo completo com pagamento real.