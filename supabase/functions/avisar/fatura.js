// Regras de fatura. Valores sempre em centavos; datas "AAAA-MM-DD" locais.
// Uma fatura é identificada pelo mês em que vence: "AAAA-MM".
const Fatura = (() => {
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hoje = () => iso(new Date());
  const somaMes = (chave, n) => {
    const [a, m] = chave.split('-').map(Number);
    const t = a * 12 + m - 1 + n;
    return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`;
  };
  // Dia 31 em mês curto vira o último dia do mês.
  const diaNoMes = (chave, dia) => {
    const [a, m] = chave.split('-').map(Number);
    return `${chave}-${pad(Math.min(dia, new Date(a, m, 0).getDate()))}`;
  };
  const venceNoMesmoMes = c => c.vencimento > c.fechamento;
  const dataFechamento = (c, chave) => diaNoMes(venceNoMesmoMes(c) ? chave : somaMes(chave, -1), c.fechamento);
  const dataVencimento = (c, chave) => diaNoMes(chave, c.vencimento);

  // Compra feita no dia do fechamento já entra na fatura seguinte.
  const chaveDaCompra = (c, data) => {
    let mes = data.slice(0, 7);
    if (data >= diaNoMes(mes, c.fechamento)) mes = somaMes(mes, 1);
    return venceNoMesmoMes(c) ? mes : somaMes(mes, 1);
  };
  // Data da n-ésima cobrança mensal; dia 31 em mês curto vira o último dia.
  const cobranca = (compra, n) => diaNoMes(somaMes(compra.data.slice(0, 7), n), +compra.data.slice(8));
  // Primeira cobrança mensal depois de um dia.
  const proximaCobranca = (compra, dia = hoje()) => { let n = 0; while (cobranca(compra, n) <= dia) n++; return cobranca(compra, n); };
  // Datas de um lançamento mensal de conta, até um ano à frente.
  const repeticoes = (m, dia = hoje()) => {
    const ate = diaNoMes(somaMes(dia.slice(0, 7), 12), 31), lista = [];
    for (let n = 0, data; (data = cobranca(m, n)) <= ate && !(m.fim && data > m.fim); n++) lista.push(data);
    return lista;
  };
  // Tudo o que uma compra lança nas faturas. "prevista" é cobrança mensal que ainda não aconteceu.
  const parcelas = (c, compra, dia = hoje()) => {
    if (compra.mensal) {
      const ate = diaNoMes(somaMes(dia.slice(0, 7), 12), 31), lista = [];
      for (let n = 0; ; n++) {
        const data = cobranca(compra, n);
        if (data > ate || (compra.fim && data > compra.fim)) return lista;
        lista.push({ compra, numero: 1, total: 1, valor: compra.valor, data, chave: chaveDaCompra(c, data), prevista: data > dia });
      }
    }
    // Os centavos que sobram da divisão vão na primeira parcela.
    const n = compra.parcelas || 1, base = Math.floor(compra.valor / n), inicio = chaveDaCompra(c, compra.data);
    return Array.from({ length: n }, (_, i) => ({
      compra, numero: i + 1, total: n, data: compra.data,
      valor: i ? base : compra.valor - base * (n - 1),
      chave: somaMes(inicio, i), prevista: false,
    }));
  };
  const resumo = (c, compras, dia = hoje()) => {
    const todas = compras.filter(p => p.cartao === c.id).flatMap(p => parcelas(c, p, dia));
    const porChave = {};
    for (const p of todas) (porChave[p.chave] ||= []).push(p);
    const soma = (k, prevista) => (porChave[k] || []).reduce((s, p) => s + (p.prevista === prevista ? p.valor : 0), 0);
    const total = k => soma(k, false), previsto = k => soma(k, true);
    const paga = k => !!c.pagas?.[k];
    const usado = todas.reduce((s, p) => s + (paga(p.chave) || p.prevista ? 0 : p.valor), 0);
    const atual = chaveDaCompra(c, dia);
    // A fatura em foco é a mais antiga ainda não paga; sem pendências, a que está aberta.
    const foco = Object.keys(porChave).sort().find(k => k < atual && !paga(k) && total(k)) || atual;
    const situacao = k => paga(k) ? 'paga' : k === atual ? 'aberta' : k > atual ? 'futura'
      : !total(k) ? 'vazia' : dataVencimento(c, k) < dia ? 'atrasada' : 'fechada';
    return { itens: k => porChave[k] || [], total, previsto, usado, livre: c.limite - usado, atual, foco, situacao };
  };
  // Ao anotar uma compra antiga, as faturas que já venceram e estavam vazias contam como pagas.
  const vencidasVazias = (c, compra, compras, dia = hoje()) => {
    const r = resumo(c, compras.filter(p => p.id !== compra.id), dia);
    return [...new Set(parcelas(c, compra, dia).filter(p => !p.prevista).map(p => p.chave))]
      .filter(k => k < r.atual && dataVencimento(c, k) < dia && !r.total(k) && !c.pagas?.[k]);
  };
  return { cobranca, repeticoes, proximaCobranca, vencidasVazias, iso, hoje, somaMes, diaNoMes, dataFechamento, dataVencimento, chaveDaCompra, parcelas, resumo };
})();
if (typeof module !== 'undefined') module.exports = Fatura; else globalThis.Fatura = Fatura;
