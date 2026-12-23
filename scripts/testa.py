"""Abre o app em um Chrome sem tela e confere o que não pode quebrar. Uso na skill verify."""
import argparse, datetime, functools, http.server, json, pathlib, shutil, subprocess, sys, threading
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

NUVEM = 'https://wrxybqpvbjmfgvzxcpfl.supabase.co'

class Nuvem:
    dono = True
    """Servidor de mentira com o mesmo comportamento do de verdade: uma conta, senha e itens por versão."""
    def __init__(self):
        self.excluida, self.avisos, self.itens, self.n, self.ligada, self.ativo, self.senha, self.codigo = False, None, {}, 0, True, True, 'senha-de-teste', 'ABCDE23456'

    def sessao(self):
        return {'access_token': 'a', 'refresh_token': 'r', 'expires_in': 3600, 'user': {'id': 'u1', 'email': 'teste@example.com'}}

    def __call__(self, rota):
        q = rota.request
        if not self.ligada:
            return rota.abort()
        cors = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
        def diz(o, st=200):
            rota.fulfill(status=st, headers=cors, content_type='application/json', body=json.dumps(o))
        if q.method == 'OPTIONS':
            return diz({})
        c, b = q.url[len(NUVEM):], json.loads(q.post_data or 'null')
        if c.startswith('/auth/v1/token'):
            certo = 'refresh_token' in b or b['password'] == self.senha
            return diz(self.sessao()) if certo else diz({'error_code': 'invalid_credentials'}, 400)
        if c == '/functions/v1/entrada':
            if b['codigo'].replace('-', '').upper() != self.codigo:
                return diz({'erro': 'codigo'}, 400)
            self.senha, self.codigo = b['senha'], None
            return diz({'ok': True})
        if c.startswith('/auth/v1/logout'):
            return diz({})
        if c.endswith('/rpc/eu'):
            return diz([{'dono': self.dono, 'ativo': self.ativo}])
        if c.endswith('/rpc/convites'):
            return diz([{'email': 'teste@example.com', 'dono': True, 'ativo': True, 'entrou': True}])
        if c.endswith('/rpc/exclui_conta'):
            self.excluida = True
            return diz(None)
        if c.endswith('/rpc/chave_push'):
            return diz('BJIlbzJHGz4GOaa6JnX3aB0tHo2chKR9hSSUikGM7hsrOmg-bJIlbzJHGz4GOaa6JnX3aB0tHo2chKR9hSSUikG')
        if c.endswith('/rpc/liga_aparelho') or c.endswith('/rpc/testa_aviso') or '/aparelhos' in c:
            return diz(None)
        if c.startswith('/rest/v1/avisos'):
            self.avisos = b
            return diz(None, 201)
        if c.endswith('/rpc/convida'):
            return diz('ZZZZZ22222')
        if c.startswith('/rest/v1/itens') and q.method == 'GET':
            return diz(sorted(self.itens.values(), key=lambda x: x['mudou']) if 'offset=0' in c else [])
        if c.startswith('/rest/v1/itens'):
            for x in b:
                if x['id'] not in self.itens or x['rev'] >= self.itens[x['id']]['rev']:
                    self.n += 1
                    self.itens[x['id']] = {**x, 'mudou': f'2026-12-22T12:00:00.{self.n:06d}+00:00'}
            return diz(None, 201)
        diz({}, 404)

def abre(ctx, url, d=None, nuvem=None, conta=True):
    g = ctx.new_page()
    g.route(NUVEM + '/**', nuvem or Nuvem())
    g.set_default_timeout(8000)
    g.on('pageerror', lambda e: erros.append(str(e)))
    g.on('request', lambda r: None if r.url.startswith((url, NUVEM, 'https://world.openfoodfacts.org/', 'data:', 'blob:')) else fora.append(r.url))
    g.clock.install(time='2026-12-22T08:40:00-03:00')
    if d:
        g.add_init_script('if(!localStorage.fichas1)localStorage.fichas1=' + json.dumps(json.dumps(d)))
    if conta:
        s = {'a': 'a', 'r': 'r', 'e': 4e12, 'u': 'u1', 'm': 'teste@example.com'}
        g.add_init_script('if(!localStorage.jaAbriu){localStorage.jaAbriu=1;localStorage["fichas-dono"]="u1";localStorage["fichas-sessao"]=' + json.dumps(json.dumps(s)) + '}')
    g.goto(url)
    return g

