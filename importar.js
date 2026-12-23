// Lê faturas e extratos exportados pelos bancos (CSV ou OFX) e sugere a categoria de cada compra.
// Nada sai do aparelho: o arquivo é lido aqui mesmo.
const Importar = (() => {
  const simples = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  // UTF-8, ou Windows-1252 nos bancos que ainda usam.
  const texto = bytes => { try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); } };

  function centavos(v) {
    const s = String(v).replace(/[^\d,.-]/g, ''), neg = s.includes('-'), n = s.replace(/-/g, '');
    if (!/\d/.test(n)) return null;
    const m = n.match(/^(.*)[.,](\d{1,2})$/);
    const total = m ? +(m[1].replace(/\D/g, '') || 0) * 100 + +m[2].padEnd(2, '0') : +n.replace(/\D/g, '') * 100;
    return neg ? -total : total;
  }
  function data(v) {
    const s = String(v).trim();
    let m = s.match(/^(\d{4})-?(\d{2})-?(\d{2})/), a, b, c;
    if (m) [, a, b, c] = m;
    else if ((m = s.match(/^(\d{2})[/.-](\d{2})[/.-](\d{4}|\d{2})\b/))) [, c, b, a] = m;
    else return null;
    if (a.length === 2) a = '20' + a;
    const d = new Date(+a, b - 1, +c);
    return d.getMonth() === b - 1 && d.getDate() === +c && +a >= 2000 ? `${a}-${b}-${c}` : null;
  }
  const PARCELA = /[\s(-]*(?:parcela|parc\.?)?\s*\b(\d{1,2})\s*(?:\/|\s+de\s+)\s*(\d{1,2})\)?\s*$/i;
  function parcela(s) {
    const m = String(s).match(PARCELA); if (!m) return null;
    const numero = +m[1], total = +m[2];
    return numero >= 1 && total >= 2 && total <= 24 && numero <= total ? { numero, total, resto: String(s).slice(0, m.index) } : null;
  }
  // "LOJA EXEMPLO           Betim         BRA" vira "Loja Exemplo".
  function nome(s) {
    let n = String(s).trim().split(/\s{3,}/)[0].replace(/\s+/g, ' ').replace(/\s+BRA?$/, '').trim();
    if (n === n.toUpperCase()) n = n.toLowerCase().replace(/(^|[\s*.\-/])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
    return n.slice(0, 60).trim();
  }
  function linhasCsv(t, sep) {
    return t.split(/\r?\n/).map(l => {
      const campos = []; let i = 0;
      while (i <= l.length) {
        // Aspas só valem no começo do campo; no meio são texto comum.
        if (l[i] === '"') {
          let v = ''; i++;
          while (i < l.length && !(l[i] === '"' && l[i + 1] !== '"')) { if (l[i] === '"') i++; v += l[i++]; }
          campos.push(v); const fim = l.indexOf(sep, i); if (fim < 0) break; i = fim + 1;
        } else { const fim = l.indexOf(sep, i); if (fim < 0) { campos.push(l.slice(i)); break; } campos.push(l.slice(i, fim)); i = fim + 1; }
      }
      return campos.map(x => x.trim());
    });
  }
  const COLUNAS = {
    data: ['date', 'data de compra', 'data da compra', 'data lancamento', 'data do lancamento', 'data'],
    nome: ['title', 'descricao', 'lancamento', 'estabelecimento', 'historico', 'detalhes'],
    valor: ['amount', 'valor (em r$)', 'valor (r$)', 'valor em r$', 'valor'],
    parcela: ['parcela', 'parcelas', 'tipo'], categoria: ['categoria', 'category'],
  };
  function csv(t) {
    for (const sep of [';', ',', '\t']) {
      const linhas = linhasCsv(t, sep);
      for (let i = 0; i < Math.min(linhas.length, 30); i++) {
        const cab = linhas[i].map(simples), col = {};
        for (const [k, nomes] of Object.entries(COLUNAS)) { const n = nomes.find(x => cab.includes(x)); col[k] = n ? cab.indexOf(n) : -1; }
        if (col.data < 0 || col.nome < 0 || col.valor < 0) continue;
        const itens = linhas.slice(i + 1).map(l => ({ data: data(l[col.data] || ''), bruto: l[col.nome] || '', valor: centavos(l[col.valor] || ''), parcela: l[col.parcela] || '', categoria: l[col.categoria] || '' }));
        const cartao = cab.includes('title') || cab.includes('final do cartao') || (cab.includes('lancamento') && cab.includes('tipo'));
        return { tipo: cartao ? 'cartao' : cab.includes('identificador') || cab.includes('saldo') ? 'conta' : '', itens };
      }
    }
    return null;
  }
  function ofx(t) {
    const campo = (b, n) => (b.match(new RegExp(`<${n}>([^<\\r\\n]*)`, 'i')) || [])[1]?.trim() || '';
    const solta = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
    const itens = t.split(/<STMTTRN>/i).slice(1).map(b => ({ data: data(campo(b, 'DTPOSTED')), bruto: solta(campo(b, 'MEMO') || campo(b, 'NAME')), valor: centavos(campo(b, 'TRNAMT')), parcela: '', categoria: '' }));
    return { tipo: /<CCSTMTRS>|<CREDITCARDMSGSRSV1>/i.test(t) ? 'cartao' : 'conta', itens };
  }
  // { tipo: 'cartao' | 'conta' | '', itens: [{ data, nome, valor, parcela, categoria }] }. Valor positivo é gasto.
  function ler(t) {
    t = t.replace(/^\ufeff/, '');
    const r = /<OFX>/i.test(t) ? ofx(t) : csv(t);
    if (!r) throw new Error('formato');
    const itens = r.itens.filter(x => x.data && x.valor && x.bruto).map(x => {
      const p = parcela(x.parcela) || parcela(x.bruto), noNome = parcela(x.bruto);
      return { data: x.data, nome: nome(noNome ? noNome.resto : x.bruto) || 'Compra', valor: x.valor, parcela: p && { numero: p.numero, total: p.total }, categoria: x.categoria };
    });
    if (!itens.length) throw new Error('vazio');
    // Na fatura cada banco usa um sinal; quase tudo é compra, então a maioria decide. No extrato, gasto é negativo.
    const inverte = r.tipo === 'conta' || itens.filter(x => x.valor < 0).length > itens.length / 2;
    if (inverte) for (const x of itens) x.valor = -x.valor;
    return { tipo: r.tipo, itens };
  }

  // Palavras inteiras; com * no fim, começo de palavra. A primeira lista que casar vence.
  const PALAVRAS = {
    assinaturas: 'netflix spotify youtube|google youtubepremium disney* hbo max|help primevideo prime|video amazon|prime amazonprime* globoplay deezer paramount* crunchyroll icloud apple|com apple|bill google|one google|storage googleplay google|play microsoft* office365 openai chatgpt anthropic canva adobe twitch claro* vivo tim|celular tim|sa tim* oi|fibra internet smartfit smart|fit gympass wellhub totalpass academia',
    combustivel: 'posto postos auto|posto autoposto shell ipiranga petrobras combustive* abastec* gasolina etanol ale|combustiveis',
    transporte: 'uber 99app 99 99pop 99taxi taxi cabify buser blablacar metro cptm sptrans bilhete|unico onibus viacao estacionamento estapar parking pedagio sem|parar semparar conectcar veloe taggy autopass indrive',
    comida: 'ifood ifd* ifd rappi ze|delivery restaurante* rest lanchonete pizz* hamburg* burg* burguer mc|donalds mcdonalds mcdonald* bk subway outback habibs giraffas bobs kfc starbucks cafe cafeteria padaria panific* confeitaria doceria sorvet* acai churrasc* espeto sushi temaki bar boteco cantina marmit* lanches bistro gelateria cacau|show',
    mercado: 'mercado|livre=compras mercado|pago=outros supermercado* mercado mercadinho mercearia hortifruti sacolao atacad* assai carrefour extra pao|de|acucar paodeacucar dia|supermercados sams|club makro bretas epa bahamas zona|sul st|marche oba|hortifruti verdemar guanabara savegnago tenda acougue feira quitanda minuto|pa',
    saude: 'farmacia* drogaria* drogasil drogaraia raia pacheco pague|menos ultrafarma onofre araujo panvel nissei clinica* hospital* laborat* odonto* dentista medic* psicolog* fisioterap* unimed hapvida amil otica* exame*',
    lazer: 'cinema* cinemark cinepolis kinoplex uci|cinemas ingresso* sympla eventim ticketmaster teatro show steam* steamgames playstation xbox nintendo nuuvem epic|games hotel* pousada airbnb booking decolar hoteis latam gol azul|linhas azul* cvc parque clube',
    casa: 'leroy* telhanorte tok|stok tokstok etna mobly madeiramadeira aluguel condominio imobiliaria cemig enel cpfl light|servicos energisa neoenergia coelba celpe equatorial copasa sabesp cedae sanepar comgas energia saneamento material|de|construcao ferragens ferragista casa|e|construcao ikea camicado',
    compras: 'amazon* mercadolivre mercadolibre shopee* shein aliexpress* magalu magazine* americanas casas|bahia pontofrio fast|shop kabum renner riachuelo cea c&a zara marisa hering centauro netshoes decathlon nike adidas havan boticario oboticario natura sephora daiso kalunga papelaria livraria petz cobasi temu olx enjoei',
  };
  const REGRAS = Object.entries(PALAVRAS).flatMap(([categoria, l]) => l.split(' ').map(p => {
    const [padrao, outra] = p.split('='), corpo = padrao.replace(/\*$/, '').split('|').map(x => x.replace(/[.*+?^${}()[\]\\]/g, '\\$&')).join('[^a-z0-9]*');
    return { categoria: outra || categoria, re: new RegExp(`(^|[^a-z0-9])${corpo}${padrao.endsWith('*') ? '' : '(?![a-z0-9])'}`), peso: padrao.length };
  // Regras mais longas primeiro: "mercado livre" antes de "mercado", "uber eats" antes de "uber".
  })).concat({ categoria: 'comida', re: /uber\s*\*?\s*eats/, peso: 99 }).sort((a, b) => b.peso - a.peso);
  // Categoria que o próprio banco escreveu no arquivo (C6 e Inter).
  const DO_BANCO = [[/combusti|posto/, 'combustivel'], [/supermerc|mercado|mercearia/, 'mercado'], [/restaur|aliment|lanch|bar/, 'comida'], [/transport|taxi|estaciona/, 'transporte'], [/saude|medic|farm|odont/, 'saude'], [/lazer|viage|turis|entreten|hotel|hosped|aere/, 'lazer'], [/casa|moradia|constru|servicos publicos|energia/, 'casa'], [/vestu|depart|compras|eletr|varejo|loja/, 'compras'], [/assinat|telecom|streaming/, 'assinaturas']];

  // O mesmo estabelecimento com números, datas ou pontuação diferentes.
  const loja = s => simples(s).replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim() || simples(s);
  // Aprende com o que já foi anotado; o lançamento mais recente vence.
  function memoria(lancamentos) {
    const m = new Map();
    for (const x of [...lancamentos].sort((a, b) => (a.criada || 0) - (b.criada || 0))) m.set(loja(x.nome), x.categoria);
    return m;
  }
  function sugerir(item, aprendido) {
    const sabida = aprendido.get(loja(item.nome)); if (sabida) return sabida;
    const n = simples(item.nome), r = REGRAS.find(x => x.re.test(n)); if (r) return r.categoria === 'outros' ? null : r.categoria;
    const b = simples(item.categoria || ''); return (b && DO_BANCO.find(([re]) => re.test(b)) || [])[1] || null;
  }
  const ehPagamento = n => /pagamento recebido|pagamento on ?line|pagamento (de |da |do )?(fatura|cartao)|pagto|inclusao de pagamento|pgto|fatura (do )?cartao/.test(simples(n));
  const ehGuardado = n => /aplicacao|resgate|\brdb\b|\bcdb\b|caixinha|cofrinho|investimento|poupanca/.test(simples(n));

  const dias = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;
  // Procura nos já anotados um igual; cada um só serve uma vez.
  function repetida(existentes, valor, dia, nomeItem) {
    const perto = existentes.filter(x => !x.usado && x.valor === valor && dias(x.data, dia) <= 3);
    const e = perto.find(x => x.data === dia && loja(x.nome) === loja(nomeItem)) || perto.sort((a, b) => dias(a.data, dia) - dias(b.data, dia))[0];
    if (e) e.usado = true;
    return !!e;
  }

  // Compras prontas para o cartão. Uma parcela "3 de 10" vira a compra inteira, começando na fatura certa.
  function paraCartao(itens, c, compras, F) {
    const doCartao = compras.filter(p => p.cartao === c.id), aprendido = memoria(compras);
    const avista = itens.filter(x => x.valor > 0 && !x.parcela).map(x => F.chaveDaCompra(c, x.data)), conta = {};
    for (const k of avista) conta[k] = (conta[k] || 0) + 1;
    const ultima = itens.map(x => x.data).sort().at(-1);
    const fatura = Object.keys(conta).sort((a, b) => conta[b] - conta[a] || b.localeCompare(a))[0] || F.chaveDaCompra(c, ultima);
    const soltas = doCartao.filter(p => p.mensal || (p.parcelas || 1) === 1).flatMap(p => p.mensal ? F.parcelas(c, p).map(x => ({ nome: p.nome, valor: p.valor, data: x.data })) : [{ nome: p.nome, valor: p.valor, data: p.data }]);
    const parceladas = doCartao.filter(p => (p.parcelas || 1) > 1).map(p => ({ p, inicio: F.chaveDaCompra(c, p.data) }));
    const fora = [], lista = [];
    for (const x of itens) {
      if (x.valor <= 0 || ehPagamento(x.nome)) { fora.push(x); continue; }
      const v = { nome: x.nome, valor: x.valor, data: x.data, parcelas: 1, numero: 1, sugestao: sugerir(x, aprendido) };
      if (x.parcela) {
        const { numero, total } = x.parcela, inicio = F.somaMes(fatura, 1 - numero);
        const igual = parceladas.find(y => !y.usado && y.p.parcelas === total && Math.abs(y.p.valor - x.valor * total) <= total && y.inicio === inicio && (loja(y.p.nome) === loja(x.nome) || dias(y.p.data, x.data) <= 3 || y.p.valor === x.valor * total));
        if (igual) igual.usado = true;
        // Alguns bancos dão a data da compra; outros, a da parcela.
        const recuada = F.diaNoMes(F.somaMes(x.data.slice(0, 7), 1 - numero), +x.data.slice(8));
        const fecha = new Date(F.dataFechamento(c, inicio) + 'T12:00'); fecha.setDate(fecha.getDate() - 1);
        const dia = [x.data, recuada].find(d => F.chaveDaCompra(c, d) === inicio) || F.iso(fecha);
        Object.assign(v, { valor: x.valor * total, data: dia, parcelas: total, numero, repetida: !!igual });
      } else v.repetida = repetida(soltas, x.valor, x.data, x.nome);
      lista.push(v);
    }
    return { fatura, lista, fora, outraFatura: avista.filter(k => k !== fatura).length };
  }
  function paraConta(itens, c, movimentos) {
    const aprendido = memoria(movimentos.filter(m => m.tipo === 'saida' && !['fatura', 'transferencia'].includes(m.categoria)));
    const meus = movimentos.filter(m => m.conta === c.id || m.destino === c.id).map(m => ({ nome: m.nome, data: m.data, valor: (m.conta === c.id && m.tipo !== 'entrada' ? 1 : -1) * m.valor }));
    return { fora: [], lista: itens.map(x => {
      const tipo = x.valor > 0 ? 'saida' : 'entrada', fixa = ehGuardado(x.nome) ? 'transferencia' : tipo === 'entrada' ? 'entrada' : ehPagamento(x.nome) ? 'fatura' : null;
      return { nome: x.nome, valor: Math.abs(x.valor), data: x.data, tipo, fixa, sugestao: fixa || sugerir(x, aprendido), repetida: repetida(meus, x.valor, x.data, x.nome) };
    }) };
  }
  return { texto, centavos, data, ler, loja, memoria, sugerir, paraCartao, paraConta };
})();
if (typeof module !== 'undefined') module.exports = Importar;
