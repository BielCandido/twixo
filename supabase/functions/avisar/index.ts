// Avisos de fatura no celular (Web Push). Roda no Supabase, em Edge Functions, com "Verify JWT" desligado:
// cada pedido é conferido aqui. Pedidos: "chave" (pública), "teste" (de quem entrou) e "rotina" (só o agendamento do banco).
import './fatura.js'; // cópia do fatura.js do app; testes/avisar.test.mjs confere se são iguais

const { Fatura } = globalThis;
const SITE = 'https://twixo-ochre.vercel.app';
const DIAS = [3, 0]; // avisa 3 dias antes e no dia do vencimento
const POR_PESSOA = 10;
const SERVICOS = /^https:\/\/(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)\//;

/* Banco, com a chave de serviço que o Supabase entrega à função */
const env = n => Deno.env.get(n);
const BANCO = env('SUPABASE_URL');
const CHAVE = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}').default || env('SUPABASE_SERVICE_ROLE_KEY');
async function banco(caminho, opcoes = {}) {
  // As chaves novas (sb_secret_) vão só em "apikey"; a antiga também precisa ir como Bearer.
  const r = await fetch(`${BANCO}/rest/v1/${caminho}`, { ...opcoes, headers: { apikey: CHAVE, ...(CHAVE.startsWith('sb_') ? {} : { Authorization: `Bearer ${CHAVE}` }), 'Content-Type': 'application/json', ...opcoes.headers } });
  if (!r.ok) throw new Error(`banco ${r.status}: ${await r.text()}`);
  return r.status === 204 || r.status === 201 ? null : r.json();
}
async function tudo(caminho) {
  const linhas = [];
  for (let i = 0; ; i += 1000) {
    const parte = await banco(`${caminho}&limit=1000&offset=${i}`);
    linhas.push(...parte);
    if (parte.length < 1000) return linhas;
  }
}
const segredo = async id => (await banco(`avisos_segredos?id=eq.${id}&select=valor`))[0]?.valor;

/* Criptografia do Web Push: RFC 8291 (conteúdo) e RFC 8292 (identificação do servidor) */
const txt = s => new TextEncoder().encode(s);
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const juntar = (...l) => { const r = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; };
const derivar = async (chave, salt, info, tamanho) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', chave, 'HKDF', false, ['deriveBits']), tamanho * 8));