salvo = lambda g: g.evaluate('JSON.parse(localStorage.fichas1).S')

def testa(novo_ctx, url):
    # muitas páginas abertas deixam o Chrome lento a ponto de um clique falhar
    def fecha():
        for c in novo_ctx.func.__self__.contexts:
            c.close()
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
    g.click('.cbar [data-v=diario]')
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
    ok('digitação registra só os reconhecidos', len(j['ex']) == 1 and j['ref']['c']['it'][0]['c'] == 1, j)
    ok('alimento do plano não conta duas vezes', all(x['i'] != '488' for x in j['ex']), j['ex'])
    g.click('[data-a=cpDesfaz]')
    j = next(x for x in salvo(g).values() if x['k'] == 'j')
    ok('desfazer volta o plano como estava', not j['ex'] and not any(i.get('c') for i in j['ref']['c']['it']), j)
    g.fill('#dq', '3 ovos, 2 ovos')
    g.keyboard.press('Enter')
    j = next(x for x in salvo(g).values() if x['k'] == 'j')
    ok('quantidade digitada vale no plano e a sobra vira extra', j['ref']['c']['it'][0]['g'] == 150 and [x['g'] for x in j['ex']] == [100], j)
    ids = {str(x['i']): x['n'] for x in json.loads((R / 'exercicios.json').read_text())}
    ex = [e for p in json.loads((R / 'prontas.json').read_text()) for d in p['dias'].values() for f in d for e in f['ex']]
    ok('fichas prontas só usam exercícios do catálogo', all(ids.get(e['i']) == e['n'] for e in ex))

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
    x = g.inner_text('.mnt')
    ok('fim do treino mostra a semana, sem metros', 'Faltam 3 treinos para o topo' in x and '1 de 4' in x and ' m\n' not in x, x)
    ok('treino completo fica salvo', any(x['k'] == 's' for x in salvo(g).values()))

    g.evaluate('navigator.serviceWorker.ready.then(()=>1)')
    antes = salvo(g)
    c.set_offline(True)
    g.reload()
    g.wait_for_selector('nav')
    ok('abre sem internet com os dados', salvo(g).keys() == antes.keys())

    fecha()
    testa_cadastro(novo_ctx, url)
    fecha()
    testa_pular(novo_ctx, url)
    testa_troca(novo_ctx, url)
    testa_equivalentes(novo_ctx, url)
    testa_media(novo_ctx, url)
    fecha()
    testa_extras(novo_ctx, url)
    fecha()
    testa_conta(novo_ctx, url)
    fecha()

    # dieta e ficha evoluem só com o sim da pessoa
    def evolui(cond=None, peso=66, alvo=None, dieta='Minha dieta', man=0, lim=None, semanas=9):
        d, S, dia = dados(cond), None, 864 * 10**5
        S, agora = d['S'], int(datetime.datetime.fromisoformat('2026-12-22T08:40:00-03:00').timestamp() * 1000)
        S['per'].update(sx='f', alt=165, nasc='1994-05-01', obj='perder', dias='3', alvo=alvo, lim=lim or [])
        S['cfg'].update(metaMan=man, meta={'kcal': 1880, 'p': 144, 'c': 194, 'g': 58, 'agua': 2500},
                        corpo={'sx': 'f', 'atv': '1.55', 'obj': 'perder', 'peso': '72', 'alt': '165', 'id': '32'})
        S['d1'].update(nome=dieta, ref=[{'id': 'a', 'h': '12:30', 'n': 'Almoço', 'it': [
            {'i': '3', 'n': 'Arroz branco cozido', 'g': 500}, {'i': '53', 'n': 'Pão francês', 'g': 150},
            {'i': '410', 'n': 'Peito de frango grelhado', 'g': 500}]}])
        S['j2026-12-20'] = {'id': 'j2026-12-20', 'k': 'j', 'rev': 1, 'd': '2026-12-20', 'ref': {}, 'ex': [], 'agua': 0, 'peso': peso}
        cat = {str(x['i']): x['n'] for x in json.loads((R / 'exercicios.json').read_text())}
        S['f1'].update(auto=1, ex=[{'i': i, 'n': cat[i], 's': 3, 'r': '10-12', 'd': 60, 'kg': ''} for i in ('184', '180', '190', '306', '114', '94')])
        for k in range(semanas * 2):
            f = agora - int(k * 3.5 * dia) - dia
            S[f's{k}'] = {'id': f's{k}', 'k': 's', 'rev': 1, 'fid': 'f1', 'nome': 'Ficha', 'ini': f - 1800000, 'fim': f,
                          'ex': [{'i': '184', 'n': 'x', 'meta': '10-12', 'sets': [{'kg': '40', 'r': '10', 'ok': 1}]}]}
        return d
    g = abre(novo_ctx(), url, evolui(lim=['ombro']))
    a = salvo(g)
    g.click('[data-a=evD]')
    ok('dieta explica a mudança de peso', '72 para 66 kg' in g.inner_text('dialog'), g.inner_text('dialog'))
    g.click('[data-a=evDS]')
    b = salvo(g)
    ok('dieta acompanha o peso', 1700 < b['cfg']['meta']['kcal'] < 1880 and b['d1']['ref'][0]['it'][0]['g'] < 500 and b['d1']['ref'][0]['it'][2]['g'] == 500, b['d1'])
    ok('não insiste depois de aceitar', g.locator('[data-a=evD]').count() == 0)
    g.click('[data-a=desfaz]')
    b = salvo(g)
    ok('desfazer devolve a dieta e a meta', b['d1']['ref'] == a['d1']['ref'] and b['cfg']['meta'] == a['cfg']['meta'], b['d1'])
    g.click('[data-a=evF]')
    g.click('[data-a=evFS]')
    b = salvo(g)['f1']['ex']
    i = [e['i'] for e in b]
    ok('ficha mantém os dois primeiros e troca até três', i[:2] == ['184', '180'] and 1 <= sum(x != y['i'] for x, y in zip(i, a['f1']['ex'])) <= 3 and len(set(i)) == 6 and b[0]['s'] == 4, b)
    ok('ficha não insiste depois de aceitar', g.locator('[data-a=evF]').count() == 0)
    g.click('[data-a=desfaz]')
    ok('desfazer devolve a ficha', salvo(g)['f1']['ex'] == a['f1']['ex'])
    g = abre(novo_ctx(), url, evolui(alvo=66))
    g.click('[data-a=evD]')
    g.click('[data-a=evDS]')
    b = salvo(g)
    ok('chegou ao peso desejado: passa a manter', b['per']['obj'] == 'manter' and b['cfg']['meta']['kcal'] > 1880, b['cfg'])
    for quem, d, bot in (('dieta do nutricionista', evolui(dieta='Dieta do nutricionista'), 'evD'), ('meta digitada', evolui(man=1), 'evD'),
                         ('peso quase igual', evolui(peso=70.5), 'evD'), ('transtorno', evolui('trans'), 'evD'), ('gravidez', evolui('gravida'), 'evD'),
                         ('problema nos rins', evolui('rim'), 'evD'), ('problema no coração', evolui('cora'), 'evF'), ('poucas semanas', evolui(semanas=5), 'evF')):
        g = abre(novo_ctx(), url, d)
        g.wait_for_selector('.dcab')
        ok(('dieta' if bot == 'evD' else 'ficha') + ' não muda com ' + quem, g.locator(f'[data-a={bot}]').count() == 0)
    fecha()

    # evolução: vazia, com treino feito, e medidas comparadas com a primeira
    g = abre(novo_ctx(), url, dados())
    g.click('nav [data-v=hist]')
    ok('evolução abre sem nenhum treino', 'Sua semana' in g.inner_text('#app') and 'Suas medidas' in g.inner_text('#app'), g.inner_text('#app'))
    d = dados()
    agora = 1797939600000  # o relógio parado de abre()
    for k, kg in ((20, 40), (0, 55)):
        d['S'][f's{k}'] = {'id': f's{k}', 'k': 's', 'rev': 1, 'fid': 'f1', 'nome': 'Ficha', 'ini': agora - k * 864 * 10**5 - 1860000, 'fim': agora - k * 864 * 10**5 - 60000,
                           'ex': [{'i': '94', 'n': 'x', 'meta': '8 a 10', 'sets': [{'kg': str(kg), 'r': '10', 'ok': 1}]}]}
    d['S']['j2026-01-05'] = {'id': 'j2026-01-05', 'k': 'j', 'rev': 1, 'd': '2026-01-05', 'ref': {}, 'ex': [], 'med': {'cintura': 80}}
    g = abre(novo_ctx(), url, d)
    g.click('nav [data-v=hist]')
    g.click('[data-a=pfEd]')
    g.fill('#pf-m_cintura', '77,5')
    g.click('[data-a=pfOk]')
    x = g.inner_text('#app')
    ok('evolução mostra semana, carga e medidas', all(p in x for p in ('em movimento', '40 para', '55 kg', '77,5', '−2,5', 'Bíceps')) and 'metros' not in x, x)
    g.wait_for_selector('.cor2 path', state='attached')
    ok('mapa do corpo segue o cadastro e pinta o que treinou', g.evaluate("""(() => { const o = JSON.parse(localStorage.fichas1), f = o.S.per?.sx === 'f'; return document.querySelector('.cor2 svg').getAttribute('viewBox') === (f ? '0 0 650 1450' : '0 95 727 1280') && document.querySelectorAll('.cor2 .n1 path').length > 0 })()"""))
    g.click('[data-a=todosH]')
    ok('lista completa de treinos abre', g.locator('dialog .lst .ex').count() == 2)
    g.click('dialog [data-a=fecha]')
    g.click('[data-a=serM]')
    ok('séries por músculo abrem', 'Peitoral' in g.inner_text('dialog'))
    fecha()

    g = abre(novo_ctx(), url, dados('trans'))
    telas = {}
    g.click('nav [data-v=dieta]')
    g.click('[data-a=cpIt] >> nth=0')
    g.wait_for_timeout(500)
    telas['copo'] = g.inner_text('body')
    for sel in ('.cbar [data-v=diario]', '[data-a=ir][data-v=plano]', '[data-a=ir][data-v=alimentos]', 'nav [data-v=hist]',
                '[data-a=ir][data-v=evod]', 'nav [data-v=fichas]', '[data-a=ini][data-v=sem]'):
        g.click(sel)
        g.wait_for_timeout(400)
        telas[sel] = g.inner_text('body')
    # 146 é o valor do ovo marcado: pega também um número que sobre sem a palavra kcal
    g.click('nav [data-v=dieta]')
    g.click('.cbar [data-v=diario]')
    g.click('[data-a=dAdd] >> nth=0')
    telas['busca'] = g.inner_text('dialog')
    g.click('[data-a=dPega] >> nth=0')
    telas['quantidade'] = g.inner_text('dialog')
    g.click('dialog [data-a=fecha]')
    g.click('[data-a=dAdd] >> nth=0')
    g.click('[data-a=dCria]')
    telas['criar'] = g.inner_text('dialog')
    com = [k for k, t in telas.items() if 'kcal' in t.lower() or 'caloria' in t.lower() or '146' in t]
    ok('transtorno alimentar: nenhuma tela mostra calorias', not com, com)

    ok('nenhum erro na página', not erros, erros)
    ok('nada carregado de fora', not fora, sorted(set(fora)))

