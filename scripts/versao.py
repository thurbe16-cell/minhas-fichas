"""Atualiza em sw.js a lista de arquivos guardados no aparelho e a versão, tirada do conteúdo deles.
Com --confere, só diz se está em dia."""
import hashlib, json, pathlib, re, sys

R = pathlib.Path(__file__).resolve().parent.parent
TIPOS = {'.js', '.json', '.png', '.webp', '.woff2', '.webmanifest'}

def novo():
    arq = sorted(p.relative_to(R).as_posix() for p in [*R.glob('*'), *R.glob('img/*')]
                 if p.suffix in TIPOS and p.name != 'sw.js')
    h = hashlib.sha256()
    for a in ['index.html', *arq]:
        h.update(a.encode() + b'\0' + (R / a).read_bytes())
    s = (R / 'sw.js').read_text()
    linha = f"const V='fichas-{h.hexdigest()[:12]}',L={json.dumps(['./', *arq])};"
    s, n = re.subn(r"^const V='fichas-[^']*',L=\[.*\];$", lambda m: linha, s, flags=re.M)
    assert n == 1, 'não achei a linha da versão em sw.js'
    return s

def em_dia():
    return novo() == (R / 'sw.js').read_text()

if __name__ == '__main__':
    if '--confere' in sys.argv:
        sys.exit(0 if em_dia() else 'sw.js está atrasado: rode python3 scripts/versao.py')
    (R / 'sw.js').write_text(novo())
    print('sw.js em dia')
