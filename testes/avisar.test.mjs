import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const le = f => readFileSync(new URL(f, import.meta.url), 'utf8');
assert.equal(le('../fatura.js'), le('../supabase/functions/avisar/fatura.js'), 'copie fatura.js para supabase/functions/avisar');
(0, eval)(le('../fatura.js').replace('const Fatura =', 'var Fatura ='));
// Banco e serviço de avisos de mentira
const banco = { avisos: [], avisos_segredos: [{ id: 'rotina', valor: 'certo' }], cartoes: [], compras: [] }, saidas = [];
globalThis.Deno = { env: { get: n => ({ SUPABASE_URL: 'http://banco', SUPABASE_SECRET_KEYS: '{"default":"sb_secret_x"}' })[n] }, serve() {} };
let resposta = 201;
globalThis.fetch = async (u, o = {}) => {
  const url = new URL(u), t = url.pathname.split('/').pop();
  if (url.host !== 'banco') { saidas.push({ u, ...o }); return new Response(null, { status: resposta }); }
  if (t === 'user') return o.headers.Authorization === 'Bearer ana' ? Response.json({ id: 'ana' }) : new Response('{}', { status: 401 });
  if (o.method === 'POST') { const l = JSON.parse(o.body); if (!banco[t].some(x => x.id === l.id)) banco[t].push(l); return new Response(null, { status: 201 }); }
  const filtros = [...url.searchParams].filter(([, v]) => v.startsWith('eq.')), serve = x => filtros.every(([k, v]) => x[k] === v.slice(3));
  if (o.method === 'DELETE') { banco[t] = banco[t].filter(x => !serve(x)); return new Response(null, { status: 204 }); }
  return Response.json(banco[t].filter(serve));
};
const erros = []; console.error = (...a) => erros.push(a.join(' '));
const { atender, avisosDoDia, cifrar } = await import('../supabase/functions/avisar/index.ts');
const pedir = async (corpo, headers = {}) => { const r = await atender(new Request('http://f', { method: 'POST', headers, body: JSON.stringify(corpo) })); return [r.status, await r.json()]; };

// O que avisar
const c = { id: 'n', nome: 'Nubank', limite: 1, fechamento: 3, vencimento: 10, pagas: {} }, p = [{ id: 'p', cartao: 'n', valor: 100, parcelas: 1, data: '2026-12-20' }];
assert.deepEqual(avisosDoDia([c], p, '2027-01-07').map(a => [a.titulo, a.tela]), [['Fatura vence em 3 dias', '#cartao-n']]);
assert.equal(avisosDoDia([c], p, '2027-01-10')[0].titulo, 'Fatura vence hoje');
for (const dia of ['2027-01-06', '2027-01-08', '2027-01-11', '2027-02-07']) assert.equal(avisosDoDia([c], p, dia).length, 0);
assert.equal(avisosDoDia([{ ...c, pagas: { '2027-01': true } }], p, '2027-01-07').length, 0);
assert.equal(avisosDoDia([{ ...c, fechamento: 20, vencimento: 1 }], p, '2027-01-29').length, 1, 'vira o mês');

// Quem pode pedir
assert.equal((await pedir({ acao: 'rotina' }))[0], 401);
assert.equal((await pedir({ acao: 'rotina' }, { 'x-segredo': 'errado' }))[0], 401);
assert.equal((await pedir({ acao: 'teste' }, { authorization: 'Bearer outra' }))[0], 401);
assert.equal((await pedir({}))[0], 400);
const { chave } = (await pedir({ acao: 'chave' }))[1]; assert.equal(Buffer.from(chave, 'base64url').length, 65);
assert.equal((await pedir({ acao: 'chave' }))[1].chave, chave);

// Envio, decifrado como o celular faria
const EC = { name: 'ECDH', namedCurve: 'P-256' }, par = await crypto.subtle.generateKey(EC, true, ['deriveBits']), auth = crypto.getRandomValues(new Uint8Array(16));
const u8 = Buffer.from(await crypto.subtle.exportKey('raw', par.publicKey));
const aparelho = { user_id: 'ana', endereco: 'https://fcm.googleapis.com/fcm/send/1', p256dh: u8.toString('base64url'), auth: Buffer.from(auth).toString('base64url') };
banco.avisos.push(aparelho, { ...aparelho, endereco: 'https://interno.exemplo/1' });
assert.deepEqual((await pedir({ acao: 'teste' }, { authorization: 'Bearer ana' }))[1], { enviados: 1 });
assert.equal(saidas.length, 1, 'só manda para serviços conhecidos');
const [, t, k] = saidas[0].headers.Authorization.match(/^vapid t=(.+), k=(.+)$/); assert.equal(k, chave);
const [h, corpo, ass] = t.split('.'); assert.equal(JSON.parse(Buffer.from(corpo, 'base64url')).aud, 'https://fcm.googleapis.com');
assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('raw', Buffer.from(k, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']), Buffer.from(ass, 'base64url'), Buffer.from(`${h}.${corpo}`)));
if (process.env.HTTP_ECE) { // conferência extra com a biblioteca http_ece, se instalada
  const { createRequire } = await import('node:module'), { createECDH } = await import('node:crypto'), ece = createRequire(process.env.HTTP_ECE)('http_ece');
  const dh = createECDH('prime256v1'); dh.setPrivateKey(Buffer.from((await crypto.subtle.exportKey('jwk', par.privateKey)).d, 'base64url'));
  const claro = ece.decrypt(Buffer.from(saidas[0].body), { version: 'aes128gcm', privateKey: dh, authSecret: aparelho.auth });
  assert.equal(JSON.parse(claro.toString()).titulo, 'Avisos ligados'); console.log('cifra confere');
}
// Rotina
const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()), dia = +hoje.slice(8);
banco.cartoes.push({ ...c, user_id: 'ana', vencimento: dia, fechamento: dia > 1 ? 1 : 28 }); banco.compras.push({ ...p[0], user_id: 'ana', data: Fatura.somaMes(hoje.slice(0, 7), -1) + (dia > 1 ? '-15' : '-02') });
saidas.length = 0;
assert.deepEqual((await pedir({ acao: 'rotina' }, { 'x-segredo': 'certo' }))[1], { enviados: 1, falhas: 1 });
resposta = 410; await pedir({ acao: 'rotina' }, { 'x-segredo': 'certo' });
assert.deepEqual(banco.avisos.map(a => a.endereco), ['https://interno.exemplo/1'], 'apaga aparelho que saiu');
console.log('avisos ok');
