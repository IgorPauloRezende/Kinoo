# Passo a Passo para Publicar o Kinoo na Google Play Store (Iniciante)

Este guia foi feito para quem está começando do zero. O **Kinoo** já está pronto com:
- **App instalável (PWA)** para celular (ícones, offline, tela cheia);
- **Modo TV com controle remoto** (setas, OK, Voltar e teclas de mídia);
- **Configuração Capacitor** (`capacitor.config.json`) na raiz do projeto.

> **Importante:** O AI Studio cria o código web, mas o arquivo final da Play Store (`.aab`) precisa ser gerado fora daqui (usando o **PWABuilder** ou o **Android Studio** no seu computador).

---

## Pré-requisito: deixar o Kinoo no ar em um link fixo (HTTPS)

Antes de enviar para a Play Store, seu site precisa estar acessível em uma URL fixa:
1. Conecte este projeto ao **GitHub** (aba **GitHub** → **Create new repository**).
2. Deixe o backend rodando no **Render** (veja `docs/RENDER_DEPLOY.md`).
3. Deixe o frontend publicado (ex.: **GitHub Pages**, **Vercel** ou o próprio **Render**).

---

## Opção 1 (Mais Fácil — Recomendada para começar): PWABuilder

Com o **PWABuilder**, você **não precisa instalar Android Studio** nem mexer em código.

1. Acesse [pwabuilder.com](https://www.pwabuilder.com/).
2. Cole o link fixo do seu site publicado (ex.: `https://igorpaulorezende.github.io/Kinoo/`).
3. Clique em **Start** e espere a análise.
4. Na seção **Android**, clique em **Package for store**.
5. Confira os dados:
   - **Package ID:** `com.kinoo.app` *(ou outro identificador único seu, sem espaços ou acentos)*
   - **App name:** `Kinoo`
   - **Signing key:** selecione **Create new** (guarde bem o arquivo `.keystore` e a senha que vierem no ZIP!).
6. Clique em **Generate Package** e baixe o arquivo `.zip`.
7. Dentro do `.zip`, você encontrará o arquivo **`.aab`** — é esse arquivo que sobe na Google Play Store!

---

## Opção 2 (App empacotado nativamente): Capacitor + Android Studio

Use esta opção se quiser um app Android gerado diretamente no seu computador (incluindo Android TV).

### Passo 1: Instalar os programas no computador
Baixe e instale:
- **Node.js (versão LTS):** [nodejs.org](https://nodejs.org/)
- **Git:** [git-scm.com](https://git-scm.com/)
- **Android Studio:** [developer.android.com/studio](https://developer.android.com/studio)

### Passo 2: Liberar o app no servidor (CORS e Login)
No seu painel do **Render** (variáveis de ambiente):
- Atualize `CORS_ALLOWED_ORIGINS` para incluir `https://localhost,capacitor://localhost`, separado por vírgula:
  ```text
  https://igorpaulorezende.github.io,https://localhost,capacitor://localhost
  ```
No **Firebase Console** (Authentication → Settings → Authorized domains):
- Confirme que `localhost` está na lista (por padrão já costuma estar).

### Passo 3: Baixar o projeto do GitHub
Abra o **Terminal** (ou PowerShell no Windows) e rode:
```bash
git clone https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
cd SEU_REPOSITORIO
npm install
```

### Passo 4: Preparar os arquivos do Capacitor
Crie um arquivo `.env.production` na raiz do projeto com o endereço do seu backend no Render:
```text
VITE_API_BASE_URL=https://SEU-SERVICO.onrender.com
```
*(Se usar Supabase público, coloque também `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` — nunca coloque chaves privadas como `TMDB_API_KEY` ou `SUPABASE_SERVICE_ROLE_KEY` neste arquivo.)*

Depois rode:
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
```

### Passo 5: Abrir no Android Studio e testar
```bash
npx cap open android
```
1. Espere o Android Studio terminar de baixar/sincronizar o projeto (barra de progresso embaixo).
2. Conecte um celular Android por cabo USB (com Depuração USB ativada) ou crie um emulador em **Device Manager**.
3. Clique no botão verde **▶ Run** para ver o Kinoo funcionando como app nativo!

### Passo 6: Gerar o arquivo `.aab` para a Play Store
No menu superior do Android Studio:
1. Clique em **Build → Generate Signed App Bundle / APK...**
2. Escolha **Android App Bundle** e clique em **Next**.
3. Em **Key store path**, clique em **Create new...** (salve o arquivo e **anote a senha em um lugar seguro** — você vai precisar dela sempre que atualizar o app).
4. Clique em **Next**, escolha **release** e depois **Create**.
5. Quando terminar, clique em **locate** no aviso — o arquivo **`app-release.aab`** estará pronto!

---

## Como subir na Google Play Store

1. Acesse [play.google.com/console](https://play.google.com/console/) e crie uma conta de desenvolvedor (o Google cobra uma **taxa única de US$ 25**).
2. Clique em **Criar app**:
   - **Nome:** `Kinoo`
   - **Idioma padrão:** Português (Brasil)
   - **Tipo:** App (Gratuito)
3. Preencha as informações da loja:
   - Ícone (512×512 — você pode usar `public/pwa-512x512.png`);
   - Imagem de capa (1024×500);
   - Capturas de tela do celular (e da TV, se for publicar para Android TV);
   - Descrição curta, descrição completa e link de Política de Privacidade.
4. Responda os questionários obrigatórios (classificação indicativa, público-alvo, segurança de dados).
5. Em **Teste fechado** (obrigatório para contas pessoais novas do Google Play):
   - Envie o arquivo **`.aab`**;
   - Convide **12 testadores** para manter o app instalado por **14 dias** seguidos.
6. Após liberar o acesso à produção, envie para **Produção → Criar nova versão**, anexe o `.aab` e clique em **Iniciar lançamento**.

---

## Dica para Android TV (Play Store da TV)

O Modo TV com controle remoto já está pronto dentro do Kinoo. Quando você gerar o projeto no Android Studio (Opção 2), basta pedir ajuda para adicionar o suporte `LEANBACK_LAUNCHER` no `AndroidManifest.xml` e um banner de TV (320×180 px) para que o app também apareça na loja de Smart TVs Android TV / Google TV.

> **Atenção sobre direitos autorais:** antes de publicar oficialmente na Play Store, certifique-se de que o conteúdo exibido no app (trailers, capas e dados) respeita os termos de uso das APIs (TMDB e YouTube) e as políticas do Google Play.