def testa_cadastro(novo_ctx, url):
    def cadastra(marca):
        n = Nuvem()
        g = abre(novo_ctx(), url, {'S': {}, 'pend': {}}, n)
        g.wait_for_selector('.cdn')
        g.fill('#pf-nome', 'Ana')
        for _ in range(20):
            if g.locator('.cf2').count():
                break
            for m in marca:
                if g.locator(f'[data-a=cadM][data-v={m}]').count():
                    g.click(f'[data-a=cadM][data-v={m}]')
            g.click('[data-a=cadOk]')
            g.wait_for_timeout(100)
        g.click('[data-a=cadOk]')
        g.wait_for_selector('.pto')
        S = salvo(g)
        return g, [x for x in S.values() if x['k'] == 'f'], [x for x in S.values() if x['k'] == 'd']

    g, f, d = cadastra([])
    ok('cadastro termina com ficha e dieta montadas', len(f) >= 2 and len(d) == 1 and len(d[0]['ref']) >= 4, (len(f), len(d)))
    g.click('[data-a=cadFim]')
    ok('começa no Meu dia já com o plano', g.locator('.ev.r').count() >= 4 and g.locator('.fixo [data-a=vai]').count() == 1)
    g, f, d = cadastra(['lact', 'glut', 'cast'])
    tem = {i['i'] for r in d[0]['ref'] for i in r['it']}
    ok('dieta sai sem o que a pessoa não come', not tem & {'448', '449', 'r1', 'r3', 'r4', 'r18', '53', '63', 'r17', 'r10', '7', '588', '589', 'r6'}, tem)
    g, f, d = cadastra(['trans'])
    ok('transtorno alimentar: não monta dieta nem mostra calorias', not d and 'kcal' not in g.inner_text('body').lower())
    g, f, d = cadastra(['gravida'])
    ok('gravidez: espera a liberação do médico', not d and not f)

