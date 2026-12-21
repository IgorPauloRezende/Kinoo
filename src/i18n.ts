export type Language = 'pt' | 'en' | 'es';

export const LANGUAGE_OPTIONS: ReadonlyArray<{
  code: Language;
  label: string;
  regionLabel: string;
}> = [
  {code: 'pt', label: 'Português', regionLabel: 'Brasil'},
  {code: 'en', label: 'English', regionLabel: 'United States'},
  {code: 'es', label: 'Español', regionLabel: 'España'},
];

export interface TrendingItem {
  id: string;
  tmdbId?: number;
  mediaType?: 'movie' | 'tv';
  rank: number;
  title: string;
  genre: string;
  year: string;
  rating: string;
  duration: string;
  voteAverage?: number;
  genreIds?: number[];
  runtimeMinutes?: number;
  synopsis: string;
  poster: string;
  posterThumb?: string;
  posterClean?: string;
  backdrop?: string;
  backdropCard?: string;
  titleLogo?: string;
  titleLogoHigh?: string;
  imdbRating?: number;
  imdbVotes?: number;
  seasonsCount?: number;
  episodesCount?: number;
}

export interface Translations {
  homeAria: string;
  languageAria: string;
  headlineLines: readonly [string, string, string];
  heroSubtext: string;
  subscribeCta: string;
  signIn: string;
  myAccount: string;
  subscribe: {
    closeAria: string;
    emailStepTitle: string;
    emailStepSubtitle: string;
    emailStepButton: string;
    changeEmail: string;
    setupStepLabel: string;
    setupStepTitle: string;
    setupStepBodyBefore: string;
    setupStepBodyAfter: string;
    setupStepButton: string;
    checkEmailTitle: string;
    checkEmailBodyBefore: string;
    checkEmailBodyAfter: string;
    resendLink: string;
    linkResent: string;
    preferPassword: string;
    continueToPlans: string;
    passwordStepTitle: string;
    passwordStepSubtitle: string;
    passwordPlaceholder: string;
    passwordError: string;
    passwordStepButton: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    planStepLabel: string;
    title: string;
    subtitle: string;
    emailPlaceholder: string;
    emailError: string;
    submit: string;
    successTitle: string;
    successBodyPrefix: string;
    successBodyJoiner: string;
    backHome: string;
    plans: ReadonlyArray<{
      id: 'ads' | 'standard' | 'premium';
      name: string;
      price: string;
      detail: string;
    }>;
  };
  login: {
    closeAria: string;
    title: string;
    subtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    namePlaceholder: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    confirmPasswordPlaceholder: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    rememberMe: string;
    forgotPasswordLink: string;
    nameError: string;
    emailError: string;
    passwordError: string;
    passwordStrengthError: string;
    confirmPasswordError: string;
    submit: string;
    registerSubmit: string;
    orDivider: string;
    googleButton: string;
    invalidCredentialsError: string;
    alreadyRegisteredError: string;
    emailNotVerifiedError: string;
    emailProviderDisabledError: string;
    popupBlockedError: string;
    unauthorizedDomainError: string;
    rateLimitedError: string;
    configMissingError: string;
    resendDomainRequiredError: string;
    apiBaseMissingError: string;
    backendUnavailableError: string;
    connectionError: string;
    genericError: string;
    newPrefix: string;
    newAction: string;
    createAccountAction: string;
    alreadyHaveAccountPrefix: string;
    alreadyHaveAccountAction: string;
    backToLogin: string;
    verifyTitle: string;
    verifySubtitle: string;
    otpPlaceholder: string;
    otpHint: string;
    otpButton: string;
    resendCodeButton: string;
    resendCooldownPrefix: string;
    emailSentNotice: string;
    emailNotSentNotice: string;
    otpInvalidError: string;
    otpAttemptsLeft: string;
    otpExpiredError: string;
    otpUsedError: string;
    otpMaxAttemptsError: string;
    confirmingLinkText: string;
    emailConfirmedSuccessTitle: string;
    emailConfirmedSuccessBody: string;
    confirmLinkExpiredError: string;
    confirmLinkUsedError: string;
    confirmLinkInvalidError: string;
    forgotTitle: string;
    forgotSubtitle: string;
    forgotSubmit: string;
    forgotSentTitle: string;
    forgotSentBody: string;
    resetTitle: string;
    resetSubtitle: string;
    newPasswordPlaceholder: string;
    confirmNewPasswordPlaceholder: string;
    resetSubmit: string;
    resetSuccessTitle: string;
    resetSuccessBody: string;
    validatingLinkText: string;
    successTitle: string;
    successBodyPrefix: string;
    accountTitle: string;
    accountSubtitle: string;
    verifiedBadge: string;
    unverifiedBadge: string;
    unverifiedGateTitle: string;
    unverifiedGateBody: string;
    refreshVerificationButton: string;
    fullNameLabel: string;
    emailLabel: string;
    planLabel: string;
    languageLabel: string;
    languageHint: string;
    avatarSectionLabel: string;
    chooseIconButton: string;
    removePhotoButton: string;
    avatarPresetLabel: string;
    viewAllIconsButton: string;
    allCategoriesLabel: string;
    defaultAnimatedLabel: string;
    avatarHint: string;
    saveProfileButton: string;
    profileSavedNotice: string;
    sessionActiveNote: string;
    protectedLoginNotice: string;
    signOut: string;
    backHome: string;
    chooseProfileTitle: string;
    manageProfilesButton: string;
    doneManagingButton: string;
    addProfileButton: string;
    addProfileTitle: string;
    addProfileSubtitle: string;
    profileNamePlaceholder: string;
    createProfileSubmit: string;
    deleteProfileButton: string;
    cancelButton: string;
  };
  landing: {
    promoTitle: string;
    promoSubtitle: string;
    promoCta: string;
    trendingTitle: string;
    trendingFilters: {
      all: string;
      movie: string;
      tv: string;
    };
    searchPlaceholder: string;
    clearSearchAria: string;
    searchResultsTitle: string;
    searchEmpty: string;
    scrollLeftAria: string;
    scrollRightAria: string;
    watchCta: string;
    trailerCta: string;
    closeTrailerCta: string;
    castLabel: string;
    catalogUnavailable: string;
    retryLoad: string;
    reasonsTitle: string;
    reasons: ReadonlyArray<{
      id: 'tv' | 'offline' | 'everywhere' | 'kids';
      title: string;
      description: string;
    }>;
    faqTitle: string;
    faqs: ReadonlyArray<{
      question: string;
      answer: string;
    }>;
    bottomCtaTitle: string;
    bottomCtaPlaceholder: string;
    bottomCtaButton: string;
    bottomCtaError: string;
    footerQuestions: string;
    footerPhone: string;
    footerCountry: string;
    footerNote: string;
    footerLinks: ReadonlyArray<{
      label: string;
      action: 'faq' | 'trending' | 'subscribe' | 'login' | 'info';
      infoText?: string;
    }>;
  };
  catalog: {
    openCatalogCta: string;
    nav: {
      home: string;
      series: string;
      movies: string;
      trending: string;
      myList: string;
    };
    searchPlaceholder: string;
    searchOpenAria: string;
    clearSearchAria: string;
    searchResultsPrefix: string;
    searchEmpty: string;
    featuredEyebrow: string;
    watchNow: string;
    moreInfo: string;
    addToList: string;
    addedToList: string;
    playTooltip: string;
    resumeTooltip: string;
    removeFromContinueTooltip: string;
    listTooltip: string;
    inListTooltip: string;
    detailsTooltip: string;
    prevFeaturedAria: string;
    nextFeaturedAria: string;
    genresLabel: string;
    genres: {
      all: string;
      action: string;
      drama: string;
      comedy: string;
      scifi: string;
      thriller: string;
      animation: string;
    };
    shelves: {
      continueWatching: string;
      recommended_movies: string;
      recommended_series: string;
      becauseWatchedPrefix: string;
      myList: string;
      trending: string;
      popular_movies: string;
      acclaimed_series: string;
      action_scifi: string;
      thriller_mystery: string;
      animation_family: string;
      critics_choice: string;
      series_comedy: string;
      series_mystery_thriller: string;
      series_best: string;
      series_drama: string;
      series_kids_family: string;
      series_action: string;
      series_documentary: string;
      series_top_imdb: string;
      series_romance: string;
      series_recently_added: string;
      series_action_adventure: string;
      series_fantasy: string;
      series_young_adult: string;
      series_historical: string;
      series_sports: string;
      series_horror: string;
      series_scifi: string;
      series_brazilian: string;
      series_binge: string;
      movies_action: string;
      movies_best: string;
      movies_fantasy: string;
      movies_comedy: string;
      movies_thriller: string;
      movies_kids_family: string;
      movies_action_adventure: string;
      movies_thriller_mystery: string;
      movies_horror: string;
      movies_drama: string;
      movies_historical: string;
      movies_romance: string;
      movies_scifi: string;
      movies_recently_added: string;
      movies_young_adult: string;
      movies_war_military: string;
      movies_sports: string;
      movies_western: string;
      movies_anime: string;
      movies_national: string;
      movies_top_imdb: string;
      special_best_mixed: string;
      special_prime_yearend: string;
      special_top10_brazil: string;
      special_originals_exclusives: string;
      special_trending_now: string;
      special_yearend_favorites: string;
      special_realities_docs: string;
      special_documentaries: string;
      special_black_voices: string;
      special_james_bond: string;
      special_superheroes_villains: string;
      special_live_events: string;
      special_live_now: string;
      special_top10_subscriptions: string;
      special_playkids_learning: string;
      buy_series_mystery_thriller: string;
      buy_series_documentary: string;
      buy_series_comedy: string;
      buy_series_action_adventure: string;
      buy_series_kids_family: string;
      buy_series_scifi: string;
      buy_series_war_military: string;
      buy_movies_drama: string;
      buy_movies_thriller_mystery: string;
      buy_movies_action_adventure: string;
      buy_movies_comedy: string;
    };
    shelfAttributions: {
      special_prime_yearend: string;
      special_top10_brazil: string;
      special_originals_exclusives: string;
    };
    emptyShelfNotice: string;
    myListSubtitle: string;
    myListCountSingular: string;
    myListCountPlural: string;
    myListEmptyTitle: string;
    myListEmptyBody: string;
    exploreCatalogButton: string;
    filteredEmpty: string;
    clearFiltersButton: string;
    catalogUnavailable: string;
    retryLoad: string;
    scrollLeftAria: string;
    scrollRightAria: string;
    profileMenu: {
      watchingAs: string;
      manageProfiles: string;
      viewLanding: string;
      signOut: string;
      accountHeading: string;
      profilesHeading: string;
      myListLink: string;
      accountSettingsLink: string;
      addNewProfileLink: string;
      editProfilesLink: string;
      changeIconLink: string;
    };
    player: {
      backToCatalog: string;
      nowPlaying: string;
      trailerFallbackNotice: string;
      trailerBadge: string;
      play: string;
      pause: string;
      mute: string;
      unmute: string;
      markCompleted: string;
      completedStatus: string;
      restart: string;
      seekAria: string;
      subtitlesOnTooltip: string;
      subtitlesOffTooltip: string;
      enterPipTooltip: string;
      exitPipTooltip: string;
      fullscreenTooltip: string;
      exitFullscreenTooltip: string;
      settingsTooltip: string;
      settingsTitle: string;
      subtitlesLabel: string;
      subtitlesOff: string;
      audioLabel: string;
      speedLabel: string;
      qualityLabel: string;
      qualityAuto: string;
      inSceneLabel: string;
      episodesLabel: string;
      nextEpisodeLabel: string;
      rewind10Aria: string;
      forward10Aria: string;
    };
    categoriesAria: string;
    categoriesHeading: string;
    myListShortcutAria: string;
    detailsPage: {
      backToCatalog: string;
      watchMovie: string;
      watchEpisodePrefix: string;
      resumePrefix: string;
      seasonShort: string;
      episodeShort: string;
      trailerAction: string;
      closeTrailerAction: string;
      includedLabel: string;
      likeTooltip: string;
      dislikeTooltip: string;
      shareTooltip: string;
      copiedNotice: string;
      trailerTooltip: string;
      seasonLabel: string;
      episodesCountSuffix: string;
      minutesShort: string;
      tabs: {
        episodes: string;
        related: string;
        details: string;
      };
      moreDetailsHeading: string;
      creatorsCastCardHeading: string;
      classificationCardHeading: string;
      languagesCardHeading: string;
      castHeading: string;
      directorHeading: string;
      creatorHeading: string;
      producersHeading: string;
      genresHeading: string;
      studiosHeading: string;
      releaseHeading: string;
      durationHeading: string;
      episodesTotalHeading: string;
      ratingHeading: string;
      xrayBadgeLabel: string;
      captionsBadgeLabel: string;
      statusHeading: string;
      originHeading: string;
      originalLanguageHeading: string;
      spokenLanguagesHeading: string;
      synopsisHeading: string;
      backToTopAria: string;
      noEpisodes: string;
      noRelated: string;
    };
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  pt: {
    homeAria: 'Página inicial Kalifix',
    languageAria: 'Selecionar idioma',
    headlineLines: ['Filmes, séries', 'e muito mais,', 'entretenimento garantido'],
    heroSubtext: 'A partir de R$ 15,90. Cancele quando quiser.',
    subscribeCta: 'ASSINE JÁ',
    signIn: 'Entrar',
    myAccount: 'Perfil',
    subscribe: {
      closeAria: 'Fechar janela',
      emailStepTitle: 'Quer se aventurar?',
      emailStepSubtitle: 'Informe seu email para criar ou reiniciar sua assinatura.',
      emailStepButton: 'Vamos lá',
      changeEmail: 'Alterar',
      setupStepLabel: 'Passo 1 de 3',
      setupStepTitle: 'Termine de configurar sua conta',
      setupStepBodyBefore: 'Falta pouco para ativar a conta de',
      setupStepBodyAfter: 'Informe seu nome e crie uma senha para enviarmos o link e o código de confirmação por e-mail.',
      setupStepButton: 'Continuar',
      checkEmailTitle: 'Confira seu email',
      checkEmailBodyBefore: 'Enviamos um link de confirmação e um código de 6 dígitos para',
      checkEmailBodyAfter: 'Toque no link do email ou digite o código abaixo para liberar sua assinatura.',
      resendLink: 'Reenviar link e código',
      linkResent: 'E-mail reenviado!',
      preferPassword: 'Alterar nome ou e-mail',
      continueToPlans: 'Já confirmei meu email · Escolher plano',
      passwordStepTitle: 'Crie sua conta para iniciar a assinatura',
      passwordStepSubtitle: 'Falta só seu nome e senha para enviarmos a confirmação no seu e-mail.',
      passwordPlaceholder: 'Crie uma senha (8+ caracteres com letras e números)',
      passwordError: 'A senha deve ter no mínimo 8 caracteres com letras e números.',
      passwordStepButton: 'Criar conta e enviar e-mail',
      showPasswordAria: 'Mostrar senha',
      hidePasswordAria: 'Ocultar senha',
      planStepLabel: 'Passo 2 de 3',
      title: 'Escolha seu plano',
      subtitle: 'Cancele quando quiser, sem taxas extras.',
      emailPlaceholder: 'Digite seu melhor e-mail',
      emailError: 'Informe um e-mail válido para continuar.',
      submit: 'Continuar assinatura',
      successTitle: 'Conta e plano prontos!',
      successBodyPrefix: 'Seu plano',
      successBodyJoiner: 'foi vinculado à conta',
      backHome: 'OK',
      plans: [
        {id: 'ads', name: 'Padrão com anúncios', price: 'R$ 15,90/mês', detail: '1080p · 2 telas simultâneas'},
        {id: 'standard', name: 'Padrão', price: 'R$ 30,90/mês', detail: '1080p · Sem anúncios · Downloads'},
        {id: 'premium', name: 'Premium', price: 'R$ 45,90/mês', detail: '4K + HDR · 4 telas · Áudio espacial'},
      ],
    },
    login: {
      closeAria: 'Fechar janela de autenticação',
      title: 'Entrar',
      subtitle: 'Acesse sua conta para continuar assistindo.',
      registerTitle: 'Criar conta na Kalifix',
      registerSubtitle: 'Cadastre-se com seu nome, e-mail e uma senha forte.',
      namePlaceholder: 'Nome completo',
      emailPlaceholder: 'E-mail',
      passwordPlaceholder: 'Senha',
      confirmPasswordPlaceholder: 'Confirmar senha',
      showPasswordAria: 'Mostrar senha',
      hidePasswordAria: 'Ocultar senha',
      rememberMe: 'Lembrar de mim',
      forgotPasswordLink: 'Esqueci minha senha',
      nameError: 'Informe seu nome completo (mín. 2 caracteres).',
      emailError: 'Informe um e-mail válido.',
      passwordError: 'Sua senha deve ter pelo menos 6 caracteres.',
      passwordStrengthError: 'A senha deve ter no mínimo 8 caracteres com letras e números.',
      confirmPasswordError: 'As senhas informadas não conferem.',
      submit: 'Entrar',
      registerSubmit: 'Criar conta e verificar e-mail',
      orDivider: 'ou',
      googleButton: 'Continuar com Google',
      invalidCredentialsError: 'E-mail ou senha inválidos, ou conta sem permissão.',
      alreadyRegisteredError: 'Este e-mail já está cadastrado e verificado. Faça login ou recupere sua senha.',
      emailNotVerifiedError: 'Seu e-mail ainda não foi verificado. Digite o código de 6 dígitos ou clique no link enviado para liberar o acesso.',
      emailProviderDisabledError: 'Login por e-mail/senha ainda não está ativado. Use Continuar com Google ou configure o provedor.',
      popupBlockedError: 'Permita pop-ups no navegador para entrar com o Google.',
      unauthorizedDomainError: 'Domínio não autorizado no Firebase. Adicione este domínio em Authentication → Settings → Authorized domains:',
      rateLimitedError: 'Muitas tentativas em sequência. Aguarde alguns instantes antes de tentar novamente.',
      configMissingError: 'Integração Supabase/Resend ainda não configurada no ambiente. Adicione as variáveis no .env para habilitar o envio real.',
      resendDomainRequiredError: 'A Resend bloqueou o envio para este e-mail porque seu domínio próprio ainda não está verificado. Sem domínio verificado, a Resend só entrega para o e-mail da sua própria conta Resend.',
      apiBaseMissingError: 'Este site estático ainda não está conectado ao backend do Render (VITE_API_BASE_URL ausente no build do GitHub).',
      backendUnavailableError: 'O servidor backend não respondeu corretamente (pode estar iniciando no Render ou com a URL incorreta). Aguarde 30s e tente novamente.',
      connectionError: 'Falha de conexão com o servidor. Verifique sua internet e tente novamente.',
      genericError: 'Não foi possível concluir esta operação agora. Tente novamente.',
      newPrefix: 'Novo por aqui?',
      newAction: 'Assine já',
      createAccountAction: 'Criar conta',
      alreadyHaveAccountPrefix: 'Já tem conta na Kalifix?',
      alreadyHaveAccountAction: 'Entrar',
      backToLogin: 'Voltar para o login',
      verifyTitle: 'Confirme seu e-mail',
      verifySubtitle: 'Enviamos um link de confirmação e um código de 6 dígitos para',
      otpPlaceholder: 'Código de 6 dígitos',
      otpHint: 'O código expira em 10 minutos e permite até 5 tentativas.',
      otpButton: 'Confirmar código',
      resendCodeButton: 'Reenviar e-mail e código',
      resendCooldownPrefix: 'Aguarde',
      emailSentNotice: 'E-mail de verificação enviado com sucesso! Confira sua caixa de entrada e spam.',
      emailNotSentNotice: 'Conta criada, mas o envio automático de e-mail via Resend ainda não está configurado neste servidor.',
      otpInvalidError: 'Código incorreto.',
      otpAttemptsLeft: 'Tentativas restantes:',
      otpExpiredError: 'Este código expirou. Solicite um novo código abaixo.',
      otpUsedError: 'Este código já foi utilizado ou substituído. Solicite um novo.',
      otpMaxAttemptsError: 'Limite de tentativas excedido. Solicite um novo código de verificação.',
      confirmingLinkText: 'Validando seu link de confirmação...',
      emailConfirmedSuccessTitle: 'E-mail verificado!',
      emailConfirmedSuccessBody: 'Sua conta está ativa e enviamos um e-mail de boas-vindas para você.',
      confirmLinkExpiredError: 'Este link expirou. Faça login ou reenvie um novo link de confirmação.',
      confirmLinkUsedError: 'Este link já foi utilizado e não pode ser reaproveitado.',
      confirmLinkInvalidError: 'Link inválido ou malformado.',
      forgotTitle: 'Recuperar senha',
      forgotSubtitle: 'Informe seu e-mail para receber um link seguro de redefinição com validade limitada.',
      forgotSubmit: 'Enviar link de recuperação',
      forgotSentTitle: 'Confira sua caixa de entrada',
      forgotSentBody: 'Se existir uma conta para esse e-mail, enviamos um link exclusivo de redefinição de senha válido por 30 minutos.',
      resetTitle: 'Criar nova senha',
      resetSubtitle: 'Escolha uma senha forte com no mínimo 8 caracteres, letras e números.',
      newPasswordPlaceholder: 'Nova senha',
      confirmNewPasswordPlaceholder: 'Confirmar nova senha',
      resetSubmit: 'Salvar nova senha',
      resetSuccessTitle: 'Senha atualizada!',
      resetSuccessBody: 'Sua nova senha foi salva com segurança. Você já pode entrar na Kalifix.',
      validatingLinkText: 'Verificando a validade do link...',
      successTitle: 'Bem-vindo de volta!',
      successBodyPrefix: 'Você entrou com a conta',
      accountTitle: 'Editar perfil',
      accountSubtitle: 'Escolha sua foto de perfil, nome e assinatura.',
      verifiedBadge: 'E-mail verificado',
      unverifiedBadge: 'Verificação pendente',
      unverifiedGateTitle: 'Confirme seu e-mail para liberar seu perfil',
      unverifiedGateBody: 'Por segurança, o acesso completo ao seu perfil Kalifix só é liberado após a verificação do seu endereço de e-mail.',
      refreshVerificationButton: 'Já confirmei meu e-mail',
      fullNameLabel: 'Nome completo',
      emailLabel: 'E-mail',
      planLabel: 'Plano preferido',
      languageLabel: 'Idioma e trailers',
      languageHint: 'O catálogo e os trailers serão exibidos no idioma selecionado.',
      avatarSectionLabel: 'Ícone do perfil',
      chooseIconButton: 'Escolher ícone',
      removePhotoButton: 'Usar padrão animado',
      avatarPresetLabel: 'Ícones rápidos',
      viewAllIconsButton: 'Ver categorias',
      allCategoriesLabel: 'Todas',
      defaultAnimatedLabel: 'Padrão animado',
      avatarHint: 'Escolha um ícone do Kalifix organizado por categoria.',
      saveProfileButton: 'Salvar perfil',
      profileSavedNotice: 'Perfil atualizado com sucesso.',
      sessionActiveNote: 'Sessão protegida com verificação ativa.',
      protectedLoginNotice: 'Faça login com uma conta verificada para acessar esta área protegida.',
      signOut: 'Sair da conta',
      backHome: 'Continuar',
      chooseProfileTitle: 'Quem está assistindo?',
      manageProfilesButton: 'Gerenciar perfis',
      doneManagingButton: 'Concluído',
      addProfileButton: 'Adicionar perfil',
      addProfileTitle: 'Adicionar perfil',
      addProfileSubtitle: 'Adicione um perfil para outra pessoa assistir no Kalifix.',
      profileNamePlaceholder: 'Nome',
      createProfileSubmit: 'Criar perfil',
      deleteProfileButton: 'Excluir perfil',
      cancelButton: 'Cancelar',
    },
    landing: {
      promoTitle: 'A Kalifix que você adora por apenas R$ 15,90.',
      promoSubtitle: 'Aproveite nossa opção mais acessível, o plano com anúncios.',
      promoCta: 'Saiba mais',
      trendingTitle: 'Em alta',
      trendingFilters: {
        all: 'Todos',
        movie: 'Filmes',
        tv: 'Séries',
      },
      searchPlaceholder: 'Buscar no catálogo...',
      clearSearchAria: 'Limpar busca',
      searchResultsTitle: 'Resultados',
      searchEmpty: 'Nenhum filme ou série encontrado para essa busca.',
      scrollLeftAria: 'Rolar títulos para a esquerda',
      scrollRightAria: 'Rolar títulos para a direita',
      watchCta: 'Assistir na Kalifix',
      trailerCta: 'Ver trailer',
      closeTrailerCta: 'Fechar trailer',
      castLabel: 'Elenco',
      catalogUnavailable: 'Não foi possível carregar o catálogo do TMDB no momento.',
      retryLoad: 'Tentar novamente',
      reasonsTitle: 'Mais motivos para assinar',
      reasons: [
        {
          id: 'tv',
          title: 'Aproveite na TV',
          description:
            'Assista em Smart TVs, PlayStation, Xbox, Chromecast, Apple TV, aparelhos de Blu-ray e outros dispositivos.',
        },
        {
          id: 'offline',
          title: 'Baixe séries para assistir offline',
          description:
            'Salve seus títulos favoritos e sempre tenha algo para assistir mesmo sem conexão.',
        },
        {
          id: 'everywhere',
          title: 'Assista onde quiser',
          description:
            'Assista a quantos filmes e séries quiser no celular, tablet, laptop e TV sem limites.',
        },
        {
          id: 'kids',
          title: 'Crie perfis para crianças',
          description:
            'Deixe as crianças se aventurarem com seus personagens favoritos em um espaço feito só para elas, sem pagar a mais por isso.',
        },
      ],
      faqTitle: 'Perguntas frequentes',
      faqs: [
        {
          question: 'O que é a Kalifix?',
          answer:
            'A Kalifix é um serviço de streaming que oferece uma ampla variedade de séries, filmes, documentários e produções originais premiadas em milhares de aparelhos conectados à internet.',
        },
        {
          question: 'Quanto custa a Kalifix?',
          answer:
            'Assista à Kalifix no seu celular, tablet, Smart TV, notebook ou aparelho de streaming por uma taxa mensal única. Os planos variam de R$ 15,90 a R$ 45,90 por mês. Sem contrato nem taxas extras.',
        },
        {
          question: 'Onde posso assistir?',
          answer:
            'Assista onde quiser, quando quiser. Acesse sua conta Kalifix em kalifix.tv pelo computador ou em qualquer aparelho conectado com o aplicativo Kalifix, incluindo Smart TVs, smartphones e videogames.',
        },
        {
          question: 'Como faço para cancelar?',
          answer:
            'A Kalifix é flexível. Não há contratos nem compromissos. Você pode cancelar a sua conta na internet com apenas dois cliques, sem taxa de cancelamento.',
        },
        {
          question: 'O que eu posso assistir na Kalifix?',
          answer:
            'A Kalifix tem um grande catálogo de filmes, documentários, séries, animes e originais exclusivos premiados. Assista o quanto quiser, quando quiser.',
        },
        {
          question: 'A Kalifix é adequada para crianças?',
          answer:
            'A experiência infantil da Kalifix faz parte da sua assinatura para que as crianças se divirtam com segurança em um espaço dedicado e com controle parental por classificação etária.',
        },
      ],
      bottomCtaTitle: 'Quer se aventurar? Informe seu email para criar ou reiniciar sua assinatura.',
      bottomCtaPlaceholder: 'Email',
      bottomCtaButton: 'Vamos lá',
      bottomCtaError: 'Informe um e-mail válido para continuar.',
      footerQuestions: 'Dúvidas? Ligue para',
      footerPhone: '+55 11 94111-96973',
      footerCountry: 'Kalifix Brasil',
      footerNote: 'Kalifix Entretenimento · Filmes, séries e destaques do cinema em streaming.',
      footerLinks: [
        {label: 'Perguntas frequentes', action: 'faq'},
        {label: 'Central de Ajuda', action: 'info', infoText: 'Atendimento 24h pelo +55 11 94111-96973 ou suporte@kalifix.tv.'},
        {label: 'Conta', action: 'login'},
        {label: 'Em alta', action: 'trending'},
        {label: 'Planos e preços', action: 'subscribe'},
        {label: 'Carreiras', action: 'info', infoText: 'Vagas abertas para engenharia, design e curadoria de cinema.'},
        {label: 'Resgatar cartão pré-pago', action: 'subscribe'},
        {label: 'Formas de assistir', action: 'faq'},
        {label: 'Termos de Uso', action: 'info', infoText: 'Assinatura mensal sem fidelidade, cancelável a qualquer momento.'},
        {label: 'Privacidade', action: 'info', infoText: 'Seus dados são protegidos com criptografia de ponta a ponta.'},
        {label: 'Preferências de cookies', action: 'info', infoText: 'Preferências essenciais ativas para reproduzir com estabilidade.'},
        {label: 'Entre em contato', action: 'info', infoText: 'Fale com nossa equipe em contato@kalifix.tv.'},
      ],
    },
    catalog: {
      openCatalogCta: 'Abrir catálogo',
      nav: {
        home: 'Início',
        series: 'Séries',
        movies: 'Filmes',
        trending: 'Em Alta',
        myList: 'Minha Lista',
      },
      searchPlaceholder: 'Títulos, gêneros ou temas...',
      searchOpenAria: 'Buscar no catálogo',
      clearSearchAria: 'Limpar busca',
      searchResultsPrefix: 'Resultados para',
      searchEmpty: 'Nenhum filme ou série encontrado para essa busca.',
      featuredEyebrow: 'Destaque Kalifix',
      watchNow: 'Assistir',
      moreInfo: 'Mais informações',
      addToList: 'Adicionar à Minha Lista',
      addedToList: 'Na Minha Lista',
      playTooltip: 'Assistir',
      resumeTooltip: 'Retomar',
      removeFromContinueTooltip: 'Remover de Continuar assistindo',
      listTooltip: 'Lista',
      inListTooltip: 'Na lista',
      detailsTooltip: 'Detalhes',
      prevFeaturedAria: 'Destaque anterior',
      nextFeaturedAria: 'Próximo destaque',
      genresLabel: 'Filtrar por gênero',
      genres: {
        all: 'Todos',
        action: 'Ação',
        drama: 'Drama',
        comedy: 'Comédia',
        scifi: 'Ficção Científica',
        thriller: 'Suspense',
        animation: 'Animação',
      },
      shelves: {
        continueWatching: 'Continuar assistindo',
        recommended_movies: 'Filmes que achamos que você vai gostar',
        recommended_series: 'Séries que achamos que você vai gostar',
        becauseWatchedPrefix: 'Porque você assistiu a',
        myList: 'Minha Lista',
        trending: 'Top 10 no Kalifix hoje',
        popular_movies: 'Filmes em destaque',
        acclaimed_series: 'Séries aclamadas',
        action_scifi: 'Ação e Ficção Científica',
        thriller_mystery: 'Suspense e Mistério',
        animation_family: 'Animação e Família',
        critics_choice: 'Favoritos da crítica',
        series_comedy: 'Séries de comédia',
        series_mystery_thriller: 'Séries de mistério e suspense',
        series_best: 'Melhores séries',
        series_drama: 'Séries de drama',
        series_kids_family: 'Séries infantis e para a família',
        series_action: 'Séries de ação',
        series_documentary: 'Séries documentais',
        series_top_imdb: 'Séries com as melhores notas no IMDb',
        series_romance: 'Séries de romance',
        series_recently_added: 'Séries adicionadas recentemente',
        series_action_adventure: 'Séries de ação e aventura',
        series_fantasy: 'Séries de fantasia',
        series_young_adult: 'Séries para jovens adultos',
        series_historical: 'Séries históricas',
        series_sports: 'Séries de esportes',
        series_horror: 'Séries de terror',
        series_scifi: 'Séries de ficção científica',
        series_brazilian: 'Séries brasileiras',
        series_binge: 'Séries para maratonar',
        movies_action: 'Filmes de ação',
        movies_best: 'Melhores filmes',
        movies_fantasy: 'Filmes de fantasia',
        movies_comedy: 'Filmes de comédia',
        movies_thriller: 'Filmes de suspense',
        movies_kids_family: 'Filmes infantis e para toda a família',
        movies_action_adventure: 'Filmes de ação e aventura',
        movies_thriller_mystery: 'Filmes de suspense e mistério',
        movies_horror: 'Filmes de terror',
        movies_drama: 'Filmes de drama',
        movies_historical: 'Filmes com conteúdo histórico',
        movies_romance: 'Filmes românticos',
        movies_scifi: 'Filmes de ficção científica',
        movies_recently_added: 'Filmes adicionados recentemente',
        movies_young_adult: 'Filmes para jovens adultos',
        movies_war_military: 'Filmes de guerra e com temática militar',
        movies_sports: 'Filmes sobre esportes',
        movies_western: 'Filmes de faroeste',
        movies_anime: 'Filmes de anime',
        movies_national: 'Filmes nacionais',
        movies_top_imdb: 'Filmes com as melhores notas no IMDb',
        special_best_mixed: 'Melhores filmes e séries',
        special_prime_yearend: 'Descubra a coleção de final do ano do Prime Video',
        special_top10_brazil: 'Top 10 no Brasil',
        special_originals_exclusives: 'Originais e exclusivos em destaque',
        special_trending_now: 'Em alta no momento',
        special_yearend_favorites: 'Favoritos de final de ano',
        special_realities_docs: 'Realities e Documentários',
        special_documentaries: 'Documentários',
        special_black_voices: 'Vozes negras',
        special_james_bond: 'James Bond 007',
        special_superheroes_villains: 'Super heróis e vilões',
        special_live_events: 'Eventos ao vivo e próximos eventos',
        special_live_now: 'Ao vivo',
        special_top10_subscriptions: 'Top 10 com assinaturas',
        special_playkids_learning: 'PlayKids Learning: Adicionados recentemente',
        buy_series_mystery_thriller: 'Comprar: Séries de mistério e suspense',
        buy_series_documentary: 'Comprar: Séries documentais',
        buy_series_comedy: 'Comprar: Séries de comédia',
        buy_series_action_adventure: 'Comprar: Séries de ação e aventura',
        buy_series_kids_family: 'Comprar: Séries infantis e para a família',
        buy_series_scifi: 'Comprar: Séries de ficção científica',
        buy_series_war_military: 'Comprar: Séries militares e de guerra',
        buy_movies_drama: 'Comprar: Filmes de drama',
        buy_movies_thriller_mystery: 'Comprar: Filmes de suspense e mistério',
        buy_movies_action_adventure: 'Comprar: Filmes de ação e aventura',
        buy_movies_comedy: 'Comprar: Filmes de comédia',
      },
      shelfAttributions: {
        special_prime_yearend: 'Disponibilidade pública via TMDB / JustWatch Brasil · Sem vínculo oficial com o Kalifix',
        special_top10_brazil: 'Ranking oficial público no Brasil (Netflix Tudum)',
        special_originals_exclusives: 'Originais verificados de plataformas externas de streaming',
      },
      emptyShelfNotice: 'Nenhum título disponível nesta fileira no momento.',
      myListSubtitle: 'Sua seleção pessoal de filmes e séries para assistir no seu tempo.',
      myListCountSingular: 'título salvo',
      myListCountPlural: 'títulos salvos',
      myListEmptyTitle: 'Sua lista ainda está vazia',
      myListEmptyBody: 'Salve filmes e séries para assistir depois clicando no ícone de adicionar em qualquer título.',
      exploreCatalogButton: 'Explorar catálogo',
      filteredEmpty: 'Nenhum título encontrado para esse filtro no momento.',
      clearFiltersButton: 'Limpar filtros',
      catalogUnavailable: 'Não foi possível carregar o catálogo agora.',
      retryLoad: 'Tentar novamente',
      scrollLeftAria: 'Rolar títulos para a esquerda',
      scrollRightAria: 'Rolar títulos para a direita',
      profileMenu: {
        watchingAs: 'Assistindo como',
        manageProfiles: 'Trocar ou editar perfil',
        viewLanding: 'Ver página inicial',
        signOut: 'Sair da conta',
        accountHeading: 'Sua conta',
        profilesHeading: 'Perfis',
        myListLink: 'Minha Lista',
        accountSettingsLink: 'Conta e configurações',
        addNewProfileLink: 'Adicionar novo perfil',
        editProfilesLink: 'Editar perfis',
        changeIconLink: 'Trocar ícone',
      },
      player: {
        backToCatalog: 'Voltar ao catálogo',
        nowPlaying: 'Reproduzindo agora',
        trailerFallbackNotice: 'Trailer indisponível no momento para este título.',
        trailerBadge: 'Trailer oficial',
        play: 'Reproduzir',
        pause: 'Pausar',
        mute: 'Silenciar',
        unmute: 'Ativar som',
        markCompleted: 'Marcar como concluído',
        completedStatus: 'Concluído',
        restart: 'Assistir do início',
        seekAria: 'Progresso da reprodução',
        subtitlesOnTooltip: 'Ativar legendas',
        subtitlesOffTooltip: 'Desativar legendas',
        enterPipTooltip: 'Entrar em PIP',
        exitPipTooltip: 'Sair do PIP',
        fullscreenTooltip: 'Tela cheia',
        exitFullscreenTooltip: 'Sair da tela cheia',
        settingsTooltip: 'Configurações',
        settingsTitle: 'Configurações',
        subtitlesLabel: 'Legendas',
        subtitlesOff: 'Desativadas',
        audioLabel: 'Áudio',
        speedLabel: 'Velocidade',
        qualityLabel: 'Qualidade do vídeo',
        qualityAuto: 'Automática',
        inSceneLabel: 'Em cena',
        episodesLabel: 'Episódios',
        nextEpisodeLabel: 'Próximo episódio',
        rewind10Aria: 'Voltar 10 segundos',
        forward10Aria: 'Avançar 10 segundos',
      },
      categoriesAria: 'Explorar categorias',
      categoriesHeading: 'Categorias',
      myListShortcutAria: 'Ir para Minha Lista',
      detailsPage: {
        backToCatalog: 'Voltar ao catálogo',
        watchMovie: 'Assistir',
        watchEpisodePrefix: 'Assistir',
        resumePrefix: 'Retomar',
        seasonShort: 'T',
        episodeShort: 'Ep.',
        trailerAction: 'Assistir ao trailer',
        closeTrailerAction: 'Fechar trailer',
        includedLabel: 'Incluído na sua assinatura Kalifix',
        likeTooltip: 'Gostei',
        dislikeTooltip: 'Não curti',
        shareTooltip: 'Compartilhar',
        copiedNotice: 'Copiado!',
        trailerTooltip: 'Trailer',
        seasonLabel: 'Temporada',
        episodesCountSuffix: 'episódios',
        minutesShort: 'min',
        tabs: {
          episodes: 'Episódios',
          related: 'Relacionados',
          details: 'Detalhes',
        },
        moreDetailsHeading: 'Mais detalhes',
        creatorsCastCardHeading: 'Criadores e elenco',
        classificationCardHeading: 'Classificação e exibição',
        languagesCardHeading: 'Idiomas e origem',
        castHeading: 'Elenco',
        directorHeading: 'Direção',
        creatorHeading: 'Criação',
        producersHeading: 'Produtores',
        genresHeading: 'Gêneros',
        studiosHeading: 'Estúdios',
        releaseHeading: 'Lançamento',
        durationHeading: 'Duração',
        episodesTotalHeading: 'Episódios',
        ratingHeading: 'Classificação indicativa',
        xrayBadgeLabel: 'Em cena disponível',
        captionsBadgeLabel: 'Legendas (CC) disponíveis no player',
        statusHeading: 'Situação',
        originHeading: 'País de origem',
        originalLanguageHeading: 'Idioma original',
        spokenLanguagesHeading: 'Idiomas disponíveis',
        synopsisHeading: 'Sinopse',
        backToTopAria: 'Voltar ao topo',
        noEpisodes: 'Nenhum episódio disponível para esta temporada no momento.',
        noRelated: 'Nenhum título relacionado disponível no momento.',
      },
    },
  },
  en: {
    homeAria: 'Kalifix home page',
    languageAria: 'Select language',
    headlineLines: ['Movies, series', 'and much more,', 'guaranteed entertainment'],
    heroSubtext: 'Starting at $6.99. Cancel anytime.',
    subscribeCta: 'JOIN NOW',
    signIn: 'Sign In',
    myAccount: 'Profile',
    subscribe: {
      closeAria: 'Close modal',
      emailStepTitle: 'Ready for an adventure?',
      emailStepSubtitle: 'Enter your email to create or restart your membership.',
      emailStepButton: 'Get Started',
      changeEmail: 'Change',
      setupStepLabel: 'Step 1 of 3',
      setupStepTitle: 'Finish setting up your account',
      setupStepBodyBefore: 'You are almost ready to activate',
      setupStepBodyAfter: 'Enter your name and create a password so we can send your confirmation link and 6-digit code.',
      setupStepButton: 'Continue',
      checkEmailTitle: 'Check your email',
      checkEmailBodyBefore: 'We sent a confirmation link and 6-digit code to',
      checkEmailBodyAfter: 'Tap the link in the email or enter the code below to unlock your membership.',
      resendLink: 'Resend link & code',
      linkResent: 'Email resent!',
      preferPassword: 'Edit name or email',
      continueToPlans: 'Already confirmed · Choose a plan',
      passwordStepTitle: 'Create your account to start your membership',
      passwordStepSubtitle: 'Just your name and password, then we will send your confirmation email.',
      passwordPlaceholder: 'Create a password (8+ chars, letters & numbers)',
      passwordError: 'Password must be at least 8 characters with letters and numbers.',
      passwordStepButton: 'Create account & send email',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      planStepLabel: 'Step 2 of 3',
      title: 'Choose your plan',
      subtitle: 'Cancel anytime, no extra fees.',
      emailPlaceholder: 'Enter your best email',
      emailError: 'Please enter a valid email address.',
      submit: 'Continue membership',
      successTitle: 'Account & plan ready!',
      successBodyPrefix: 'Your',
      successBodyJoiner: 'plan is linked to',
      backHome: 'OK',
      plans: [
        {id: 'ads', name: 'Standard with ads', price: '$6.99/mo', detail: '1080p · 2 simultaneous streams'},
        {id: 'standard', name: 'Standard', price: '$15.49/mo', detail: '1080p · Ad-free · Downloads'},
        {id: 'premium', name: 'Premium', price: '$22.99/mo', detail: '4K + HDR · 4 streams · Spatial audio'},
      ],
    },
    login: {
      closeAria: 'Close authentication modal',
      title: 'Sign In',
      subtitle: 'Access your account to continue watching.',
      registerTitle: 'Create your Kalifix account',
      registerSubtitle: 'Sign up with your name, email, and a strong password.',
      namePlaceholder: 'Full name',
      emailPlaceholder: 'Email',
      passwordPlaceholder: 'Password',
      confirmPasswordPlaceholder: 'Confirm password',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      rememberMe: 'Remember me',
      forgotPasswordLink: 'Forgot password?',
      nameError: 'Enter your full name (min. 2 characters).',
      emailError: 'Please enter a valid email address.',
      passwordError: 'Password must be at least 6 characters.',
      passwordStrengthError: 'Password must be at least 8 characters with letters and numbers.',
      confirmPasswordError: 'Passwords do not match.',
      submit: 'Sign In',
      registerSubmit: 'Create account & verify email',
      orDivider: 'or',
      googleButton: 'Continue with Google',
      invalidCredentialsError: 'Invalid email or password, or account not authorized.',
      alreadyRegisteredError: 'This email is already registered and verified. Please sign in or reset your password.',
      emailNotVerifiedError: 'Your email is not verified yet. Enter the 6-digit code or open the confirmation link sent to your inbox.',
      emailProviderDisabledError: 'Email/Password sign-in is not enabled yet. Use Continue with Google or configure the auth provider.',
      popupBlockedError: 'Please allow pop-ups in your browser to sign in with Google.',
      unauthorizedDomainError: 'Domain not authorized in Firebase. Add this domain under Authentication → Settings → Authorized domains:',
      rateLimitedError: 'Too many attempts. Please wait a moment before trying again.',
      configMissingError: 'Supabase/Resend credentials are not configured on this server yet. Update .env to enable live delivery.',
      resendDomainRequiredError: 'Resend blocked delivery to this email because your custom domain is not verified yet. Without a verified domain, Resend only sends to your own Resend account email.',
      apiBaseMissingError: 'This static site is not connected to the Render backend yet (VITE_API_BASE_URL was missing during the GitHub build).',
      backendUnavailableError: 'The backend server did not return a valid JSON response (Render may be waking up or the API URL is misconfigured). Please wait 30s and try again.',
      connectionError: 'Connection error. Please check your network and try again.',
      genericError: 'Unable to complete this request right now. Please try again.',
      newPrefix: 'New to Kalifix?',
      newAction: 'Join now',
      createAccountAction: 'Create account',
      alreadyHaveAccountPrefix: 'Already have a Kalifix account?',
      alreadyHaveAccountAction: 'Sign in',
      backToLogin: 'Back to sign in',
      verifyTitle: 'Verify your email',
      verifySubtitle: 'We sent a verification link and a 6-digit code to',
      otpPlaceholder: '6-digit code',
      otpHint: 'Code expires in 10 minutes with up to 5 attempts.',
      otpButton: 'Verify code',
      resendCodeButton: 'Resend email & code',
      resendCooldownPrefix: 'Wait',
      emailSentNotice: 'Verification email sent! Please check your inbox and spam folder.',
      emailNotSentNotice: 'Account created, but Resend email delivery is not configured on this server yet.',
      otpInvalidError: 'Incorrect verification code.',
      otpAttemptsLeft: 'Attempts remaining:',
      otpExpiredError: 'This code has expired. Request a new code below.',
      otpUsedError: 'This code was already used or replaced. Request a new one.',
      otpMaxAttemptsError: 'Maximum attempts reached. Request a new verification code.',
      confirmingLinkText: 'Validating your confirmation link...',
      emailConfirmedSuccessTitle: 'Email verified!',
      emailConfirmedSuccessBody: 'Your account is active and we sent your welcome email.',
      confirmLinkExpiredError: 'This link has expired. Request a new confirmation link.',
      confirmLinkUsedError: 'This link has already been used and cannot be reused.',
      confirmLinkInvalidError: 'Invalid or malformed link.',
      forgotTitle: 'Reset password',
      forgotSubtitle: 'Enter your email to receive a single-use password reset link.',
      forgotSubmit: 'Send recovery link',
      forgotSentTitle: 'Check your inbox',
      forgotSentBody: 'If an account exists for that email, we sent a unique password reset link valid for 30 minutes.',
      resetTitle: 'Set new password',
      resetSubtitle: 'Choose a strong password with at least 8 characters, letters, and numbers.',
      newPasswordPlaceholder: 'New password',
      confirmNewPasswordPlaceholder: 'Confirm new password',
      resetSubmit: 'Save new password',
      resetSuccessTitle: 'Password updated!',
      resetSuccessBody: 'Your new password has been saved. You can now sign in to Kalifix.',
      validatingLinkText: 'Checking link validity...',
      successTitle: 'Welcome back!',
      successBodyPrefix: 'Signed in as',
      accountTitle: 'Edit profile',
      accountSubtitle: 'Personalize your profile picture, name, and plan.',
      verifiedBadge: 'Email verified',
      unverifiedBadge: 'Verification pending',
      unverifiedGateTitle: 'Verify your email to unlock your profile',
      unverifiedGateBody: 'For your security, full access to your Kalifix profile is only unlocked after email verification.',
      refreshVerificationButton: 'I already verified my email',
      fullNameLabel: 'Full name',
      emailLabel: 'Email',
      planLabel: 'Preferred plan',
      languageLabel: 'Language & trailers',
      languageHint: 'Catalog details and trailers will match the selected language.',
      avatarSectionLabel: 'Profile icon',
      chooseIconButton: 'Choose icon',
      removePhotoButton: 'Use animated default',
      avatarPresetLabel: 'Quick icons',
      viewAllIconsButton: 'Browse categories',
      allCategoriesLabel: 'All',
      defaultAnimatedLabel: 'Animated default',
      avatarHint: 'Pick a Kalifix profile icon organized by category.',
      saveProfileButton: 'Save profile',
      profileSavedNotice: 'Profile updated successfully.',
      sessionActiveNote: 'Session protected with verified authentication.',
      protectedLoginNotice: 'Please sign in with a verified account to access this protected area.',
      signOut: 'Sign out',
      backHome: 'Continue',
      chooseProfileTitle: 'Choose your profile',
      manageProfilesButton: 'Manage profiles',
      doneManagingButton: 'Done',
      addProfileButton: 'Add profile',
      addProfileTitle: 'Add profile',
      addProfileSubtitle: 'Add a profile for another person watching Kalifix.',
      profileNamePlaceholder: 'Name',
      createProfileSubmit: 'Create profile',
      deleteProfileButton: 'Delete profile',
      cancelButton: 'Cancel',
    },
    landing: {
      promoTitle: 'The Kalifix you love for just $6.99.',
      promoSubtitle: 'Enjoy our most affordable option, the ad-supported plan.',
      promoCta: 'Learn more',
      trendingTitle: 'Trending Now',
      trendingFilters: {
        all: 'All',
        movie: 'Movies',
        tv: 'Series',
      },
      searchPlaceholder: 'Search catalog...',
      clearSearchAria: 'Clear search',
      searchResultsTitle: 'Results',
      searchEmpty: 'No movies or series found for that search.',
      scrollLeftAria: 'Scroll titles left',
      scrollRightAria: 'Scroll titles right',
      watchCta: 'Watch on Kalifix',
      trailerCta: 'Watch trailer',
      closeTrailerCta: 'Close trailer',
      castLabel: 'Cast',
      catalogUnavailable: 'Could not load the TMDB catalog right now.',
      retryLoad: 'Try again',
      reasonsTitle: 'More reasons to join',
      reasons: [
        {
          id: 'tv',
          title: 'Enjoy on your TV',
          description: 'Watch on Smart TVs, PlayStation, Xbox, Chromecast, Apple TV, Blu-ray players and more.',
        },
        {
          id: 'offline',
          title: 'Download shows to watch offline',
          description: 'Save your favorites easily and always have something to watch.',
        },
        {
          id: 'everywhere',
          title: 'Watch everywhere',
          description: 'Stream unlimited movies and TV shows on your phone, tablet, laptop, and TV.',
        },
        {
          id: 'kids',
          title: 'Create profiles for kids',
          description: 'Send kids on adventures with their favorite characters in a space made just for them—free with membership.',
        },
      ],
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          question: 'What is Kalifix?',
          answer: 'Kalifix is a streaming service offering award-winning series, movies, documentaries, and originals on thousands of internet-connected devices.',
        },
        {
          question: 'How much does Kalifix cost?',
          answer: 'Watch Kalifix on your smartphone, tablet, Smart TV, laptop, or streaming device for one fixed monthly fee with no contracts.',
        },
        {
          question: 'Where can I watch?',
          answer: 'Watch anywhere, anytime. Sign in with your Kalifix account to watch instantly on the web or on any connected device.',
        },
        {
          question: 'How do I cancel?',
          answer: 'Kalifix is flexible. There are no pesky contracts and no commitments. Cancel online in two clicks with zero cancellation fees.',
        },
        {
          question: 'What can I watch on Kalifix?',
          answer: 'Kalifix features an expansive library of feature films, documentaries, series, anime, and exclusive originals.',
        },
        {
          question: 'Is Kalifix good for kids?',
          answer: 'The Kalifix Kids experience is included in your membership with dedicated parental controls and age-appropriate curation.',
        },
      ],
      bottomCtaTitle: 'Ready for an adventure? Enter your email to create or restart your membership.',
      bottomCtaPlaceholder: 'Email',
      bottomCtaButton: 'Get Started',
      bottomCtaError: 'Please enter a valid email address.',
      footerQuestions: 'Questions? Call',
      footerPhone: '+55 11 94111-96973',
      footerCountry: 'Kalifix Brazil',
      footerNote: 'Kalifix Entertainment · Films, series, and curated cinema streaming.',
      footerLinks: [
        {label: 'FAQ', action: 'faq'},
        {label: 'Help Center', action: 'info', infoText: '24/7 support at +55 11 94111-96973 or support@kalifix.tv.'},
        {label: 'Account', action: 'login'},
        {label: 'Trending', action: 'trending'},
        {label: 'Plans & Pricing', action: 'subscribe'},
        {label: 'Careers', action: 'info', infoText: 'Open roles in engineering, design, and film curation.'},
        {label: 'Redeem Gift Cards', action: 'subscribe'},
        {label: 'Ways to Watch', action: 'faq'},
        {label: 'Terms of Use', action: 'info', infoText: 'Monthly subscription with no lock-in, cancel anytime.'},
        {label: 'Privacy', action: 'info', infoText: 'Your data is protected with end-to-end encryption.'},
        {label: 'Cookie Preferences', action: 'info', infoText: 'Essential playback preferences are active.'},
        {label: 'Contact Us', action: 'info', infoText: 'Reach our team at contact@kalifix.tv.'},
      ],
    },
    catalog: {
      openCatalogCta: 'Open catalog',
      nav: {
        home: 'Home',
        series: 'Series',
        movies: 'Movies',
        trending: 'Trending',
        myList: 'My List',
      },
      searchPlaceholder: 'Titles, genres, or themes...',
      searchOpenAria: 'Search catalog',
      clearSearchAria: 'Clear search',
      searchResultsPrefix: 'Results for',
      searchEmpty: 'No movies or series matched your search.',
      featuredEyebrow: 'Kalifix Spotlight',
      watchNow: 'Play',
      moreInfo: 'More Info',
      addToList: 'Add to My List',
      addedToList: 'In My List',
      playTooltip: 'Play',
      resumeTooltip: 'Resume',
      removeFromContinueTooltip: 'Remove from Continue Watching',
      listTooltip: 'List',
      inListTooltip: 'In list',
      detailsTooltip: 'Details',
      prevFeaturedAria: 'Previous featured title',
      nextFeaturedAria: 'Next featured title',
      genresLabel: 'Filter by genre',
      genres: {
        all: 'All',
        action: 'Action',
        drama: 'Drama',
        comedy: 'Comedy',
        scifi: 'Sci-Fi',
        thriller: 'Thriller',
        animation: 'Animation',
      },
      shelves: {
        continueWatching: 'Continue Watching',
        recommended_movies: 'Movies we think you’ll like',
        recommended_series: 'Series we think you’ll like',
        becauseWatchedPrefix: 'Because you watched',
        myList: 'My List',
        trending: 'Top 10 on Kalifix Today',
        popular_movies: 'Popular Movies',
        acclaimed_series: 'Acclaimed Series',
        action_scifi: 'Action & Sci-Fi',
        thriller_mystery: 'Thriller & Mystery',
        animation_family: 'Animation & Family',
        critics_choice: 'Critics’ Favorites',
        series_comedy: 'Comedy Series',
        series_mystery_thriller: 'Mystery & Thriller Series',
        series_best: 'Top Rated Series',
        series_drama: 'Drama Series',
        series_kids_family: 'Kids & Family Series',
        series_action: 'Action Series',
        series_documentary: 'Documentary Series',
        series_top_imdb: 'Top IMDb-Rated Series',
        series_romance: 'Romance Series',
        series_recently_added: 'Recently Added Series',
        series_action_adventure: 'Action & Adventure Series',
        series_fantasy: 'Fantasy Series',
        series_young_adult: 'Young Adult Series',
        series_historical: 'Historical Series',
        series_sports: 'Sports Series',
        series_horror: 'Horror Series',
        series_scifi: 'Sci-Fi Series',
        series_brazilian: 'Brazilian Series',
        series_binge: 'Binge-Worthy Series',
        movies_action: 'Action Movies',
        movies_best: 'Top Rated Movies',
        movies_fantasy: 'Fantasy Movies',
        movies_comedy: 'Comedy Movies',
        movies_thriller: 'Thriller Movies',
        movies_kids_family: 'Kids & Family Movies',
        movies_action_adventure: 'Action & Adventure Movies',
        movies_thriller_mystery: 'Thriller & Mystery Movies',
        movies_horror: 'Horror Movies',
        movies_drama: 'Drama Movies',
        movies_historical: 'Historical Movies',
        movies_romance: 'Romance Movies',
        movies_scifi: 'Sci-Fi Movies',
        movies_recently_added: 'Recently Added Movies',
        movies_young_adult: 'Young Adult Movies',
        movies_war_military: 'War & Military Movies',
        movies_sports: 'Sports Movies',
        movies_western: 'Western Movies',
        movies_anime: 'Anime Movies',
        movies_national: 'Brazilian Cinema',
        movies_top_imdb: 'Top IMDb-Rated Movies',
        special_best_mixed: 'Top Rated Movies & Series',
        special_prime_yearend: 'Discover Prime Video Year-End Collection',
        special_top10_brazil: 'Top 10 in Brazil',
        special_originals_exclusives: 'Featured Originals & Exclusives',
        special_trending_now: 'Trending Right Now',
        special_yearend_favorites: 'Year-End Favorites',
        special_realities_docs: 'Reality & Documentaries',
        special_documentaries: 'Documentaries',
        special_black_voices: 'Black Voices',
        special_james_bond: 'James Bond 007',
        special_superheroes_villains: 'Superheroes & Villains',
        special_live_events: 'Live Events & Upcoming',
        special_live_now: 'Live Now',
        special_top10_subscriptions: 'Top 10 with Subscriptions',
        special_playkids_learning: 'PlayKids Learning: Recently Added',
        buy_series_mystery_thriller: 'Buy: Mystery & Thriller Series',
        buy_series_documentary: 'Buy: Documentary Series',
        buy_series_comedy: 'Buy: Comedy Series',
        buy_series_action_adventure: 'Buy: Action & Adventure Series',
        buy_series_kids_family: 'Buy: Kids & Family Series',
        buy_series_scifi: 'Buy: Sci-Fi Series',
        buy_series_war_military: 'Buy: War & Military Series',
        buy_movies_drama: 'Buy: Drama Movies',
        buy_movies_thriller_mystery: 'Buy: Thriller & Mystery Movies',
        buy_movies_action_adventure: 'Buy: Action & Adventure Movies',
        buy_movies_comedy: 'Buy: Comedy Movies',
      },
      shelfAttributions: {
        special_prime_yearend: 'Public availability via TMDB / JustWatch Brazil · Not an official Kalifix partnership',
        special_top10_brazil: 'Official public Brazil chart (Netflix Tudum)',
        special_originals_exclusives: 'Verified originals from external streaming platforms',
      },
      emptyShelfNotice: 'No titles available in this shelf right now.',
      myListSubtitle: 'Your personal selection of movies and series saved to watch anytime.',
      myListCountSingular: 'saved title',
      myListCountPlural: 'saved titles',
      myListEmptyTitle: 'Your list is still empty',
      myListEmptyBody: 'Save movies and series to watch later by clicking the add button on any title.',
      exploreCatalogButton: 'Browse catalog',
      filteredEmpty: 'No titles matched this filter right now.',
      clearFiltersButton: 'Clear filters',
      catalogUnavailable: 'Unable to load the catalog right now.',
      retryLoad: 'Try again',
      scrollLeftAria: 'Scroll titles left',
      scrollRightAria: 'Scroll titles right',
      profileMenu: {
        watchingAs: 'Watching as',
        manageProfiles: 'Switch or edit profile',
        viewLanding: 'View landing page',
        signOut: 'Sign out',
        accountHeading: 'Your account',
        profilesHeading: 'Profiles',
        myListLink: 'My List',
        accountSettingsLink: 'Account & settings',
        addNewProfileLink: 'Add new profile',
        editProfilesLink: 'Edit profiles',
        changeIconLink: 'Change icon',
      },
      player: {
        backToCatalog: 'Back to catalog',
        nowPlaying: 'Now playing',
        trailerFallbackNotice: 'Trailer playback is currently unavailable for this title.',
        trailerBadge: 'Official trailer',
        play: 'Play',
        pause: 'Pause',
        mute: 'Mute',
        unmute: 'Unmute',
        markCompleted: 'Mark finished',
        completedStatus: 'Completed',
        restart: 'Watch from start',
        seekAria: 'Playback progress',
        subtitlesOnTooltip: 'Turn on subtitles',
        subtitlesOffTooltip: 'Turn off subtitles',
        enterPipTooltip: 'Picture in Picture',
        exitPipTooltip: 'Exit Picture in Picture',
        fullscreenTooltip: 'Fullscreen',
        exitFullscreenTooltip: 'Exit fullscreen',
        settingsTooltip: 'Settings',
        settingsTitle: 'Settings',
        subtitlesLabel: 'Subtitles',
        subtitlesOff: 'Off',
        audioLabel: 'Audio',
        speedLabel: 'Playback speed',
        qualityLabel: 'Video quality',
        qualityAuto: 'Auto',
        inSceneLabel: 'In scene',
        episodesLabel: 'Episodes',
        nextEpisodeLabel: 'Next episode',
        rewind10Aria: 'Rewind 10 seconds',
        forward10Aria: 'Forward 10 seconds',
      },
      categoriesAria: 'Browse categories',
      categoriesHeading: 'Categories',
      myListShortcutAria: 'Go to My List',
      detailsPage: {
        backToCatalog: 'Back to catalog',
        watchMovie: 'Play',
        watchEpisodePrefix: 'Play',
        resumePrefix: 'Resume',
        seasonShort: 'S',
        episodeShort: 'Ep.',
        trailerAction: 'Watch trailer',
        closeTrailerAction: 'Close trailer',
        includedLabel: 'Included with your Kalifix membership',
        likeTooltip: 'Like',
        dislikeTooltip: 'Not for me',
        shareTooltip: 'Share',
        copiedNotice: 'Copied!',
        trailerTooltip: 'Trailer',
        seasonLabel: 'Season',
        episodesCountSuffix: 'episodes',
        minutesShort: 'min',
        tabs: {
          episodes: 'Episodes',
          related: 'Related',
          details: 'Details',
        },
        moreDetailsHeading: 'More details',
        creatorsCastCardHeading: 'Creators & cast',
        classificationCardHeading: 'Rating & release',
        languagesCardHeading: 'Languages & origin',
        castHeading: 'Cast',
        directorHeading: 'Directors',
        creatorHeading: 'Creators',
        producersHeading: 'Producers',
        genresHeading: 'Genres',
        studiosHeading: 'Studios',
        releaseHeading: 'Release',
        durationHeading: 'Runtime',
        episodesTotalHeading: 'Episodes',
        ratingHeading: 'Age rating',
        xrayBadgeLabel: 'X-Ray available',
        captionsBadgeLabel: 'Closed captions (CC) available in player',
        statusHeading: 'Status',
        originHeading: 'Country of origin',
        originalLanguageHeading: 'Original language',
        spokenLanguagesHeading: 'Spoken languages',
        synopsisHeading: 'Synopsis',
        backToTopAria: 'Back to top',
        noEpisodes: 'No episodes available for this season right now.',
        noRelated: 'No related titles available right now.',
      },
    },
  },
  es: {
    homeAria: 'Página de inicio de Kalifix',
    languageAria: 'Seleccionar idioma',
    headlineLines: ['Películas, series', 'y mucho más,', 'entretenimiento garantizado'],
    heroSubtext: 'Desde US$ 5,99. Cancela cuando quieras.',
    subscribeCta: 'SUSCRÍBETE YA',
    signIn: 'Iniciar sesión',
    myAccount: 'Perfil',
    subscribe: {
      closeAria: 'Cerrar ventana',
      emailStepTitle: '¿Listo para la aventura?',
      emailStepSubtitle: 'Ingresa tu email para crear o reiniciar tu suscripción.',
      emailStepButton: 'Comenzar',
      changeEmail: 'Cambiar',
      setupStepLabel: 'Paso 1 de 3',
      setupStepTitle: 'Termina de configurar tu cuenta',
      setupStepBodyBefore: 'Falta poco para activar la cuenta de',
      setupStepBodyAfter: 'Ingresa tu nombre y crea una contraseña para enviarte el enlace y el código de confirmación.',
      setupStepButton: 'Continuar',
      checkEmailTitle: 'Revisa tu correo',
      checkEmailBodyBefore: 'Enviamos un enlace de confirmación y un código de 6 dígitos a',
      checkEmailBodyAfter: 'Toca el enlace del correo o ingresa el código abajo para continuar.',
      resendLink: 'Reenviar enlace y código',
      linkResent: '¡Correo reenviado!',
      preferPassword: 'Cambiar nombre o correo',
      continueToPlans: 'Ya confirmé mi correo · Elegir plan',
      passwordStepTitle: 'Crea tu cuenta para iniciar tu suscripción',
      passwordStepSubtitle: 'Solo tu nombre y contraseña para enviarte la confirmación por correo.',
      passwordPlaceholder: 'Crea una contraseña (8+ caracteres, letras y números)',
      passwordError: 'La contraseña debe tener al menos 8 caracteres con letras y números.',
      passwordStepButton: 'Crear cuenta y enviar correo',
      showPasswordAria: 'Mostrar contraseña',
      hidePasswordAria: 'Ocultar contraseña',
      planStepLabel: 'Paso 2 de 3',
      title: 'Elige tu plan',
      subtitle: 'Cancela cuando quieras, sin cargos adicionales.',
      emailPlaceholder: 'Ingresa tu correo electrónico',
      emailError: 'Ingresa un correo válido para continuar.',
      submit: 'Continuar suscripción',
      successTitle: '¡Cuenta y plan listos!',
      successBodyPrefix: 'Tu plan',
      successBodyJoiner: 'quedó vinculado a',
      backHome: 'OK',
      plans: [
        {id: 'ads', name: 'Estándar con anuncios', price: 'US$ 5,99/mes', detail: '1080p · 2 pantallas a la vez'},
        {id: 'standard', name: 'Estándar', price: 'US$ 12,99/mes', detail: '1080p · Sin anuncios · Descargas'},
        {id: 'premium', name: 'Premium', price: 'US$ 17,99/mes', detail: '4K + HDR · 4 pantallas · Audio espacial'},
      ],
    },
    login: {
      closeAria: 'Cerrar ventana de autenticación',
      title: 'Iniciar sesión',
      subtitle: 'Accede a tu cuenta para seguir viendo.',
      registerTitle: 'Crear cuenta en Kalifix',
      registerSubtitle: 'Regístrate con tu nombre, correo y una contraseña segura.',
      namePlaceholder: 'Nombre completo',
      emailPlaceholder: 'Correo electrónico',
      passwordPlaceholder: 'Contraseña',
      confirmPasswordPlaceholder: 'Confirmar contraseña',
      showPasswordAria: 'Mostrar contraseña',
      hidePasswordAria: 'Ocultar contraseña',
      rememberMe: 'Recuérdame',
      forgotPasswordLink: '¿Olvidaste tu contraseña?',
      nameError: 'Ingresa tu nombre completo (mín. 2 caracteres).',
      emailError: 'Ingresa un correo electrónico válido.',
      passwordError: 'La contraseña debe tener al menos 6 caracteres.',
      passwordStrengthError: 'La contraseña debe tener al menos 8 caracteres con letras y números.',
      confirmPasswordError: 'Las contraseñas no coinciden.',
      submit: 'Iniciar sesión',
      registerSubmit: 'Crear cuenta y verificar correo',
      orDivider: 'o',
      googleButton: 'Continuar con Google',
      invalidCredentialsError: 'Correo o contraseña incorrectos, o cuenta no autorizada.',
      alreadyRegisteredError: 'Este correo ya está registrado y verificado. Inicia sesión o recupera tu contraseña.',
      emailNotVerifiedError: 'Tu correo aún no ha sido verificado. Ingresa el código de 6 dígitos o usa el enlace enviado.',
      emailProviderDisabledError: 'El inicio con correo/contraseña aún no está habilitado. Usa Continuar con Google o configura el proveedor.',
      popupBlockedError: 'Permite las ventanas emergentes en el navegador para iniciar sesión con Google.',
      unauthorizedDomainError: 'Dominio no autorizado en Firebase. Agrega este dominio en Authentication → Settings → Authorized domains:',
      rateLimitedError: 'Demasiados intentos. Espera un momento antes de volver a intentarlo.',
      configMissingError: 'Las credenciales de Supabase/Resend aún no están configuradas en este servidor.',
      resendDomainRequiredError: 'Resend bloqueó el envío a este correo porque tu dominio propio aún no está verificado. Sin dominio verificado, Resend solo envía al correo de tu propia cuenta Resend.',
      apiBaseMissingError: 'Este sitio estático aún no está conectado al backend de Render (falta VITE_API_BASE_URL en el build de GitHub).',
      backendUnavailableError: 'El servidor backend no respondió en JSON (puede estar iniciando en Render o tener una URL incorrecta). Espera 30s e inténtalo de nuevo.',
      connectionError: 'Error de conexión. Revisa tu red e inténtalo de nuevo.',
      genericError: 'No se pudo completar la solicitud. Inténtalo de nuevo.',
      newPrefix: '¿Primera vez en Kalifix?',
      newAction: 'Suscríbete ya',
      createAccountAction: 'Crear cuenta',
      alreadyHaveAccountPrefix: '¿Ya tienes una cuenta?',
      alreadyHaveAccountAction: 'Iniciar sesión',
      backToLogin: 'Volver al inicio de sesión',
      verifyTitle: 'Confirma tu correo',
      verifySubtitle: 'Enviamos un enlace de confirmación y un código de 6 dígitos a',
      otpPlaceholder: 'Código de 6 dígitos',
      otpHint: 'El código vence en 10 minutos y permite hasta 5 intentos.',
      otpButton: 'Verificar código',
      resendCodeButton: 'Reenviar correo y código',
      resendCooldownPrefix: 'Espera',
      emailSentNotice: '¡Correo de verificación enviado! Revisa tu bandeja de entrada y spam.',
      emailNotSentNotice: 'Cuenta creada, pero el envío de correo con Resend aún no está configurado en el servidor.',
      otpInvalidError: 'Código incorrecto.',
      otpAttemptsLeft: 'Intentos restantes:',
      otpExpiredError: 'Este código expiró. Solicita un nuevo código abajo.',
      otpUsedError: 'Este código ya fue utilizado o reemplazado. Solicita uno nuevo.',
      otpMaxAttemptsError: 'Límite de intentos alcanzado. Solicita un nuevo código.',
      confirmingLinkText: 'Validando tu enlace de confirmación...',
      emailConfirmedSuccessTitle: '¡Correo verificado!',
      emailConfirmedSuccessBody: 'Tu cuenta está activa y enviamos un correo de bienvenida.',
      confirmLinkExpiredError: 'Este enlace expiró. Solicita un nuevo enlace de confirmación.',
      confirmLinkUsedError: 'Este enlace ya fue utilizado y no puede reutilizarse.',
      confirmLinkInvalidError: 'Enlace inválido o incompleto.',
      forgotTitle: 'Recuperar contraseña',
      forgotSubtitle: 'Ingresa tu correo para recibir un enlace seguro de un solo uso.',
      forgotSubmit: 'Enviar enlace de recuperación',
      forgotSentTitle: 'Revisa tu bandeja',
      forgotSentBody: 'Si existe una cuenta para ese correo, enviamos un enlace exclusivo válido por 30 minutos.',
      resetTitle: 'Crear nueva contraseña',
      resetSubtitle: 'Elige una contraseña segura de al menos 8 caracteres con letras y números.',
      newPasswordPlaceholder: 'Nueva contraseña',
      confirmNewPasswordPlaceholder: 'Confirmar nueva contraseña',
      resetSubmit: 'Guardar nueva contraseña',
      resetSuccessTitle: '¡Contraseña actualizada!',
      resetSuccessBody: 'Tu nueva contraseña se guardó con éxito. Ya puedes iniciar sesión.',
      validatingLinkText: 'Comprobando validez del enlace...',
      successTitle: '¡Bienvenido de nuevo!',
      successBodyPrefix: 'Has iniciado sesión con',
      accountTitle: 'Editar perfil',
      accountSubtitle: 'Elige tu foto de perfil, nombre y suscripción.',
      verifiedBadge: 'Correo verificado',
      unverifiedBadge: 'Verificación pendiente',
      unverifiedGateTitle: 'Confirma tu correo para desbloquear tu perfil',
      unverifiedGateBody: 'Por seguridad, el acceso completo a tu perfil Kalifix se habilita solo tras verificar tu correo electrónico.',
      refreshVerificationButton: 'Ya verifiqué mi correo',
      fullNameLabel: 'Nombre completo',
      emailLabel: 'Correo electrónico',
      planLabel: 'Plan preferido',
      languageLabel: 'Idioma y tráilers',
      languageHint: 'El catálogo y los tráilers se mostrarán en el idioma seleccionado.',
      avatarSectionLabel: 'Ícono de perfil',
      chooseIconButton: 'Elegir ícono',
      removePhotoButton: 'Usar predeterminado',
      avatarPresetLabel: 'Íconos rápidos',
      viewAllIconsButton: 'Ver categorías',
      allCategoriesLabel: 'Todas',
      defaultAnimatedLabel: 'Predeterminado animado',
      avatarHint: 'Elige un ícono de Kalifix organizado por categoría.',
      saveProfileButton: 'Guardar perfil',
      profileSavedNotice: 'Perfil actualizado correctamente.',
      sessionActiveNote: 'Sesión protegida con verificación activa.',
      protectedLoginNotice: 'Inicia sesión con una cuenta verificada para acceder a esta sección.',
      signOut: 'Cerrar sesión',
      backHome: 'Continuar',
      chooseProfileTitle: '¿Quién está viendo ahora?',
      manageProfilesButton: 'Administrar perfiles',
      doneManagingButton: 'Listo',
      addProfileButton: 'Agregar perfil',
      addProfileTitle: 'Agregar perfil',
      addProfileSubtitle: 'Agrega un perfil para otra persona que vea Kalifix.',
      profileNamePlaceholder: 'Nombre',
      createProfileSubmit: 'Crear perfil',
      deleteProfileButton: 'Eliminar perfil',
      cancelButton: 'Cancelar',
    },
    landing: {
      promoTitle: 'La Kalifix que te encanta por solo US$ 5,99.',
      promoSubtitle: 'Disfruta nuestra opción más accesible, el plan con anuncios.',
      promoCta: 'Más info',
      trendingTitle: 'Tendencias',
      trendingFilters: {
        all: 'Todos',
        movie: 'Películas',
        tv: 'Series',
      },
      searchPlaceholder: 'Buscar en el catálogo...',
      clearSearchAria: 'Limpiar búsqueda',
      searchResultsTitle: 'Resultados',
      searchEmpty: 'No se encontraron películas ni series para esa búsqueda.',
      scrollLeftAria: 'Desplazar títulos a la izquierda',
      scrollRightAria: 'Desplazar títulos a la derecha',
      watchCta: 'Ver en Kalifix',
      trailerCta: 'Ver tráiler',
      closeTrailerCta: 'Cerrar tráiler',
      castLabel: 'Reparto',
      catalogUnavailable: 'No se pudo cargar el catálogo de TMDB en este momento.',
      retryLoad: 'Intentar de nuevo',
      reasonsTitle: 'Más motivos para suscribirte',
      reasons: [
        {
          id: 'tv',
          title: 'Disfruta en tu TV',
          description: 'Ve en Smart TV, PlayStation, Xbox, Chromecast, Apple TV, reproductores Blu-ray y más.',
        },
        {
          id: 'offline',
          title: 'Descarga tus series para verlas offline',
          description: 'Guarda tus títulos favoritos y ten siempre algo para ver.',
        },
        {
          id: 'everywhere',
          title: 'Disfruta donde quieras',
          description: 'Películas y series ilimitadas en tu teléfono, tablet, laptop y TV.',
        },
        {
          id: 'kids',
          title: 'Crea perfiles para niños',
          description: 'Los niños vivirán aventuras con sus personajes favoritos en un espacio seguro incluido sin costo adicional.',
        },
      ],
      faqTitle: 'Preguntas frecuentes',
      faqs: [
        {
          question: '¿Qué es Kalifix?',
          answer: 'Kalifix es un servicio de streaming con una gran variedad de series, películas, documentales y originales premiados en miles de dispositivos.',
        },
        {
          question: '¿Cuánto cuesta Kalifix?',
          answer: 'Disfruta Kalifix en tu teléfono, tablet, Smart TV o computadora por una tarifa mensual única, sin contratos ni cargos ocultos.',
        },
        {
          question: '¿Dónde puedo ver Kalifix?',
          answer: 'Ve donde quieras, cuando quieras. Inicia sesión en la web o en la app de Kalifix en cualquier dispositivo compatible.',
        },
        {
          question: '¿Cómo cancelo?',
          answer: 'Kalifix es flexible. Sin contratos ni compromisos: puedes cancelar en línea en dos clics sin penalizaciones.',
        },
        {
          question: '¿Qué puedo ver en Kalifix?',
          answer: 'Kalifix ofrece un amplio catálogo de películas, documentales, series, anime y originales exclusivos.',
        },
        {
          question: '¿Es bueno Kalifix para los niños?',
          answer: 'La experiencia infantil está incluida en tu suscripción con controles parentales dedicados.',
        },
      ],
      bottomCtaTitle: '¿Listo para la aventura? Ingresa tu email para crear o reiniciar tu suscripción.',
      bottomCtaPlaceholder: 'Email',
      bottomCtaButton: 'Comenzar',
      bottomCtaError: 'Ingresa un correo electrónico válido.',
      footerQuestions: '¿Preguntas? Llama al',
      footerPhone: '+55 11 94111-96973',
      footerCountry: 'Kalifix Brasil',
      footerNote: 'Kalifix Entretenimiento · Películas, series y estrenos de cine en streaming.',
      footerLinks: [
        {label: 'Preguntas frecuentes', action: 'faq'},
        {label: 'Centro de ayuda', action: 'info', infoText: 'Atención 24/7 en +55 11 94111-96973 o soporte@kalifix.tv.'},
        {label: 'Cuenta', action: 'login'},
        {label: 'Tendencias', action: 'trending'},
        {label: 'Planes y precios', action: 'subscribe'},
        {label: 'Empleo', action: 'info', infoText: 'Vacantes en ingeniería, diseño y curaduría.'},
        {label: 'Canjear tarjeta regalo', action: 'subscribe'},
        {label: 'Formas de ver', action: 'faq'},
        {label: 'Términos de uso', action: 'info', infoText: 'Suscripción mensual sin permanencia obligatoria.'},
        {label: 'Privacidad', action: 'info', infoText: 'Tus datos están protegidos con cifrado de extremo a extremo.'},
        {label: 'Preferencias de cookies', action: 'info', infoText: 'Preferencias esenciales activas.'},
        {label: 'Contáctanos', action: 'info', infoText: 'Escríbenos a contacto@kalifix.tv.'},
      ],
    },
    catalog: {
      openCatalogCta: 'Abrir catálogo',
      nav: {
        home: 'Inicio',
        series: 'Series',
        movies: 'Películas',
        trending: 'Tendencias',
        myList: 'Mi lista',
      },
      searchPlaceholder: 'Títulos, géneros o temas...',
      searchOpenAria: 'Buscar en el catálogo',
      clearSearchAria: 'Limpiar búsqueda',
      searchResultsPrefix: 'Resultados para',
      searchEmpty: 'No se encontraron películas ni series para esa búsqueda.',
      featuredEyebrow: 'Destacado Kalifix',
      watchNow: 'Reproducir',
      moreInfo: 'Más información',
      addToList: 'Agregar a Mi lista',
      addedToList: 'En Mi lista',
      playTooltip: 'Reproducir',
      resumeTooltip: 'Reanudar',
      removeFromContinueTooltip: 'Quitar de Seguir viendo',
      listTooltip: 'Lista',
      inListTooltip: 'En lista',
      detailsTooltip: 'Detalles',
      prevFeaturedAria: 'Destacado anterior',
      nextFeaturedAria: 'Siguiente destacado',
      genresLabel: 'Filtrar por género',
      genres: {
        all: 'Todos',
        action: 'Acción',
        drama: 'Drama',
        comedy: 'Comedia',
        scifi: 'Ciencia ficción',
        thriller: 'Suspenso',
        animation: 'Animación',
      },
      shelves: {
        continueWatching: 'Seguir viendo',
        recommended_movies: 'Películas que creemos que te gustarán',
        recommended_series: 'Series que creemos que te gustarán',
        becauseWatchedPrefix: 'Porque viste',
        myList: 'Mi lista',
        trending: 'Top 10 en Kalifix hoy',
        popular_movies: 'Películas populares',
        acclaimed_series: 'Series aclamadas',
        action_scifi: 'Acción y Ciencia ficción',
        thriller_mystery: 'Suspenso y Misterio',
        animation_family: 'Animación y Familia',
        critics_choice: 'Favoritas de la crítica',
        series_comedy: 'Series de comedia',
        series_mystery_thriller: 'Series de misterio y suspenso',
        series_best: 'Mejores series',
        series_drama: 'Series de drama',
        series_kids_family: 'Series infantiles y familiares',
        series_action: 'Series de acción',
        series_documentary: 'Series documentales',
        series_top_imdb: 'Series mejor valoradas en IMDb',
        series_romance: 'Series de romance',
        series_recently_added: 'Series agregadas recientemente',
        series_action_adventure: 'Series de acción y aventura',
        series_fantasy: 'Series de fantasía',
        series_young_adult: 'Series para jóvenes adultos',
        series_historical: 'Series históricas',
        series_sports: 'Series de deportes',
        series_horror: 'Series de terror',
        series_scifi: 'Series de ciencia ficción',
        series_brazilian: 'Series brasileñas',
        series_binge: 'Series para maratonear',
        movies_action: 'Películas de acción',
        movies_best: 'Mejores películas',
        movies_fantasy: 'Películas de fantasía',
        movies_comedy: 'Películas de comedia',
        movies_thriller: 'Películas de suspenso',
        movies_kids_family: 'Películas infantiles y familiares',
        movies_action_adventure: 'Películas de acción y aventura',
        movies_thriller_mystery: 'Películas de suspenso y misterio',
        movies_horror: 'Películas de terror',
        movies_drama: 'Películas de drama',
        movies_historical: 'Películas históricas',
        movies_romance: 'Películas románticas',
        movies_scifi: 'Películas de ciencia ficción',
        movies_recently_added: 'Películas agregadas recientemente',
        movies_young_adult: 'Películas para jóvenes adultos',
        movies_war_military: 'Películas de guerra y temática militar',
        movies_sports: 'Películas de deportes',
        movies_western: 'Películas del oeste',
        movies_anime: 'Películas de anime',
        movies_national: 'Cine brasileño',
        movies_top_imdb: 'Películas mejor valoradas en IMDb',
        special_best_mixed: 'Mejores películas y series',
        special_prime_yearend: 'Descubre la colección de fin de año de Prime Video',
        special_top10_brazil: 'Top 10 en Brasil',
        special_originals_exclusives: 'Originales y exclusivos destacados',
        special_trending_now: 'En tendencia ahora',
        special_yearend_favorites: 'Favoritos de fin de año',
        special_realities_docs: 'Realities y Documentales',
        special_documentaries: 'Documentales',
        special_black_voices: 'Voces negras',
        special_james_bond: 'James Bond 007',
        special_superheroes_villains: 'Superhéroes y villanos',
        special_live_events: 'Eventos en vivo y próximos eventos',
        special_live_now: 'En vivo',
        special_top10_subscriptions: 'Top 10 con suscripciones',
        special_playkids_learning: 'PlayKids Learning: Agregados recientemente',
        buy_series_mystery_thriller: 'Comprar: Series de misterio y suspenso',
        buy_series_documentary: 'Comprar: Series documentales',
        buy_series_comedy: 'Comprar: Series de comedia',
        buy_series_action_adventure: 'Comprar: Series de acción y aventura',
        buy_series_kids_family: 'Comprar: Series infantiles y familiares',
        buy_series_scifi: 'Comprar: Series de ciencia ficción',
        buy_series_war_military: 'Comprar: Series militares y de guerra',
        buy_movies_drama: 'Comprar: Películas de drama',
        buy_movies_thriller_mystery: 'Comprar: Películas de suspenso y misterio',
        buy_movies_action_adventure: 'Comprar: Películas de acción y aventura',
        buy_movies_comedy: 'Comprar: Películas de comedia',
      },
      shelfAttributions: {
        special_prime_yearend: 'Disponibilidad pública vía TMDB / JustWatch Brasil · Sin vínculo oficial con Kalifix',
        special_top10_brazil: 'Ranking oficial público en Brasil (Netflix Tudum)',
        special_originals_exclusives: 'Originales verificados de plataformas externas de streaming',
      },
      emptyShelfNotice: 'No hay títulos disponibles en esta fila por ahora.',
      myListSubtitle: 'Tu selección personal de películas y series guardadas para ver cuando quieras.',
      myListCountSingular: 'título guardado',
      myListCountPlural: 'títulos guardados',
      myListEmptyTitle: 'Tu lista aún está vacía',
      myListEmptyBody: 'Guarda películas y series para ver después haciendo clic en el botón agregar de cualquier título.',
      exploreCatalogButton: 'Explorar catálogo',
      filteredEmpty: 'No hay títulos disponibles para este filtro en este momento.',
      clearFiltersButton: 'Limpiar filtros',
      catalogUnavailable: 'No se pudo cargar el catálogo en este momento.',
      retryLoad: 'Intentar de nuevo',
      scrollLeftAria: 'Desplazar títulos a la izquierda',
      scrollRightAria: 'Desplazar títulos a la derecha',
      profileMenu: {
        watchingAs: 'Viendo como',
        manageProfiles: 'Cambiar o editar perfil',
        viewLanding: 'Ver página inicial',
        signOut: 'Cerrar sesión',
        accountHeading: 'Tu cuenta',
        profilesHeading: 'Perfiles',
        myListLink: 'Mi lista',
        accountSettingsLink: 'Cuenta y configuración',
        addNewProfileLink: 'Agregar nuevo perfil',
        editProfilesLink: 'Editar perfiles',
        changeIconLink: 'Cambiar ícono',
      },
      player: {
        backToCatalog: 'Volver al catálogo',
        nowPlaying: 'Reproduciendo ahora',
        trailerFallbackNotice: 'El tráiler no está disponible en este momento para este título.',
        trailerBadge: 'Tráiler oficial',
        play: 'Reproducir',
        pause: 'Pausar',
        mute: 'Silenciar',
        unmute: 'Activar sonido',
        markCompleted: 'Marcar como visto',
        completedStatus: 'Completado',
        restart: 'Ver desde el principio',
        seekAria: 'Progreso de reproducción',
        subtitlesOnTooltip: 'Activar subtítulos',
        subtitlesOffTooltip: 'Desactivar subtítulos',
        enterPipTooltip: 'Entrar en PIP',
        exitPipTooltip: 'Salir de PIP',
        fullscreenTooltip: 'Pantalla completa',
        exitFullscreenTooltip: 'Salir de pantalla completa',
        settingsTooltip: 'Configuración',
        settingsTitle: 'Configuración',
        subtitlesLabel: 'Subtítulos',
        subtitlesOff: 'Desactivados',
        audioLabel: 'Audio',
        speedLabel: 'Velocidad',
        qualityLabel: 'Calidad del video',
        qualityAuto: 'Automática',
        inSceneLabel: 'En escena',
        episodesLabel: 'Episodios',
        nextEpisodeLabel: 'Siguiente episodio',
        rewind10Aria: 'Retroceder 10 segundos',
        forward10Aria: 'Adelantar 10 segundos',
      },
      categoriesAria: 'Explorar categorías',
      categoriesHeading: 'Categorías',
      myListShortcutAria: 'Ir a Mi lista',
      detailsPage: {
        backToCatalog: 'Volver al catálogo',
        watchMovie: 'Reproducir',
        watchEpisodePrefix: 'Reproducir',
        resumePrefix: 'Reanudar',
        seasonShort: 'T',
        episodeShort: 'Ep.',
        trailerAction: 'Ver tráiler',
        closeTrailerAction: 'Cerrar tráiler',
        includedLabel: 'Incluido en tu suscripción Kalifix',
        likeTooltip: 'Me gusta',
        dislikeTooltip: 'No me gusta',
        shareTooltip: 'Compartir',
        copiedNotice: '¡Copiado!',
        trailerTooltip: 'Tráiler',
        seasonLabel: 'Temporada',
        episodesCountSuffix: 'episodios',
        minutesShort: 'min',
        tabs: {
          episodes: 'Episodios',
          related: 'Relacionados',
          details: 'Detalles',
        },
        moreDetailsHeading: 'Más detalles',
        creatorsCastCardHeading: 'Creadores y reparto',
        classificationCardHeading: 'Clasificación y estreno',
        languagesCardHeading: 'Idiomas y origen',
        castHeading: 'Reparto',
        directorHeading: 'Dirección',
        creatorHeading: 'Creación',
        producersHeading: 'Productores',
        genresHeading: 'Géneros',
        studiosHeading: 'Estudios',
        releaseHeading: 'Estreno',
        durationHeading: 'Duración',
        episodesTotalHeading: 'Episodios',
        ratingHeading: 'Clasificación por edad',
        xrayBadgeLabel: 'En escena disponible',
        captionsBadgeLabel: 'Subtítulos (CC) disponibles en el reproductor',
        statusHeading: 'Estado',
        originHeading: 'País de origen',
        originalLanguageHeading: 'Idioma original',
        spokenLanguagesHeading: 'Idiomas hablados',
        synopsisHeading: 'Sinopsis',
        backToTopAria: 'Volver arriba',
        noEpisodes: 'No hay episodios disponibles para esta temporada en este momento.',
        noRelated: 'No hay títulos relacionados disponibles en este momento.',
      },
    },
  },
};
