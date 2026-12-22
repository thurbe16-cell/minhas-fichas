"""Abre o app em um Chrome sem tela e confere o que não pode quebrar. Uso na skill verify."""
import argparse, functools, http.server, json, pathlib, shutil, subprocess, sys, threading
from playwright.sync_api import sync_playwright
import versao

R = versao.R
IPHONE = ('Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 '
          '(KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1')
falhas, erros, fora = [], [], []

def ok(nome, certo, extra=''):
    print('ok    ' if certo else 'FALHOU', nome, '' if certo else extra)
    if not certo:
        falhas.append(nome)

class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def servidor():
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quieto, directory=str(R)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://localhost:{s.server_port}/'

def dados(cond=None):
    """Pessoa, plano e ficha inventados, no formato salvo pela versão 7.2: o app precisa continuar lendo."""
    cat = {str(x['i']): x['n'] for x in json.loads((R / 'exercicios.json').read_text())}
    S = {
        'per': {'id': 'per', 'k': 'u', 'rev': 1, 'nome': 'Teste', 'nasc': '1996-01-01', 'sx': 'm', 'alt': 178,
                'obj': 'ganhar', 'niv': 'm', 'dias': '4', 'local': 'gym', 'atv': '1.375', 'em': 1,
                **({'cond': [cond]} if cond else {})},
        'cfg': {'id': 'cfg', 'k': 'c', 'rev': 1, 'dieta': 'd1',
                'meta': {'kcal': 2150, 'p': 140, 'c': 250, 'g': 65, 'agua': 2500}},
        'd1': {'id': 'd1', 'k': 'd', 'rev': 1, 'ord': 0, 'nome': 'Plano', 'ref': [
            {'id': 'c', 'h': '07:30', 'n': 'Café da manhã', 'it': [
                {'i': '488', 'n': 'Ovo cozido', 'g': 100}, {'i': '53', 'n': 'Pão francês', 'g': 50}]},
            {'id': 'a', 'h': '12:30', 'n': 'Almoço', 'it': [{'i': '3', 'n': 'Arroz branco cozido', 'g': 150}]}]},
        'f1': {'id': 'f1', 'k': 'f', 'rev': 1, 'ord': 0, 'nome': 'Ficha', 'ex': [
            {'i': '94', 'n': cat['94'], 's': 2, 'r': '8 a 10', 'd': 60, 'kg': ''}]},
    }
    return {'S': S, 'pend': {}}

def abre(ctx, url, d=None):
    g = ctx.new_page()
    g.set_default_timeout(8000)
    g.on('pageerror', lambda e: erros.append(str(e)))
    g.on('request', lambda r: None if r.url.startswith((url, 'data:', 'blob:')) else fora.append(r.url))
    g.clock.install(time='2026-12-22T08:40:00-03:00')
    if d:
        g.add_init_script('if(!localStorage.fichas1)localStorage.fichas1=' + json.dumps(json.dumps(d)))
    g.goto(url)
    return g

salvo = lambda g: g.evaluate('JSON.parse(localStorage.fichas1).S')