def testa_pular(novo_ctx, url):
    d = dados()
    e = d['S']['f1']['ex'][0]
    d['S']['f1']['ex'] = [dict(e), {**e, 'i': '114', 'n': 'Elevação lateral com halteres'}]
    g = abre(novo_ctx(), url, d)
    g.click('.fixo [data-a=vai]')
    g.click('.amos [data-a=tNao]')
    ok('pular leva ao próximo exercício', 'Elevação' in g.inner_text('.amos .big'), g.inner_text('.amos .big'))
    g.click('[data-a=tLista]')
    g.click('[data-a=tVaiEx][data-v="0"]')
    a = salvo(g)['ativo']['ex'][0]
    ok('dá para voltar ao exercício pulado', len(a['sets']) == 2 and 'pul' not in a, a)
    g.click('.amos [data-a=tNao]')
    g.click('.amos [data-a=tPeso]')
    g.click('main [data-a=tVai]')
    g.click('[data-a=tFim]')
    g.click('[data-a=tOk]')
    g.click('[data-a=pula]')
    g.click('[data-a=tLista]')
    g.click('dialog [data-a=tNao]')
    g.click('[data-a=conclui]')
    s = next(x for x in salvo(g).values() if x['k'] == 's')
    ok('o treino guarda o que não foi feito', len(s['ex']) == 1 and len(s['ex'][0]['sets']) == 1 and len(s['pul']) == 2 and 'fez 1 de 2' in s['pul'][1], s)
    g.click('[data-a=fimVe]')
    g.wait_for_selector('text=Não fez neste dia')

