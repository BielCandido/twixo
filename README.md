# Twixo

App web para acompanhar cartões de crédito: limite, compras, parcelas, assinaturas, contas com saldo, entradas e gastos fixos, cofrinhos, importação de fatura, faturas, resumo do mês, meta de gastos e limites por categoria. Funciona no iPhone, no Android e no computador, e pode ser instalado na tela inicial.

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

### Entrar com Google

1. No Google Cloud, crie um cliente OAuth do tipo aplicativo da Web. Em URIs de redirecionamento, use `https://SEU-PROJETO.supabase.co/auth/v1/callback`.
2. No Supabase, em Authentication > Sign In / Providers > Google, ligue o provedor e cole o ID e a chave secreta do cliente. A chave secreta fica só lá, nunca no código.
3. Em URL Configuration, inclua em Redirect URLs cada endereço em que o app roda, como `http://localhost:8000/`.

O botão aparece sozinho na tela de entrada quando o provedor está ligado.

Cada conta só vê os próprios cartões, contas e compras. Isso é garantido no banco, pelas regras de acesso em `esquema.sql`.

## Hospedar

Qualquer hospedagem de site estático com HTTPS serve. A pasta inteira é o site.

Na Vercel, `vercel.json` define os cabeçalhos de segurança. Se trocar de projeto no Supabase, atualize também o endereço em `connect-src` e em `api/acordar.mjs`.

O plano grátis do Supabase pausa projetos com pouco uso. Para evitar isso, a Vercel chama `api/acordar.mjs` uma vez por dia. O horário fica em `crons`, no `vercel.json`.

## Avisos de fatura

O banco chama a função `supabase/functions/avisar` todo dia às 9h. Ela avisa 3 dias antes do vencimento e no dia, se a fatura não estiver marcada como paga.

1. No Supabase, em Edge Functions, publique a função `avisar` com os dois arquivos da pasta e desligue "Verify JWT".
2. No SQL Editor, rode `supabase/avisos.sql`. As chaves são criadas no próprio banco; não há nada para copiar.

`fatura.js` existe também na pasta da função. Se mudar as regras, copie o arquivo de novo e publique a função. Teste: `node testes/avisar.test.mjs`.

## Instalar no celular

- iPhone: no Safari, Compartilhar > Adicionar à Tela de Início.
- Android: no Chrome, menu > Adicionar à tela inicial.

## Arquivos

- `fatura.js`: regras de fechamento, vencimento e parcelas. Teste: `node testes/fatura.test.js`.
- `importar.js`: leitura de CSV e OFX dos bancos e sugestão de categoria. Teste: `node testes/importar.test.js`.
- `store.js`: dados, login e sincronização.
- `app.js` e `style.css`: telas.
- `privacidade.html`: página de privacidade, exigida pelo Google para liberar o login a todos.
- `api/acordar.mjs`: consulta diária que evita a pausa do banco.
- `sw.js`: abre o app sem internet.
