# Roadmap

- [x] Diagnosticar três recusas HTTP 400 Kirvus às 14:45; conexão autenticada HTTP 200, totais/formatos conferidos, nenhuma nova cobrança. Adicionar classificação segura do motivo e indicação de email/CPF recusados; 38 testes e fluxo isolado checkout→rastreio aprovados, build OK.
- [ ] Confirmar o motivo específico da recusa e emissão real Kirvus — respostas antigas não retiveram motivo; depende de publicar o diagnóstico e de tentativa legítima do usuário, sem repetir cobranças pelo assistente.

- [x] Conectar Vantra independente do gateway: campanhas preservadas entre ofertas, checkout único, ID exato no navegador, papéis por catálogo e vínculo protegido ao principal; fila transacional com retries crescentes e processamento de cinco minutos ativo só com pendências. Compras TikTok legadas bloqueadas; 24 testes de regras e 16 fluxos isolados aprovados, permissões e endpoint privado conferidos, build OK. Recebimento real na Vantra não verificado; publicar antes do teste legítimo.
- [ ] Pagar Pix legítimo com campanha de teste após publicação para validar Vantra — depende de autorização e pagamento do usuário; nunca emitir cobrança nem inventar dados para o teste.

- [x] Integrar entrada, interação, conclusão validada, abandono após 30 minutos de inatividade e chegada real à oferta à jornada existente; 12 testes de regras e dois fluxos isolados aprovados, painel autenticado e quatro filtros conferidos em computador/celular sem erros. Dados fictícios não foram gravados; publicar para iniciar os novos eventos no site.

- [x] Instalar VantraTrack nas páginas públicas do funil, sem carregar em admin, login ou acompanhamento privado de pedidos; acompanhamento abre documento novo para não carregar observadores do funil no acesso privado.

- [x] Auditar e corrigir visitantes, jornada individual, fontes, períodos São Paulo e funil sem mudar o design; 34 bots e quatro acessos de prévia identificáveis excluídos, sem apagar histórico.
- [x] Registrar eventos idempotentes e estados de pagamento confirmados, preservar gateways, conferir autorização e atualização automática (três leituras sem recarregar), filtros e 44 testes de regras; jornada e 14 regressões isoladas aprovadas sem pagamentos reais.
- [ ] Validar recebimento de webhook real e gravação de confirmação até o painel após publicação — depende de pagamento legítimo autorizado; sem inserir testes no banco compartilhado. Notificação Kirvus sem token continua apenas um gatilho não confiável de consulta autenticada, nunca prova de aprovação.
- [x] Entregar relatório da auditoria com evidências, testes e limites da verificação ponta a ponta.

- [x] Retirar marca do remetente/cabeçalho do modelo do painel e incluir botão /rastreio no teste sem acesso de comprador; 14 testes aprovados, botão renderizado conferido, build OK e novo envio autorizado confirmado como sent às 13:33:54 UTC. Caixa de entrada/spam depende do Gmail; publicar para aplicar às compras do site.

- [x] Conectar modelo imediato ativo do painel ao envio gerenciado por pagamento verificado, com link privado HMAC revogável por pedido, chave estável contra duplicidade e teste administrativo sem compra fictícia. Um teste autorizado enviado a guilermemarques610@gmail.com e evento `sent` confirmado em 06/11 às 13:21:28 UTC; 23 testes de regras e 14 fluxos isolados aprovados, build OK. Publicar para aplicar ao site em produção; nenhuma cobrança ou envio para compradores realizado, recebimento na caixa de entrada não verificável.

- [x] Manter sequência do funil e trocar ação final por acompanhamento privado em `/rastreio` de cada compra paga, preservando itens e acessos por aba; 10 testes de regras e 14 fluxos isolados aprovados, build OK. Conferência solicitada de e-mail: domínio ativo, “Novo modelo” desabilitado e não conectado ao envio gerenciado; nenhuma ativação ou envio real realizado.

- [x] Restaurar somente o mapa superior de `/rastreio` da versão pré-reformulação `e4fcc299`: componente visual e apenas estilos do mapa; destino individual, sete dias e linha do tempo preservados. 33 testes de regras e 14 fluxos isolados aprovados, celular/computador sem erros ou rolagem horizontal, build OK; nenhuma cobrança, mudança de página ou redirecionamento.