def testa_troca(novo_ctx, url):
    plano = '[data-ev=treino]'
    g = abre(novo_ctx(), url, dados())
    g.click(plano)
    g.click('[data-a=hTroca]')
    g.click('[data-a=aT][data-v="Natação"]')
    g.click('[data-a=aOk]')
    S = salvo(g)
    ok('trocar o treino deixa só a outra atividade', g.locator(plano).count() == 0 and [x['n'] for x in S.values() if x['k'] == 'v'] == ['Natação'] and all('no' not in x for x in S.values()), S)
    g.reload()
    g.wait_for_selector('.dcab')
    ok('a troca continua depois de reabrir', g.locator(plano).count() == 0)
    g.click('[data-a=hVolta]')
    ok('dá para pôr o treino de volta', g.locator(plano).count() == 1)
    g.click(plano)
    g.click('[data-a=hTira]')
    ok('dá para tirar o treino do dia', g.locator(plano).count() == 0)
    g.click('[data-a=desfaz]')
    ok('desfazer devolve o treino', g.locator(plano).count() == 1)
    g.click('[data-a=aNova]')
    g.click('[data-a=aOk]')
    ok('atividade a mais mantém o treino', g.locator(plano).count() == 1)
    g.click('[data-a=aNova]')
    g.click('[data-a=aNo][data-v="1"]')
    g.click('[data-a=aOk]')
    ok('a atividade nova também pode ficar no lugar do treino', g.locator(plano).count() == 0)
    g.click('[data-a=desfaz]')
    ok('desfazer a troca tira a atividade e devolve o treino', g.locator(plano).count() == 1 and sum(x['k'] == 'v' and x.get('n') is not None for x in salvo(g).values()) == 2, salvo(g))

