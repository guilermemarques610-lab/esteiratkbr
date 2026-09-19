# Roadmap

- [x] Replica do layout da página de produto de referência (sem logos TikTok, sem produto real)
- [x] Carrinho funcional (adicionar, remover, quantidades)
- [x] Checkout com todas as telas/opções do fluxo (endereço, frete, pagamento, resumo)
- [x] Dados dos produtos em arquivo editável central (src/data/products.ts)
- [x] Metadados de SEO nas rotas
- [x] Rota pega-tudo: qualquer endereço (encurtador, cloaker, redirect) abre a loja sem 404
- [x] Parâmetros de campanha (ttclid, utm_*) preservados do primeiro clique ao pedido
- [x] Pixel do TikTok configurável no painel (/admin/pagamentos) com todos os eventos do funil
- [x] Pedido Pix registrado por função segura (visitante anônimo)
- [x] Painel admin em modo noturno com textura (abas Visão geral, Checkout e Pix, API de pagamentos, E-mails e rastreio)
- [x] Pixel: escolher entre enviar eventos completos ou somente compras pagas
- [x] Aba exclusiva da Speed Pag em /admin/api: chaves, teste de conexão (GET /company), ligar/desligar Pix real
- [x] Speed Pag integrada: Pix real no checkout (QR Code + copia e cola), confirmação automática por postback e consulta
- [x] Kit de recuperação autônomo: loja + fotos reais em public/media + banco + credenciais + instruções para recriar em outro Lovable
- [x] Adaptar toda a oferta para o Jogo de Toalhas Lumina, preservando layout e fluxos
- [x] Validar 16 cores, galeria, carrinho, checkout, avaliações e cronômetro
- [x] Nova URL da loja "Mania De Enxoval": mania-do-enxoval.lovable.app (webhook da Speed Pag, endereço oficial do site e salto de domínio atualizados)
- [x] Diagnosticar abandono, corrigir medição de cliques/rolagem, seleção do carrinho e recuperação de falha do Pix