- [x] Reformular somente o mapa do rastreio com Leaflet/OpenStreetMap, trajeto OSRM com alternativa local, rota Guarulhos→destino individual, marcadores/controles e progresso de sete dias preservados; 9 testes de regras e 8 fluxos isolados aprovados, Campinas/São Paulo/Belo Horizonte conferidos com ruas reais no celular e computador, sem erros e build OK.
- [x] Copiar `/upsell`, `/upsell2`, `/downsell` e `/obrigado` do projeto indicado, com seis ofertas no catálogo, fotos existentes, compra direta e dados do último pedido; navegação e checkout conferidos sem Pix, 12 testes de regras e 8 fluxos de rastreio aprovados, build OK e redirecionamento pós-Pix preservado.
- [x] Aceite de oferta abre um único Pix com dados reais hidratados, sem inventar dados ausentes; pop-up e bloqueio sem endereço aprovados em fluxo isolado, sem cobrança real.
- [x] Sequência Front → Up1 → Up2, recusa de Up2 → Downsell e desfechos → Obrigado; 17 testes de regras, 6 fluxos do funil e 8 regressões de rastreio aprovados, build OK.

- [x] Ampliar ruas e percurso sinuoso seguindo a via ilustrativa, manter origem sempre Guarulhos e prévia fixa no Dia 1; 15 testes de regras e seis fluxos isolados aprovados, zoom/centralização e celular/computador conferidos sem rolagem horizontal, nomes das cidades inteiros e build OK.

- [x] Corrigir mapa demonstrativo com destino individual cidade/UF e coordenadas locais licenciadas, origem Guarulhos e chegada em 168h; 14 testes de regras e cinco fluxos isolados aprovados, Taubaté/São Paulo/Belo Horizonte, reabertura e controles conferidos; celular/computador sem rolagem horizontal ou erros. Sem cobrança nem envio real.

- [x] Implementar mapa demonstrativo interativo no rastreio existente, sincronizado ao progresso diário; cidades, zoom, centralização e reabertura conferidos em 393/768/1280px sem rolagem horizontal ou erros.

- [x] Ajustar simulação identificada para sete etapas, horário original em Brasília, progresso vermelho contínuo e checks verdes; sete testes de regras e fluxo Pix isolado aprovados, preenchimento de 50% e reabertura conferidos em celular/computador.

- [x] Implementar teste isolado do fluxo Pix pendente/aprovado → `/rastreio02`: dois produtos, quantidades 2/1, valores R$159,80/R$89,80, total R$249,60 e código LA987654321BR aprovados no navegador; todas as chamadas de servidor e eventos externos interceptados, sem cobrança ou pedido real. Comando: `bun run test:e2e:tracking`.
- [x] Apresentar e aprovar plano de confirmação pós-pagamento e rastreamento independente com base no vídeo.
- [x] Implementar confirmação, acesso privado revogável, linha do tempo real e gestão na seção existente do painel; 30 testes aprovados, painel autenticado e celular sem overflow/erros, build OK.
- [ ] Validar compra paga até confirmação e rastreamento — depende de uma compra legítima autorizada; não simular aprovação nem reutilizar dados de compradores.
- [x] Configurar infraestrutura gerenciada para `notify.suportiktkk.shop`: pacotes instalados, remetente Lar Achadinhos, compatibilidade de publicação e modelos de pagamento/rastreio preparados; ambas as prévias renderizadas e build OK.
- [ ] Conectar envio gerenciado de confirmação/atualizações com link privado ao fluxo de pedidos, substituindo o envio antigo — depende da verificação de DNS do domínio; nenhum envio real foi feito.
- [ ] Integrar movimentações reais da transportadora — aguarda identificação do serviço e acesso à API.