def testa_equivalentes(novo_ctx, url):
    def trocas(ref, i, n, q, **per):
        d = dados()
        d['S']['per'].update(per)
        d['S']['d1']['ref'] = [{'id': 'z', 'h': '', 'n': ref, 'it': [{'i': i, 'n': n, 'g': q}]}]
        g = abre(novo_ctx(), url, d)
        g.click('nav [data-v=dieta]')
        g.click('.cbar [data-v=diario]')
        g.click('[data-a=ir][data-v=plano]')
        g.click('[data-a=dIt]')
        g.click('[data-a=dTroca]')
        return g, g.inner_text('dialog')
    g, t = trocas('Café da manhã', 'r1', 'Leite integral', 200)
    ok('leite troca por iogurte e queijo, não por molho', 'Iogurte' in t and 'Queijo' in t and 'omate' not in t and 'Arroz' not in t, t)
    g.click('[data-a=dEq][data-v="448"]')
    g.click('[data-a=dSalva]')
    ok('a troca fica no plano', salvo(g)['d1']['ref'][0]['it'][0]['i'] == '448', salvo(g)['d1'])
    g, t = trocas('Café da manhã', '53', 'Pão francês', 50)
    ok('pão no café troca por tapioca e não por arroz', 'tapioca' in t and 'Arroz' not in t, t)
    g, t = trocas('Almoço', '3', 'Arroz branco cozido', 125)
    ok('arroz no almoço troca por batata e não por pão', 'Batata cozida' in t and 'Pão' not in t, t)
    g, t = trocas('Almoço', '410', 'Peito de frango grelhado', 100, rest=['veg'])
    ok('vegetariano não recebe carne na troca', ('Ovo' in t or 'Soja' in t) and not any(x in t for x in ('Patinho', 'Tilápia', 'Lombo')), t)
    g, t = trocas('Café da manhã', 'r1', 'Leite integral', 200, alerg='leite de vaca')
    ok('alergia escrita tira o alimento das trocas', 'soja' in t and 'Iogurte' not in t and 'Queijo' not in t, t)
    g, t = trocas('Café da manhã', '53', 'Pão francês', 50, cond=['trans'])
    ok('transtorno alimentar: trocas sem calorias', 'tapioca' in t and 'kcal' not in t and 'calorias' not in t, t)

def testa_media(novo_ctx, url):
    def evo(cond=None):
        d = dados(cond)
        for dia, g in (('2026-12-20', 500), ('2026-12-21', 700), ('2026-12-22', 100)):
            d['S']['j' + dia] = {'id': 'j' + dia, 'k': 'j', 'rev': 1, 'd': dia, 'ref': {}, 'agua': 0, 'peso': 70,
                                 'ex': [{'i': '3', 'n': 'Arroz branco cozido', 'g': g}]}
        g = abre(novo_ctx(), url, d)
        g.click('nav [data-v=hist]')
        g.click('[data-a=ir][data-v=evod]')
        g.wait_for_timeout(1500)
        return g.inner_text('main')
    t = evo()
    ok('a média de calorias não conta o dia de hoje', '768 kcal' in t, t)
    t = evo('trans')
    ok('transtorno alimentar: evolução da alimentação só com o peso', 'Peso' in t and 'kcal' not in t and 'Proteína' not in t, t)

