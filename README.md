# Dashboard Operacional JND

Dashboard web responsivo, visual claro, formulário diário, indicadores calculados e histórico persistido no Supabase. Tela de login com senha e sessão assinada no servidor (cookie HttpOnly).

## 1. Criar o banco (Supabase)
1. Crie um projeto em https://supabase.com.
2. Abra SQL Editor e execute o conteúdo de `supabase-schema.sql`.
3. Em Project Settings > API, copie Project URL e `service_role` key.

## 2. Publicar na Vercel
1. Envie esta pasta para um repositório privado no GitHub.
2. Na Vercel, importe o repositório e faça o deploy.
3. Em Settings > Environment Variables, configure:
   - `DASHBOARD_PASSWORD` = uma senha forte e exclusiva para o acesso ao dashboard.
   - `SUPABASE_URL` = Project URL do Supabase.
   - `SUPABASE_SERVICE_ROLE_KEY` = chave `service_role` do Supabase.
4. Faça redeploy após configurar as variáveis.

Ao abrir o link, o usuário verá uma tela de login. A senha é o valor de `DASHBOARD_PASSWORD`. A sessão expira após 12 horas. Não compartilhe a chave service_role.

## 3. Rodar localmente
- `npm install`
- `npm run build`

Para testar o fluxo completo localmente, use a Vercel CLI (`vercel dev`) com as variáveis configuradas. Login, salvar e histórico dependem das funções serverless e do Supabase.

## Funcionalidades
- Formulário para atualizar indicadores diários.
- Cálculo automático do total de check-in e pallets.
- Comparação planejado x realizado.
- Ranking visual de clientes.
- Histórico dos relatórios salvos.
- Layout responsivo para desktop e celular.

## Dados iniciais
O primeiro acesso autenticado, com banco vazio, vem preenchido com os números enviados para o período 07 a 08 de dezembro de 2026. Os campos de Tela 20 permanecem como “Não informado”, pois não havia números no relatório original.