- [x] Corrigir frete omitido na validação Kirvus; exigir shippingFee na entrada do gateway, validar fretes 0/17,50/25,50 e aprovar 40 testes. Checkout e consulta do servidor respondem sem erros; build OK.
- [x] Conferir ativação Kirvus nesta loja em 29/10: única plataforma cadastrada e ativa; KIRVUS_PUBLIC_KEY e KIRVUS_SECRET_KEY disponíveis e conexão autenticada aprovada (HTTP 200).
- [ ] Emitir novo Pix de teste e conferir QR Code no checkout — depende de dados reais de um comprador autorizado para teste; não reutilizar identidade fictícia da tentativa anterior.

- [x] Enxugar a verificação: retirar a linha "Esteira Elétrica Ergométrica Dobrável" e a frase "Toque no botão abaixo…"; trocar o fundo da grade de emojis de rosa para cinza. Logo, nome da loja com sacolinha Oficial, título, verificação por emojis e rodapé preservados. Conferido em 390 px sem erros: sequência certa abre a esteira em nova aba com utm_source/ttclid mantidos.



- [x] Conferir sete produtos em 390/809/1280 px, fotos, salvar, compartilhar, proteção, opções, quantidades e rolagem; retorno por três produtos chega ao menu com campanha preservada. Corrigir scroll/foco nas janelas de produto e limitar altura de proteção/compartilhamento. Carrinho com sete produtos e três fretes validado (470,23/487,73/495,73), endereço salvo/restaurado e Comprar agora até checkout em 0,33 s local. 79 testes aprovados, sem erros JS; estrela/menu/busca/categorias/ordenação conferidos. IronPay única ativa; três pedidos mais recentes de 26/10 possuem Pix salvo. Nenhuma cobrança nova emitida, latência real de emissão atual não medida.

- [x] Restaurar banner escuro original, sacolinha Oficial, cores e menu público anteriores; confirmação, preços, Pix e desempenho preservados. Quatro testes aprovados; Voltar/Visitar/Loja e estrela conferidos em 390/809 px sem erros.

- [x] Restaurar confirmação e oferta em laranja sem bolsa no Oficial; entrada pública e retornos abrem esteira, vitrine completa em /admin/catalogo exige login e papel admin, sugestões e carrinho preservados; 77 testes aprovados, acesso anônimo bloqueado e acesso com login conferido no celular.

- [x] Revisar histórico e reintegrar o despacho Speed Pag/IronPay preservando credenciais e sete mapeamentos; entrada tipada com documento normalizado, leitura de credenciais falha sem fallback e troca do formulário bloqueia ações até carregar dados próprios. 73 testes aprovados, incluindo dois produtos/três fretes por API sem cruzar autenticação; ambas conexões reais aprovadas no painel e build OK. Speed Pag segue ativa. Emissão real não realizada e erros externos anteriores ainda dependem de tentativa legítima/reconciliação.

- [x] Revisar Speed Pag e IronPay: corrigir data/estado em resposta Speed Pag envelopada, leitura de credenciais falhando antes de salvar, classificação de transporte/resposta e redirects sem seguir nem repetir POST; rejeitar códigos vazios. 71 testes aprovados; ambas conexões autenticadas aprovadas sem cobranças. Documentação pública IronPay não expôs contrato completo; falha real de transporte e Speed Pag 424 continuam sem causa externa comprovada. IronPay ativa por escolha do usuário.

- [x] Conferir isolamento: configurações e conexões das duas APIs separadas; Speed Pag permanece única ativa. Impedir reutilização de Pix da outra plataforma e falhar com seleção ambígua; 66 testes aprovados e conexões autenticadas conferidas sem emitir cobranças. Emissão real continua pendente: Speed Pag retornou 424; IronPay sem código confirmado.

- [ ] Identificar causa da recusa IronPay: token salvo, sete mapeamentos presentes e conexão autenticada do painel aprovada; três tentativas de 05:07 continham email/documento e um produto, mas ficaram unknown sem Pix. Falta mensagem exata apresentada ao usuário ou registro da tentativa na IronPay; não repetir cobranças desconhecidas.

- [x] Preservar endereço salvo ao sair e voltar ao checkout, inclusive após mudar produtos/opções; três testes aprovados e fluxo no celular confirmou adicionar segundo produto, retornar, recarregar e editar número sem apagar os dados e sem emitir Pix.

