# Twixo

App web para acompanhar cartões de crédito: limite, compras, parcelas, assinaturas, contas com saldo, faturas, resumo do mês e meta de gastos. Funciona no iPhone, no Android e no computador, e pode ser instalado na tela inicial.

É HTML, CSS e JavaScript puros, sem etapa de build.

## Rodar no computador

```
python3 -m http.server 8000
```

Abra http://localhost:8000. Sem Supabase configurado, os dados ficam só naquele navegador.

## Ligar login e sincronização

1. Crie um projeto em https://supabase.com.
2. No SQL Editor, rode `supabase/esquema.sql`.
3. Em `config.js`, preencha a URL do projeto e a chave **pública** (publishable/anon).
4. Depois de hospedar, coloque o endereço do app em Authentication > URL Configuration (Site URL e Redirect URLs). Os links de confirmar e-mail e trocar senha dependem disso.

Cada conta só vê os próprios cartões, contas e compras. Isso é garantido no banco, pelas regras de acesso em `esquema.sql`.

## Hospedar

Qualquer hospedagem de site estático com HTTPS serve. A pasta inteira é o site.

## Instalar no celular

- iPhone: no Safari, Compartilhar > Adicionar à Tela de Início.
- Android: no Chrome, menu > Adicionar à tela inicial.

## Arquivos

- `fatura.js`: regras de fechamento, vencimento e parcelas. Teste: `node testes/fatura.test.js`.
- `store.js`: dados, login e sincronização.
- `app.js` e `style.css`: telas.
- `sw.js`: abre o app sem internet.
