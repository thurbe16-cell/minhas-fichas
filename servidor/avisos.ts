// Manda os lembretes. Só o próprio banco chama, com um segredo que nasceu lá dentro.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const diz = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

async function chaves(): Promise<Record<string, string>> {
  const { data, error } = await sb.rpc('chaves_avisos');
  if (error) throw new Error(error.message);
  return Object.fromEntries((data as { nome: string; valor: string }[]).map((x) => [x.nome, x.valor]));
}
function iguais(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

Deno.serve(async (req) => {
  let k = await chaves();
  if (req.method !== 'POST' || !iguais(k.segredo_avisos, req.headers.get('x-segredo') ?? '')) return diz({ erro: 'nao' }, 403);
  if (!k.push_privada) {
    const n = webpush.generateVAPIDKeys();
    await sb.rpc('guarda_chaves_push', { p_publica: n.publicKey, p_privada: n.privateKey });
    k = await chaves();
  }
  const { avisos = [] } = await req.json();
  let ok = 0;
  await Promise.all(avisos.map(async (a: Record<string, string>) => {
    try {
      const p = webpush.generateRequestDetails(
        { endpoint: a.endereco, keys: { p256dh: a.p256dh, auth: a.auth } },
        JSON.stringify({ titulo: a.titulo, texto: a.texto, ir: a.ir, tag: a.tag }),
        { TTL: 1800, urgency: 'high', vapidDetails: { subject: 'https://thurbe16-cell.github.io/minhas-fichas/', publicKey: k.push_publica, privateKey: k.push_privada } },
      );
      const r = await fetch(p.endpoint, { method: 'POST', headers: p.headers as Record<string, string>, body: p.body as unknown as BodyInit });
      if (r.ok) ok++;
      else {
        console.error('envio', new URL(a.endereco).host, r.status, (await r.text()).slice(0, 200));
        if (r.status === 404 || r.status === 410) await sb.from('aparelhos').delete().eq('id', a.id);
      }
    } catch (e) { console.error('envio', String(e).slice(0, 200)); }
  }));
  return diz({ ok, de: avisos.length });
});
