<div align="center">

<img src="./src/assets/images/kinoo_hero_banner_1797803645667.jpg" alt="Kinoo — Experiência de Streaming Cinematográfica" width="100%" />

<br />

# K I N O O

### **Plataforma full-stack de streaming cinematográfico — do shader WebGL2 ao modo TV.**

Uma experiência moderna inspirada nas maiores plataformas do mundo, unindo **estética obsidiana & carmesim**, **animações de cinema a 60fps**, **catálogo vivo via TMDB com dados reais**, **painel "Em cena" estilo X-Ray**, **autenticação multi-perfil**, **PWA instalável** e **navegação nativa para Smart TV**.

<p align="center">
  <img src="https://img.shields.io/badge/React-19-0f0f12?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7.0-0f0f12?style=for-the-badge&logo=typescript&logoColor=3178C6" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8.3-0f0f12?style=for-the-badge&logo=vite&logoColor=646CFF" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-0f0f12?style=for-the-badge&logo=tailwindcss&logoColor=06B6D4" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Motion-12-0f0f12?style=for-the-badge&logo=framer&logoColor=white" alt="Motion" />
  <img src="https://img.shields.io/badge/WebGL2-GLSL_3.00-E50914?style=for-the-badge&logo=webgl&logoColor=white" alt="WebGL2" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Express-4.21-0f0f12?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/TMDB_API-Proxy_Cache-01B4E4?style=for-the-badge&logo=themoviedatabase&logoColor=white" alt="TMDB API" />
  <img src="https://img.shields.io/badge/Firebase-Firestore_%26_Auth-0f0f12?style=for-the-badge&logo=firebase&logoColor=FFCA28" alt="Firebase" />
  <img src="https://img.shields.io/badge/Supabase-Auth_%26_DB-0f0f12?style=for-the-badge&logo=supabase&logoColor=3ECF8E" alt="Supabase" />
  <img src="https://img.shields.io/badge/PWA-Offline_Ready-E50914?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA" />
  <img src="https://img.shields.io/badge/Capacitor-Android_%26_TV-0f0f12?style=for-the-badge&logo=capacitor&logoColor=119EFF" alt="Capacitor" />
</p>

<p align="center">
  <a href="#-vitrine-visual">Vitrine Visual</a> ·
  <a href="#-principais-funcionalidades">Funcionalidades</a> ·
  <a href="#-arquitetura-do-sistema">Arquitetura</a> ·
  <a href="#-endpoints-da-api">API</a> ·
  <a href="#-como-executar-localmente">Instalação</a> ·
  <a href="#-multiplataforma--publicação">Multiplataforma</a>
</p>

</div>

---

## ✨ Visão Geral

O **Kinoo** nasceu com um objetivo claro: entregar uma interface de streaming **rápida, sensorial, honesta nos dados e pronta para qualquer tela** — desktop, smartphone, tablet e Smart TV.

Diferente de protótipos estáticos, o projeto é uma **aplicação full-stack completa**:

- **Zero metadados inventados**: classificações indicativas, sinopses, elencos, notas, datas, biografias, filmografias e fotos vêm diretamente da API oficial do **TMDB** via proxy seguro no servidor.
- **Motion System cinematográfico**: entradas de baixo para cima em cascata (`whileInView`), títulos revelados linha por linha atrás de máscaras, zoom-settle nas imagens e barra de progresso de rolagem no topo — tudo em GPU e respeitando `prefers-reduced-motion`.
- **Performance real**: cache em camadas (servidor + cliente), coalescing de requisições em andamento, lazy loading responsivo de imagens TMDB com fallback em cascata e histórico sincronizado localmente e na nuvem.

---

## 🖼️ Vitrine Visual

### Catálogo Vivo & Hero Billboard

> Destaque panorâmico auto-avançável com suporte a gestos touch, fileiras personalizadas, Top 10 escultural em SVG, filtros por gênero, "Continue assistindo" e "Minha lista".