export async function cifrar(aviso, texto) {
  const dele = deB64(aviso.p256dh), EC = { name: 'ECDH', namedCurve: 'P-256' };
  const par = await crypto.subtle.generateKey(EC, true, ['deriveBits']), meu = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const comum = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', dele, EC, false, []) }, par.privateKey, 256));
  const base = await derivar(comum, deB64(aviso.auth), juntar(txt('WebPush: info\0'), dele, meu), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const chave = await crypto.subtle.importKey('raw', await derivar(base, salt, txt('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await derivar(base, salt, txt('Content-Encoding: nonce\0'), 12);
  const cifra = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, juntar(txt(texto), Uint8Array.of(2))));
  return juntar(salt, Uint8Array.of(0, 0, 16, 0, meu.length), meu, cifra);
}
// O par de chaves do servidor nasce na primeira vez e fica só no banco.
let guardado;
async function chaves() {
  if (guardado) return guardado;
  let valor = await segredo('servidor');
  if (!valor) {
    const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const novo = JSON.stringify({ publica: b64(await crypto.subtle.exportKey('raw', par.publicKey)), privada: await crypto.subtle.exportKey('jwk', par.privateKey) });
    await banco('avisos_segredos?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ id: 'servidor', valor: novo }) });
    valor = await segredo('servidor');
  }
  return guardado = JSON.parse(valor);
}
async function assinar(endereco) {
  const { publica, privada } = await chaves(), ALG = { name: 'ECDSA', namedCurve: 'P-256' };
  const corpo = `${b64(txt(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))}.${b64(txt(JSON.stringify({ aud: new URL(endereco).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITE })))}`;
  const s = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await crypto.subtle.importKey('jwk', privada, ALG, false, ['sign']), txt(corpo));
  return `vapid t=${corpo}.${b64(s)}, k=${publica}`;
}
async function mandar(aviso, mensagem) {
  if (!SERVICOS.test(aviso.endereco)) return false;
  try {
    const r = await fetch(aviso.endereco, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { Authorization: await assinar(aviso.endereco), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '43200', Urgency: 'high' }, body: await cifrar(aviso, JSON.stringify(mensagem)) });
    // O aparelho desligou os avisos ou removeu o app.
    if (r.status === 404 || r.status === 410) await banco(`avisos?endereco=eq.${encodeURIComponent(aviso.endereco)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
    else if (!r.ok) console.error('O serviço de avisos respondeu', r.status, await r.text());
    return r.ok;
  } catch (e) { console.error('Aviso não enviado:', e.message); return false; }
}

/* O que avisar */
export function avisosDoDia(cartoes, compras, hoje) {
  const lista = [];
  for (const dias of DIAS) {
    const d = new Date(hoje + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + dias);
    const dia = d.toISOString().slice(0, 10), mes = dia.slice(0, 7);
    for (const c of cartoes) {
      if (Fatura.dataVencimento(c, mes) !== dia || c.pagas?.[mes] || !Fatura.resumo(c, compras, hoje).total(mes)) continue;
      // Sem o valor, porque o aviso aparece com a tela bloqueada.
      lista.push({ titulo: dias ? `Fatura vence em ${dias} dias` : 'Fatura vence hoje', texto: `${c.nome}. Se já pagou, marque como paga no app.`, tag: `fatura-${c.id}-${mes}`, tela: `#cartao-${c.id}` });
    }
  }
  return lista;
}
async function rotina() {
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const pessoas = Map.groupBy(await tudo('avisos?select=*&order=criado.desc,endereco'), a => a.user_id);
  let enviados = 0, falhas = 0;
  for (const [id, aparelhos] of pessoas) {
    try {
      const [cartoes, compras] = await Promise.all(['cartoes', 'compras'].map(t => tudo(`${t}?user_id=eq.${id}&select=*&order=id`)));
      for (const m of avisosDoDia(cartoes, compras, hoje)) for (const ok of await Promise.all(aparelhos.slice(0, POR_PESSOA).map(a => mandar(a, m)))) ok ? enviados++ : falhas++;
    } catch (e) { falhas++; console.error('Falha ao avisar uma pessoa:', e.message); }
  }
  return { enviados, falhas };
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST' };
const responder = (dados, status = 200) => new Response(JSON.stringify(dados), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
export async function atender(req) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return responder({ erro: 'pedido' }, 405);
  try {
    const { acao } = await req.json().catch(() => ({}));
    if (acao === 'chave') return responder({ chave: (await chaves()).publica });
    if (acao === 'rotina') {
      const certo = await segredo('rotina');
      return certo && req.headers.get('x-segredo') === certo ? responder(await rotina()) : responder({ erro: 'acesso' }, 401);
    }
    if (acao === 'teste') {
      const r = await fetch(`${BANCO}/auth/v1/user`, { headers: { apikey: CHAVE, Authorization: req.headers.get('authorization') || '' } }), pessoa = r.ok && (await r.json()).id;
      if (!pessoa) return responder({ erro: 'acesso' }, 401);
      const aparelhos = await banco(`avisos?user_id=eq.${pessoa}&select=*&order=criado.desc&limit=${POR_PESSOA}`);
      const certos = await Promise.all(aparelhos.map(a => mandar(a, { titulo: 'Avisos ligados', texto: 'O Twixo vai lembrar você 3 dias antes de cada fatura vencer e no dia.', tag: 'teste', tela: '#ajustes' })));
      return responder({ enviados: certos.filter(Boolean).length });
    }
    return responder({ erro: 'pedido' }, 400);
  } catch (e) { console.error(e.message); return responder({ erro: 'servidor' }, 500); }
}
Deno.serve(atender);