- [x] Reduzir carga da verificação com cart/fallback lazy; eliminar espera de 800 ms do carrinho; limitar aviso de Pix gerado a 500 ms sem lifetime extension. 56 testes aprovados; sete produtos juntos persistem e chegam ao checkout em 390/1280 px, totais R$470,23/R$487,73/R$495,73 nos três fretes, sem erros JS. Verificação sem baixar cart/ProductPage. Nenhuma cobrança criada pelo assistente.
- [ ] Confirmar Pix IronPay no site publicado: três tentativas reais do usuário às 05:07 ficaram unknown sem QR; logs mostram falha sem HTTP em ~100 ms, não simples demora. Adicionada classificação segura de transporte/resposta/Pix ausente para próxima emissão; causa exata e retorno real dependem da nova versão publicada e tentativa legítima. Não repetir tentativas desconhecidas automaticamente.

- [x] Direcionar verificação à esteira ref-20455 preservando campanha e removendo abertura automática do sheet; corrigir locks concorrentes de rolagem, foco sem salto e galeria limitada à tela; preload da foto e leitura única de configuração Pix. 54 testes aprovados; estrela até checkout e arraste sobre a foto nos dois sentidos conferidos em 390 px; sete compras em 390/1280 px sem erros JS, checkout entre 1,38 e 1,88 s no ambiente local. Nenhuma nova cobrança Pix emitida; latência real do provedor permanece não validada.

- [x] Investigar lentidão: banco sem saturação; remover espera de tracking na compra e 500 ms no frete, reduzir prazo do CEP, vídeo sob demanda, notificação Pushcut fora do caminho crítico no host compatível, validação real de email/documento, carrinho com estado de leitura e endereço sem sobreposição. 51 testes aprovados; sete produtos até checkout em 390/1280 px sem erros JS; busca/ordenação e mensagens dos campos conferidas. Speed Pag ativa com dois Pix reais recentes salvos; webhook corrigido e destino conferido. Não foi emitida nova cobrança nesta revisão.

- [x] Retestar conexão IronPay e sete ofertas/preços; corrigir classificação digital para fisico com leitura posterior; 48 testes e 3.267 combinações locais aprovados; conferir sete produtos em 390/809/1280 px e carrinho com quatro itens/três fretes; preparar exportação de código com 704 mídias reais e instruções Hostinger
- [ ] Gerar Pix IronPay visível e confirmar pagamento/evento TikTok — falta identidade legítima de teste; Speed Pag permanece ativa, nenhuma cobrança real criada neste turno
- [ ] Instalar exportação na Hostinger — plano informado sem confirmação de suporte a Node/VPS; código não é instalável somente descompactando em public_html; configuração de servidor/backend e teste na hospedagem ainda necessários

- [x] Adicionar Mais desta loja e Você também pode gostar nas sete páginas; comparar formato da referência; testar opções, quatro produtos no carrinho, persistência e checkout com totais R$300,56/R$318,06/R$326,06 nos três fretes; 35 testes passaram, sem gerar cobrança. Adição interativa no carrinho da referência não respondeu, impedindo comparação exata dessa ação.
- [x] Cadastrar token IronPay protegido, aprovar conexão inicial, identificar links como taxas alheias ao catálogo e criar/mapear sete produtos físicos com preços e links corretos
- [ ] Validar emissão real IronPay com identidade legítima de teste — HTTP 429 cessou e conexão aprovada; não gerar cobranças com CPF inventado nem ativar sem emissão conferida
- [x] Mostrar Speed Pag e IronPay em Gateways com estados ativado/desativado; reutilizar leituras recentes, preservar ativação e conferir navegação autenticada sem erros
- [x] Auditar navegação, mídia, acessibilidade e desempenho em celular; sete compras até checkout, endereço e telas 320/390/809/1280 conferidos; marca comprimida e quantidade sem corte
- [x] Conferir preços, onze variantes, quantidades e três fretes; 35 testes passaram; emissão real testada sem retorno de QR — pendência registrada abaixo
- [ ] Comparar checkout da referência — vitrine recuperada, mas fluxo interativo de checkout não pôde ser acessado; comparação exata depende desse acesso
- [x] Adicionar IronPay (não existia), seletor Speed Pag/IronPay, ativação exclusiva, confirmação pela plataforma original e campos de ofertas; nove testes passaram e painel autenticado conferido
- [ ] Validar emissão real IronPay — token e sete mapeamentos cadastrados e reconferidos; falta identidade legítima de teste; Speed Pag continua ativa