<p align="center">
  <img src="./src/assets/images/kinoo_catalog_showcase_1797803646065.jpg" alt="Kinoo — Catálogo Cinematográfico e Hero Billboard" width="100%" />
</p>

---

### Cinema Player & Painel Lateral **"Em cena"** (Estilo X-Ray)

> Player imersivo com controles sob medida, Picture-in-Picture (PiP) arrastável, seletor de episódios, velocidade, legendas, gestos touch mobile e gaveta lateral expansível com **biografia, filmografia conhecida e galeria de fotos reais** diretamente do TMDB.

<p align="center">
  <img src="./src/assets/images/kinoo_xray_player_1797803646506.jpg" alt="Kinoo — Cinema Player com Painel Lateral Em cena" width="100%" />
</p>

---

### Ecossistema Multiplataforma — Web, Mobile, PWA & Smart TV

> Construído para brilhar em qualquer proporção de tela: app web responsivo, **PWA instalável com modo offline**, **Modo TV com controle remoto (D-pad, Enter, Back e teclas de mídia)** e projeto pronto para empacotamento Android via **Capacitor**.

<p align="center">
  <img src="./src/assets/images/kinoo_multiplatform_1797803646893.jpg" alt="Kinoo — Smart TV, Tablet e Smartphone sincronizados" width="100%" />
</p>

---

## 🚀 Principais Funcionalidades

### 🎬 Landing Page & Identidade Visual
- **Fundo Procedural WebGL2 (`LavaLampCanvas`)**: simulação física em tempo real de 28 metaballs orgânicas com deformação anisotrópica, convecção térmica, iluminação de borda carmesim, reação ao cursor e fallback automático sem WebGL2.
- **Botão Magnético (`LavaButton`)**: resposta tátil por molas amortecidas e brilho interno dinâmico.
- **Logotipo Animado (`KinooWordmark`)**: marca vetorial autoral com transições fluidas de expansão ao rolar.
- **Coreografia de Entrada (`CinemaMotion`)**: títulos com `MaskedLineReveal`, seções `FadeUpReveal`, cartões em cascata e barra `ScrollProgressHairline` ligada ao scroll.
- **Seções completas**: arco carmesim de transição, banner promocional, carrossel **Em alta** com filtros (`Todos`, `Filmes`, `Séries`) e busca instantânea, grade de benefícios com SVGs autorais, FAQ animado e captura rápida de e-mail.

### 🍿 Catálogo Inteligente & Busca por Pessoa
- **Hero Billboard**: rotação automática com pausa ao passar o mouse, navegação por toque lateral (swipe) e transição em cascata de logo, metadados, sinopse e CTAs.
- **Prateleiras Dinâmicas**: *Em alta*, *Continue assistindo*, *Minha lista*, *Recomendados para você*, *Porque você assistiu...* e categorias paginadas de filmes, séries e especiais.
- **Busca por Elenco & Equipe**: clique em qualquer ator, diretor, criador ou produtor para abrir uma página de busca dedicada com foto, contagem real e filtros instantâneos (**Todos**, **Filmes**, **Séries**, **Documentários**).
- **Internacionalização (i18n)**: alternância instantânea entre **Português (`pt-BR`)**, **English (`en`)** e **Español (`es`)** sincronizada com interface, catálogo e trailers.

### 📖 Página de Detalhes Cinematográfica
- Backdrop em alta definição com entrada *Ken Burns* suave e logotipo oficial do título.
- Classificação indicativa real via TMDB (`BR` com fallback para `US`), nota, ano, duração, temporadas e gêneros clicáveis.
- Sistema de reações (gostei / não gostei) e gerenciamento instantâneo da **Minha lista** sem perder posição ou recarregar prateleiras.
- Abas animadas com underline compartilhado (`layoutId`): **Episódios** (com seletor de temporada), **Relacionados** e **Detalhes** em layout Bento de 2 colunas.

