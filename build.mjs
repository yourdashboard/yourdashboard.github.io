import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises';
import { build } from 'esbuild';

const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key } = process.env;
if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url ?? '') ||
    !/^sb_publishable_[\w-]+$/.test(key ?? '')) {
  throw new Error('Set SUPABASE_URL and a Supabase sb_publishable_ key. Never use a secret key.');
}
const css = (await readFile('src/index.template.html', 'utf8')).match(/<style>([\s\S]*?)<\/style>/)[1];
const font = await readFile('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2');
const template = await readFile('src/index.template.html', 'utf8');
await mkdir('dist', { recursive: true });
await build({
  entryPoints: ['src/dashboard.js'],
  bundle: true, outfile: 'dist/app.js', minify: true,
  define: { __SUPABASE_CONFIG__: JSON.stringify({ url, key }) }
});
await writeFile('dist/style.css', css.replace('FONT', font.toString('base64')));
const csp = `default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src data:; img-src data:; connect-src ${new URL(url).origin}; base-uri 'none'; form-action 'none'; object-src 'none'`;
await writeFile('dist/index.html', template
  .replace(/<style>[\s\S]*?<\/style>/, '<link rel="stylesheet" href="./style.css">')
  .replace('<meta charset=utf-8>', '<meta charset=utf-8><meta name="robots" content="noindex, nofollow, noarchive, nosnippet"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="'+csp+'">')
  .replace('<script>CODE</script>', '<script src="./app.js"></script>'));
await copyFile('public/robots.txt', 'dist/robots.txt');
await writeFile('dist/.nojekyll', '');
