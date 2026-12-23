const F = require('../fatura.js'), I = require('../importar.js'), assert = require('assert'), a = assert.strictEqual, d = assert.deepStrictEqual;
const v = { '12.50': 1250, '"64,57"': 6457, '- 50,22': -5022, 'R$ 5.052,57': 505257, '-R$ 5,00': -500, '155.71': 15571, '1.234': 123400, '100': 10000, '1,234.5': 123450, 'x': null };
for (const [s, n] of Object.entries(v)) a(I.centavos(s), n, s);
a(I.data('30/05/2026'), '2026-05-30'); a(I.data('20261201000000[-3:BRT]'), '2026-12-01'); a(I.data('31/02/2026'), null);
// Nubank
const nu = I.ler('\ufeffdate,title,amount\n2026-12-07,Shopee *Shopfavs - Parcela 2/12,"64,57"\n2026-12-08,Posto Shell,150.00\n2026-12-09,Pagamento recebido,"- 900,22"\n2026-12-20,IFD*Pizzaria do Ze,"79,70"\n\n');
a(nu.tipo, 'cartao'); a(nu.itens.length, 4); d(nu.itens[0], { data: '2026-12-07', nome: 'Shopee *Shopfavs', valor: 6457, parcela: { numero: 2, total: 12 }, categoria: '' }); a(nu.itens[2].valor, -90022);
// C6, Inter com espaços e aspas, extrato com cabeçalho extra
const c6 = I.ler('Data de Compra;Nome no Cartão;Final do Cartão;Categoria;Descrição;Parcela;Valor (em US$);Cotação (em R$);Valor (em R$)\n30/05/2026;FULANO;1111;Assistência médica e odontológica;CLINICA "SORRISO";6/7;0;0;155.71\n02/11/2026;FULANO;1111;Vestuário;LOJA QUALQUER;Única;0;0;80\n');
a(c6.itens[0].nome, 'Clinica "sorriso"'); a(c6.itens[0].valor, 15571); d(c6.itens[0].parcela, { numero: 6, total: 7 }); a(c6.itens[1].parcela, null);
const inter = I.ler('"Data","Lançamento","Categoria","Tipo","Valor"\n"27/11/2026","LOJA EXEMPLO           Betim         BRA","TRANSPORTE","Compra à vista","R$ 15,00"\n"28/11/2026","CURSO X","OUTROS","Parcela 2/3","R$ 1.015,00"\n');
a(inter.tipo, 'cartao'); a(inter.itens[0].nome, 'Loja Exemplo'); a(inter.itens[1].valor, 101500); a(inter.itens[1].parcela.numero, 2);
const ext = I.ler('Extrato Conta Corrente \nConta ;1\n\nData Lançamento;Histórico;Descrição;Valor;Saldo\n01/12/2026;Pix enviado;PADARIA;-10,50;90,00\n02/12/2026;Pix recebido;MARIA;100,00;190,00\n');
a(ext.tipo, 'conta'); d(ext.itens.map(x => x.valor), [1050, -10000]);
const o = I.ler('OFXHEADER:100\n<OFX><CREDITCARDMSGSRSV1><CCSTMTRS><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261210000000[-3:BRT]</DTPOSTED><TRNAMT>-45.90</TRNAMT><FITID>1<MEMO>M&amp;M Lanches</MEMO></STMTTRN><STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261211<TRNAMT>10.00<MEMO>Estorno</STMTTRN><STMTTRN><DTPOSTED>20261212<TRNAMT>-5.00<MEMO>X</STMTTRN></OFX>');
a(o.tipo, 'cartao'); a(o.itens[0].nome, 'M&M Lanches'); d(o.itens.map(x => x.valor), [4590, -1000, 500]);
assert.throws(() => I.ler('oi')); assert.throws(() => I.ler('date,title,amount\n'));
a(I.texto(new Uint8Array([0x46, 0xe1])), 'Fá');
// Categorias
const m = new Map(), s = n => I.sugerir({ nome: n }, m);
for (const [n, c] of [['Posto Shell', 'combustivel'], ['Uber *Trip', 'transporte'], ['Uber *Eats', 'comida'], ['Mercado Livre', 'compras'], ['Mercadolivre*2produtos', 'compras'], ['Supermercados Bh', 'mercado'], ['Mercado Pago', null], ['Drogasil 1234', 'saude'], ['Netflix.Com', 'assinaturas'], ['Barbearia do Ze', null], ['Amazon Prime', 'assinaturas'], ['Amazon Marketplace', 'compras'], ['Cemig Distribuicao', 'casa'], ['Extraordinario', null], ['Ifd*Pizzaria', 'comida'], ['99app *99app', 'transporte'], ['Azul Linhas Aereas', 'lazer'], ['C&A Modas', 'compras'], ['Mc Donalds', 'comida'], ['Jose da Silva', null]]) a(s(n), c, n);
a(I.sugerir({ nome: 'Xpto', categoria: 'Vestuário' }, m), 'compras');
a(I.sugerir({ nome: 'Barbearia do Ze 02' }, I.memoria([{ nome: 'BARBEARIA DO ZE 01', categoria: 'saude', criada: 1 }, { nome: 'Barbearia do Ze', categoria: 'lazer', criada: 2 }])), 'lazer');
// Cartão: parcela 2/12 vira a compra inteira, com a segunda parcela nesta fatura
const c = { id: 'n', limite: 1e6, fechamento: 3, vencimento: 10, pagas: {} };
const r = I.paraCartao(nu.itens, c, [], F); a(r.fatura, '2027-01'); a(r.lista.length, 3); a(r.fora.length, 1); a(r.outraFatura, 0);
const p = r.lista[0]; a(p.valor, 6457 * 12); a(p.parcelas, 12);
const ps = F.parcelas(c, { ...p, cartao: 'n' }, '2026-12-23'); a(ps[1].chave, '2027-01'); a(ps[1].valor, 6457);
// Importar de novo: tudo repetido. No mês seguinte, a parcela 3/12 também é reconhecida.
const salvas = r.lista.map((x, i) => ({ id: 'x' + i, cartao: 'n', nome: x.nome, valor: x.valor, data: x.data, parcelas: x.parcelas, categoria: x.sugestao }));
a(I.paraCartao(nu.itens, c, salvas, F).lista.every(x => x.repetida), true);
const jan = I.ler('date,title,amount\n2027-01-07,Shopee *Shopfavs - Parcela 3/12,"64,57"\n2027-01-08,Posto Shell,150.00\n');
d(I.paraCartao(jan.itens, c, salvas, F).lista.map(x => x.repetida), [true, false]);
// C6 traz a data original; anotada à mão com outro nome também é achada; duas iguais no mesmo dia não se anulam
const rc = I.paraCartao(c6.itens, { ...c, id: 'c', fechamento: 14, vencimento: 20 }, [], F); a(rc.fatura, '2026-11'); a(rc.lista[0].data, '2026-05-30');
const dois = [1, 2].map(() => ({ data: '2026-12-08', nome: 'Uber', valor: 1000, parcela: null }));
d(I.paraCartao(dois, c, [{ id: 'u', cartao: 'n', nome: 'Táxi', valor: 1000, data: '2026-12-07', parcelas: 1 }], F).lista.map(x => x.repetida), [true, false]);
// Conta
const k = I.paraConta(I.ler('Data,Valor,Identificador,Descrição\n05/12/2026,2800.00,a,Transferência recebida pelo Pix - Empresa\n10/12/2026,-500.00,b,Pagamento de fatura\n11/12/2026,-200.00,c,Aplicação RDB\n12/12/2026,-30.00,d,Compra no débito - Padaria Central\n').itens, { id: 'k' }, []);
d(k.lista.map(x => [x.tipo, x.sugestao]), [['entrada', 'entrada'], ['saida', 'fatura'], ['saida', 'transferencia'], ['saida', 'comida']]);
console.log('importação ok');