def testa(novo_ctx, url):
    ok('sw.js em dia', versao.em_dia(), 'rode python3 scripts/versao.py')
    rastreados = subprocess.run(['git', 'ls-files'], cwd=R, capture_output=True, text=True).stdout.splitlines()
    ok('nenhum arquivo privado no repositório',
       not [a for a in rastreados if a.endswith(('.jks', '.apk')) or 'PRIVADO' in a or 'chave-senha' in a])

    g = abre(novo_ctx(user_agent=IPHONE), url)
    g.wait_for_selector('.inst')
    ok('iPhone vê a instalação antes do cadastro', True)

    c = novo_ctx()
    g = abre(c, url, dados())
    g.click('nav [data-v=dieta]')
    g.click('[data-a=cpIt] >> nth=0')
    j = next(x for x in salvo(g).values() if x['k'] == 'j')
    ok('marca só um alimento do plano', [i.get('c', 0) for i in j['ref']['c']['it']] == [1, 0] and not j['ref']['c']['ok'], j)
    g.click('#cnt')
    g.wait_for_selector('.resumo')
    g.wait_for_timeout(1200)
    ok('diário soma só o que foi comido', g.inner_text('.resumo .num').startswith('146'), g.inner_text('.resumo .num'))
    g.click('nav [data-v=dieta]')
    g.click('[data-a=cpIt] >> nth=0')
    j = next(x for x in salvo(g).values() if x['k'] == 'j')
    ok('tocar de novo desmarca', not any(i.get('c') for i in j['ref']['c']['it']), j)
    g.fill('#dq', '2 ovos, 100 g de arroz e xispa')
    ok('avisa o que não reconheceu', 'Não achei' in g.inner_text('#pnl'), g.inner_text('#pnl'))
    g.keyboard.press('Enter')
    j = next(x for x in salvo(g).values() if x['k'] == 'j')
    ok('digitação registra só os reconhecidos', len(j['ex']) == 2, j['ex'])

    g.click('nav [data-v=fichas]')
    g.click('.fixo [data-a=vai]')
    for _ in range(60):
        if g.locator('[data-a=conclui]').count():
            break
        for a in ('pula', 'tOk', 'tPeso', 'tVai', 'tFim'):
            if g.locator(f'main [data-a={a}]').count():
                g.click(f'main [data-a={a}]')
                break
        g.wait_for_timeout(150)
    g.click('[data-a=conclui]')
    ok('treino completo fica salvo', any(x['k'] == 's' for x in salvo(g).values()))

    g.evaluate('navigator.serviceWorker.ready.then(()=>1)')
    antes = salvo(g)
    c.set_offline(True)
    g.reload()
    g.wait_for_selector('nav')
    ok('abre sem internet com os dados', salvo(g).keys() == antes.keys())

    g = abre(novo_ctx(), url, dados('trans'))
    telas = {}
    g.click('nav [data-v=dieta]')
    g.click('[data-a=cpIt] >> nth=0')
    g.wait_for_timeout(500)
    telas['copo'] = g.inner_text('body')
    for sel in ('#cnt', '[data-a=ir][data-v=plano]', '[data-a=ir][data-v=alimentos]', 'nav [data-v=hist]',
                '[data-a=ir][data-v=evod]', 'nav [data-v=fichas]', '[data-a=ini][data-v=sem]'):
        g.click(sel)
        g.wait_for_timeout(400)
        telas[sel] = g.inner_text('body')
    # 146 é o valor do ovo marcado: pega também um número que sobre sem a palavra kcal
    com = [k for k, t in telas.items() if 'kcal' in t.lower() or 'caloria' in t.lower() or '146' in t]
    ok('transtorno alimentar: nenhuma tela mostra calorias', not com, com)

    ok('nenhum erro na página', not erros, erros)
    ok('nada carregado de fora', not fora, sorted(set(fora)))

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--foto', action='store_true')
    p.add_argument('--tamanho', default='390x844')
    p.add_argument('toques', nargs='*')
    o = p.parse_args()
    w, h = map(int, o.tamanho.split('x'))
    url = servidor()
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=shutil.which('google-chrome'),
                               args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = functools.partial(b.new_context, viewport={'width': w, 'height': h}, has_touch=True,
                                timezone_id='America/Sao_Paulo', locale='pt-BR')
        if o.foto:
            g = abre(ctx(), url, dados())
            g.wait_for_selector('nav')
            for t in o.toques:
                g.click(t)
                g.wait_for_timeout(500)
            g.wait_for_timeout(2500)
            g.screenshot(path='/tmp/tela.png')
            print('/tmp/tela.png')
        else:
            testa(ctx, url)
        b.close()
    if falhas or erros:
        sys.exit(f'{len(falhas)} falha(s) {erros}')

if __name__ == '__main__':
    main()
