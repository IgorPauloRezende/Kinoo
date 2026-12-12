# Guia de Implantação do Backend Kinoo no Render

Este guia explica como publicar o backend da **Kinoo** (`server.ts` com Express + TypeScript) no **Render**, mantendo integração total com o frontend publicado no GitHub Pages:

- **Frontend (GitHub Pages):** `https://igorpaulorezende.github.io/Kinoo/`
- **Backend (Render Web Service):** `https://SEU-SERVICO.onrender.com`

---

## 1. Criar o Web Service no Render

1. Acesse o painel do [Render](https://dashboard.render.com) e clique em **New + → Web Service**.
2. Conecte o repositório GitHub da Kinoo.
3. Configure os parâmetros do serviço:
   - **Runtime:** `Node`
   - **Root Directory:** *(deixe vazio)*
   - **Build Command:**
     ```bash
     npm install && npm run build
     ```
     *(Se quiser publicar apenas o backend sem compilar o frontend estático no Render, use `npm install`; com `npm install && npm run build`, o Render também valida e compila o projeto completo.)*
   - **Start Command:**
     ```bash
     npm run start
     ```
     *(Executa `tsx server.ts`, escutando em `0.0.0.0` na porta definida automaticamente por `process.env.PORT`.)*
   - **Health Check Path:**
     ```text
     /api/health
     ```

---

## 2. Variáveis de Ambiente no Render (Environment Variables)

Adicione as variáveis abaixo em **Environment** no serviço do Render. **Nunca** exponha chaves privadas (`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `TMDB_API_KEY`) no frontend ou no GitHub Pages:

| Variável | Visibilidade | Valor / Exemplo |
| --- | --- | --- |
| `NODE_ENV` | Servidor | `production` |
| `APP_URL` | Servidor | `https://igorpaulorezende.github.io/Kinoo` |
| `CORS_ALLOWED_ORIGINS` | Servidor | `https://igorpaulorezende.github.io` |
| `SUPABASE_URL` | Servidor | `https://SEU-PROJETO.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Privada (Servidor)** | `sua_service_role_key_do_supabase` |
| `RESEND_API_KEY` | **Privada (Servidor)** | `re_sua_api_key_do_resend` |
| `RESEND_FROM_EMAIL` | Servidor | `Kinoo <no-reply@seu-dominio-verificado.com>` |
| `TMDB_API_KEY` | **Privada (Servidor)** | `sua_chave_tmdb_v3` |
| `VITE_SUPABASE_URL` | Opcional / Pública | `https://SEU-PROJETO.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Opcional / Pública | `sua_anon_public_key_do_supabase` |

> **Observações importantes:**
> - `APP_URL` deve apontar para `https://igorpaulorezende.github.io/Kinoo` para que os botões de confirmação de cadastro e recuperação de senha enviados por e-mail abram corretamente no frontend do GitHub Pages.
> - `CORS_ALLOWED_ORIGINS` aceita uma ou mais origens separadas por vírgula (ex.: `https://igorpaulorezende.github.io,http://localhost:3000`) e nunca aplica `*` nas rotas de autenticação (`/api/auth/*`, `/api/account/*`) ou `/api/health`.
> - O Render injeta `PORT` automaticamente em `process.env.PORT`; o servidor escuta em `0.0.0.0:${PORT}`.

---

## 3. Conectar o Frontend do GitHub Pages ao Backend no Render (`VITE_API_BASE_URL`)

Como o Vite injeta as variáveis `VITE_*` **durante a compilação (`npm run build`)** do frontend estático, `VITE_API_BASE_URL` precisa estar configurada no GitHub **antes** do workflow gerar a pasta `dist/` para o GitHub Pages:

1. No repositório do GitHub, acesse **Settings → Secrets and variables → Actions → Variables**.
2. Crie/atualize as variáveis públicas em **Repository variables** *(ou nas Environment variables de `github-pages`, já que o workflow usa `environment: github-pages` no job `build`)*:
   - `VITE_API_BASE_URL` = `https://SEU-SERVICO.onrender.com` *(sem barra `/` no final)*
   - `VITE_TMDB_PROXY_URL` = `https://SEU-SERVICO.onrender.com` *(opcional; fallback automático para `VITE_API_BASE_URL`)*
   - `VITE_SUPABASE_URL` = `https://SEU-PROJETO.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `sua_anon_public_key_do_supabase`
3. Rode o workflow **Actions → Deploy to GitHub Pages → Run workflow** para recompilar o frontend já apontando para o backend do Render.

> **Importante:** Não confunda `APP_URL` com a URL do Render:
> - `APP_URL` (no Render) deve ser `https://igorpaulorezende.github.io/Kinoo` (para onde os links dos e-mails redirecionam o usuário).
> - `VITE_API_BASE_URL` (no build do GitHub Pages) deve ser `https://SEU-SERVICO.onrender.com` (para onde o navegador envia as chamadas `/api/*`).

Também adicione `https://igorpaulorezende.github.io/Kinoo/` em **Supabase → Authentication → URL Configuration → Redirect URLs** (e `https://igorpaulorezende.github.io` nos **Domínios autorizados** do Firebase Authentication se utilizar o login Google).

---

## 4. Como Verificar o Servidor após o Deploy (`/api/health`)

Após o deploy concluir no Render, acesse no navegador ou via terminal:

```bash
curl -i https://SEU-SERVICO.onrender.com/api/health
```

Resposta esperada (`HTTP 200`):

```json
{
  "ok": true,
  "tmdbConfigured": true,
  "supabaseConfigured": true,
  "resendConfigured": true
}
```

Se algum campo vier como `false`, revise a variável de ambiente correspondente no painel do Render e clique em **Manual Deploy → Clear build cache & deploy** ou reinicie o serviço.

Para testar também o **preflight CORS (`OPTIONS`)** simulando o frontend do GitHub Pages:

```bash
curl -i -X OPTIONS \
  -H "Origin: https://igorpaulorezende.github.io" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type, Authorization" \
  https://SEU-SERVICO.onrender.com/api/auth/register
```

A resposta esperada é `HTTP 204` com `Access-Control-Allow-Origin: https://igorpaulorezende.github.io` e `Vary: Origin`.