### ▶️ Cinema Player & Painel **"Em cena"** (X-Ray)
- Reprodução sempre iniciando em **`0:00`** para títulos novos ou reiniciados, salvando progresso automaticamente para continuar de onde parou.
- **Picture-in-Picture (PiP)** flutuante e arrastável dentro da aplicação.
- Controles completos: play/pause, avançar/retroceder 10s, scrubber com miniatura de preview, volume vertical, velocidade (`0.5x` a `2x`), qualidade, legendas, tela cheia e seletor de episódios sem sair do player.
- **Gaveta Lateral "Em cena"**:
  - Abas **Em cena** (elenco) e **Equipe** (direção e produção) com cartões expansíveis.
  - Dados **100% reais** do TMDB: data e local de nascimento, falecimento (quando houver), departamento e principais obras.
  - Modo de detalhe completo **"Veja a biografia, fotos e muito mais"** com abas **Biografia**, **Conhecido(a) por** (abre o título ou busca a filmografia completa) e **Fotos** (grade responsiva com lightbox).
  - Botão de expandir/contrair largura do painel e navegação por `Esc` / botão Voltar.

### 🔐 Autenticação, Perfis & Persistência
- Fluxos completos de **Cadastro**, **Login**, **Verificação de e-mail** e **Redefinição de senha** (`SubscribeModal`, `LoginModal`, `AccountModal`).
- Integração com **Supabase**, **Firebase (Auth & Firestore)** e **Resend** para e-mails transacionais.
- Suporte a **múltiplos perfis** com catálogo curado de avatares, histórico de visualização e lista individual por perfil.

### 📺 Modo TV, PWA & Mobile
- **Modo TV (`TVModeControls`)**: suporte a controle remoto com foco espacial por setas (`D-pad`), confirmação (`Enter`), retorno em pilha (`Escape` / `Back` / códigos Smart TV `10009` e `461`), atalhos de mídia e barra discreta de dicas (`TVRemoteHintBar`).
- **PWA Completo**: manifesto, ícones dedicados, prompt de instalação nativo (`PWAInstallControls`), service worker (`vite-plugin-pwa`) e indicador de modo offline (`OfflineIndicator`).
- **Pronto para Android / Play Store**: configuração `capacitor.config.json` (`com.kinoo.app`) e guia passo a passo em [`docs/PUBLICAR_PLAY_STORE.md`](docs/PUBLICAR_PLAY_STORE.md).

---

## 🏗️ Arquitetura do Sistema

```mermaid
flowchart LR
  subgraph Client["Frontend (React 19 + Vite + Tailwind v4 + Motion)"]
    UI["Landing · Catálogo · Detalhes · Player"]
    XRAY["Painel Em cena (X-Ray)"]
    TV["TV Mode & D-pad"]
    PWA["PWA / Capacitor Android"]
  end

  subgraph Server["Backend Proxy (Express + TypeScript)"]
    API["/api/tmdb/* & /api/health"]
    CACHE["Cache em Memória + Coalescing"]
  end

  subgraph External["Serviços & Dados Reais"]
    TMDB["TMDB API v3"]
    SUPA["Supabase Auth & DB"]
    FIRE["Firebase Auth & Firestore"]
    RESEND["Resend E-mails"]
  end

  UI --> API
  XRAY --> API
  TV --> UI
  PWA --> UI
  API <--> CACHE
  CACHE <--> TMDB
  UI <--> SUPA
  UI <--> FIRE
  Server <--> RESEND
```

---

## 🔌 Endpoints da API

