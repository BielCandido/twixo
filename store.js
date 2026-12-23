// Onde os dados ficam.
// Sem Supabase configurado: só neste navegador. Com Supabase: login, uma cópia neste
// aparelho (o app abre e anota mesmo sem internet) e sincronização com o servidor.
const Store = (() => {
  const cfg = window.TWIXO || {};
  const remoto = !!(cfg.supabaseUrl && cfg.supabaseChave);
  // Lido antes do cliente, que limpa o endereço: motivo de um login com Google que não deu certo.
  const falhou = new URLSearchParams(location.hash.slice(1)).get('error') || new URLSearchParams(location.search).get('error');
  const sb = remoto ? supabase.createClient(cfg.supabaseUrl, cfg.supabaseChave) : null;
  const PREFIXO = 'twixo-v1', ULTIMO = 'twixo-usuario';
  const vazio = () => ({ cartoes: [], contas: [], compras: [], movimentos: [], ajustes: [], exemplo: false });
  const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clonar = x => JSON.parse(JSON.stringify(x));

  function exemplo() {
    const dia = n => { const d = new Date(); d.setDate(d.getDate() - n); return Fatura.iso(d); };
    const cartoes = [
      { id: 'ex1', nome: 'Nubank', tema: 'nubank', final: '4821', limite: 520000, fechamento: 3, vencimento: 10, pagas: {} },
      { id: 'ex2', nome: 'Inter', tema: 'inter', final: '0937', limite: 280000, fechamento: 25, vencimento: 5, pagas: {} },
      { id: 'ex3', nome: 'C6 Bank', tema: 'c6', final: '7710', limite: 350000, fechamento: 14, vencimento: 20, pagas: {} },
    ];
    const compras = [
      ['ex1', 'Supermercado', 23790, 'mercado', 1], ['ex1', 'Tênis de corrida', 47990, 'compras', 6, 4],
      ['ex2', 'Almoço de domingo', 8650, 'comida', 2], ['ex1', 'Uber para o trabalho', 2480, 'transporte', 2],
      ['ex3', 'Farmácia', 6435, 'saude', 3], ['ex1', 'Spotify', 2390, 'assinaturas', 5],
      ['ex2', 'Cinema', 5600, 'lazer', 5], ['ex3', 'Cafeteira', 38900, 'casa', 9, 3],
      ['ex2', 'Feira', 7120, 'mercado', 8], ['ex1', 'Pizza', 7490, 'comida', 10],
      ['ex2', 'Gasolina', 18000, 'combustivel', 12], ['ex3', 'Presente da mãe', 15990, 'outros', 13],
    ].map(([cartao, nome, valor, categoria, atras, parcelas = 1], i) =>
      ({ id: 'exc' + i, cartao, nome, valor, categoria, data: dia(atras), parcelas, criada: -i }));
    Object.assign(compras.find(p => p.nome === 'Spotify'), { mensal: true });
    const contas = [
      { id: 'exa', nome: 'Nubank', tema: 'nubank', saldo: 62000, criada: 1 },
      { id: 'exb', nome: 'PicPay', tema: 'picpay', saldo: 18500, criada: 2 },
      { id: 'exg', nome: 'Viagem de férias', tema: 'rosa', saldo: 85000, meta: 300000, criada: 3 },
    ];
    const movimentos = [
      ['exa', 'entrada', 'Salário', 280000, 'entrada', 4], ['exa', 'saida', 'Padaria', 1850, 'comida', 1], ['exa', 'saida', 'Conta de luz', 14230, 'casa', 3],
      ['exa', 'transferencia', 'Guardar um pouco', 20000, 'transferencia', 3, 'exb'], ['exb', 'saida', 'Recarga do celular', 3000, 'outros', 2],
    ].map(([conta, tipo, nome, valor, categoria, atras, destino = null], i) => ({ id: 'exm' + i, conta, tipo, nome, valor, categoria, data: dia(atras), destino, fatura: null, criada: -i }));
    Object.assign(movimentos[0], { mensal: true });
    movimentos.push({ id: 'exmg', conta: 'exa', tipo: 'transferencia', nome: 'Para a viagem', valor: 25000, categoria: 'transferencia', data: dia(4), destino: 'exg', fatura: null, mensal: true, criada: -9 });
    return { cartoes, contas, compras, movimentos, ajustes: [{ id: 'meta', valor: 200000 }, { id: 'limite-mercado', valor: 60000 }, { id: 'limite-combustivel', valor: 25000 }, { id: 'limite-comida', valor: 20000 }], exemplo: true };
  }
  const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const esquecer = k => { try { localStorage.removeItem(k); } catch {} };

  // Formato exato das linhas no banco, para comparar e enviar só o que mudou.
  const LINHA = {
    cartoes: c => ({ id: c.id, nome: c.nome, tema: c.tema, final: c.final || '', limite: c.limite, fechamento: c.fechamento, vencimento: c.vencimento,
      pagas: Object.fromEntries(Object.entries(c.pagas || {}).sort()), criada: c.criada || 0 }),
    compras: p => ({ id: p.id, cartao: p.cartao, nome: p.nome, valor: p.valor, categoria: p.categoria, data: p.data, parcelas: p.parcelas || 1, mensal: !!p.mensal, fim: p.fim || null, criada: p.criada || 0 }),
    contas: c => ({ id: c.id, nome: c.nome, tema: c.tema, saldo: c.saldo, meta: c.meta || null, criada: c.criada || 0 }), // com meta, é um cofrinho
    // tipo: entrada, saida ou transferencia (com destino). fatura: "cartao:AAAA-MM" quando pagou uma fatura.
    movimentos: m => ({ id: m.id, conta: m.conta, tipo: m.tipo, nome: m.nome, valor: m.valor, categoria: m.categoria, data: m.data, destino: m.destino || null, fatura: m.fatura || null, mensal: !!m.mensal, fim: m.fim || null, criada: m.criada || 0 }),
    ajustes: a => ({ id: a.id, valor: a.valor }),
  };
  const TABELAS = ['cartoes', 'contas', 'compras', 'movimentos', 'ajustes']; // donos antes dos dependentes
  const normalizar = d => ({ ...vazio(), ...Object.fromEntries(TABELAS.map(t => [t, (d?.[t] || []).map(LINHA[t])])) });

  let usuario = null, dados = vazio(), base = vazio(), situacao = 'ok';
  let aoMudar = () => {}, aoRecuperar = () => {};
  const chave = () => usuario ? `${PREFIXO}-${usuario.id}` : PREFIXO;
  const guardarTudo = () => guardar(chave(), usuario ? { dados, base } : dados);
  const avisar = () => aoMudar({ usuario, dados: clonar(dados), situacao });

  function assumir(u) {
    usuario = u; situacao = 'ok';
    const s = ler(chave());
    dados = normalizar(s?.dados); base = normalizar(s?.base);
    guardar(ULTIMO, { id: u.id, email: u.email });
    avisar(); sincronizar();
  }
  function largar() {
    if (usuario) { esquecer(chave()); esquecer(ULTIMO); avisos.atual().then(s => s?.unsubscribe()).catch(() => {}); }
    usuario = null; dados = vazio(); base = vazio();
    avisar();
  }

  const conferir = ({ data, error }) => { if (error) throw error; return data; };
  async function baixar(tabela) {
    const tudo = [];
    for (let i = 0; ; i += 1000) {
      const parte = conferir(await (tabela === 'ajustes' ? sb.from(tabela).select('*') : sb.from(tabela).select('*').order('criada')).order('id').range(i, i + 999));
      tudo.push(...parte);
      if (parte.length < 1000) return tudo.map(LINHA[tabela]);
    }
  }
  async function enviar(antes, agora) {
    const mudou = t => { const m = new Map(antes[t].map(x => [x.id, JSON.stringify(x)])); return agora[t].filter(x => m.get(x.id) !== JSON.stringify(x)); };
    const saiu = t => { const s = new Set(agora[t].map(x => x.id)); return antes[t].filter(x => !s.has(x.id)).map(x => x.id); };
    for (const t of TABELAS) { const l = mudou(t); for (let i = 0; i < l.length; i += 500) conferir(await sb.from(t).upsert(l.slice(i, i + 500), { onConflict: 'user_id,id' })); }
    for (const t of [...TABELAS].reverse()) { const l = saiu(t); for (let i = 0; i < l.length; i += 100) conferir(await sb.from(t).delete().in('id', l.slice(i, i + 100))); }
  }

  let rodando = false, repetir = false;
  async function sincronizar() {
    if (!remoto || !usuario) return;
    if (rodando) { repetir = true; return; }
    rodando = true;
    const dono = usuario.id, meu = () => usuario?.id === dono;
    try {
      do {
        repetir = false;
        const foto = clonar(dados);
        try { await enviar(base, foto); }
        catch (e) {
          // O cartão ou a conta foi removido em outro aparelho: os lançamentos vão junto.
          if (e.code !== '23503' || !meu()) throw e;
          const vivos = new Set([...await baixar('cartoes'), ...await baixar('contas')].map(c => c.id));
          if (!meu()) return;
          dados.compras = dados.compras.filter(p => vivos.has(p.cartao));
          dados.cartoes = dados.cartoes.filter(c => vivos.has(c.id));
          dados.contas = dados.contas.filter(c => vivos.has(c.id));
          dados.movimentos = dados.movimentos.filter(m => vivos.has(m.conta));
          repetir = true; continue;
        }
        if (!meu()) return;
        base = foto;
        const novo = vazio();
        for (const t of TABELAS) novo[t] = await baixar(t);
        if (!meu()) return;
        if (JSON.stringify(dados) !== JSON.stringify(foto)) { repetir = true; continue; }
        const mudou = JSON.stringify(novo) !== JSON.stringify(dados) || situacao !== 'ok';
        dados = novo; base = clonar(novo); situacao = 'ok';
        guardarTudo();
        if (mudou) avisar();
      } while (repetir);
    } catch (e) {
      if (meu()) { guardarTudo(); const s = navigator.onLine === false || /fetch|network|load failed/i.test(e.message || '') ? 'offline' : 'erro'; if (s !== situacao) { situacao = s; avisar(); } }
    } finally { rodando = false; if (usuario && !meu()) sincronizar(); }
  }

  function salvar(d) {
    dados = usuario ? normalizar(d) : clonar(d);
    const ok = guardarTudo();
    sincronizar();
    return ok || !!usuario;
  }

  async function iniciar(mudar, recuperar) {
    aoMudar = mudar; aoRecuperar = recuperar;
    if (!remoto) { dados = { ...vazio(), ...(ler(PREFIXO) || (cfg.exemplo ? exemplo() : {})) }; return avisar(); }
    const ultimo = ler(ULTIMO);
    if (ultimo) assumir(ultimo); // abre na hora, antes de falar com o servidor
    sb.auth.onAuthStateChange((evento, sessao) => setTimeout(() => {
      if (evento === 'SIGNED_OUT') return largar();
      if (sessao?.user && sessao.user.id !== usuario?.id) assumir(sessao.user);
      else if (sessao?.user) sincronizar();
      if (evento === 'PASSWORD_RECOVERY') aoRecuperar();
    }));
    const { data, error } = await sb.auth.getSession();
    if (!data?.session && !(error && ultimo) && navigator.onLine !== false) largar();
    addEventListener('online', sincronizar);
    document.addEventListener('visibilitychange', () => document.hidden || sincronizar());
  }

  // Avisos de fatura neste aparelho.
  const avisos = {
    async atual() { return remoto && 'serviceWorker' in navigator && 'PushManager' in window ? (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null : null; },
    async funcao(acao) {
      const { data } = await sb.auth.getSession();
      const r = await fetch(cfg.supabaseUrl + '/functions/v1/avisar', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg.supabaseChave, Authorization: `Bearer ${data.session?.access_token}` }, body: JSON.stringify({ acao }) });
      if (!r.ok) throw new Error('avisos');
      return r.json();
    },
    async anotar(s) { const { endpoint, keys } = s.toJSON(); conferir(await sb.from('avisos').upsert({ endereco: endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: 'endereco' })); },
    async ligar() {
      const registro = await navigator.serviceWorker.ready, { chave } = await avisos.funcao('chave');
      await (await avisos.atual())?.unsubscribe();
      const b = atob(chave.replace(/-/g, '+').replace(/_/g, '/'));
      const s = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(b, c => c.charCodeAt(0)) });
      try { await avisos.anotar(s); } catch (e) { await s.unsubscribe(); throw e; }
    },
    async desligar() {
      const s = await avisos.atual(); if (!s) return;
      // Mesmo sem internet para apagar a linha, o aparelho deixa de receber.
      try { await sb.from('avisos').delete().eq('endereco', s.endpoint); } finally { await s.unsubscribe(); }
    },
    testar: () => avisos.funcao('teste'),
  };

  const ERROS = {
    invalid_credentials: 'E-mail ou senha incorretos.', email_not_confirmed: 'Confirme seu e-mail pelo link que enviamos e entre de novo.',
    user_already_exists: 'Este e-mail já tem conta. Toque em “Já tenho conta”.', weak_password: 'Escolha uma senha mais forte, com pelo menos 8 caracteres.',
    same_password: 'A nova senha precisa ser diferente da atual.', email_address_invalid: 'Confira o e-mail digitado.', signup_disabled: 'A criação de contas está desligada.',
    over_email_send_rate_limit: 'Muitos e-mails enviados. Espere alguns minutos e tente de novo.', over_request_rate_limit: 'Muitas tentativas. Espere um pouco e tente de novo.',
  };
  const auth = async p => {
    const { data, error } = await p;
    if (error) throw new Error(ERROS[error.code] || (error.status ? 'Não foi possível concluir. Tente de novo em instantes.' : 'Sem conexão com o servidor. Confira a internet e tente de novo.'));
    return data;
  };
  const volta = () => location.origin + location.pathname;
  return {
    remoto, avisos, novoId, vazio, normalizar, iniciar, salvar, sincronizar,
    entrar: (email, password) => auth(sb.auth.signInWithPassword({ email, password })),
    // O botão só aparece depois que o Google é ligado no painel do Supabase.
    temGoogle: () => fetch(cfg.supabaseUrl + '/auth/v1/settings', { headers: { apikey: cfg.supabaseChave } }).then(r => r.json()).then(s => !!s.external?.google).catch(() => false),
    google: () => auth(sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: volta() } })),
    erroDeVolta() {
      if (!remoto || !falhou) return '';
      history.replaceState(null, '', location.pathname);
      return falhou === 'access_denied' ? 'O login com Google foi cancelado.' : 'Não deu para entrar com o Google. Tente de novo.';
    },
    // Devolve true se já entrou; false se falta confirmar o e-mail.
    async criar(email, password) {
      const d = await auth(sb.auth.signUp({ email, password, options: { emailRedirectTo: volta() } }));
      if (d.user && !d.session && d.user.identities?.length === 0) throw new Error(ERROS.user_already_exists);
      return !!d.session;
    },
    recuperar: email => auth(sb.auth.resetPasswordForEmail(email, { redirectTo: volta() })),
    novaSenha: password => auth(sb.auth.updateUser({ password })),
    async sair(mesmoAssim, todos) {
      await sincronizar();
      if (!mesmoAssim && (rodando || JSON.stringify(dados) !== JSON.stringify(base))) return false;
      await avisos.desligar().catch(() => {});
      await sb.auth.signOut({ scope: todos ? 'global' : 'local' });
      largar();
      return true;
    },
  };
})();