def testa_extras(novo_ctx, url):
    # trocar de exercício só hoje
    g = abre(novo_ctx(), url, dados())
    g.click('.fixo [data-a=vai]')
    g.click('.amos [data-a=tTroca]')
    novo = g.get_attribute('[data-a=tTrocaOk] >> nth=0', 'data-v')
    g.click('[data-a=tTrocaOk] >> nth=0')
    S = salvo(g)
    ok('troca o exercício só no treino de hoje', S['ativo']['ex'][0]['i'] == novo != '94' and S['f1']['ex'][0]['i'] == '94' and len(S['ativo']['ex'][0]['sets']) == 2, S['ativo'])

    # igual a ontem
    d = dados()
    d['S']['j2026-12-21'] = {'id': 'j2026-12-21', 'k': 'j', 'rev': 1, 'd': '2026-12-21', 'agua': 0, 'ex': [{'i': '182', 'n': 'Banana prata', 'g': 70}],
                             'ref': {'c': {'n': 'Café da manhã', 'h': '07:30', 'ok': 0, 'it': [{'i': '488', 'n': 'Ovo cozido', 'g': 150, 'c': 1}, {'i': '53', 'n': 'Pão francês', 'g': 50}]}}}
    g = abre(novo_ctx(), url, d)
    g.click('nav [data-v=dieta]')
    g.click('[data-a=cpOnt]')
    c = salvo(g)['j2026-12-22']['ref']['c']
    ok('igual a ontem repete só o que foi comido', [(x['g'], x.get('c', 0)) for x in c['it']] == [(150, 1), (50, 0)] and not c['ok'], c)
    g.click('[data-a=cpDesfaz]')
    g.click('.cbar [data-v=diario]')
    g.click('[data-a=dOnt]')
    j = salvo(g)['j2026-12-22']
    ok('repete o dia inteiro', len(j['ex']) == 1 and j['ref']['c']['it'][0]['c'] == 1, j)

    # código de barras, com o banco de produtos de mentira
    prod = {'product': {'product_name': 'Bebida láctea', 'brands': 'Marca', 'product_quantity': 250, 'allergens_tags': ['en:milk'],
                        'nutriments': {'energy-kcal_100g': 83, 'proteins_100g': 2.1, 'carbohydrates_100g': 14.2, 'fat_100g': 2.2}}}
    def banco(rota):
        rota.fulfill(status=200 if '7891000100103' in rota.request.url else 404, headers={'access-control-allow-origin': '*'}, content_type='application/json',
                     body=json.dumps(prod if '7891000100103' in rota.request.url else {'status': 0}))
    d = dados()
    d['S']['per']['rest'] = ['lact']
    ctx = novo_ctx()
    ctx.route('https://world.openfoodfacts.org/**', banco)
    g = abre(ctx, url, d)
    g.click('nav [data-v=dieta]')
    def digita(n):
        g.click('#dqb')
        g.fill('.leit input', n)
        g.click('.leit form button')
    digita('7891000100104')
    ok('código errado não é aceito', 'Confira' in g.inner_text('.leit p'))
    g.click('.leit [data-l=x]')
    digita('7891000100103')
    g.wait_for_selector('[data-a=pSim]')
    ok('avisa o que a pessoa não come', 'Contém leite' in g.inner_text('dialog'))
    ok('mostra o valor da embalagem inteira', '35,5 g' in g.inner_text('#pvv') and '250' in g.inner_text('#pvv'), g.inner_text('#pvv'))
    g.click('[data-a=pSim]')
    j = salvo(g)['j2026-12-22']
    ok('produto lido entra no dia', len(j['ex']) == 1 and j['ex'][0]['g'] == 250, j)
    g.wait_for_timeout(500)
    digita('78912939')
    g.wait_for_selector('#an')
    g.fill('#an', 'Pão da padaria')
    g.fill('#ak', '250')
    g.click('[data-a=dCriaOk]')
    ok('produto novo guarda o código', any(x.get('ean') == '78912939' for x in salvo(g).values()))

    # lembretes
    n = Nuvem()
    ctx = novo_ctx()
    ctx.add_init_script("""{let s=null;const S={endpoint:'https://web.push.apple.com/x',toJSON:()=>({endpoint:S.endpoint,keys:{p256dh:'a',auth:'b'}}),unsubscribe:async()=>{s=null}};
      PushManager.prototype.getSubscription=async()=>s;PushManager.prototype.subscribe=async()=>s=S;Object.defineProperty(Notification,'permission',{get:()=>'granted'});Notification.requestPermission=async()=>'granted'}""")
    g = abre(ctx, url, dados(), n)
    g.click('.ava')
    g.click('[data-a=avisos]')
    g.click('[data-a=avOk]')
    g.wait_for_selector('[data-a=avTeste]')
    ok('lembretes seguem os horários do plano', n.avisos and [x['h'] for x in n.avisos['refeicoes']] == ['07:30', '12:30'] and n.avisos['treino_h'] == '18:00', n.avisos)

    # privacidade e excluir a conta
    n = Nuvem()
    n.dono = False
    g = abre(novo_ctx(), url, dados(), n)
    g.wait_for_selector('.ava')
    g.wait_for_timeout(800)
    g.click('.ava')
    g.click('[data-a=ctFim]')
    g.fill('#cfs', 'errada')
    g.click('[data-a=ctFimOk]')
    g.wait_for_timeout(500)
    ok('senha errada não exclui a conta', not n.excluida and 'per' in salvo(g))
    g.fill('#cfs', 'senha-de-teste')
    g.click('[data-a=ctFimOk]')
    g.wait_for_selector('.ent')
    ok('excluir a conta limpa o aparelho', n.excluida and not g.evaluate("localStorage.fichas1&&JSON.parse(localStorage.fichas1).S.per") and g.evaluate("localStorage['fichas-sessao']") is None)

