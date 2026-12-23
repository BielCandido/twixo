// Chamado todo dia pela Vercel (veja "crons" em vercel.json). O Supabase grátis pausa projetos
// com pouco uso, então isto faz algumas consultas ao banco. Não lê nem altera dados de ninguém.
// São os mesmos valores públicos de config.js.
const URL_BANCO = 'https://xoggckepjvtakuzmnmsj.supabase.co';
const CHAVE = 'sb_publishable_IsZn418yi9B0Ld4ppBl7lA_GofBBvCz';
const CONSULTAS = 5;

export default async function acordar(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  let certas = 0;
  for (let i = 0; i < CONSULTAS; i++) {
    try {
      const r = await fetch(`${URL_BANCO}/rest/v1/rpc/acordar`, { method: 'POST', headers: { apikey: CHAVE, 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(8000) });
      if (r.ok) certas++; else console.error('O banco respondeu', r.status);
    } catch (e) { console.error('O banco não respondeu:', e.message); }
    // Se a primeira falhar, as outras também vão falhar.
    if (!certas) break;
  }
  res.status(certas ? 200 : 502).json({ consultas: certas });
}
