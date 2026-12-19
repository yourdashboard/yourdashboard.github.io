import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';

test('authenticated access, two accounts, and safe one-time import', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      grant usage on schema auth to authenticated;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid
      $$;`);
    await db.exec(await readFile('supabase/migrations/20260101000000_dashboard.sql', 'utf8'));
    const a = '10000000-0000-0000-0000-000000000001';
    const b = '10000000-0000-0000-0000-000000000002';
    await db.query('insert into auth.users values ($1), ($2)', [a,b]);
    const asUser = async id => {
      await db.exec('reset role; set role authenticated');
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
    };
    const snapshot = name => JSON.stringify({db:{tasks:[{name}]},book:{entries:[{note:name}]},profile:{name}});
    const save = async (id,rev,name) => (await db.query('select public.save_dashboard($1,$2,$3) as rev',[id,rev,snapshot(name)])).rows[0].rev;
    const load = async () => (await db.query('select public.load_dashboard(null) as state')).rows[0].state;
    await db.exec('set role anon');
    await assert.rejects(db.query('select public.load_dashboard(null)'), /permission denied/);
    await asUser(a);
    assert.equal(await save(a,0,'First'),1);
    assert.equal(await save(a,0,'Never overwrite'),null);
    assert.equal(await save(a,1,'Laptop edit'),2);
    await asUser(b);
    assert.deepEqual(await load(),{rev:0,payload:null});
    await assert.rejects(save(a,2,'Blocked'),/insufficient_privilege|42501/);
    assert.equal((await db.query('select payload from public.dashboard_state where owner=$1',[a])).rows.length,0);
    assert.equal(await save(b,0,'Second'),1);
    await asUser(a);
    assert.equal((await load()).payload.book.entries[0].note,'Laptop edit');
    assert.equal(await save(a,1,'Stale phone edit'),null);
  } finally {
    await db.close();
  }
});
