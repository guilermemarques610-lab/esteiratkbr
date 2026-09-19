# Corrigir o funil e medir o abandono real

## Diagnóstico confirmado
- Hoje entraram 269 visitantes: 258 ficaram na oferta, 11 avançaram, 10 chegaram ao checkout e 3 geraram Pix.
- A rolagem funciona no celular: a página rolou de 0 para 1.100 px, sem deslocamento lateral, travamento ou erro.
- Carrinho, escolha de cor e “Comprar agora” funcionaram no endereço publicado; o Clarity também respondeu normalmente.
- O maior abandono vem dos anúncios `11233046` e `11233042`: 108 visitantes, nenhum avanço, com permanência média de 4 a 7 segundos. Isso aponta principalmente para tráfego/criativo sem intenção ou promessa diferente da página, não para botão quebrado.
- O painel está subestimando rolagem e ações: 207 visitas curtas foram classificadas como saída rápida e nenhum evento de clique foi persistido hoje, embora os testes tenham clicado e avançado.

## Correções
- Tornar o registro de rolagem e tempo mais frequente, inclusive antes de 20 segundos e ao sair do aplicativo do TikTok.
- Registrar imediatamente os cliques em cor, adicionar ao carrinho, comprar agora e finalizar compra, sem perder o evento durante a troca de página.
- Corrigir o funil do painel para contar “adicionou ao carrinho” pelo clique real, mesmo quando a pessoa não abre a página do carrinho.
- Não classificar como rejeição quem clicou para comprar ou avançou rapidamente ao checkout.
- Corrigir o carrinho para que produtos desmarcados não sejam cobrados no checkout.
- Se a criação do Pix falhar, manter o cliente no checkout com uma mensagem clara e botão para tentar novamente; só mostrar a tela do Pix quando houver código válido.
- Impedir que “Comprar agora” fique permanentemente travado se uma navegação falhar.
- Remover a contagem duplicada do clique em “Comprar agora”.

## Validação
- Testar no celular e simulando o navegador interno do TikTok: rolagem, 16 cores, carrinho, compra direta, checkout e Pix.
- Confirmar no banco que cada clique e cada etapa aparecem uma vez no painel.
- Testar falha simulada da cobrança para garantir que o cliente consegue tentar novamente.
- Conferir que o projeto continua sem erros e que o Clarity segue gravando.

## Resultado esperado
O painel passará a distinguir abandono real de falha de medição. A loja continuará com o mesmo visual, mas sem os pontos que podem travar ou cobrar itens desmarcados.