O servidor `server.ts` atua como proxy seguro para o TMDB e serve o frontend em desenvolvimento (`vite.middlewares`) e produção (`dist/`).

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Status de disponibilidade do servidor |
| `GET` | `/api/tmdb/configuration` | Configuração oficial de URLs e tamanhos de imagem do TMDB |
| `GET` | `/api/tmdb/catalog` | Prateleiras principais do catálogo localizadas por idioma |
| `GET` | `/api/tmdb/trending` | Títulos em alta (`all`, `movie`, `tv`) |
| `GET` | `/api/tmdb/search` | Busca unificada de filmes, séries e documentários |
| `GET` | `/api/tmdb/details/:mediaType/:id` | Detalhes completos, classificação real, elenco, equipe e trailer |
| `GET` | `/api/tmdb/tv/:id/season/:season` | Lista de episódios e miniaturas de uma temporada |
| `GET` | `/api/tmdb/person/credits` | Filmografia completa por ator, diretor ou produtor |
| `GET` | `/api/tmdb/person/details` | Biografia, datas reais, obras conhecidas e galeria de fotos |
| `POST` | `/api/tmdb/recommendations` | Recomendações personalizadas baseadas em âncoras e preferências |
| `GET` | `/api/tmdb/because-watched/:mediaType/:id` | Sugestões relacionadas ao último título assistido |
| `GET` | `/api/tmdb/series-category/:categoryId` | Categorias paginadas de séries |
| `GET` | `/api/tmdb/movie-category/:categoryId` | Categorias paginadas de filmes |
| `GET` | `/api/tmdb/special-category/:categoryId` | Prateleiras especiais e coleções curadas |
| `GET` | `/api/tmdb/external-capabilities` | Capacidades e integrações externas configuradas |

---

## 📁 Estrutura do Projeto

```text
├── server.ts                         # Servidor Express (proxy TMDB com cache + Vite middleware)
├── capacitor.config.json             # Configuração Capacitor para build Android / Play Store
├── firestore.rules                   # Regras de segurança do Firebase Firestore
├── firebase-blueprint.json           # Schema estrutural do banco Firestore
├── docs/
│   ├── PUBLICAR_PLAY_STORE.md        # Passo a passo para publicar na Google Play (PWABuilder & Capacitor)
│   ├── AUTH_EMAIL_SETUP.md           # Configuração de Supabase e envio de e-mails com Resend
│   └── RENDER_DEPLOY.md              # Guia de deploy do backend no Render
├── scripts/
│   └── tmdbHelpers.ts                # Helpers de integração, classificação real, elenco, bio e fotos TMDB
└── src/
    ├── App.tsx                       # Orquestração principal, rotas internas, histórico e modais
    ├── i18n.ts                       # Traduções completas (pt-BR, en, es)
    ├── index.css                     # Tailwind CSS v4, tokens tipográficos e utilitários
    ├── assets/images/                # Artes e banners de vitrine do projeto
    ├── lib/
    │   ├── tmdbClient.ts             # Cliente TMDB com cache local e in-flight coalescing
    │   ├── tmdbImages.ts             # Construção inteligente de srcSet e fallback de imagens
    │   ├── catalogArchitecture.ts    # Arquitetura estável das prateleiras e personalização
    │   ├── watchHistory.ts           # Controle de progresso, conclusão e retomada (início em 0:00)
    │   ├── authApi.ts                # Integração de autenticação
    │   └── supabaseClient.ts         # Cliente browser Supabase
    └── components/
        ├── CinemaMotion.tsx          # Primitivas reutilizáveis (FadeUp, MaskedLine, ScrollProgress)
        ├── LavaLampCanvas.tsx        # Shader procedural WebGL2 (metaballs físicas)
        ├── LavaButton.tsx            # CTA principal com resposta magnética
        ├── KinooWordmark.tsx         # Logotipo vetorial animado e marca nos cartões
        ├── LowerSections.tsx         # Vitrine inferior (banner, Em alta, motivos, FAQ, rodapé)
        ├── CatalogScreen.tsx         # Catálogo completo, Hero Billboard e busca por pessoa
        ├── TitleDetailsPage.tsx      # Página atmosférica de detalhes, episódios e Bento info
        ├── CinemaPlayerModal.tsx     # Player imersivo com PiP arrastável e controles customizados
        ├── InSceneXRayDrawer.tsx     # Gaveta "Em cena" com biografia, filmografia e fotos reais
        ├── TVModeControls.tsx        # Navegação espacial D-pad para controle remoto e hint bar
        ├── PWAInstallControls.tsx    # Prompt de instalação PWA e aviso de modo offline
        ├── PrimeRatingBadge.tsx      # Selo real de classificação indicativa TMDB
        ├── TmdbImage.tsx             # Carregamento progressivo com fade + zoom-settle
        ├── AccountModal.tsx          # Gestão de conta, assinatura e múltiplos perfis
        ├── LoginModal.tsx            # Fluxo de login e recuperação de senha
        └── SubscribeModal.tsx        # Onboarding guiado de assinatura e escolha de planos
```

