---
name: verify
description: Confere uma mudança no app Minhas fichas abrindo-o em um Chrome sem tela, com dados inventados. Use depois de mudar o index.html ou outro arquivo do app e antes de publicar.
---

# Conferir uma mudança

Preparar, se faltar:

```bash
pip install --break-system-packages playwright
command -v google-chrome || python3 -m playwright install --with-deps chromium
```

Teste completo, na raiz do repositório. Ele sobe o próprio servidor, usa dados inventados e sai com erro se algo falhar:

```bash
python3 scripts/testa.py
```

Ver uma tela como ela aparece no iPhone, já com o plano de dieta e uma ficha. As ações são toques, na ordem, por seletor CSS; a imagem sai em `/tmp/tela.png`:

```bash
python3 scripts/testa.py --foto 'nav [data-v=dieta]' '[data-a=cpIt]'
python3 scripts/testa.py --foto --tamanho 320x568 'nav [data-v=hist]'
```

Com `--entrada`, a foto começa na tela de entrada. O teste usa um servidor de mentira; mudança em `servidor/` precisa ser conferida no Supabase de verdade, com contas de teste apagadas no fim.

Passe pela parte que mudou, tente também um uso que deveria ser recusado ou desfeito, e olhe a imagem. Mudança de visual pede as larguras 320 e 390. Quando a mudança criar um comportamento novo, acrescente uma checagem em `scripts/testa.py`.

O Chrome não reproduz o Safari do iPhone. Teclado, inclinação da água, vibração e a sensação da roda só ele consegue confirmar no aparelho: diga isso no resultado.
