// Enquanto supabaseUrl estiver vazio, o app guarda tudo só neste navegador, sem login.
// Os dois valores ficam no painel do Supabase, em Project Settings > API Keys.
// Use a chave pública (publishable/anon). Nunca coloque aqui a chave secreta (secret/service_role).
window.TWIXO = {
  supabaseUrl: '',
  supabaseChave: '',
  exemplo: true, // sem login, abre com dados de exemplo na primeira vez
};