- [x] Conferir vendidos e avaliações dos sete produtos com a referência e corrigir divergências comprovadas; métricas verificadas por produto
- [x] Testar galerias (58 fotos), onze variantes, expansão/recolhimento, compartilhamento, navegação, carrinho e checkout com endereço; corrigir controles sem ação e seleção do carrinho
- [ ] Disponibilizar atendimento/chat — nenhum contato real fornecido; botões informam indisponibilidade sem inventar canal

- [x] Copiar os sete produtos da referência loja.achadinap.shop, com fotos, preços, opções e 34 avaliações identificadas pela origem; validar produto, carrinho misto e checkout em celular e computador
- [x] Confirmar retorno de código no catálogo novo — leitura de 26/10 encontrou dois pedidos Speed Pag recentes com criação ready e código Pix salvo; confirmação bancária e emissão manual nesta revisão não foram exercitadas.
- [ ] Confirmar disponibilidade comercial das sete ofertas — referência informa estoque zero; depende de confirmação do fornecedor

- [x] Investigar diferença entre 140 cliques de 18/10 e visitas: link publicado abriu sem erros; 13 novos visitantes, 16 visitantes com eventos, nenhuma medição anterior da verificação; link nativo, medição da verificação e recorrência diária validados
- [ ] Quantificar onde se perderam os cliques de 18/10 — depende de registros do TikTok/Lines; a verificação não registrava entradas naquela data

- [x] Auditar abertura, rolagem, fotos, vídeos, carrinho e checkout; corrigir falhas reproduzidas
- [x] Verificar novamente os caminhos de compra após as correções

- [x] Validar correção de abertura no site publicado — manienxoval.lovable.app responde 200
- [x] Validar /verificar no endereço publicado — abre a loja em nova aba com rastreio

- [x] Igualar sequência do clique e abertura da loja à referência, sem nome da loja na confirmação

- [x] Redesenhar todo o painel administrativo com identidade clara, acolhedora e profissional
- [x] Padronizar Visão geral, Checkout e Pix, Speed Pag, E-mails e rastreio
- [x] Preservar métricas, atualizações em tempo real e todas as ações existentes
- [x] Validar em computador e celular
- [x] Painel "De onde vêm seus visitantes": fonte, país/estado, dispositivo e detecção de bots

- [x] Adaptar oferta e checkout ao Cooktop Itatiaia Essencial 5 Bocas Preto Bivolt: seis fotos, descrição, especificações e vídeo do fabricante; retirar extras e avaliações das toalhas; validar compra até checkout
- [x] Definir preço final do cooktop — R$84,90 definido pelo usuário
- [x] Substituir galeria e vídeo pelas mídias enviadas; adaptar tipo de gás e medidas da bancada; testar fotos, reprodução e compra até checkout
- [x] Reproduzir os seis comentários reais da captura Shopee, com notas e datas, identificando a origem
- [x] Adicionar 17 fotos identificadas às seis avaliações da captura
- [x] Adicionar os dois comentários da nova captura e corrigir a associação das fotos; indicar 23 mil avaliações como total da loja de origem
- [x] Adicionar vídeos às avaliações — sete vídeos com capas vinculadas às avaliações
- [x] Trocar nome da loja para Loja Itatiaia com a logo do fabricante; "Avaliações do produto. Loja Itatiaia" junto ao 5.0 e "23 mil avaliações na loja" junto às estrelas
- [x] Nova leva de mudanças e vídeos para "Conteúdo de criadores" — quatro vídeos do cooktop incorporados

- [x] Corrigir recusa da Kirvus (endereço de aviso inválido) e permitir nova tentativa após recusa — QR Code testado

- [x] Deixar a verificação como página inicial e mover a loja para /loja, com /verificar redirecionando para a inicial

- [x] Conectar a Vantra de verdade: fila de envios estava travada e nenhum pedido tinha chegado
