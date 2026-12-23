# Fibra

App de treino e dieta para todo mundo, usado no iPhone, pela Tela de Início. O dono não programa: responda em português do Brasil, sem jargão, com o resultado primeiro, e diga o que não foi testado em um iPhone de verdade.

## Publicar

O GitHub Pages serve a raiz da branch `main`, então um push nela já muda o site que ele usa.

- Edite o `index.html` direto. Não há etapa de montagem.
- Depois de mudar qualquer arquivo do app, rode `python3 scripts/versao.py`. Sem isso o iPhone pode continuar com a versão antiga guardada para uso sem internet.
- Antes do push, rode `python3 scripts/testa.py`. A skill `verify` explica como preparar e como olhar a tela que mudou.

## O que o código não mostra

- O app se chamava "Minhas fichas". O repositório, o link, o projeto Supabase, as chaves do localStorage e o `app` da cópia de dados mantêm o nome antigo, para não perder dados nem quebrar o ícone de quem já instalou.
- Os dados ficam no aparelho (localStorage `fichas1`) e na conta da pessoa, no projeto Supabase "Minhas fichas" (`wrxybqpvbjmfgvzxcpfl`). O aparelho manda e o servidor é a cópia, para funcionar sem internet. Uma mudança de formato precisa continuar lendo o que já está salvo nos dois lados.
- O projeto Supabase "Consultório", na mesma conta, é de outro assunto: não use nem altere.
- Só entra quem ele libera, com código de uso único gerado em Perfil, "Quem pode entrar". O código também serve para quem esqueceu a senha, porque o e-mail grátis do Supabase só chega a membros da equipe. Se ele mesmo perder a senha, gere um código novo para a linha `dono` de `interno.liberados`.
- `servidor/` guarda a cópia do que está no Supabase. Mudou lá, atualize aqui. São dados de saúde: confira com duas contas que uma não lê a outra.
- Quem marca transtorno alimentar no cadastro (`semI()`) não vê calorias nem meta em nenhuma tela, porque esses números podem fazer mal a essa pessoa. Vale também para telas novas.
- O app começa pelo cadastro, que monta ficha e dieta sozinho (`montaTudo`). Não monta ficha para gravidez ou problema no coração, nem dieta quando `bloq()` ou `semProt()`: nesses casos pede um profissional. Alimento novo nos modelos precisa entrar em `NAO` se tiver algo que a pessoa possa não comer.
- A meta usa só a conta básica do cadastro (`calcula`). Ele recusou corrigi-la pelo que a pessoa anota, porque quem esquece de anotar receberia uma meta errada.
- O que evolui é a dieta (`dietaNova`: peso mudou 3 kg ou chegou ao desejado) e a ficha (`faseNova`: 8 semanas e 60% dos treinos). Sempre com prévia, o sim da pessoa e desfazer. A dieta colada do nutricionista e a meta digitada à mão não mudam; `bloq()` e `pedeLib()` não recebem sugestão.
- No "Meu dia", tirar ou trocar o treino vale só para aquele dia (`st` no registro do dia). A ficha continua sendo a próxima e o lembrete do treino não toca.
- As trocas por equivalente (`equiv`) só saem dos grupos em `GRT`, conforme a refeição: ele viu leite virar molho de tomate quando a conta olhava só os nutrientes. Alimento novo ali também precisa entrar em `NAO`.
- Ele não quer acompanhamento de ciclo menstrual no app.
- O app funciona sem internet, então tudo o que ele carrega fica neste repositório, inclusive a letra. Só três coisas conversam com fora: a conta, os lembretes e a busca do produto pelo código de barras no Open Food Facts. O leitor de código (pasta `leitor/`, zxing-wasm, MIT) só é baixado quando a pessoa o abre.
- Lembretes: o banco roda `interno.avisa()` a cada minuto e chama a função `avisos`, que envia. As chaves nasceram no servidor e ficam em `interno.chaves`; trocar a `push_privada` desliga os lembretes de todo mundo.
- Cópia de segurança: o banco roda `interno.copia_dia()` às 3h37 de Brasília e guarda 7 dias em `interno.copias`. `select interno.restaura('email', 'AAAA-MM-DD')` traz de volta os dados daquele dia. Ela fica no mesmo projeto, então não protege se o projeto inteiro for perdido.
- O texto de Privacidade (`privH`) descreve o que o app guarda e manda para fora. Mudou isso, mude o texto.
- No iPhone, o Safari e a Tela de Início guardam dados separados. Por isso a tela de instalação vem antes do cadastro.
- O repositório é público. A chave de assinatura do Android e o zip do projeto dela ficam fora daqui, porque quem tiver a chave consegue assinar um app falso como se fosse este.
- Os créditos do README e do app (MoveKit, TACO, Open Food Facts, Saira, MuscleMap) são exigidos pelas licenças.

## Desenho aprovado por ele

O app nasceu pensado para mulheres e em dezembro de 2026 passou a ser para todos. Ele gostou do toque feminino e quer manter: água, curvas suaves, as cores à escolha e o tom acolhedor. O que depende de sexo ou de objetivo vem do cadastro de cada pessoa.

A anilha âmbar enchendo de água é a marca: ícone e tela de entrada. Ele recusou a primeira entrada, de título, frase e dois campos, por parecer genérica.

Petróleo com âmbar é o padrão do treino; em Perfil, "Cor do app", cada pessoa pode trocar por Amora, Barro ou Lavanda. A dieta acompanha: verde no Petróleo, suco de amora, de caju e de uva nas outras. Cor nova usa as variáveis `--t…` no treino e `--v…` na dieta, senão não acompanha a escolha.

No padrão, treino em petróleo com âmbar e dieta em verde, com a tela enchendo como um copo, de baixo para cima. A água é lisa e gráfica: ele recusou versões realistas ou com textura. As rodas de números giram no ritmo das do iPhone.

O copo leva no topo a mesma barra das outras telas da Dieta (Copo, Diário, Plano, Alimentos). Antes só havia um "Ver o dia", e ele achou os dados escondidos.

Na Evolução, Treino e Alimentação têm o mesmo desenho. Na Alimentação, copo cheio é a meta, e a média não conta o dia de hoje, que ainda não acabou.

Na Evolução, a semana são sete copos com a mesma água, e a cor de destaque marca só o que a pessoa ganhou: ele estranhou o dia de hoje em amarelo. As medidas ficam ali; quem marca transtorno alimentar as vê só no Perfil, sem comparação em destaque.

Os músculos da Evolução usam o mapa liso do MuscleMap (`corpos.json`), de homem ou de mulher conforme o cadastro. As animações do openGym, que ele também mostrou, são da Gym visual e não podem ser usadas aqui.

No fim do treino, a montanha é a semana: a bandeira sobe a cada treino e o topo são os dias que a pessoa marcou no cadastro. Ele não quis mais um copo ali, porque já há dois no app.

## Ritmo de trabalho

Teste o que mudou uma vez e rode o teste completo uma vez no fim. Faça o que foi pedido; se notar outra coisa que valha a pena, conte no final em vez de fazer. Para mudanças no formato dos dados salvos, confira quanto for preciso.