def testa_conta(novo_ctx, url):
    n = Nuvem()
    def entra(g, senha):
        g.fill('.ent [name=email]', 'teste@example.com')
        g.fill('.ent [name=senha]', senha)
        g.click('.ent .b')

    # aparelho que já tinha dados de antes das contas
    c1 = novo_ctx()
    g = abre(c1, url, dados(), n, conta=False)
    g.wait_for_selector('.ent')
    ok('sem conta, pede para entrar', g.evaluate("document.querySelector('#app').inert"))
    entra(g, 'errada')
    g.wait_for_function("document.querySelector('.er').textContent.includes('não confere')")
    ok('senha errada é recusada', not n.itens)
    g.click('[data-e=cod]')
    g.fill('.ent [name=codigo]', 'errado')
    entra(g, 'minha senha nova')
    g.wait_for_function("document.querySelector('.er').textContent.includes('Código')")
    ok('código errado é recusado', not n.itens)
    g.fill('.ent [name=codigo]', 'abcde-23456')
    entra(g, 'minha senha nova')
    g.wait_for_selector('.ent', state='detached')
    ok('código cria a senha e entra', True)
    ok('dados de antes sobem para a conta', {'per', 'cfg', 'd1', 'f1'} <= n.itens.keys(), list(n.itens))

    # aparelho novo recebe tudo
    g2 = abre(novo_ctx(), url, None, n, conta=False)
    entra(g2, 'minha senha nova')
    g2.wait_for_selector('.ent', state='detached')
    ok('outro aparelho recebe os dados e pula o cadastro', 'f1' in salvo(g2) and not g2.locator('.cdn').count(), list(salvo(g2)))

    # sem internet anota; quando volta, envia
    n.ligada = False
    g2.click('nav [data-v=dieta]')
    g2.click('[data-a=cpIt] >> nth=0')
    g2.clock.run_for(1500)
    ok('sem internet continua anotando', not any(k.startswith('j2') for k in n.itens) and any(k.startswith('j2') for k in salvo(g2)))
    n.ligada = True
    g2.evaluate("dispatchEvent(new Event('online'))")
    g2.wait_for_timeout(700)
    ok('envia quando a internet volta', any(k.startswith('j2') for k in n.itens), list(n.itens))

    # apagar em um aparelho some no outro; edição velha não vence
    n.itens['f1'] = {'id': 'f1', 'rev': 9e12, 'dados': None, 'mudou': '2026-12-22T13:00:00+00:00'}
    g.evaluate("dispatchEvent(new Event('online'))")
    g.wait_for_timeout(700)
    ok('o que foi apagado em um aparelho some no outro', 'f1' not in salvo(g) and any(k.startswith('j2') for k in salvo(g)), list(salvo(g)))

    g.click('.ava')
    g.click('[data-a=corApp][data-v=amora]')
    g.clock.run_for(1500)
    g.wait_for_timeout(500)
    g.reload()
    g.wait_for_selector('.ava')
    fundo = g.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--fundo')").strip()
    g.click('nav [data-v=dieta]')
    g.wait_for_timeout(600)
    agua = g.evaluate("""()=>{const c=document.querySelector('#cvs canvas');return c&&getComputedStyle(document.documentElement).getPropertyValue('--v12473a').trim()}""")
    ok('a dieta acompanha a cor escolhida', agua and agua != '#12473a', agua)
    g.click('nav [data-v=fichas]')
    g2.evaluate("dispatchEvent(new Event('online'))")
    g2.wait_for_timeout(700)
    ok('a cor escolhida fica e vai para o outro aparelho', fundo == '#6b2a4f' and g2.evaluate("localStorage['fichas-cor']") == 'amora', fundo)
    g.click('.ava')
    g.click('[data-a=ctQuem]')
    g.fill('#cte', 'amigo@example.com')
    g.click('[data-a=ctLibera]')
    g.wait_for_selector('#ctm')
    ok('dono gera código para outra pessoa', 'ZZZZZ-22222' in g.input_value('#ctm') and 'amigo@example.com' in g.input_value('#ctm'))
    g.click('dialog [data-a=fecha]')
    g.wait_for_timeout(400)
    g.click('[data-a=ctSai]')
    g.click('[data-a=ctSaiOk]')
    g.wait_for_selector('.ent')
    ok('sair limpa o aparelho e guarda na conta', g.evaluate('localStorage.fichas1') is None and 'per' in n.itens)

    n.ativo = False
    g2.evaluate("dispatchEvent(new Event('online'))")
    g2.wait_for_selector('.ent')
    ok('quem perde o acesso volta para a entrada', 'encerrado' in g2.inner_text('.er'))

def main():
    p = argparse.ArgumentParser()
    p.add_argument('--foto', action='store_true')
    p.add_argument('--entrada', action='store_true', help='mostra a tela de entrada, sem conta')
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
            g = abre(ctx(), url, dados(), conta=not o.entrada)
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
