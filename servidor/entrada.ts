// Cria a conta ou troca a senha com um código de uso único. A autorização é o código, por isso a função não exige sessão.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const diz = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return diz({ erro: 'metodo' }, 405);
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return diz({ erro: 'pedido' }, 400); }
  const email = String(b?.email ?? '').trim().toLowerCase();
  const codigo = String(b?.codigo ?? '');
  const senha = String(b?.senha ?? '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200 || codigo.length > 40) return diz({ erro: 'codigo' }, 400);
  if (senha.length < 8 || new TextEncoder().encode(senha).length > 72) return diz({ erro: 'senha' }, 400);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await sb.rpc('abre_codigo', { p_email: email, p_codigo: codigo }).single<{ certo: boolean; usuario: string | null }>();
  if (error) { console.error('abre_codigo', error.message); return diz({ erro: 'servidor' }, 500); }
  if (!data.certo) return diz({ erro: 'codigo' }, 400);

  let id = data.usuario;
  const r = id
    ? await sb.auth.admin.updateUserById(id, { password: senha })
    : await sb.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (r.error) {
    console.error('conta', r.error.message);
    return r.error.code === 'weak_password' ? diz({ erro: 'senha' }, 400) : diz({ erro: 'servidor' }, 500);
  }
  id = r.data.user!.id;
  const g = await sb.rpc('gasta_codigo', { p_email: email, p_usuario: id });
  if (g.error) { console.error('gasta_codigo', g.error.message); return diz({ erro: 'servidor' }, 500); }
  return diz({ ok: true });
});
