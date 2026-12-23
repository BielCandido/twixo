const F=require('../fatura.js'),a=require('assert').strictEqual;
const n={id:'n',limite:100000,fechamento:3,vencimento:10,pagas:{}},i={id:'i',limite:1,fechamento:25,vencimento:5,pagas:{}},z={id:'z',fechamento:31,vencimento:7,limite:1};
a(F.chaveDaCompra(n,'2026-12-22'),'2027-01');a(F.chaveDaCompra(n,'2026-12-02'),'2026-12');a(F.chaveDaCompra(n,'2026-12-03'),'2027-01');
a(F.chaveDaCompra(i,'2026-12-22'),'2027-01');a(F.chaveDaCompra(i,'2026-12-25'),'2027-02');
a(F.chaveDaCompra(z,'2026-02-28'),'2026-04');a(F.dataFechamento(z,'2026-03'),'2026-02-28');a(F.dataFechamento(i,'2027-01'),'2026-12-25');
const p=[{cartao:'n',valor:10000,parcelas:3,data:'2026-11-20'}];
a(F.parcelas(n,p[0]).map(x=>x.valor+x.chave).join(),'33342026-12,33332027-01,33332027-02');
let r=F.resumo(n,p,'2026-12-22');a(r.usado,10000);a(r.foco,'2026-12');a(r.situacao('2026-12'),'atrasada');
n.pagas['2026-12']=true;r=F.resumo(n,p,'2026-12-22');a(r.usado,6666);a(r.foco,'2027-01');a(r.situacao('2027-01'),'aberta');console.log('regras ok');
// Assinatura mensal
const s={id:'s',cartao:'n',valor:2000,mensal:true,data:'2026-10-31'},nn={...n,pagas:{}};
const oc=F.parcelas(nn,s,'2026-12-22');a(oc.slice(0,4).map(x=>x.data).join(),'2026-10-31,2026-11-30,2026-12-31,2027-01-31');
a(oc.filter(x=>!x.prevista).length,2);r=F.resumo(nn,[s],'2026-12-22');a(r.usado,4000);a(r.total('2027-01'),0);a(r.previsto('2027-01'),2000);a(r.foco,'2026-11');
a(F.proximaCobranca(s,'2026-12-22'),'2026-12-31');a(F.parcelas(nn,{...s,fim:'2026-12-22'},'2026-12-22').length,2);
// Compra antiga: o que já venceu entra como pago, sem mexer em fatura que já tinha compras
const velha={id:'v',cartao:'n',valor:100000,parcelas:10,data:'2026-08-20'};
a(F.vencidasVazias(nn,velha,[],'2026-12-22').join(),'2026-09,2026-10,2026-11,2026-12');
a(F.vencidasVazias(nn,velha,p,'2026-12-22').join(),'2026-09,2026-10,2026-11');console.log('assinaturas e parcelas antigas ok');
// Lançamentos fixos das contas
const fixo={data:'2026-01-31',mensal:true};a(F.repeticoes(fixo,'2026-03-10').slice(0,3).join(),'2026-01-31,2026-02-28,2026-03-31');a(F.repeticoes(fixo,'2026-03-10').length,15);
a(F.repeticoes({...fixo,fim:'2026-02-28'},'2026-03-10').length,2);a(F.repeticoes({data:'2030-01-01',mensal:true},'2026-03-10').length,0);console.log('fixos ok');
