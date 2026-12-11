# Kinoo

Landing page cinematográfica para a plataforma de streaming **Kinoo**, construída com React, TypeScript, Tailwind CSS v4, WebGL2 e Motion.

---

## Visão Geral

A aplicação apresenta uma experiência de entrada imersiva baseada em um fundo procedural de **metaballs em WebGL2** com iluminação de borda carmesim sobre preto obsidiana, combinada com fluxo completo de onboarding, vitrine de títulos em alta e suporte multilíngue.

### Principais Funcionalidades

- **Fundo Procedural WebGL2 (`LavaLampCanvas`)**: Simulação física em tempo real de 28 metaballs orgânicas com deformação anisotrópica, convecção térmica, tensão superficial, resposta sutil ao cursor e fallback automático caso WebGL2 não esteja disponível.
- **Identidade Visual Kinoo (`KinooWordmark` & `LavaButton`)**: Logotipo vetorial estilizado com símbolo infinito fusionado e botão principal com física magnética e expansão orgânica por molas amortecidas.
- **Fluxo Guiado de Assinatura (`SubscribeModal`)**:
  1. Captura e validação de e-mail com ilustração autoral de bússola.
  2. Envio de link de inscrição sem senha ou opção de criação de senha.
  3. Seleção entre os planos disponíveis (**Padrão com anúncios**, **Padrão** e **Premium**) com confirmação interativa.
- **Autenticação (`LoginModal`)**: Modal de acesso com validação de campos, alternância de visibilidade de senha e transição direta para o cadastro de novos assinantes.
- **Seções Inferiores (`LowerSections` & `TitlePreviewModal`)**:
  - Arco luminoso carmesim de transição entre o hero e o catálogo.
  - Banner promocional conectado diretamente à etapa de seleção de planos.
  - Carrossel **Em alta** com numeração escultural em SVG e modal cinematográfico de pré-visualização ao selecionar qualquer título.
  - Grade **Mais motivos para assinar** com ilustrações vetoriais exclusivas para TV, download offline, múltiplos dispositivos e perfis infantis.
  - Acordeão interativo de **Perguntas frequentes** e captura rápida de e-mail no rodapé.
- **Internacionalização (`i18n.ts`)**: Alternância instantânea entre **Português (`pt-BR`)**, **English (`en`)** e **Español (`es`)**, sincronizada entre cabeçalho, modais, catálogo e rodapé.
- **Acessibilidade**: Respeito automático à preferência `prefers-reduced-motion` via `MotionConfig`, suporte à tecla `Escape` em modais e navegação semântica com rótulos ARIA.

---

## Tecnologias Utilizadas

- **React 19** & **TypeScript**
- **Vite** (bundler e servidor de desenvolvimento)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Motion (`motion/react`)** para animações e transições de estado
- **WebGL2 (GLSL ES 3.00)** para renderização procedural do shader de lava
- **Lucide React** para iconografia de interface
- **Plus Jakarta Sans** & **DM Sans** (Google Fonts)

---

## Estrutura do Projeto

```text
├── index.html                        # Entrada HTML, fontes e metadados OpenGraph
├── src/
│   ├── App.tsx                       # Composição principal, Hero WebGL2 e orquestração de modais
│   ├── i18n.ts                       # Dicionário de traduções (pt, en, es) e catálogo Em alta
│   ├── index.css                     # Configuração Tailwind CSS v4, tema tipográfico e utilitários
│   ├── main.tsx                      # Ponto de montagem React
│   ├── assets/images/                # Pôsteres originais do carrossel Em alta
│   └── components/
│       ├── HeaderControls.tsx        # Seletor de idioma e ação de login no cabeçalho
│       ├── KinooWordmark.tsx         # Logotipo vetorial da marca Kinoo
│       ├── LavaButton.tsx            # Botão CTA principal com resposta magnética
│       ├── LavaLampCanvas.tsx        # Simulação física e fragment shader WebGL2
│       ├── LoginModal.tsx            # Janela modal de login
│       ├── LowerSections.tsx         # Banner, Em alta, Motivos, FAQ, CTA final e rodapé
│       ├── SubscribeModal.tsx        # Fluxo completo de assinatura em múltiplas etapas
│       ├── TitlePreviewModal.tsx     # Modal de detalhes e sinopse dos títulos em alta
│       └── TopBarActions.tsx         # Variante de barra superior reservada para telas futuras
└── package.json
```

---

## Como Executar Localmente

### Pré-requisitos

- **Node.js** 18+ (ou **Bun**)

### Instalação e Execução

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Inicie o servidor de desenvolvimento (porta `3000`):
   ```bash
   npm run dev
   ```

3. Acesse no navegador:
   ```text
   http://localhost:3000
   ```

### Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor de desenvolvimento Vite na porta `3000` |
| `npm run build` | Gera o pacote otimizado de produção em `dist/` |
| `npm run preview` | Visualiza localmente o build gerado em `dist/` |
| `npm run lint` | Executa a verificação estática de tipos com `tsc --noEmit` |
| `npm run clean` | Remove artefatos de build (`dist` e `server.js`) |
