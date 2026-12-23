{
const $ = s => document.querySelector(s);
const app = $('#app'), sheet = $('#sheet'), toastEl = $('#toast');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = c => nf.format(c / 100);
// Olho da tela inicial: esconde os valores para abrir o app perto de outras pessoas. Vale só neste aparelho.
const OCULTAR = 'ocultar-valores';
let oculto = false; try { oculto = !!localStorage.getItem(OCULTAR); } catch {}
const brl = c => oculto ? 'R$\u00a0••••' : (c < 0 ? '-' : '') + 'R$\u00a0' + num(Math.abs(c));
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeMes = k => MESES[k.slice(5, 7) - 1] + (k.slice(0, 4) === Fatura.hoje().slice(0, 4) ? '' : ' de ' + k.slice(0, 4));
const curta = d => `${+d.slice(8)}\u00a0${MESES[d.slice(5, 7) - 1].slice(0, 3)}`;
const dataRelativa = d => {
  const o = new Date(); if (d === Fatura.iso(o)) return 'Hoje';
  o.setDate(o.getDate() - 1); return d === Fatura.iso(o) ? 'Ontem' : curta(d);
};

// nome, cor, segunda cor, cor do texto, desenho
const TEMAS = {
  nubank: ['Nubank', '#820ad1', '#a53be8', '#fff', 'circulo'], inter: ['Inter', '#ff7a00', '#ffa04d', '#2b1200', 'faixas'],
  picpay: ['PicPay', '#1fcf77', '#7ae8ae', '#04301a', 'aneis'], neon: ['Neon', '#19d8e0', '#8af1f3', '#04303a', 'bolhas'],
  c6: ['C6 Bank', '#26262a', '#45454d', '#fff', 'aneis'], sicoob: ['Sicoob', '#00474f', '#007a72', '#fff', 'faixas'],
  itau: ['Itaú', '#0a3a7a', '#ec7000', '#fff', 'circulo'], bradesco: ['Bradesco', '#b8072a', '#dc3552', '#fff', 'bolhas'],
  santander: ['Santander', '#d40000', '#a80000', '#fff', 'faixas'], bb: ['Banco do Brasil', '#fbe43a', '#fff39a', '#12307a', 'aneis'],
  caixa: ['Caixa', '#005ca9', '#f39200', '#fff', 'circulo'], mercadopago: ['Mercado Pago', '#4cc3f5', '#92dcfa', '#07284a', 'bolhas'],
  rosa: ['', '#ff8fb0', '#ffb9cd', '#4a0a20', 'bolhas'], ceu: ['', '#2f6fdb', '#4a83e6', '#fff', 'aneis'], dinheiro: ['Dinheiro', '#2c6e49', '#3f8a60', '#fff', 'circulo'],
};
const DESENHOS = {
  circulo: 'radial-gradient(circle at 88% 116%,var(--c2) 0 47%,transparent 47.3%)',
  faixas: 'linear-gradient(118deg,transparent 56%,var(--c2) 56.2% 72%,transparent 72.2% 79%,var(--c2) 79.2% 85%,transparent 85.2%)',
  aneis: 'radial-gradient(circle at 100% 100%,var(--c2) 0 20%,transparent 20.3% 31%,var(--c2) 31.3% 43%,transparent 43.3% 54%,var(--c2) 54.3% 58%,transparent 58.3%)',
  bolhas: 'radial-gradient(circle at 74% 112%,var(--c2) 0 30%,transparent 30.3%),radial-gradient(circle at 104% 62%,var(--c2) 0 24%,transparent 24.3%)',
};
const CATEGORIAS = {
  mercado: ['Mercado', 'M3 4h2.5l2.4 11h10l2.1-8H6.5M9 20h.01M17 20h.01'],
  comida: ['Comida', 'M7 3v7a2 2 0 0 0 2-2V3M7 3v18M5 3v5a2 2 0 0 0 2 2M17 21v-7h-3c0-5 1-10 3-11v18'],
  transporte: ['Transporte', 'M4 16v-4l2-6h12l2 6v4zM4 12h16M7 16v3M17 16v3'],
  combustivel: ['Combustível', 'M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3.5 20h12M5 10h9M14 12h2a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0 3 0V9l-3-3'],
  casa: ['Casa', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'],
  saude: ['Saúde', 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z'],
  lazer: ['Lazer', 'M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10'],
  compras: ['Compras', 'M5 8h14l1 12H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4'],
  assinaturas: ['Assinaturas', 'M20 8a8 8 0 0 0-14-2L4 8M4 4v4h4M4 16a8 8 0 0 0 14 2l2-2M20 20v-4h-4'],
  outros: ['Outros', 'M6 12h.01M12 12h.01M18 12h.01'],
};
const ico = (d, t = 22) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const I = { mais: 'M12 5v14M5 12h14', volta: 'M15 5l-7 7 7 7', vai: 'M9 5l7 7-7 7', carteira: 'M4 7h15a1 1 0 0 1 1 1v11H5a1 1 0 0 1-1-1V6a2 2 0 0 1 2-2h11M20 11h-4a2 2 0 0 0 0 4h4', barras: 'M5 20v-7M12 20V5M19 20v-10', lista: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', ajustes: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', arquivo: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M12 11v6M9.5 14.5L12 17l2.5-2.5', olho: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', porco: 'M4 12a7 6 0 0 1 7-6h3l3-2v3.5a6 6 0 0 1 2 2.5h1.5v4H18a7 7 0 0 1-2 2.3V20h-3v-1.5h-3V20H7v-2.6A6 6 0 0 1 4 12zM15.5 11h.01M9.5 9.5h3', lapis: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', x: 'M6 6l12 12M18 6L6 18', desce: 'M12 4v14M6 12l6 6 6-6', sobe: 'M12 20V6M6 12l6-6 6 6', troca: 'M4 9h15M15 5l4 4-4 4M20 16H5M9 12l-4 4 4 4' };
const cat = id => CATEGORIAS[id] || CATEGORIAS.outros;
const tema = c => TEMAS[c.tema] || TEMAS.rosa;
const cores = c => { const t = tema(c); return `--c:${t[1]};--c2:${t[2]};--ct:${t[3]};--d:${DESENHOS[t[4]]}`; };

let dados = Store.vazio(), usuario = null, situacao = 'ok', pronto = false, modo = 'entrar', mesVisto = null, telaAnterior = null;
const cartao = id => dados.cartoes.find(c => c.id === id);
const conta = id => dados.contas.find(c => c.id === id);
const origem = p => cartao(p.cartao) || conta(p.conta);
// Efeito de um movimento no saldo de uma conta.
const efeito = (m, id) => (m.conta === id ? (m.tipo === 'entrada' ? m.valor : -m.valor) : 0) + (m.tipo === 'transferencia' && m.destino === id ? m.valor : 0);
// Cofrinho é uma conta com meta: guardar e retirar são transferências, e ele não paga compras.
const normais = () => dados.contas.filter(c => !c.meta);
const cofrinhos = () => dados.contas.filter(c => c.meta);
// Um lançamento por mês para o que se repete; os futuros aparecem como previstos.
const movimentos = () => dados.movimentos.flatMap(m => m.mensal ? Fatura.repeticoes(m).map(data => ({ ...m, data })) : [m]);
const saldo = c => movimentos().reduce((s, m) => s + (m.data <= Fatura.hoje() ? efeito(m, c.id) : 0), c.saldo);
const ehGasto = m => m.tipo === 'saida' && !['fatura', 'transferencia'].includes(m.categoria);
const res = c => Fatura.resumo(c, dados.compras);

function gravar(msg, desfazer) {
  const ok = Store.salvar(dados);
  desenhar();
  avisar(ok ? msg : 'Não deu para salvar neste navegador. Saia da aba anônima e tente de novo.', ok && desfazer);
}
let relogio;
function avisar(msg, desfazer) {
  clearTimeout(relogio);
  toastEl.textContent = msg;
  if (desfazer) {
    const b = document.createElement('button');
    b.textContent = 'Desfazer';
    b.onclick = () => { dados = desfazer; gravar('Desfeito'); };
    toastEl.append(b);
  }
  toastEl.classList.add('on');
  relogio = setTimeout(() => toastEl.classList.remove('on'), desfazer ? 7000 : msg.length > 30 ? 5000 : 3000);
}
const copia = () => JSON.parse(JSON.stringify(dados));

const medidor = (usado, limite) => {
  const p = limite ? Math.min(100, Math.max(0, usado / limite * 100)) : 0;
  return `<span class="medidor"><i style="width:${p}%"></i></span>`;
};
const rotuloTipo = p => p.mensal ? (!p.fim ? ', todo mês' : p.conta ? '' : ', assinatura encerrada') : p.parcelas > 1 ? `, em ${p.parcelas}x` : '';
// Com "antes" (gastos do mês anterior), diz quanto cada categoria mudou. Mês ainda aberto só mostra o valor de referência.
function compara(v, antes, mes, aberto) {
  if (aberto) return antes ? `Em ${mes}: ${brl(antes)}` : `Nada em ${mes}`;
  if (!antes) return `Nada em ${mes}`;
  const p = Math.round((v / antes - 1) * 100);
  return p ? `${oculto ? '' : brl(Math.abs(v - antes)) + ' '}a ${p > 0 ? 'mais' : 'menos'} que em ${mes} (${p > 0 ? '+' : ''}${p}%)` : `Igual a ${mes}`;
}
const listaCats = (porCat, c) => {
  const todas = Object.entries({ ...Object.fromEntries(Object.keys(c?.antes || {}).map(id => [id, 0])), ...porCat }).sort((a, b) => b[1] - a[1]), soma = todas.reduce((s, x) => s + x[1], 0);
  return `<ul class="cats">${todas.map(([id, v]) => `<li><span>${esc(cat(id)[0])} <small>${v ? (Math.round(v / soma * 100) || 'menos de 1') + '%' : ''}</small></span><b>${brl(v)}</b>${v ? `<i style="width:${v / todas[0][1] * 100}%"></i>` : ''}${c ? `<small class="compara">${compara(v, c.antes[id] || 0, c.mes, c.aberto)}</small>` : ''}</li>`).join('')}</ul>`;
};
// Uma linha por compra; assinatura vira uma linha por cobrança já feita.
const lancamentos = () => dados.compras.flatMap(p => {
  if (!p.mensal) return [{ p, data: p.data }];
  const feitas = Fatura.parcelas(cartao(p.cartao), p).filter(x => !x.prevista);
  return feitas.length ? feitas.map(x => ({ p, data: x.data })) : [{ p, data: p.data }];
}).concat(movimentos().filter(m => ehGasto(m) && (!m.mensal || m.data <= Fatura.hoje())).map(p => ({ p, data: p.data }))).sort((a, b) => b.data.localeCompare(a.data) || (b.p.criada || 0) - (a.p.criada || 0));
// Limites por categoria: ajustes com id "limite-<categoria>". Valem todo mês e contam pela data da compra, não pela fatura.
const LIMITE = 'limite-';
const limiteDe = id => dados.ajustes.find(a => a.id === LIMITE + id)?.valor || 0;
const gastoPorCategoria = () => {
  const hoje = Fatura.hoje(), soma = {};
  for (const { p, data } of lancamentos()) if (data <= hoje && data.startsWith(hoje.slice(0, 7))) soma[p.categoria] = (soma[p.categoria] || 0) + p.valor;
  return soma;
};
const comSobra = (msg, id, data) => {
  const limite = limiteDe(id), hoje = Fatura.hoje();
  if (!limite || data > hoje || !data.startsWith(hoje.slice(0, 7))) return msg;
  const sobra = limite - (gastoPorCategoria()[id] || 0);
  return `${msg}. ${sobra < 0 ? `Passou ${brl(-sobra)} do limite de` : `Sobram ${brl(sobra)} em`} ${cat(id)[0]}.`;
};
// "max" mostra só os mais usados, com atalho para o Resumo.
function blocoLimites(max = 99) {
  const gasto = gastoPorCategoria(), l = Object.keys(CATEGORIAS).filter(limiteDe).map(id => ({ id, limite: limiteDe(id), usado: gasto[id] || 0 })).sort((a, b) => b.usado / b.limite - a.usado / a.limite);
  const cabe = l.length < Object.keys(CATEGORIAS).length;
  return `<div class="titulo"><h2>Limites de ${nomeMes(Fatura.hoje().slice(0, 7))}</h2>${l.length > max ? '<a href="#resumo">Ver todos</a>' : ''}</div>
  ${l.length ? `<ul class="lista">${l.slice(0, max).map(({ id, limite, usado }) => `<li><button class="linha" data-limite="${id}"><span class="ic">${ico(cat(id)[1])}</span><span class="tx limitado${usado > limite ? ' passou' : ''}">
    <span><b>${cat(id)[0]}</b><b class="val">${brl(Math.abs(limite - usado))}</b></span>${medidor(usado, limite)}<span><small>Gastou ${brl(usado)} de ${brl(limite)}</small><small>${usado > limite ? 'acima' : 'livres'}</small></span></span></button></li>`).join('')}</ul>` : ''}
  ${cabe ? `<button class="novo-limite" data-acao="novo-limite">${ico(I.mais)}${l.length ? 'Adicionar limite' : 'Limitar gastos de uma categoria'}</button>` : ''}`;
}
const quantoFalta = c => { const falta = c.meta - saldo(c); return falta > 0 ? `Faltam ${brl(falta)}` : 'Meta alcançada!'; };
// Com valor guardado todo mês, estima quando o cofrinho enche.
function ritmo(c) {
  const falta = c.meta - saldo(c), hoje = Fatura.hoje();
  const porMes = dados.movimentos.reduce((s, m) => s + (m.mensal && (!m.fim || m.fim > hoje) ? efeito(m, c.id) : 0), 0);
  if (falta <= 0 || porMes <= 0) return '';
  const n = Math.ceil(falta / porMes), jaEsteMes = movimentos().some(m => m.mensal && m.data.startsWith(hoje.slice(0, 7)) && m.data > hoje && efeito(m, c.id) > 0);
  return n > 600 ? '' : ` Guardando ${brl(porMes)} por mês, completa em ${nomeMes(Fatura.somaMes(hoje.slice(0, 7), jaEsteMes ? n - 1 : n))}.`;
}
function blocoCofrinhos() {
  const l = cofrinhos();
  return `<div class="titulo"><h2>Cofrinhos</h2>${l.length > 1 ? `<b>${brl(l.reduce((t, c) => t + saldo(c), 0))}</b>` : ''}</div>
  ${l.length ? `<ul class="lista">${l.map(c => `<li><a class="linha" href="#conta-${esc(c.id)}"><span class="ic">${ico(I.porco)}</span><span class="tx limitado">
    <span><b>${esc(c.nome)}</b><b class="val">${brl(saldo(c))}</b></span>${medidor(saldo(c), c.meta)}<span><small>${quantoFalta(c)}</small><small>${Math.max(0, Math.floor(saldo(c) / c.meta * 100))}%</small></span></span></a></li>`).join('')}</ul>` : ''}
  <button class="novo-limite" data-acao="novo-cofrinho">${ico(I.mais)}${l.length ? 'Criar cofrinho' : 'Guardar dinheiro para um objetivo'}</button>`;
}
const plastico = c => `<div class="plastico" style="${cores(c)}"><b>${esc(c.nome || 'Seu cartão')}</b><span class="chip"></span><span class="num">${c.final ? '•••• ' + esc(c.final) : ''}</span></div>`;
const linhaCompra = (p, extra) => `<li><button class="linha${extra.prevista ? ' prevista' : ''}" ${p.conta ? `data-mov="${esc(p.id)}" data-dia="${esc(p.data)}"` : `data-compra="${esc(p.id)}"`}><span class="ic">${ico(cat(p.categoria)[1])}</span><span class="tx"><b>${esc(p.nome)}</b><small>${esc(extra.sub)}</small></span><b class="val">${brl(extra.valor)}</b></button></li>`;

const topoInicio = () => `<header class="marca"><b>Twixo</b>${situacao === 'ok' ? '' : `<span role="status">${situacao === 'offline' ? 'Sem internet. Salvo neste aparelho.' : 'Falha ao sincronizar. Salvo neste aparelho.'}</span>`}${dados.cartoes.length + dados.contas.length ? `<button class="redondo" data-acao="ocultar" aria-pressed="${oculto}" aria-label="Esconder valores">${ico(I.olho + (oculto ? 'M4 4l16 16' : ''))}</button>` : ''}</header>`;
// Faturas fechadas que vencem em até 5 dias, ou que já venceram.
const DIA = 864e5;
function lembretes(rs) {
  return rs.filter(([, r]) => ['fechada', 'atrasada'].includes(r.situacao(r.foco))).map(([c, r]) => ({ c, total: r.total(r.foco), dias: Math.round((Date.parse(Fatura.dataVencimento(c, r.foco)) - Date.parse(Fatura.hoje())) / DIA) }))
    .filter(x => x.dias <= 5).sort((a, b) => a.dias - b.dias)
    .map(({ c, total, dias }) => `<a class="aviso lembrete${dias < 0 ? ' atrasada' : ''}" href="#cartao-${esc(c.id)}"><span>Fatura ${esc(c.nome)} ${dias < 0 ? `venceu há ${-dias} ${dias < -1 ? 'dias' : 'dia'}` : dias ? dias > 1 ? `vence em ${dias} dias` : 'vence amanhã' : 'vence hoje'}</span><b>${brl(total)}</b></a>`).join('');
}
const LOGO_GOOGLE = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
// Com "soGoogle" no config.js, a entrada não oferece e-mail e senha.
const soGoogle = !!window.TWIXO?.soGoogle;
let comGoogle = soGoogle;
async function verGoogle() {
  if (comGoogle || !Store.remoto || !await Store.temGoogle()) return;
  comGoogle = true;
  if (usuario || !$('#f-conta')) return;
  const { email, senha } = $('#f-conta').elements, antes = [email.value, senha.value], aviso = $('#f-conta .erro').textContent, foco = document.activeElement?.id;
  desenhar();
  $('#c-email').value = antes[0]; $('#c-senha').value = antes[1]; $('#f-conta .erro').textContent = aviso;
  if (foco) document.getElementById(foco)?.focus();
}
async function entrarGoogle() {
  try { await Store.google(); } catch (e) { $('.entrar .erro').textContent = e.message; }
}
function telaEntrar() {
  const criar = modo === 'criar';
  if (soGoogle) return `<section class="vazio entrar"><div class="carteira fechada"><span class="botao-couro"></span></div>
  <h1>Twixo</h1><p>Entre para abrir sua carteira.</p>
  <button class="google" data-acao="google">${LOGO_GOOGLE}Continuar com o Google</button><p class="erro" role="alert"></p><a class="elo" href="privacidade.html">Privacidade</a></section>`;
  return `<section class="vazio entrar"><div class="carteira fechada"><span class="botao-couro"></span></div>
  <h1>Twixo</h1><p>${criar ? 'Crie sua conta para usar a mesma carteira em qualquer aparelho.' : 'Entre para abrir sua carteira.'}</p>
  ${comGoogle ? `<button class="google" data-acao="google">${LOGO_GOOGLE}Continuar com o Google</button><p class="ou"><span>ou</span></p>` : ''}
  <form id="f-conta" novalidate><label>E-mail<input id="c-email" name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
  <label>Senha<input id="c-senha" name="senha" type="password" autocomplete="${criar ? 'new-password' : 'current-password'}" ${criar ? 'placeholder="Pelo menos 8 caracteres"' : ''}></label>
  <p class="erro" role="alert"></p><p class="dica" role="status"></p>
  <button class="pri">${criar ? 'Criar conta' : 'Entrar'}</button></form>
  <button class="elo" data-acao="trocar-modo">${criar ? 'Já tenho conta' : 'Criar conta'}</button>${criar ? '' : '<button class="elo" data-acao="esqueci">Esqueci a senha</button>'}<br><a class="elo" href="privacidade.html">Privacidade</a></section>`;
}
function telaInicio() {
  if (!dados.cartoes.length && !dados.contas.length) return `${topoInicio()}
    <section class="vazio"><div class="carteira fechada"><span class="botao-couro"></span></div>
    <h1>Sua carteira está vazia</h1><p>Adicione um cartão para acompanhar limite e fatura, ou uma conta para acompanhar o saldo. Os limites por categoria ficam no Resumo.</p>
    <button class="pri" data-acao="novo-cartao">${ico(I.mais)}Adicionar cartão</button><br><button class="elo" data-acao="nova-conta">Adicionar conta</button></section>`;
  const rs = dados.cartoes.map(c => [c, res(c)]);
  const total = rs.reduce((s, [, r]) => s + r.total(r.foco), 0);
  const livre = rs.reduce((s, [, r]) => s + r.livre, 0), emConta = normais().reduce((s, c) => s + saldo(c), 0);
  const recentes = lancamentos().filter(x => x.data <= Fatura.hoje()).slice(0, 8);
  return `${topoInicio()}
  ${dados.exemplo ? `<div class="aviso"><span>Dados de exemplo</span><button data-acao="zerar">Começar do zero</button></div>` : ''}
  ${lembretes(rs)}
  <div class="duas"><section>
    <h1 class="soma"><span>Faturas a pagar</span>${brl(total)}</h1>
    <p class="sub">${[normais().length ? `<b>${brl(emConta)}</b> nas contas` : '', rs.length ? livre >= 0 ? `<b>${brl(livre)}</b> livres nos cartões` : `<b>${brl(-livre)}</b> acima do limite` : ''].filter(Boolean).join(' e ') || 'Adicione um cartão ou uma conta para anotar gastos'}.</p>
    <div class="carteira"><ul>${rs.map(([c, r]) => {
      const s = r.situacao(r.foco), v = Fatura.dataVencimento(c, r.foco);
      return `<li><a class="cartao" href="#cartao-${esc(c.id)}" style="${cores(c)}">
        <span class="l1"><b>${esc(c.nome)}</b><b>${brl(r.livre)}</b></span>
        <span class="l2"><span>Fatura ${brl(r.total(r.foco))}${s === 'atrasada' ? ', atrasada' : ''}</span><span>${r.livre < 0 ? 'acima do limite' : 'livres'}</span></span>
        ${medidor(r.usado, c.limite)}<span class="l2 vence">${s === 'atrasada' ? 'Venceu' : 'Vence'} em ${curta(v)}</span></a></li>`;
    }).join('')}</ul>
    <button class="bolso" data-acao="novo-cartao">${ico(I.mais)}Adicionar cartão</button></div>
  </section><section>
    <h2>Contas</h2>
    <div class="contas">${normais().map(c => `<a class="conta" href="#conta-${esc(c.id)}" style="${cores(c)}"><span>${esc(c.nome)}</span><b>${brl(saldo(c))}</b></a>`).join('')}<button class="conta nova" data-acao="nova-conta">${ico(I.mais)}Adicionar conta</button></div>
    ${blocoCofrinhos()}
    ${blocoLimites(3)}
    <div class="titulo"><h2>Últimas compras</h2>${recentes.length ? '<a href="#compras">Ver todas</a>' : ''}</div>
    ${recentes.length ? `<ul class="lista">${recentes.map(({ p, data }) => linhaCompra(p, { valor: p.valor, sub: `${dataRelativa(data)}, ${origem(p)?.nome || ''}${rotuloTipo(p)}` })).join('')}</ul>` : `<p class="nada">Nenhuma compra ainda. Toque no + para anotar a primeira.</p>`}
  </section></div>`;
}

const SITUACAO = {
  aberta: (c, k) => `Aberta. Fecha em ${curta(Fatura.dataFechamento(c, k))} e vence em ${curta(Fatura.dataVencimento(c, k))}.`,
  fechada: (c, k) => `Fechada. Vence em ${curta(Fatura.dataVencimento(c, k))}.`,
  atrasada: (c, k) => `Atrasada. Venceu em ${curta(Fatura.dataVencimento(c, k))}.`,
  paga: () => 'Paga. O limite dela já voltou.',
  futura: (c, k) => `Futura. Vence em ${curta(Fatura.dataVencimento(c, k))}.`,
  vazia: () => 'Sem compras nesta fatura.',
};
function telaCartao(c) {
  const r = res(c), k = mesVisto || r.foco, itens = r.itens(k), total = r.total(k), s = r.situacao(k);
  const porCat = {};
  for (const p of itens) if (!p.prevista) porCat[p.compra.categoria] = (porCat[p.compra.categoria] || 0) + p.valor;
  const previsto = r.previsto(k);
  itens.sort((a, b) => b.data.localeCompare(a.data) || (b.compra.criada || 0) - (a.compra.criada || 0));
  return `
  <nav class="topo"><a class="redondo" href="#inicio" aria-label="Voltar para a carteira">${ico(I.volta)}</a><h1>${esc(c.nome)}</h1>
  <button class="redondo" data-acao="editar-cartao" aria-label="Editar cartão">${ico(I.lapis, 20)}</button></nav>
  <div class="duas"><section>
    ${plastico(c)}
    <div class="limite"><div class="par"><span><small>${r.livre < 0 ? 'Acima do limite' : 'Limite livre'}</small><b class="grande">${brl(Math.abs(r.livre))}</b></span><span class="dir"><small>Usado</small><b>${brl(r.usado)}</b></span></div>
    ${medidor(r.usado, c.limite)}<small>Limite total de ${brl(c.limite)}</small></div>
    <button class="novo-limite" data-acao="importar">${ico(I.arquivo)}Importar fatura do banco</button>
    ${Object.keys(porCat).length ? `<div class="gastos"><h2>Para onde foi</h2>${listaCats(porCat)}</div>` : ''}
  </section><section>
    <div class="fatura ${s}"><div class="meses"><button class="redondo" data-mes="-1" aria-label="Fatura anterior">${ico(I.volta)}</button><h2>Fatura de ${nomeMes(k)}</h2><button class="redondo" data-mes="1" aria-label="Próxima fatura">${ico(I.vai)}</button></div>
    <b class="total">${brl(total)}</b><p>${SITUACAO[s](c, k)}</p>${previsto ? `<p>Mais ${brl(previsto)} de assinaturas previstas.</p>` : ''}
    ${s === 'fechada' || s === 'atrasada' ? `<button class="sec" data-acao="pagar">Marcar como paga</button>` : s === 'paga' ? `<button class="sec" data-acao="despagar">Desmarcar pagamento</button>` : ''}</div>
    ${itens.length ? `<ul class="lista">${itens.map(p => linhaCompra(p.compra, { valor: p.valor, prevista: p.prevista, sub: (p.prevista ? `Prevista para ${curta(p.data)}` : dataRelativa(p.data)) + (p.compra.mensal && !p.prevista ? ', todo mês' : '') + (p.total > 1 ? `, parcela ${p.numero} de ${p.total}` : '') })).join('')}</ul>` : `<p class="nada">Nenhuma compra nesta fatura.</p>`}
  </section></div>`;
}

function telaConta(c) {
  const k = mesVisto || Fatura.hoje().slice(0, 7), s = saldo(c);
  const movs = movimentos().filter(m => m.data.startsWith(k) && efeito(m, c.id)).sort((a, b) => b.data.localeCompare(a.data) || (b.criada || 0) - (a.criada || 0));
  const entrou = movs.reduce((t, m) => t + Math.max(0, efeito(m, c.id)), 0), saiu = movs.reduce((t, m) => t - Math.min(0, efeito(m, c.id)), 0);
  const linha = m => {
    const v = efeito(m, c.id), pago = m.fatura && cartao(m.fatura.split(':')[0]);
    const quem = m.tipo === 'transferencia' ? (m.conta === c.id ? `, para ${conta(m.destino)?.nome || 'conta removida'}` : `, de ${conta(m.conta)?.nome || 'conta removida'}`) : '';
    const futuro = m.data > Fatura.hoje();
    const dentro = `<span class="ic">${ico(m.tipo === 'transferencia' || m.categoria === 'transferencia' ? I.troca : m.tipo === 'entrada' ? I.desce : m.categoria === 'fatura' ? I.carteira : cat(m.categoria)[1])}</span><span class="tx"><b>${esc(m.nome)}</b><small>${esc((futuro ? 'Previsto para ' + curta(m.data) : dataRelativa(m.data)) + quem + (m.mensal ? ', todo mês' : ''))}</small></span><b class="val${v > 0 ? ' entra' : ''}">${v > 0 ? '+' : ''}${brl(v)}</b>`;
    return `<li>${pago ? `<a class="linha" href="#cartao-${esc(pago.id)}">${dentro}</a>` : `<button class="linha${futuro ? ' prevista' : ''}" data-mov="${esc(m.id)}" data-dia="${esc(m.data)}">${dentro}</button>`}</li>`;
  };
  return `
  <nav class="topo"><a class="redondo" href="#inicio" aria-label="Voltar para a carteira">${ico(I.volta)}</a><h1>${esc(c.nome)}</h1>
  <button class="redondo" data-acao="editar-conta" aria-label="Editar ${c.meta ? 'cofrinho' : 'conta'}">${ico(I.lapis, 20)}</button></nav>
  <div class="duas"><section>
    <div class="saldo" style="${cores(c)}"><span>${c.meta ? 'Guardado' : 'Saldo hoje'}</span><b>${brl(s)}</b></div>
    ${c.meta ? `<div class="limite">${medidor(s, c.meta)}<small>${quantoFalta(c)}${s < c.meta ? ` para chegar em ${brl(c.meta)}.${ritmo(c)}` : ''}</small></div>
    <div class="acoes"><button data-acao="guardar">${ico(I.desce)}Guardar</button><button data-acao="retirar">${ico(I.sobe)}Retirar</button></div>` : `<div class="acoes"><button data-acao="entrada">${ico(I.desce)}Recebi</button><button data-acao="saida">${ico(I.sobe)}Gastei</button>${dados.contas.length > 1 ? `<button data-acao="transferir">${ico(I.troca)}Transferir</button>` : ''}</div><button class="novo-limite" data-acao="importar">${ico(I.arquivo)}Importar extrato do banco</button>`}
  </section><section>
    <div class="fatura mes"><div class="meses"><button class="redondo" data-mes="-1" aria-label="Mês anterior">${ico(I.volta)}</button><h2>${nomeMes(k)[0].toUpperCase() + nomeMes(k).slice(1)}</h2><button class="redondo" data-mes="1" aria-label="Próximo mês">${ico(I.vai)}</button></div>
    <div class="par"><span><small>Entrou</small><b>${brl(entrou)}</b></span><span class="dir"><small>Saiu</small><b>${brl(saiu)}</b></span></div></div>
    ${movs.length ? `<ul class="lista">${movs.map(linha).join('')}</ul>` : '<p class="nada">Nada entrou nem saiu neste mês.</p>'}
  </section></div>`;
}
const metaValor = () => dados.ajustes.find(a => a.id === 'meta')?.valor || 0;
let mesResumo = null, busca = { texto: '', cartao: '', categoria: '', max: 60 };
function telaResumo() {
  const rs = dados.cartoes.map(c => [c, res(c)]);
  const atual = rs.map(([, r]) => r.atual).sort()[0] || Fatura.hoje().slice(0, 7), k = mesResumo || atual, meta = metaValor();
  // Cartão conta no mês em que a fatura vence; gasto pela conta, no mês em que saiu.
  const lancados = movimentos(), gastosConta = m => lancados.filter(x => ehGasto(x) && x.data.startsWith(m));
  const doMes = m => rs.reduce((s, [, r]) => s + r.total(m) + r.previsto(m), 0) + gastosConta(m).reduce((s, x) => s + x.valor, 0);
  const meses = Array.from({ length: 8 }, (_, i) => Fatura.somaMes(atual, i - 4)).map(m => [m, doMes(m)]);
  const topo = Math.max(meta, ...meses.map(m => m[1]), 1), total = doMes(k), categorias = mes => {
    const soma = {};
    for (const [, r] of rs) for (const p of r.itens(mes)) soma[p.compra.categoria] = (soma[p.compra.categoria] || 0) + p.valor;
    for (const m of gastosConta(mes)) soma[m.categoria] = (soma[m.categoria] || 0) + m.valor;
    return soma;
  }, porCat = categorias(k), anterior = Fatura.somaMes(k, -1), totalAntes = doMes(anterior), aberto = k >= atual;
  const sobra = meta - total;
  const fontes = [...rs.map(([c, r]) => [c, r.total(k) + r.previsto(k), 'cartao', 'Cartão']), ...dados.contas.map(c => [c, gastosConta(k).reduce((s, m) => s + (m.conta === c.id ? m.valor : 0), 0), 'conta', 'Conta'])].filter(x => x[1]);
  return `<h1 class="pagina">Resumo</h1>
  <div class="duas"><section>
    <h2 class="soma menor"><span>Gastos de ${nomeMes(k)}</span>${brl(total)}</h2>
    <p class="sub">${meta ? sobra >= 0 ? `Ainda cabem <b>${brl(sobra)}</b> na sua meta de ${brl(meta)}.` : `Passou <b>${brl(-sobra)}</b> da sua meta de ${brl(meta)}.` : 'Defina uma meta para saber quanto ainda pode gastar no mês.'}</p>
    ${total && totalAntes ? `<p class="sub">${compara(total, totalAntes, nomeMes(anterior), aberto)}.</p>` : ''}
    <div class="grafico" role="group" aria-label="Gastos por mês">${meta ? `<i class="meta" style="bottom:calc(28px + ${meta / topo} * 170px)"><small>Meta</small></i>` : ''}${meses.map(([m, v]) => `<button data-resumo="${m}" aria-pressed="${m === k}" aria-label="${nomeMes(m)}: ${brl(v)}" title="${nomeMes(m)}: ${brl(v)}"><i class="${m > atual ? 'depois' : ''}" style="height:${v ? Math.max(3, v / topo * 170) : 0}px"></i><small>${MESES[m.slice(5) - 1].slice(0, 3)}</small></button>`).join('')}</div>
    <p class="dica">De ${nomeMes(Fatura.somaMes(atual, 1))} em diante, é o que já está comprometido. Compra no cartão conta no mês em que a fatura vence.</p>
    <button class="sec claro" data-acao="meta">${meta ? 'Mudar meta' : 'Definir meta do mês'}</button>
    ${blocoLimites()}
    <p class="dica">Os limites contam no dia da compra, em qualquer cartão ou conta. Compra parcelada conta inteira.</p>
  </section><section>
    ${total ? `<h2>Para onde foi</h2>${listaCats(porCat, totalAntes ? { antes: categorias(anterior), mes: nomeMes(anterior), aberto } : null)}<h2>De onde saiu</h2><ul class="lista">${fontes.map(([c, v, tela, tipo]) => `<li><a class="linha" href="#${tela}-${esc(c.id)}"><span class="mini" style="${cores(c)}"></span><span class="tx"><b>${esc(c.nome)}</b><small>${tipo}</small></span><b class="val">${brl(v)}</b></a></li>`).join('')}</ul>` : '<p class="nada">Nenhum gasto neste mês.</p>'}
  </section></div>`;
}
const opcoesOrigem = (sel, soCartoes) => [['Cartões', dados.cartoes], ['Contas', soCartoes ? [] : normais()]].map(([g, l]) => l.length ? `<optgroup label="${g}">${l.map(c => `<option value="${esc(c.id)}" ${c.id === sel ? 'selected' : ''}>${esc(c.nome)}${c.final ? ' final ' + esc(c.final) : ''}</option>`).join('')}</optgroup>` : '').join('');
const simples = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function achadas() {
  const t = simples(busca.texto.trim());
  return lancamentos().filter(({ p }) => (!busca.cartao || (p.cartao || p.conta) === busca.cartao) && (!busca.categoria || p.categoria === busca.categoria) && (!t || simples(p.nome).includes(t)));
}
function resultado() {
  const l = achadas(); let mes = '';
  if (!l.length) return `<p class="nada">${lancamentos().length ? 'Nenhuma compra encontrada. Tente outra palavra ou tire os filtros.' : 'Nenhuma compra ainda. Toque no + para anotar a primeira.'}</p>`;
  const somaMes = {}; for (const { p, data } of l) { const m = data.slice(0, 7); somaMes[m] = (somaMes[m] || 0) + p.valor; }
  return l.slice(0, busca.max).map(({ p, data }) => {
    const m = data.slice(0, 7), abre = m === mes ? '' : `${mes ? '</ul>' : ''}<div class="titulo"><h2>${nomeMes(m)[0].toUpperCase() + nomeMes(m).slice(1)}</h2><b>${brl(somaMes[m])}</b></div><ul class="lista">`;
    mes = m;
    return abre + linhaCompra(p, { valor: p.valor, sub: `${dataRelativa(data)}, ${origem(p)?.nome || ''}${rotuloTipo(p)}` });
  }).join('') + '</ul>' + (l.length > busca.max ? '<button class="sec claro" data-acao="mais">Mostrar mais compras</button>' : '');
}
function telaCompras() {
  return `<h1 class="pagina">Compras</h1><div class="busca">
  <input id="b-texto" type="search" placeholder="Buscar pelo nome" aria-label="Buscar pelo nome" value="${esc(busca.texto)}">
  <select id="b-cartao" aria-label="Cartão ou conta"><option value="">Cartões e contas</option>${opcoesOrigem(busca.cartao)}</select>
  <select id="b-categoria" aria-label="Categoria"><option value="">Todas as categorias</option>${Object.entries(CATEGORIAS).map(([id, k]) => `<option value="${id}" ${id === busca.categoria ? 'selected' : ''}>${k[0]}</option>`).join('')}</select></div>
  <div id="resultado">${resultado()}</div>`;
}
app.addEventListener('input', ev => {
  const campo = { 'b-texto': 'texto', 'b-cartao': 'cartao', 'b-categoria': 'categoria' }[ev.target.id];
  if (campo) { busca[campo] = ev.target.value; busca.max = 60; $('#resultado').innerHTML = resultado(); }
});

/* Avisos de fatura no celular */
let avisosLigados = false;
const ehIphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalado = navigator.standalone || matchMedia('(display-mode:standalone)').matches;
const podeAvisar = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:';
async function verAvisos() {
  if (!podeAvisar || !usuario) return;
  const s = await Store.avisos.atual().catch(() => null), antes = avisosLigados;
  avisosLigados = !!s && Notification.permission === 'granted';
  if (avisosLigados !== antes && location.hash === '#ajustes' && !sheet.open) desenhar();
}
function blocoAvisos() {
  if (!usuario) return '';
  const passo = !podeAvisar ? `<p>${ehIphone && !instalado ? 'No iPhone, os avisos funcionam com o Twixo instalado. No Safari, toque em Compartilhar e em <b>Adicionar à Tela de Início</b>. Depois abra o app por lá e volte aqui.' : 'Este navegador não recebe avisos. Tente pelo celular.'}</p>`
    : Notification.permission === 'denied' ? '<p>Os avisos do Twixo estão bloqueados neste aparelho. Libere as notificações nas configurações do celular ou do navegador e volte aqui.</p>'
    : avisosLigados ? '<p>Ligados neste aparelho. Você recebe um aviso 3 dias antes de cada fatura vencer e outro no dia.</p><div class="botoes"><button class="sec claro" data-acao="testar-aviso">Enviar um teste</button><button class="sec claro" data-acao="desligar-avisos">Desligar</button></div>'
    : '<p>Receba um aviso 3 dias antes de cada fatura vencer e outro no dia, mesmo com o app fechado.</p><button class="sec claro" data-acao="ligar-avisos">Ligar avisos</button>';
  return `<h2>Avisos de fatura</h2><div class="bloco">${passo}</div>`;
}
async function mexerAvisos(botao, oQue) {
  botao.disabled = true;
  try {
    if (oQue === 'ligar') {
      if (await Notification.requestPermission() !== 'granted') { desenhar(); return avisar('Sem a permissão, o celular não mostra os avisos.'); }
      await Store.avisos.ligar(); avisosLigados = true; desenhar();
      avisar((await Store.avisos.testar().catch(() => ({}))).enviados ? 'Avisos ligados. Enviamos um de teste.' : 'Avisos ligados');
    } else if (oQue === 'testar') avisar((await Store.avisos.testar()).enviados ? 'Teste enviado' : 'O teste não saiu. Desligue os avisos e ligue de novo.');
    else { await Store.avisos.desligar(); avisosLigados = false; desenhar(); avisar('Avisos desligados'); }
  } catch { avisar('Não deu certo agora. Confira a internet e tente de novo.'); verAvisos(); }
  botao.disabled = false;
}

// Dentro da prévia o navegador não deixa baixar arquivos.
const podeBaixar = self === top;
function telaAjustes() {
  const meta = metaValor();
  return `<h1 class="pagina">Ajustes</h1><div class="estreita">
  ${usuario ? `<h2>Sua conta no Twixo</h2><div class="bloco"><p>Você entrou como <b>${esc(usuario.email)}</b>.</p><button class="sec claro" data-acao="conta">Sair</button></div>` : ''}
  <h2>Meta do mês</h2><div class="bloco"><p>${meta ? `Você quer gastar até <b>${brl(meta)}</b> por mês.` : 'Escolha quanto você quer gastar por mês, somando cartões e contas.'}</p><button class="sec claro" data-acao="meta">${meta ? 'Mudar meta' : 'Definir meta'}</button></div>
  ${blocoAvisos()}
  ${dados.cartoes.length + normais().length ? `<h2>Importar do banco</h2><div class="bloco"><p>Traga a fatura ou o extrato em CSV ou OFX. O arquivo é lido no seu aparelho e você confere tudo antes de salvar.</p><button class="sec claro" data-acao="importar">Escolher arquivo</button></div>` : ''}
  <h2>Seus dados</h2><div class="bloco">${podeBaixar ? `<p>Baixe as compras em planilha ou guarde uma cópia de tudo.${usuario ? '' : ' Os dados ficam só neste navegador, então vale guardar uma cópia de vez em quando.'}</p><div class="botoes"><button class="sec claro" data-acao="planilha">Baixar planilha</button><button class="sec claro" data-acao="copia">Baixar cópia</button><button class="sec claro" data-acao="restaurar">Restaurar cópia</button></div><input type="file" id="arquivo" accept=".json,application/json" hidden>` : '<p>Os dados desta prévia ficam só neste navegador.</p>'}</div></div>`;
}
function baixar(nome, tipo, texto) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.href = url; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function planilha() {
  // Texto que começa com = + - @ viraria fórmula na planilha.
  const cel = v => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const linhas = lancamentos().reverse().map(({ p, data }) =>
    [data.split('-').reverse().join('/'), p.nome, cat(p.categoria)[0], origem(p)?.nome || '', num(p.valor), p.conta ? 'Conta' : p.mensal ? 'Todo mês' : (p.parcelas || 1) + 'x'].map(cel).join(';'));
  baixar(`twixo-compras-${Fatura.hoje()}.csv`, 'text/csv;charset=utf-8', '\ufeff' + ['Data;Compra;Categoria;Cartão ou conta;Valor;Pagamento', ...linhas].join('\r\n'));
}
function lerCopia(texto) {
  const d = Store.normalizar(JSON.parse(texto)), txt = (v, n) => typeof v === 'string' && v.length > 0 && v.length <= n;
  const int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b, dt = v => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);
  const ids = new Set(d.cartoes.map(c => c.id)), idOk = v => /^[\w-]{1,40}$/.test(v);
  const deConta = new Set(d.contas.map(c => c.id));
  const ok = (d.cartoes.length || d.contas.length) && deConta.size === d.contas.length && new Set(d.movimentos.map(m => m.id)).size === d.movimentos.length
    && d.contas.every(c => idOk(c.id) && txt(c.nome, 30) && int(c.saldo, -1e13, 1e13) && (!c.meta || int(c.meta, 1, 1e13)))
    && d.movimentos.every(m => idOk(m.id) && deConta.has(m.conta) && ['entrada', 'saida', 'transferencia'].includes(m.tipo) && txt(m.nome, 60) && int(m.valor, 1, 1e13) && dt(m.data) && (!m.fim || dt(m.fim)) && (!m.fatura || typeof m.fatura === 'string'))
    && ids.size === d.cartoes.length && new Set(d.compras.map(p => p.id)).size === d.compras.length
    && d.cartoes.every(c => idOk(c.id) && txt(c.nome, 30) && /^\d{0,4}$/.test(c.final) && int(c.limite, 1, 1e13) && int(c.fechamento, 1, 31) && int(c.vencimento, 1, 31))
    && d.compras.every(p => idOk(p.id) && ids.has(p.cartao) && txt(p.nome, 60) && int(p.valor, 1, 1e13) && int(p.parcelas, 1, 24) && dt(p.data) && (!p.fim || dt(p.fim)))
    && d.ajustes.every(a => idOk(a.id) && int(a.valor, 0, 1e13));
  if (!ok) throw new Error('formato');
  return d;
}
app.addEventListener('change', async ev => {
  if (ev.target.id !== 'arquivo' || !ev.target.files[0]) return;
  const antes = copia();
  try { dados = lerCopia(await ev.target.files[0].text()); gravar('Cópia restaurada', antes); }
  catch { avisar('Este arquivo não é uma cópia do Twixo.'); }
  ev.target.value = '';
});
function formMeta() {
  const meta = metaValor(), f = abrir('Meta do mês', `<label class="valor">Quero gastar até<span class="rs">R$<input id="m-valor" name="valor" inputmode="numeric" autocomplete="off" placeholder="0,00" value="${meta ? num(meta) : ''}"></span></label><p class="dica">Vale para tudo o que você gasta no mês, somando as faturas dos cartões e os gastos das contas.</p><button class="pri">Salvar meta</button>${meta ? '<button type="button" class="apagar">Remover meta</button>' : ''}`);
  mascara(f.elements.valor); f.elements.valor.focus();
  const por = (v, msg) => { const antes = copia(); dados.ajustes = dados.ajustes.filter(a => a.id !== 'meta'); if (v) dados.ajustes.push({ id: 'meta', valor: v }); sheet.close(); gravar(msg, antes); };
  f.onsubmit = ev => { ev.preventDefault(); const v = centavos(f.elements.valor.value); if (!v) return erro(f, 'valor', 'Informe o valor da meta.'); por(v, 'Meta salva'); };
  if (meta) f.querySelector('.apagar').onclick = () => por(0, 'Meta removida');
}
function formLimite(id) {
  const novo = !id, livres = Object.entries(CATEGORIAS).filter(([k]) => !limiteDe(k)), v = novo ? 0 : limiteDe(id), gasto = gastoPorCategoria();
  const f = abrir(novo ? 'Novo limite' : `Limite de ${cat(id)[0]}`, `
    ${novo ? `<fieldset class="chips"><legend>Categoria</legend><div>${livres.map(([k, c], i) => `<label><input type="radio" name="categoria" value="${k}" ${i ? '' : 'checked'}><span>${ico(c[1], 18)}${c[0]}</span></label>`).join('')}</div></fieldset>` : ''}
    <label class="valor">Quero gastar até<span class="rs">R$<input id="l-valor" name="valor" inputmode="numeric" autocomplete="off" placeholder="0,00" value="${v ? num(v) : ''}"></span></label>
    <p class="dica" id="l-dica"></p><button class="pri">Salvar limite</button>
    ${novo ? '' : '<div class="botoes"><button type="button" class="apagar neutro" id="l-ver">Ver compras</button><button type="button" class="apagar" id="l-remover">Remover limite</button></div>'}`);
  const e = f.elements, qual = () => id || e.categoria.value;
  const dica = () => { $('#l-dica').textContent = `Vale todo mês, até você mudar. Neste mês já foram ${brl(gasto[qual()] || 0)}.`; };
  mascara(e.valor); f.addEventListener('input', dica); dica();
  if (!novo) e.valor.focus();
  const por = (k, valor, msg) => { const antes = copia(); dados.ajustes = dados.ajustes.filter(a => a.id !== LIMITE + k); if (valor) dados.ajustes.push({ id: LIMITE + k, valor }); sheet.close(); gravar(msg, antes); };
  f.onsubmit = ev => { ev.preventDefault(); const valor = centavos(e.valor.value); if (!valor) return erro(f, 'valor', 'Informe o valor do limite.'); por(qual(), valor, 'Limite salvo'); };
  if (novo) return;
  $('#l-remover').onclick = () => por(id, 0, 'Limite removido');
  $('#l-ver').onclick = () => { busca = { texto: '', cartao: '', categoria: id, max: 60 }; sheet.close(); location.hash = 'compras'; };
}

/* Importar fatura ou extrato */
function escolherArquivo() {
  // Sem "accept": o iPhone deixa o OFX apagado quando há filtro.
  const alvo = idDaTela() || contaDaTela()?.id, campo = document.createElement('input');
  campo.type = 'file';
  campo.onchange = async () => {
    const arquivo = campo.files[0]; if (!arquivo) return;
    if (/\.pdf$/i.test(arquivo.name)) return avisar('O PDF não dá para ler. No app do banco, exporte em CSV ou OFX.');
    if (arquivo.size > 5e6) return avisar('Este arquivo é grande demais para ser uma fatura.');
    try { formImportar(Importar.ler(Importar.texto(await arquivo.arrayBuffer())), alvo); }
    catch (e) { avisar(e.message === 'vazio' ? 'Não há compras neste arquivo.' : 'Não reconheci este arquivo. Use o CSV ou OFX do banco.'); }
  };
  campo.click();
}
function formImportar({ tipo, itens }, alvo) {
  const destinos = [...(tipo === 'conta' ? [] : dados.cartoes), ...(tipo === 'cartao' ? [] : normais())];
  if (!destinos.length) return avisar(tipo === 'cartao' ? 'É uma fatura de cartão. Cadastre o cartão antes.' : 'É um extrato de conta. Cadastre a conta antes.');
  const f = abrir('Conferir antes de salvar', `<label ${destinos.length > 1 ? '' : 'hidden'}>Salvar em<select id="i-destino" name="destino">${destinos.map(c => `<option value="${esc(c.id)}" ${c.id === alvo ? 'selected' : ''}>${esc(c.nome)}${c.final ? ' final ' + esc(c.final) : ''}</option>`).join('')}</select></label>
    <div id="i-lista"></div><div class="fixo"><button class="pri"></button></div>`);
  const e = f.elements, lista = $('#i-lista'); let r, c;
  const contar = () => { const n = r.lista.filter(x => x.marcada).length, b = f.querySelector('.pri'); b.disabled = !n; b.textContent = n ? `Adicionar ${n} ${n > 1 ? 'lançamentos' : 'lançamento'}${c.limite ? ', ' + brl(r.lista.reduce((s, x) => s + (x.marcada ? Math.round(x.valor / x.parcelas) : 0), 0)) : ''}` : 'Nada para adicionar'; };
  const linha = x => `<li class="importada"><input type="checkbox" data-i="${x.i}" ${x.marcada ? 'checked' : ''} aria-label="Adicionar ${esc(x.nome)}"><span class="tx"><b>${esc(x.nome)}</b><small>${curta(x.data)}${x.parcelas > 1 ? `, parcela ${x.numero} de ${x.parcelas}` : ''}</small></span><b class="val${x.tipo === 'entrada' ? ' entra' : ''}">${x.tipo === 'entrada' ? '+' : ''}${brl(Math.round(x.valor / (x.parcelas || 1)))}</b>
    ${x.fixa ? `<small class="fixa">${{ entrada: 'Entrada', fatura: 'Pagamento de fatura, não conta como gasto', transferencia: 'Dinheiro guardado ou resgatado, não conta como gasto' }[x.fixa]}</small>` : `<select data-i="${x.i}" aria-label="Categoria de ${esc(x.nome)}">${Object.entries(CATEGORIAS).map(([id, k]) => `<option value="${id}" ${id === x.categoria ? 'selected' : ''}>${k[0]}</option>`).join('')}</select>`}</li>`;
  const bloco = (titulo, dica, l) => l.length ? `<h3>${titulo} <small>${l.length}</small></h3>${dica ? `<p class="dica">${dica}</p>` : ''}<ul>${l.map(linha).join('')}</ul>` : '';
  const montar = () => {
    c = cartao(e.destino.value) || conta(e.destino.value);
    r = c.limite ? Importar.paraCartao(itens, c, dados.compras, Fatura) : Importar.paraConta(itens, c, movimentos());
    r.lista.sort((a, b) => b.data.localeCompare(a.data)).forEach((x, i) => Object.assign(x, { i, marcada: !x.repetida, categoria: x.sugestao || 'outros' }));
    const novas = r.lista.filter(x => !x.repetida), fora = r.fora.reduce((s, x) => s + Math.abs(x.valor), 0);
    lista.innerHTML = bloco('Escolha a categoria', 'Não reconheci estas lojas. O app lembra da sua escolha na próxima vez.', novas.filter(x => !x.sugestao)) + bloco('Reconhecidas', '', novas.filter(x => x.sugestao)) + bloco('Parecem já anotadas', 'Mesmo valor e data próxima de algo que já está no app. Marque se for outra compra.', r.lista.filter(x => x.repetida))
      + (r.fora.length ? `<p class="dica">${r.fora.length > 1 ? `${r.fora.length} pagamentos ou estornos ficaram` : '1 pagamento ou estorno ficou'} de fora, somando ${brl(fora)}.</p>` : '')
      + (r.outraFatura ? `<p class="dica">Pela data, ${r.outraFatura > 1 ? `${r.outraFatura} compras vão` : '1 compra vai'} para outra fatura. Se parecer errado, confira o dia em que o cartão fecha.</p>` : '')
      + (c.limite ? '' : `<label class="marcar"><input type="checkbox" id="i-saldo" name="manter" checked>Manter o saldo de hoje em ${brl(saldo(c))}</label>`);
    contar();
  };
  montar();
  f.addEventListener('input', ev => {
    const t = ev.target; if (t.name === 'destino') return montar();
    if (!t.dataset.i) return;
    const x = r.lista[t.dataset.i];
    if (t.type === 'checkbox') { x.marcada = t.checked; return contar(); }
    x.categoria = t.value; x.mexida = true;
    // A mesma loja repetida na fatura muda junto.
    for (const y of r.lista) if (!y.fixa && !y.mexida && Importar.loja(y.nome) === Importar.loja(x.nome)) { y.categoria = x.categoria; lista.querySelector(`select[data-i="${y.i}"]`).value = x.categoria; }
  });
  f.onsubmit = ev => {
    ev.preventDefault();
    const x = cartao(c.id) || conta(c.id); if (!x) { sheet.close(); return avisar('Este cartão ou conta foi removido em outro aparelho.'); }
    const antes = copia(), agora = Date.now(), novas = r.lista.filter(y => y.marcada).reverse(); if (!novas.length) return;
    if (c.limite) {
      const compras = novas.map((y, i) => ({ id: Store.novoId(), criada: agora + i, cartao: c.id, nome: y.nome, valor: y.valor, categoria: y.categoria, data: y.data, parcelas: y.parcelas, mensal: false, fim: null }));
      // Faturas antigas que estavam vazias entram como pagas, como ao anotar à mão.
      for (const k of new Set(compras.flatMap(p => Fatura.vencidasVazias(x, p, antes.compras)))) (x.pagas ||= {})[k] = true;
      dados.compras.push(...compras);
    } else {
      const hoje = saldo(x);
      dados.movimentos.push(...novas.map((y, i) => ({ id: Store.novoId(), criada: agora + i, conta: c.id, tipo: y.tipo, nome: y.nome, valor: y.valor, categoria: y.categoria, data: y.data, destino: null, fatura: null, mensal: false, fim: null })));
      if (e.manter.checked) x.saldo += hoje - saldo(x);
    }
    sheet.close(); gravar(novas.length > 1 ? `${novas.length} lançamentos adicionados` : 'Lançamento adicionado', antes);
  };
}

const ABAS = [['inicio', 'Carteira', I.carteira], ['resumo', 'Resumo', I.barras], null, ['compras', 'Compras', I.lista], ['ajustes', 'Ajustes', I.ajustes]];
const TELAS = { resumo: telaResumo, compras: telaCompras, ajustes: telaAjustes };
const barra = aba => `<nav class="barra" aria-label="Principal">${ABAS.map(a => a ? `<a href="#${a[0]}" ${a[0] === aba ? 'aria-current="page"' : ''}>${ico(a[2])}${a[1]}</a>` : `<button class="novo" data-acao="${dados.cartoes.length + normais().length ? 'nova-compra' : 'novo-cartao'}" aria-label="${dados.cartoes.length + dados.contas.length ? 'Nova compra' : 'Adicionar cartão'}">${ico(I.mais, 28)}</button>`).join('')}</nav>`;
const contaDaTela = () => location.hash.startsWith('#conta-') ? conta(decodeURIComponent(location.hash.slice(7))) : null;
const idDaTela = () => location.hash.startsWith('#cartao-') ? decodeURIComponent(location.hash.slice(8)) : null;
function desenhar() {
  if (!pronto) return;
  if (Store.remoto && !usuario) { app.innerHTML = telaEntrar(); return; }
  const id = idDaTela(), c = id && cartao(id), aba = TELAS[location.hash.slice(1)] ? location.hash.slice(1) : 'inicio';
  if (telaAnterior !== location.hash) { mesVisto = mesResumo = null; telaAnterior = location.hash; scrollTo(0, 0); }
  const cc = contaDaTela();
  app.innerHTML = (c ? telaCartao(c) : cc ? telaConta(cc) : (TELAS[aba] || telaInicio)()) + barra(aba);
}

/* Formulários */
const centavos = s => +(String(s).replace(/\D/g, '').slice(0, 11) || 0);
function mascara(el) { el.addEventListener('input', () => { const v = centavos(el.value); el.value = v ? num(v) : ''; }); }
function abrir(titulo, corpo) {
  sheet.innerHTML = `<form novalidate><header><h2 id="sheet-title">${titulo}</h2><button type="button" class="redondo" data-fechar aria-label="Fechar">${ico(I.x)}</button></header>${corpo}<p class="erro" role="alert"></p></form>`;
  sheet.querySelector('[data-fechar]').onclick = () => sheet.close();
  sheet.showModal();
  return sheet.querySelector('form');
}
const erro = (f, campo, msg) => { f.querySelector('.erro').textContent = msg; f.elements[campo].focus(); };
const opcoesDia = sel => Array.from({ length: 31 }, (_, i) => `<option ${i + 1 === sel ? 'selected' : ''}>${i + 1}</option>`).join('');

const opcoesTema = (sel, comDinheiro) => Object.entries(TEMAS).filter(([id]) => comDinheiro || id !== 'dinheiro').map(([id, t]) => `<label><input type="radio" name="tema" value="${id}" ${id === sel ? 'checked' : ''}><span style="${cores({ tema: id })}"></span><small>${t[0] || (id === 'rosa' ? 'Outro, rosa' : 'Outro, azul')}</small></label>`).join('');
const nomePeloTema = (e, alvo) => { if (alvo.name === 'tema' && (!e.nome.value || Object.values(TEMAS).some(t => t[0] === e.nome.value))) e.nome.value = TEMAS[e.tema.value][0]; };
function formContaBanco(c) {
  const novo = !c; c ||= { tema: 'nubank', nome: 'Nubank' };
  const s = novo ? 0 : saldo(c), f = abrir(novo ? 'Nova conta' : 'Editar conta', `
    <fieldset class="temas"><legend>Banco ou cor</legend><div>${opcoesTema(c.tema, true)}</div></fieldset>
    <label>Nome<input id="k-nome" name="nome" maxlength="30" autocomplete="off" value="${esc(c.nome)}"></label>
    <label class="valor">Saldo de hoje<span class="rs">R$<input id="k-saldo" name="saldo" inputmode="numeric" autocomplete="off" placeholder="0,00" value="${s ? num(Math.abs(s)) : ''}"></span></label>
    <label class="marcar"><input type="checkbox" id="k-negativo" name="negativo" ${s < 0 ? 'checked' : ''}>A conta está no negativo</label>
    <button class="pri">${novo ? 'Adicionar conta' : 'Salvar conta'}</button>
    ${novo ? '' : '<button type="button" class="apagar">Remover conta e movimentos</button>'}`);
  const e = f.elements;
  mascara(e.saldo); f.addEventListener('input', ev => nomePeloTema(e, ev.target));
  f.onsubmit = ev => {
    ev.preventDefault();
    const nome = e.nome.value.trim(), valor = centavos(e.saldo.value) * (e.negativo.checked ? -1 : 1);
    if (!nome) return erro(f, 'nome', 'Dê um nome à conta.');
    if (novo) dados.contas.push({ id: Store.novoId(), criada: Date.now(), nome, tema: e.tema.value, saldo: valor });
    else {
      const x = conta(c.id); if (!x) { sheet.close(); return avisar('Esta conta foi removida em outro aparelho.'); }
      // Corrigir o saldo de hoje mexe só no saldo inicial; os movimentos ficam como estão.
      Object.assign(x, { nome, tema: e.tema.value, saldo: x.saldo + valor - s });
    }
    sheet.close(); gravar(novo ? 'Conta adicionada' : 'Conta salva');
  };
  if (!novo) f.querySelector('.apagar').onclick = () => removerConta(c, 'Conta removida');
}
function removerConta(c, msg) {
    const antes = copia();
    // Transferências com outras contas viram entrada ou saída simples, para não mudar o saldo delas.
    dados.movimentos = dados.movimentos.flatMap(m => m.conta === c.id ? (m.tipo === 'transferencia' && conta(m.destino) ? [{ ...m, conta: m.destino, destino: null, tipo: 'entrada' }] : [])
      : m.destino === c.id ? [{ ...m, destino: null, tipo: 'saida' }] : [m]);
    dados.contas = dados.contas.filter(x => x.id !== c.id);
    sheet.close(); location.hash = 'inicio'; gravar(msg, antes);
}
function formCofrinho(c) {
  const novo = !c, s = novo ? 0 : saldo(c), f = abrir(novo ? 'Novo cofrinho' : 'Editar cofrinho', `
    <label>Para quê<input id="o-nome" name="nome" maxlength="30" autocomplete="off" placeholder="Ex.: Viagem" value="${esc(c?.nome)}"></label>
    <label class="valor">Quero juntar<span class="rs">R$<input id="o-meta" name="meta" inputmode="numeric" autocomplete="off" placeholder="0,00" value="${c ? num(c.meta) : ''}"></span></label>
    <label>Já guardei<span class="rs">R$<input id="o-saldo" name="saldo" inputmode="numeric" autocomplete="off" placeholder="0,00" value="${s > 0 ? num(s) : ''}"></span></label>
    <p class="dica">${novo ? 'Este valor inicial não sai de nenhuma conta. Depois você guarda e retira pelo cofrinho.' : 'Se remover o cofrinho, o dinheiro não volta para a conta. Retire antes, se precisar.'}</p>
    <button class="pri">${novo ? 'Criar cofrinho' : 'Salvar cofrinho'}</button>
    ${novo ? '' : '<button type="button" class="apagar">Remover cofrinho</button>'}`);
  const e = f.elements; mascara(e.meta); mascara(e.saldo); if (novo) e.nome.focus();
  f.onsubmit = ev => {
    ev.preventDefault();
    const nome = e.nome.value.trim(), meta = centavos(e.meta.value), valor = centavos(e.saldo.value);
    if (!nome) return erro(f, 'nome', 'Dê um nome ao cofrinho.');
    if (!meta) return erro(f, 'meta', 'Informe quanto você quer juntar.');
    if (novo) dados.contas.push({ id: Store.novoId(), criada: Date.now(), nome, tema: 'rosa', saldo: valor, meta });
    else { const x = conta(c.id); if (!x) { sheet.close(); return avisar('Este cofrinho foi removido em outro aparelho.'); } Object.assign(x, { nome, meta, saldo: x.saldo + valor - s }); }
    sheet.close(); gravar(novo ? 'Cofrinho criado' : 'Cofrinho salvo');
  };
  if (!novo) f.querySelector('.apagar').onclick = () => removerConta(c, 'Cofrinho removido');
}
// Sem conta cadastrada, o valor entra ou sai do cofrinho direto. A categoria evita que conte como gasto.
const guardar = c => normais()[0] ? formMov(null, 'transferencia', normais()[0], { destino: c.id, titulo: 'Guardar' }) : formMov(null, 'entrada', c, { categoria: 'transferencia', titulo: 'Guardar' });
const retirar = c => normais()[0] ? formMov(null, 'transferencia', c, { destino: normais()[0].id, titulo: 'Retirar' }) : formMov(null, 'saida', c, { categoria: 'transferencia', titulo: 'Retirar' });
// Muda (ou apaga, sem "v") um lançamento mensal só no dia tocado, dali em diante ou em todos os meses.
function mudarSerie(id, dia, alcance, v) {
  const x = dados.movimentos.find(y => y.id === id); if (!x) return false;
  const tira = () => { dados.movimentos = dados.movimentos.filter(y => y !== x); }, original = { ...x };
  if (alcance === 'todos') { if (v) Object.assign(x, v, { data: x.data }); else tira(); return true; }
  if (dia === x.data) tira();
  else { const d = new Date(dia + 'T12:00'); d.setDate(d.getDate() - 1); x.fim = Fatura.iso(d); }
  if (v) dados.movimentos.push({ ...original, ...v, id: Store.novoId(), mensal: alcance === 'frente', fim: alcance === 'frente' ? original.fim : null });
  const proxima = Fatura.proximaCobranca(original, dia);
  if (alcance === 'so' && (!original.fim || proxima <= original.fim)) dados.movimentos.push({ ...original, id: Store.novoId(), data: proxima });
  return true;
}
function formMov(m, tipo, de, { dia, destino = null, titulo: outro, categoria } = {}) {
  const novo = !m; m ||= { tipo, conta: de.id, nome: '', valor: 0, data: Fatura.hoje(), categoria: categoria || (tipo === 'saida' ? 'comida' : tipo), destino };
  const serie = !novo && m.mensal; if (serie) m = { ...m, data: dia || m.data };
  const t = m.tipo, titulo = { entrada: ['Recebi', 'Editar entrada'], saida: ['Gastei', 'Editar gasto'], transferencia: ['Transferir', 'Editar transferência'] }[t][novo ? 0 : 1];
  const lista = sel => (t === 'transferencia' ? dados.contas : dados.contas.filter(c => !c.meta || c.id === m.conta)).map(c => `<option value="${esc(c.id)}" ${c.id === sel ? 'selected' : ''}>${esc(c.nome)}</option>`).join('');
  const comCat = t === 'saida' && CATEGORIAS[m.categoria];
  const f = abrir(outro || titulo, `
    <label class="valor">Valor<span class="rs">R$<input id="v-valor" name="valor" inputmode="numeric" autocomplete="off" placeholder="0,00" value="${m.valor ? num(m.valor) : ''}"></span></label>
    <label>${t === 'entrada' ? 'De onde veio' : t === 'saida' ? 'O que foi' : 'Descrição'}<input id="v-nome" name="nome" maxlength="60" autocomplete="off" placeholder="${t === 'entrada' ? 'Ex.: Salário' : t === 'saida' ? 'Ex.: Padaria' : 'Opcional'}" value="${esc(m.nome)}"></label>
    ${comCat ? `<fieldset class="chips"><legend>Categoria</legend><div>${Object.entries(CATEGORIAS).map(([id, k]) => `<label><input type="radio" name="categoria" value="${id}" ${id === m.categoria ? 'checked' : ''}><span>${ico(k[1], 18)}${k[0]}</span></label>`).join('')}</div></fieldset>` : ''}
    <div class="${t === 'transferencia' ? 'par2' : ''}"><label>${t === 'transferencia' ? 'Sai de' : 'Conta'}<select id="v-conta" name="conta">${lista(m.conta)}</select></label>
    ${t === 'transferencia' ? `<label>Vai para<select id="v-destino" name="destino">${lista(m.destino || dados.contas.find(c => c.id !== m.conta).id)}</select></label>` : ''}</div>
    <label>Data<input id="v-data" type="date" name="data" value="${esc(m.data)}"></label>
    ${serie ? `<label>Mudar<select id="v-alcance" name="alcance"><option value="so">Só em ${nomeMes(m.data.slice(0, 7))}</option><option value="frente">De ${nomeMes(m.data.slice(0, 7))} em diante</option><option value="todos">Todos os meses</option></select></label>` : '<label class="marcar"><input type="checkbox" id="v-mensal" name="mensal">Repete todo mês</label>'}
    <p class="dica" id="v-dica"></p>
    <button class="pri">${novo ? outro || (t === 'transferencia' ? 'Transferir' : 'Adicionar') : 'Salvar'}</button>
    ${novo ? '' : '<button type="button" class="apagar">Apagar</button>'}`);
  const e = f.elements; mascara(e.valor); if (novo) e.valor.focus();
  const dica = () => {
    if (serie) { e.data.disabled = e.alcance.value === 'todos'; f.querySelector('.apagar').textContent = { so: `Apagar só ${nomeMes(m.data.slice(0, 7))}`, frente: `Apagar de ${nomeMes(m.data.slice(0, 7))} em diante`, todos: 'Apagar todos os meses' }[e.alcance.value]; return; }
    $('#v-dica').textContent = !e.mensal.checked || !e.data.value ? '' : `O app lança sozinho todo dia ${+e.data.value.slice(8)}.` + (e.data.value < Fatura.hoje() ? ' Como a data já passou, muda o saldo agora. Se o saldo já conta com isso, escolha a próxima data.' : '');
  };
  f.addEventListener('input', dica); dica();
  f.onsubmit = ev => {
    ev.preventDefault();
    const v = { valor: centavos(e.valor.value), conta: e.conta.value, data: e.data.value, categoria: comCat ? e.categoria.value : m.categoria, destino: t === 'transferencia' ? e.destino.value : null };
    v.nome = e.nome.value.trim() || (comCat ? cat(v.categoria)[0] : t === 'entrada' ? 'Entrada' : 'Transferência');
    if (!v.valor) return erro(f, 'valor', 'Informe o valor.');
    if (!v.data || v.data < '2000-01-01') return erro(f, 'data', 'Confira a data.');
    if (v.destino === v.conta) return erro(f, 'destino', 'Escolha duas contas diferentes.');
    if (novo && t !== 'entrada' && conta(v.conta)?.meta && v.valor > saldo(conta(v.conta))) return erro(f, 'valor', `O cofrinho tem ${brl(Math.max(0, saldo(conta(v.conta))))}.`);
    if (!conta(v.conta) || (v.destino && !conta(v.destino))) return erro(f, 'conta', 'Esta conta foi removida. Escolha outra.');
    if (novo) dados.movimentos.push({ id: Store.novoId(), criada: Date.now(), tipo: t, fatura: null, mensal: e.mensal.checked, fim: null, ...v });
    else if (serie) { if (!mudarSerie(m.id, m.data, e.alcance.value, v)) { sheet.close(); return avisar('Este lançamento foi apagado em outro aparelho.'); } }
    else { const x = dados.movimentos.find(y => y.id === m.id); if (!x) { sheet.close(); return avisar('Este lançamento foi apagado em outro aparelho.'); } Object.assign(x, v, { mensal: e.mensal.checked }); }
    sheet.close(); gravar(comSobra(novo ? { Guardar: 'Dinheiro guardado', Retirar: 'Dinheiro retirado' }[outro] || { entrada: 'Entrada adicionada', saida: 'Gasto adicionado', transferencia: 'Transferência feita' }[t] : 'Lançamento salvo', v.categoria, v.data));
  };
  if (!novo) f.querySelector('.apagar').onclick = () => { const antes = copia(); if (serie) mudarSerie(m.id, m.data, e.alcance.value); else dados.movimentos = dados.movimentos.filter(x => x.id !== m.id); sheet.close(); gravar('Lançamento apagado', antes); };
}
function pagarFatura(c) {
  const k = mesVisto || res(c).foco, total = res(c).total(k);
  const marcar = de => {
    const antes = copia(), x = cartao(c.id); if (!x) return sheet.close();
    (x.pagas ||= {})[k] = true; mesVisto = k;
    if (de) dados.movimentos.push({ id: Store.novoId(), criada: Date.now(), conta: de, tipo: 'saida', nome: `Fatura ${c.nome}`.slice(0, 60), valor: total, categoria: 'fatura', data: Fatura.hoje(), destino: null, fatura: `${c.id}:${k}` });
    if (sheet.open) sheet.close();
    gravar('Fatura paga', antes);
  };
  if (!normais().length) return marcar();
  const f = abrir('Pagar fatura', `<p>Fatura de ${nomeMes(k)}, <b>${brl(total)}</b>.</p><label>Pagar com<select id="g-conta" name="conta">${normais().map(x => `<option value="${esc(x.id)}">${esc(x.nome)}, ${brl(saldo(x))}</option>`).join('')}<option value="">Só marcar como paga</option></select></label><p class="dica">O valor sai do saldo da conta escolhida.</p><button class="pri">Marcar como paga</button>`);
  f.onsubmit = ev => { ev.preventDefault(); marcar(f.elements.conta.value); };
}

function formCartao(c) {
  const novo = !c; c ||= { tema: 'nubank', nome: 'Nubank', final: '', limite: 0, fechamento: 3, vencimento: 10 };
  const f = abrir(novo ? 'Novo cartão' : 'Editar cartão', `
    <div id="amostra"></div>
    <fieldset class="temas"><legend>Banco ou cor</legend><div>${opcoesTema(c.tema)}</div></fieldset>
    <label>Nome<input id="f-nome" name="nome" maxlength="30" autocomplete="off" value="${esc(c.nome)}" placeholder="Ex.: Nubank da viagem"></label>
    <div class="par2"><label>Limite<span class="rs">R$<input id="f-limite" name="limite" inputmode="numeric" autocomplete="off" placeholder="0,00" value="${c.limite ? num(c.limite) : ''}"></span></label>
    <label>Final do cartão<input id="f-final" name="final" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="Opcional" value="${esc(c.final)}"></label></div>
    <div class="par2"><label>Fecha no dia<select id="f-fecha" name="fechamento">${opcoesDia(c.fechamento)}</select></label><label>Vence no dia<select id="f-vence" name="vencimento">${opcoesDia(c.vencimento)}</select></label></div>
    <button class="pri">${novo ? 'Adicionar cartão' : 'Salvar cartão'}</button>
    ${novo ? '' : '<button type="button" class="apagar">Remover cartão e compras</button>'}`);
  const e = f.elements, ver = () => { $('#amostra').innerHTML = plastico({ nome: e.nome.value, tema: e.tema.value, final: e.final.value }); };
  mascara(e.limite);
  f.addEventListener('input', ev => {
    nomePeloTema(e, ev.target);
    if (ev.target.name === 'final') e.final.value = e.final.value.replace(/\D/g, '');
    ver();
  });
  ver();
  f.onsubmit = ev => {
    ev.preventDefault();
    const nome = e.nome.value.trim(), limite = centavos(e.limite.value);
    if (!nome) return erro(f, 'nome', 'Dê um nome ao cartão.');
    if (!limite) return erro(f, 'limite', 'Informe o limite do cartão.');
    const v = { nome, limite, tema: e.tema.value, final: e.final.value, fechamento: +e.fechamento.value, vencimento: +e.vencimento.value };
    if (novo) dados.cartoes.push({ id: Store.novoId(), criada: Date.now(), pagas: {}, ...v });
    else { const x = cartao(c.id); if (!x) { sheet.close(); return avisar('Este cartão foi removido em outro aparelho.'); } Object.assign(x, v); }
    sheet.close(); gravar(novo ? 'Cartão adicionado' : 'Cartão salvo');
  };
  if (!novo) f.querySelector('.apagar').onclick = () => {
    const antes = copia();
    dados.cartoes = dados.cartoes.filter(x => x.id !== c.id);
    dados.compras = dados.compras.filter(p => p.cartao !== c.id);
    sheet.close(); location.hash = 'inicio'; gravar('Cartão removido', antes);
  };
}

function formCompra(p, modelo) {
  const novo = !p; p ||= modelo || { cartao: idDaTela() || (contaDaTela()?.meta ? null : contaDaTela()?.id) || (dados.cartoes[0] || normais()[0]).id, nome: '', valor: 0, categoria: 'mercado', data: Fatura.hoje(), parcelas: 1 };
  // Assinatura que já cobrou: mudar daqui para a frente guarda o histórico com o valor antigo.
  const emCurso = !novo && p.mensal && !p.fim && p.data <= Fatura.hoje();
  const f = abrir(novo ? 'Nova compra' : 'Editar compra', `
    <label class="valor"><span id="p-rotulo">Valor total</span><span class="rs">R$<input id="p-valor" name="valor" inputmode="numeric" autocomplete="off" placeholder="0,00" value="${p.valor ? num(p.valor) : ''}"></span></label>
    <label>O que foi<input id="p-nome" name="nome" maxlength="60" autocomplete="off" placeholder="Ex.: Supermercado" list="p-nomes" value="${esc(p.nome)}"></label><datalist id="p-nomes">${[...new Set([...dados.compras].reverse().map(x => x.nome))].slice(0, 40).map(n => `<option value="${esc(n)}"></option>`).join('')}</datalist>
    <fieldset class="chips"><legend>Categoria</legend><div>${Object.entries(CATEGORIAS).map(([id, k]) => `<label><input type="radio" name="categoria" value="${id}" ${id === p.categoria ? 'checked' : ''}><span>${ico(k[1], 18)}${k[0]}</span></label>`).join('')}</div></fieldset>
    <label>Paguei com<select id="p-cartao" name="cartao">${opcoesOrigem(p.cartao, !novo)}</select></label>
    <div class="par2"><label>Data<input id="p-data" type="date" name="data" value="${esc(p.data)}"></label>
    <label>Pagamento<select id="p-parcelas" name="parcelas"><option value="1">À vista</option><option value="0" ${p.mensal ? 'selected' : ''}>Todo mês</option>${Array.from({ length: 23 }, (_, i) => `<option value="${i + 2}" ${i + 2 === p.parcelas ? 'selected' : ''}>${i + 2}x</option>`).join('')}</select></label></div>
    ${emCurso ? '<label class="marcar"><input type="checkbox" id="p-todas" name="todas">Mudar também as cobranças anteriores</label>' : ''}
    <p class="dica" id="p-dica"></p>
    <button class="pri">${novo ? 'Adicionar compra' : 'Salvar compra'}</button>
    ${novo ? '' : `<div class="botoes">${emCurso ? '<button type="button" class="apagar" id="p-encerrar">Encerrar assinatura</button>' : p.mensal ? '' : '<button type="button" class="apagar neutro" id="p-repetir">Comprar de novo</button>'}<button type="button" class="apagar" id="p-apagar">${p.mensal ? 'Apagar tudo' : 'Apagar compra'}</button></div>`}`);
  const e = f.elements;
  let escolheu = false;
  mascara(e.valor);
  const dica = () => {
    const cb = novo && conta(e.cartao.value);
    if (novo) for (const o of e.parcelas.options) o.disabled = !!cb && +o.value > 1;
    if (cb) {
      if (+e.parcelas.value > 1) e.parcelas.value = '1';
      const mes = e.parcelas.value === '0'; $('#p-rotulo').textContent = mes ? 'Valor por mês' : 'Valor total';
      return void ($('#p-dica').textContent = `Sai do saldo da conta ${cb.nome}${mes && e.data.value ? ` todo dia ${+e.data.value.slice(8)}` : ''}.`);
    }
    const c = cartao(e.cartao.value); if (!c || !e.data.value) return void ($('#p-dica').textContent = '');
    const n = +e.parcelas.value, v = centavos(e.valor.value), mes = nomeMes(Fatura.chaveDaCompra(c, e.data.value));
    $('#p-rotulo').textContent = n ? 'Valor total' : 'Valor por mês';
    if (emCurso) {
      e.data.disabled = e.parcelas.disabled = !e.todas.checked;
      if (!e.todas.checked) return void ($('#p-dica').textContent = `Vale a partir da próxima cobrança, em ${curta(Fatura.proximaCobranca(p))}.`);
    }
    const velhas = novo && v ? Fatura.vencidasVazias(c, { id: '', data: e.data.value, valor: v, parcelas: n || 1, mensal: !n }, dados.compras).length : 0;
    const fimDica = velhas ? ' O que já venceu entra como pago.' : '';
    $('#p-dica').textContent = (!n ? `Cobra todo dia ${+e.data.value.slice(8)}. A primeira entra na fatura de ${mes}.` : n > 1 && v ? `${n} parcelas de ${brl(Math.floor(v / n))}. A primeira entra na fatura de ${mes}.` : `Entra na fatura de ${mes}.`) + fimDica;
  };
  f.addEventListener('input', ev => {
    if (ev.target.name === 'categoria') escolheu = true;
    if (ev.target.name === 'parcelas' && novo && !escolheu && e.parcelas.value === '0') e.categoria.value = 'assinaturas';
    // Nome já usado: sugere a mesma categoria, se a pessoa ainda não escolheu.
    if (ev.target.name === 'nome' && novo && !escolheu) {
      const igual = dados.compras.findLast?.(x => simples(x.nome) === simples(e.nome.value.trim()));
      if (igual) { e.categoria.value = igual.categoria; escolheu = true; }
    }
    dica();
  });
  dica();
  if (novo) e.valor.focus();
  f.onsubmit = ev => {
    ev.preventDefault();
    const valor = centavos(e.valor.value), nome = e.nome.value.trim() || cat(e.categoria.value)[0];
    if (!valor) return erro(f, 'valor', 'Informe o valor da compra.');
    if (!e.data.value) return erro(f, 'data', 'Escolha a data da compra.');
    const v = { valor, nome, categoria: e.categoria.value, cartao: e.cartao.value, data: e.data.value, parcelas: +e.parcelas.value || 1, mensal: e.parcelas.value === '0', fim: p.mensal && e.parcelas.value === '0' ? p.fim || null : null };
    if (novo && conta(v.cartao)) {
      if (v.data < '2000-01-01') return erro(f, 'data', 'Confira o ano da data.');
      dados.movimentos.push({ id: Store.novoId(), criada: Date.now(), conta: v.cartao, tipo: 'saida', nome, valor, categoria: v.categoria, data: v.data, destino: null, fatura: null, mensal: v.mensal, fim: null });
      sheet.close(); return gravar(comSobra('Compra adicionada', v.categoria, v.data));
    }
    if (!cartao(v.cartao)) return erro(f, 'cartao', 'Este cartão foi removido. Escolha outro.');
    if (valor < v.parcelas) return erro(f, 'valor', 'O valor é pequeno demais para tantas parcelas.');
    if (v.data < '2000-01-01') return erro(f, 'data', 'Confira o ano da data.');
    if (novo) {
      const c = cartao(v.cartao), nova = { id: Store.novoId(), criada: Date.now(), ...v };
      for (const k of Fatura.vencidasVazias(c, nova, dados.compras)) (c.pagas ||= {})[k] = true;
      dados.compras.push(nova);
    } else if (emCurso && !e.todas.checked) {
      const x = dados.compras.find(y => y.id === p.id); if (!x) { sheet.close(); return avisar('Esta compra foi apagada em outro aparelho.'); }
      dados.compras.push({ ...v, id: Store.novoId(), criada: Date.now(), data: Fatura.proximaCobranca(x), mensal: true, parcelas: 1, fim: null });
      x.fim = Fatura.hoje();
    }
    else { const x = dados.compras.find(y => y.id === p.id); if (!x) { sheet.close(); return avisar('Esta compra foi apagada em outro aparelho.'); } Object.assign(x, v); }
    sheet.close(); gravar(comSobra(novo ? 'Compra adicionada' : 'Compra salva', v.categoria, v.data));
  };
  if (emCurso) $('#p-encerrar').onclick = () => {
    const antes = copia(), x = dados.compras.find(y => y.id === p.id); if (x) x.fim = Fatura.hoje();
    sheet.close(); gravar('Assinatura encerrada', antes);
  };
  if ($('#p-repetir')) $('#p-repetir').onclick = () => { sheet.close(); formCompra(null, { ...p, data: Fatura.hoje() }); };
  if (!novo) $('#p-apagar').onclick = () => {
    const antes = copia();
    dados.compras = dados.compras.filter(x => x.id !== p.id);
    sheet.close(); gravar('Compra apagada', antes);
  };
}

function formConta() {
  const f = abrir('Sua conta', `<p>Você entrou como <b>${esc(usuario.email)}</b>. Seus cartões, contas e compras aparecem em qualquer aparelho com esta conta.</p><p class="dica" role="status"></p><label class="marcar"><input type="checkbox" id="s-todos" name="todos">Sair também dos outros aparelhos</label><button class="pri">Sair</button>`);
  let certeza = false;
  f.onsubmit = async ev => {
    ev.preventDefault();
    const b = f.querySelector('.pri'); b.disabled = true;
    if (await Store.sair(certeza, f.elements.todos.checked)) return sheet.close();
    certeza = true; b.disabled = false; b.textContent = 'Sair mesmo assim';
    f.querySelector('.erro').textContent = 'Há mudanças que ainda não foram enviadas. Conecte-se à internet para não perdê-las.';
  };
}
function formNovaSenha() {
  const f = abrir('Nova senha', `<label>Nova senha<input id="n-senha" name="senha" type="password" autocomplete="new-password" placeholder="Pelo menos 8 caracteres"></label><button class="pri">Salvar senha</button>`);
  f.onsubmit = async ev => {
    ev.preventDefault();
    if (f.elements.senha.value.length < 8) return erro(f, 'senha', 'Use pelo menos 8 caracteres.');
    try { await Store.novaSenha(f.elements.senha.value); sheet.close(); avisar('Senha salva'); } catch (e) { erro(f, 'senha', e.message); }
  };
}
app.addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = ev.target, email = f.elements.email.value.trim(), senha = f.elements.senha.value, b = f.querySelector('.pri');
  f.querySelector('.erro').textContent = f.querySelector('.dica').textContent = '';
  if (!/^\S+@\S+\.\S+$/.test(email)) return erro(f, 'email', 'Confira o e-mail digitado.');
  if (!senha) return erro(f, 'senha', 'Digite a senha.');
  if (modo === 'criar' && senha.length < 8) return erro(f, 'senha', 'Use pelo menos 8 caracteres.');
  b.disabled = true;
  try {
    if (modo === 'entrar') await Store.entrar(email, senha);
    else if (!await Store.criar(email, senha)) f.querySelector('.dica').textContent = 'Conta criada. Abra o link que enviamos por e-mail e depois entre aqui.';
  } catch (e) { erro(f, 'senha', e.message); }
  b.disabled = false;
});
async function esqueci() {
  const f = $('#f-conta'), email = f.elements.email.value.trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return erro(f, 'email', 'Digite seu e-mail acima e toque de novo.');
  f.querySelector('.erro').textContent = '';
  try { await Store.recuperar(email); f.querySelector('.dica').textContent = 'Se este e-mail tiver conta, o link para trocar a senha chega em instantes.'; } catch (e) { erro(f, 'email', e.message); }
}
app.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao],[data-compra],[data-mov],[data-mes],[data-resumo],[data-limite]'); if (!b) return;
  const c = cartao(idDaTela());
  if (b.dataset.compra) return formCompra(dados.compras.find(p => p.id === b.dataset.compra));
  if (b.dataset.mov) { const m = dados.movimentos.find(x => x.id === b.dataset.mov); return formMov(m, null, null, { dia: b.dataset.dia }); }
  if (b.dataset.limite) return formLimite(b.dataset.limite);
  if (b.dataset.resumo) { mesResumo = b.dataset.resumo; desenhar(); return app.querySelector(`[data-resumo="${mesResumo}"]`).focus({ preventScroll: true }); }
  if (b.dataset.mes) {
    mesVisto = Fatura.somaMes(mesVisto || (c ? res(c).foco : Fatura.hoje().slice(0, 7)), +b.dataset.mes); desenhar();
    return app.querySelector(`[data-mes="${b.dataset.mes}"]`).focus({ preventScroll: true });
  }
  const antes = copia();
  ({
    'novo-cartao': () => formCartao(), 'editar-cartao': () => formCartao(c), 'nova-compra': () => formCompra(),
    'ligar-avisos': () => mexerAvisos(b, 'ligar'), 'testar-aviso': () => mexerAvisos(b, 'testar'), 'desligar-avisos': () => mexerAvisos(b, 'desligar'),
    conta: formConta, esqueci, google: entrarGoogle, ocultar: () => { oculto = !oculto; try { oculto ? localStorage.setItem(OCULTAR, '1') : localStorage.removeItem(OCULTAR); } catch {} desenhar(); $('[data-acao=ocultar]').focus({ preventScroll: true }); }, importar: escolherArquivo, meta: formMeta, 'novo-limite': () => formLimite(), planilha, mais: () => { busca.max += 60; $('#resultado').innerHTML = resultado(); },
    copia: () => baixar(`twixo-copia-${Fatura.hoje()}.json`, 'application/json', JSON.stringify(Store.normalizar(dados), null, 1)), restaurar: () => $('#arquivo').click(), 'trocar-modo': () => { const v = $('#c-email').value; modo = modo === 'criar' ? 'entrar' : 'criar'; desenhar(); $('#c-email').value = v; },
    zerar: () => { dados = Store.vazio(); gravar('Exemplos removidos', antes); },
    'nova-conta': () => formContaBanco(), 'editar-conta': () => contaDaTela().meta ? formCofrinho(contaDaTela()) : formContaBanco(contaDaTela()),
    'novo-cofrinho': () => formCofrinho(), guardar: () => guardar(contaDaTela()), retirar: () => retirar(contaDaTela()),
    entrada: () => formMov(null, 'entrada', contaDaTela()), saida: () => formMov(null, 'saida', contaDaTela()), transferir: () => formMov(null, 'transferencia', contaDaTela()),
    pagar: () => pagarFatura(c),
    despagar: () => { mesVisto ||= res(c).foco; delete c.pagas[mesVisto]; dados.movimentos = dados.movimentos.filter(m => m.fatura !== `${c.id}:${mesVisto}`); gravar('Pagamento desmarcado', antes); },
  })[b.dataset.acao]();
});
sheet.addEventListener('click', ev => { if (ev.target === sheet) sheet.close(); });
// O cartão tocado cresce da carteira até a tela dele, e volta para o lugar.
const semMovimento = matchMedia('(prefers-reduced-motion:reduce)');
addEventListener('hashchange', () => {
  if (!document.startViewTransition || semMovimento.matches || !pronto || document.hidden) return desenhar();
  const antes = telaAnterior, marca = h => {
    const el = app.querySelector('.plastico,.saldo') || (/^#(cartao|conta)-/.test(h) ? [...app.querySelectorAll('.cartao,.conta')].find(a => a.getAttribute('href') === h) : null);
    if (el) el.style.viewTransitionName = 'escolhido';
    return el;
  };
  marca(location.hash);
  let el;
  const t = document.startViewTransition(() => { desenhar(); el = marca(antes || ''); });
  t.ready.catch(() => {}); t.finished.catch(() => {}).then(() => { if (el) el.style.viewTransitionName = ''; });
});
Store.iniciar(s => {
  const estreia = !pronto;
  const mesma = pronto && usuario?.id === s.usuario?.id;
  if (!mesma && sheet.open) sheet.close();
  if (!mesma) toastEl.classList.remove('on');
  // Já está na tela de entrada: não redesenha, para não apagar o que foi digitado.
  const parada = mesma && Store.remoto && !s.usuario;
  dados = s.dados; usuario = s.usuario; situacao = s.situacao; pronto = true;
  if (!parada) desenhar();
  if (Store.remoto && !usuario) verGoogle();
  if (!usuario) avisosLigados = false; else if (!mesma) verAvisos();
  // Na abertura, os cartões entram na carteira uma única vez.
  if (estreia) { document.body.classList.add('estreia'); setTimeout(() => document.body.classList.remove('estreia'), 1200); }
}, formNovaSenha).then(() => { const m = Store.erroDeVolta(); if (m && $('.entrar .erro')) $('.entrar .erro').textContent = m; });
// O app instalado fica dias aberto: ao voltar para ele, recarrega se uma versão nova foi publicada.
const versao = () => Promise.all(['app.js', 'store.js', 'fatura.js', 'importar.js', 'style.css'].map(f => fetch(f, { method: 'HEAD', cache: 'no-store' }).then(r => r.ok && r.headers.get('etag')))).then(l => l.every(Boolean) ? l.join() : '').catch(() => '');
const versaoAberta = versao();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  const [antes, agora] = [await versaoAberta, await versao()];
  // Os dados já estão salvos no aparelho; só não interrompe um formulário aberto nem o login.
  if (antes && agora && antes !== agora && !sheet.open && (usuario || !Store.remoto)) location.reload();
});
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // Tocou num aviso com o app já aberto.
  navigator.serviceWorker.addEventListener('message', ev => { if (/^#[\w-]+$/.test(ev.data?.tela) && !sheet.open) location.hash = ev.data.tela; });
}
}
