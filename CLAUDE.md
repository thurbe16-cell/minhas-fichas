# Minhas fichas

App de treino e dieta usado no iPhone, pela Tela de Início. O dono não programa: responda em português do Brasil, sem jargão, com o resultado primeiro, e diga o que não foi testado em um iPhone de verdade.

## Publicar

O GitHub Pages serve a raiz da branch `main`, então um push nela já muda o site que ele usa.

- Edite o `index.html` direto. Não há etapa de montagem.
- Depois de mudar qualquer arquivo do app, rode `python3 scripts/versao.py`. Sem isso o iPhone pode continuar com a versão antiga guardada para uso sem internet.
- Antes do push, rode `python3 scripts/testa.py`. A skill `verify` explica como preparar e como olhar a tela que mudou.

## O que o código não mostra

- Os treinos e refeições dele existem só no aparelho, no localStorage `fichas1`. Não há cópia em servidor: uma mudança de formato precisa continuar lendo o que já está salvo.
- Quem marca transtorno alimentar no cadastro (`semI()`) não vê calorias nem meta em nenhuma tela, porque esses números podem fazer mal a essa pessoa. Vale também para telas novas.
- O app funciona sem internet, então tudo o que ele carrega fica neste repositório, inclusive a letra.
- No iPhone, o Safari e a Tela de Início guardam dados separados. Por isso a tela de instalação vem antes do cadastro.
- O repositório é público. A chave de assinatura do Android e o zip do projeto dela ficam fora daqui, porque quem tiver a chave consegue assinar um app falso como se fosse este.
- Os créditos do README e do app (MoveKit, TACO, Saira) são exigidos pelas licenças.

## Desenho aprovado por ele

Treino em petróleo com âmbar; dieta em verde, com a tela enchendo como um copo, de baixo para cima. A água é lisa e gráfica: ele recusou versões realistas ou com textura. As rodas de números giram no ritmo das do iPhone.

## Ritmo de trabalho

Teste o que mudou uma vez e rode o teste completo uma vez no fim. Faça o que foi pedido; se notar outra coisa que valha a pena, conte no final em vez de fazer. Para mudanças no formato dos dados salvos, confira quanto for preciso.