---

## 🛠️ Como Executar Localmente

### Pré-requisitos
- **Node.js 18+** (ou **Bun**)
- Uma chave gratuita da **API do TMDB** (`TMDB_API_KEY`)

### Passo a Passo

1. **Clone o repositório e instale as dependências:**
   ```bash
   git clone https://github.com/IgorPauloRezende/Kinoo.git
   cd Kinoo
   npm install
   ```

2. **Configure as variáveis de ambiente:**
   Copie o arquivo `.env.example` para `.env` e preencha suas chaves:
   ```bash
   cp .env.example .env
   ```

   | Variável | Escopo | Finalidade |
   | :--- | :--- | :--- |
   | `TMDB_API_KEY` | Servidor | Chave da API TMDB v3 para catálogo, detalhes, bios e fotos |
   | `APP_URL` | Servidor | URL pública usada em links de verificação e recuperação |
   | `CORS_ALLOWED_ORIGINS` | Servidor | Origens permitidas para `/api` (inclua `https://localhost,capacitor://localhost` para app mobile) |
   | `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | Cliente | Credenciais públicas do Supabase |
   | `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Servidor | Credenciais privadas do Supabase (nunca expostas ao navegador) |
   | `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | Servidor | Envio transacional de e-mails de confirmação e senha |
   | `VITE_API_BASE_URL` | Cliente (opcional) | URL base do backend caso o frontend seja hospedado separadamente |

3. **Inicie o ambiente full-stack (porta `3000`):**
   ```bash
   npm run dev
   ```

4. **Acesse no navegador:**
   ```text
   http://localhost:3000
   ```

### Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor full-stack (`Express` + `Vite`) na porta `3000` |
| `npm run start` | Executa o servidor de produção via `server.ts` |
| `npm run build` | Gera o bundle otimizado de produção em `dist/` |
| `npm run preview` | Visualiza localmente o build estático em `dist/` |
| `npm run lint` | Executa verificação estática de tipos (`tsc --noEmit`) |
| `npm run clean` | Remove artefatos de build (`dist` e `server.js`) |

---

## 📱 Multiplataforma & Publicação

O Kinoo já possui guias detalhados para levar o projeto além do navegador:

- **[`docs/PUBLICAR_PLAY_STORE.md`](docs/PUBLICAR_PLAY_STORE.md)** — passo a passo para iniciantes publicarem na **Google Play Store** (via PWABuilder ou Capacitor + Android Studio) e prepararem o app para **Android TV**.
- **[`docs/AUTH_EMAIL_SETUP.md`](docs/AUTH_EMAIL_SETUP.md)** — configuração completa de autenticação e envio de e-mails transacionais.
- **[`docs/RENDER_DEPLOY.md`](docs/RENDER_DEPLOY.md)** — guia de deploy do servidor Express em produção.

---

## 🛡️ Segurança & Qualidade de Dados

- **Chaves protegidas no backend**: `TMDB_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` e `RESEND_API_KEY` nunca são enviadas ao bundle do navegador.
- **CORS restritivo**: configure exatamente as origens permitidas via `CORS_ALLOWED_ORIGINS`.
- **Integridade de dados**: informações ausentes na fonte oficial (como cônjuge, altura ou trilha sonora não retornados pelo TMDB) nunca são inventadas ou simuladas na interface.
- **Acessibilidade**: `prefers-reduced-motion` respeitado globalmente via `MotionConfig`, navegação por teclado/controle remoto e atributos ARIA semânticos.

---

<div align="center">

<sub>Desenvolvido com atenção obsessiva a design, movimento e engenharia real.</sub>

**Kinoo** — *Cinema em cada detalhe.*

</div>
