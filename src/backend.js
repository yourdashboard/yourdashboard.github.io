import { createClient } from '@supabase/supabase-js';

const config = __SUPABASE_CONFIG__;
const client = createClient(config.url, config.key, {
  auth: { flowType: 'pkce', detectSessionInUrl: true }
});

export async function api(action, body = {}, currentUid) {
  if (action === 'signup' || action === 'login') {
    const { email, password } = body;
    if (new TextEncoder().encode(password).length > 72) throw 400;
    const { data, error } = action === 'signup'
      ? await client.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })
      : await client.auth.signInWithPassword({ email, password });
    if (error) throw error.status || 400;
    return { confirmEmail: !data.session };
  }
  if (action === 'logout') {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error.status || 500;
    return {};
  }

  const { data: { session }, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError.status || 500;
  if (!session || (currentUid && currentUid !== session.user.id)) {
    if (action === 'load') return {};
    throw 401;
  }
  const { id: uid, email } = session.user;
  if (action === 'load') {
    const result = await client.rpc('load_dashboard', { known_revision: body.rev ?? null });
    if (result.error) throw result.status || 500;
    return { ...result.data, uid, email };
  }
  if (action !== 'save') throw 400;
  const { data, status, error } = await client.rpc('save_dashboard', {
    expected_owner: uid, expected_revision: body.rev, snapshot: body.payload
  });
  if (error) throw status || 500;
  if (data === null) throw 409;
  return { rev: data };
}
