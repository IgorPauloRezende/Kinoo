# Guia Completo de Configuração: Autenticação Supabase + E-mails Resend (Kinoo)

Este guia descreve exatamente o que configurar fora do código para ativar o sistema completo de cadastro, verificação de e-mail, códigos de 6 dígitos (OTP), recuperação de senha e proteção de conta na **Kinoo**.

---

## 1. Criar e Configurar o Projeto no Supabase

1. Acesse [supabase.com](https://supabase.com) e clique em **New project**.
2. Escolha sua organização, defina o nome do projeto (ex.: `kinoo-auth`), uma senha forte para o PostgreSQL e a região mais próxima (ex.: `sa-east-1` / São Paulo).
3. Aguarde a inicialização e abra **Project Settings → API**:
   - Copie **Project URL** → use em `SUPABASE_URL` e `VITE_SUPABASE_URL`.
   - Copie **anon public** key → use em `VITE_SUPABASE_ANON_KEY`.
   - Copie **service_role** secret key → use **apenas** em `SUPABASE_SERVICE_ROLE_KEY` (nunca use prefixo `VITE_`).

### 1.1 Aplicar Tabelas, Triggers e Políticas RLS

1. No painel do Supabase, abra **SQL Editor → New query**.
2. Copie todo o conteúdo do arquivo `supabase/schema.sql` deste repositório e execute (**Run**).
3. Verifique se foram criadas:
   - `public.profiles` com **Row Level Security (RLS)** ativado (somente o próprio usuário autenticado acessa/atualiza seus dados via `auth.uid() = id`).
   - `public.auth_security_tokens` com **RLS ativado** e acesso bloqueado para `anon` e `authenticated` (somente o servidor via `service_role` grava/consome tokens únicos e OTPs).
   - Trigger `on_auth_user_created` para criar automaticamente o perfil do usuário em `public.profiles`.

### 1.2 Configurar URLs e Redirecionamento no Supabase Auth

1. No Supabase, vá em **Authentication → URL Configuration**:
   - **Site URL**: URL pública principal do app (ex.: `https://seu-dominio.com` ou `http://localhost:3000` em desenvolvimento).
   - **Redirect URLs**: adicione `http://localhost:3000/*` e `https://seu-dominio.com/*`.
2. Como a Kinoo utiliza links assinados gerados pelo backend e templates HTML personalizados enviados via **Resend**, desabilite ou deixe como fallback os templates padrão do Supabase em **Authentication → Email Templates** (garantindo que os e-mails oficiais saiam sempre com o layout e domínio da Kinoo via Resend).
3. Em **Authentication → Providers → Email**:
   - Mantenha **Enable Email provider** ativo.
   - Mantenha **Confirm email** ativo para exigir confirmação antes de sessões diretas.

---

## 2. Configurar a Conta e API Key no Resend

1. Acesse [resend.com](https://resend.com) e crie/entre na sua conta.
2. Vá em **API Keys → Create API Key**:
   - Nome sugerido: `kinoo-backend-prod`.
   - Permissão: **Sending access**.
   - Copie a chave (`re_...`) e configure em `RESEND_API_KEY` (somente no servidor).

---

## 3. Configurar Domínio Personalizado e Registros DNS (SPF, DKIM e DMARC)

Para enviar e-mails reais sem cair em spam e para qualquer destinatário, configure um domínio próprio (ex.: `mail.seudominio.com`):

1. No painel da **Resend**, abra **Domains → Add Domain** e informe seu subdomínio dedicado de envio (ex.: `mail.seudominio.com` ou seu domínio principal).
2. A Resend exibirá exatamente os registros DNS que devem ser adicionados no seu provedor de domínio (Cloudflare, Route53, Registro.br, GoDaddy, Namecheap, etc.):
   - **DKIM (TXT / CNAME)**: assinatura criptográfica que comprova que o e-mail foi realmente emitido pela Kinoo via Resend. Copie o(s) registro(s) `resend._domainkey` exatamente como mostrados no painel da Resend.
   - **SPF (TXT / MX no subdomínio de bounce)**: autoriza os servidores da Resend a enviar em nome do seu domínio (ex.: registro MX + TXT `v=spf1 include:amazonses.com ~all` gerado no painel da Resend).
   - **DMARC (TXT em `_dmarc.seudominio.com`)**: define a política contra falsificação de remetente. Exemplo inicial recomendado:
     ```text
     Tipo: TXT
     Host/Nome: _dmarc
     Valor: v=DMARC1; p=quarantine; rua=mailto:dmarc@seudominio.com; pct=100; adkim=s; aspf=s
     ```
     *(Após validar que todos os envios legítimos estão passando com SPF+DKIM, você pode endurecer para `p=reject`.)*
3. Clique em **Verify DNS Records** na Resend e aguarde o status **Verified**.
4. Defina a variável de remetente no servidor:
   ```env
   RESEND_FROM_EMAIL="Kinoo <no-reply@seudominio.com>"
   ```

---

## 4. Variáveis de Ambiente Necessárias

Configure no arquivo `.env` local ou nos segredos do provedor de hospedagem (nunca suba `.env` para o Git):

```env
APP_URL="http://localhost:3000"
CORS_ALLOWED_ORIGINS=""

VITE_SUPABASE_URL="https://SEU-PROJETO.supabase.co"
VITE_SUPABASE_ANON_KEY="SUA_ANON_PUBLIC_KEY"

SUPABASE_URL="https://SEU-PROJETO.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="SUA_SERVICE_ROLE_KEY"

RESEND_API_KEY="re_SUA_CHAVE_RESEND"
RESEND_FROM_EMAIL="Kinoo <no-reply@seu-dominio-verificado.com>"

TMDB_API_KEY="SUA_CHAVE_TMDB"
```

---

## 5. Executar Localmente e Publicar

### Localmente
```bash
npm install
npm run build
npm run dev
```
Acesse `http://localhost:3000`.

### Produção (Render + GitHub Pages ou Full-Stack Node)
Como o envio de e-mails com Resend, validação de tokens únicos, códigos OTP e rotas protegidas utilizam chaves secretas no servidor (`server.ts`), publique o backend em um serviço Node/Express (como **Render**):
- Comando de build: `npm install && npm run build`
- Comando de inicialização: `npm run start` (`tsx server.ts`)
- Health Check: `/api/health`
- Garanta HTTPS habilitado (`APP_URL=https://igorpaulorezende.github.io/Kinoo`) e configure `CORS_ALLOWED_ORIGINS=https://igorpaulorezende.github.io` no painel do servidor.

> Veja o passo a passo completo para publicar no Render e conectar ao GitHub Pages em `docs/RENDER_DEPLOY.md`.
