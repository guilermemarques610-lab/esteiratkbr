# Copiar importação por extensão e ar-condicionado

## O que será adicionado

- Nova área **Admin → Importar do TikTok**, com download da extensão, colar JSON e lista dos produtos importados.
- Extensão Chrome do Lojateste012, incluindo captura de fotos, preços, variações, descrição e avaliações.
- Ar-condicionado LG como produto novo na vitrine, sem remover nem alterar os produtos atuais:
  - 9000 BTUs: **R$ 129,90**, preço original **R$ 3.753,20**.
  - 12000 BTUs: **R$ 149,90**, preço original **R$ 4.331,00**.
  - Fotos públicas do mesmo produto, descrição, ficha técnica, diferenciais, garantia e avaliações já presentes no projeto de origem.
- Página do produto com seleção de modelo e preço correspondente no carrinho e no checkout.

## Como será feito

1. Copiar os arquivos da extensão e a tela administrativa, adaptando-os ao painel atual sem mudar seu visual.
2. Criar o catálogo importado no banco com leitura pública somente dos produtos e escrita restrita a administradores; a extensão usará uma chave secreta exclusiva.
3. Reunir vitrine, página do produto e carrinho em uma conversão única dos registros importados, evitando herdar descrição, avaliações ou especificações de outro produto.
4. Fazer o servidor consultar o preço do produto e da variação antes do Pix. O navegador nunca definirá o valor cobrado; produtos apagados ou alterados não usarão preço antigo salvo no carrinho.
5. Baixar as fotos públicas do produto, enviá-las para os assets deste projeto e cadastrar o ar-condicionado na mesma migração do catálogo.

## Verificação

- Testes de importação, variações e valores exatos de 9000/12000 BTUs.
- Teste do painel com administrador e da vitrine com o ar-condicionado.
- Teste isolado do checkout até a validação do Pix, interceptando chamadas para não gerar cobrança, pedido ou conversão real.
- Conferir compilação e logs antes de finalizar.

Não serão alterados preços, fretes, gateways, rastreio, textos ou layout das páginas atuais, exceto os ajustes necessários para exibir e comprar os produtos importados.
