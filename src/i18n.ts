import posterCoroa from './assets/images/poster_coroa_sombras_1796969973864.jpg';
import posterEclipse from './assets/images/poster_eclipse_nocturno_1796969970009.jpg';
import posterHorizonte from './assets/images/poster_horizonte_vermelho_1796969971308.jpg';
import posterMar from './assets/images/poster_mar_selvagem_1796969971627.jpg';
import posterMente from './assets/images/poster_mente_oculta_1796969971812.jpg';
import posterVerao from './assets/images/poster_verao_dourado_1796969973266.jpg';

export type Language = 'pt' | 'en' | 'es';

export const LANGUAGE_OPTIONS: ReadonlyArray<{code: Language; label: string}> = [
  {code: 'pt', label: 'Português'},
  {code: 'en', label: 'English'},
  {code: 'es', label: 'Español'},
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
  synopsis: string;
  poster: string;
  backdrop?: string;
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
    emailPlaceholder: string;
    passwordPlaceholder: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    rememberMe: string;
    emailError: string;
    passwordError: string;
    submit: string;
    orDivider: string;
    googleButton: string;
    invalidCredentialsError: string;
    emailNotVerifiedError: string;
    emailProviderDisabledError: string;
    popupBlockedError: string;
    genericError: string;
    newPrefix: string;
    newAction: string;
    successTitle: string;
    successBodyPrefix: string;
    signOut: string;
    backHome: string;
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
    trendingItems: ReadonlyArray<TrendingItem>;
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
}

export const TRANSLATIONS: Record<Language, Translations> = {
  pt: {
    homeAria: 'Página inicial Kinoo',
    languageAria: 'Selecionar idioma',
    headlineLines: ['Filmes, séries', 'e muito mais,', 'entretenimento garantido'],
    heroSubtext: 'A partir de R$ 15,90. Cancele quando quiser.',
    subscribeCta: 'ASSINE JÁ',
    signIn: 'Entrar',
    myAccount: 'Minha conta',
    subscribe: {
      closeAria: 'Fechar janela',
      emailStepTitle: 'Quer se aventurar?',
      emailStepSubtitle: 'Informe seu email para criar ou reiniciar sua assinatura.',
      emailStepButton: 'Vamos lá',
      changeEmail: 'Alterar',
      setupStepLabel: 'Passo 1 de 3',
      setupStepTitle: 'Termine de configurar sua conta',
      setupStepBodyBefore: 'Enviaremos um link de inscrição para',
      setupStepBodyAfter: 'Você poderá usar a Kinoo sem senha em qualquer aparelho, quando quiser.',
      setupStepButton: 'Enviar link',
      checkEmailTitle: 'Confira seu email',
      checkEmailBodyBefore: 'Enviamos um link de inscrição para',
      checkEmailBodyAfter: 'Toque no link do email para terminar de configurar sua conta.',
      resendLink: 'Reenviar link',
      linkResent: 'Link reenviado!',
      preferPassword: 'Prefiro criar uma senha',
      continueToPlans: 'Já confirmei meu email · Escolher plano',
      passwordStepTitle: 'Crie uma senha para iniciar sua assinatura',
      passwordStepSubtitle: 'Faltam só mais alguns passos! Nós também não gostamos de formulários.',
      passwordPlaceholder: 'Adicione uma senha (mín. 6 caracteres)',
      passwordError: 'A senha deve ter pelo menos 6 caracteres.',
      passwordStepButton: 'Próximo',
      showPasswordAria: 'Mostrar senha',
      hidePasswordAria: 'Ocultar senha',
      planStepLabel: 'Passo 2 de 3',
      title: 'Escolha seu plano',
      subtitle: 'Cancele quando quiser, sem taxas extras.',
      emailPlaceholder: 'Digite seu melhor e-mail',
      emailError: 'Informe um e-mail válido para continuar.',
      submit: 'Continuar assinatura',
      successTitle: 'Quase lá!',
      successBodyPrefix: 'Enviamos os detalhes do plano',
      successBodyJoiner: 'para',
      backHome: 'OK',
      plans: [
        {id: 'ads', name: 'Padrão com anúncios', price: 'R$ 15,90/mês', detail: '1080p · 2 telas simultâneas'},
        {id: 'standard', name: 'Padrão', price: 'R$ 30,90/mês', detail: '1080p · Sem anúncios · Downloads'},
        {id: 'premium', name: 'Premium', price: 'R$ 45,90/mês', detail: '4K + HDR · 4 telas · Áudio espacial'},
      ],
    },
    login: {
      closeAria: 'Fechar janela de login',
      title: 'Entrar na Kinoo',
      subtitle: 'Acesse sua conta para continuar assistindo.',
      emailPlaceholder: 'E-mail',
      passwordPlaceholder: 'Senha',
      showPasswordAria: 'Mostrar senha',
      hidePasswordAria: 'Ocultar senha',
      rememberMe: 'Lembrar de mim',
      emailError: 'Informe um e-mail válido.',
      passwordError: 'Sua senha deve ter pelo menos 6 caracteres.',
      submit: 'Entrar',
      orDivider: 'ou',
      googleButton: 'Continuar com Google',
      invalidCredentialsError: 'E-mail ou senha inválidos, ou conta sem permissão.',
      emailNotVerifiedError: 'Enviamos um link de confirmação para o seu e-mail. Confirme antes de entrar.',
      emailProviderDisabledError: 'Login por e-mail/senha ainda não está ativado no Firebase Console. Use Continuar com Google ou ative E-mail/Senha.',
      popupBlockedError: 'Permita pop-ups no navegador para entrar com o Google.',
      genericError: 'Não foi possível concluir o login agora. Tente novamente.',
      newPrefix: 'Novo por aqui?',
      newAction: 'Assine já',
      successTitle: 'Bem-vindo de volta!',
      successBodyPrefix: 'Você entrou com a conta',
      signOut: 'Sair da conta',
      backHome: 'Continuar',
    },
    landing: {
      promoTitle: 'A Kinoo que você adora por apenas R$ 15,90.',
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
      watchCta: 'Assistir na Kinoo',
      trailerCta: 'Ver trailer',
      closeTrailerCta: 'Fechar trailer',
      castLabel: 'Elenco',
      trendingItems: [
        {
          id: 'eclipse-noturno',
          rank: 1,
          title: 'Eclipse Noturno',
          genre: 'Suspense · Série',
          year: '2026',
          rating: '16+',
          duration: '1 Temporada',
          synopsis:
            'Em uma metrópole tomada pela chuva constante, um investigador descobre uma rede clandestina ligada a apagões inexplicáveis.',
          poster: posterEclipse,
        },
        {
          id: 'horizonte-vermelho',
          rank: 2,
          title: 'Horizonte Vermelho',
          genre: 'Ficção Científica · Filme',
          year: '2026',
          rating: '14+',
          duration: '2h 18min',
          synopsis:
            'Quando um eclipse solar carmesim altera a gravidade da última estação orbital, uma astronauta precisa atravessar o abismo para salvar a tripulação.',
          poster: posterHorizonte,
        },
        {
          id: 'verao-na-estrada',
          rank: 3,
          title: 'Verão na Estrada',
          genre: 'Romance · Filme',
          year: '2025',
          rating: '12+',
          duration: '1h 54min',
          synopsis:
            'Uma viagem improvisada pela costa ao pôr do sol transforma uma amizade antiga no verão mais inesquecível de suas vidas.',
          poster: posterVerao,
        },
        {
          id: 'mente-oculta',
          rank: 4,
          title: 'Mente Oculta',
          genre: 'Mistério · Série',
          year: '2026',
          rating: '16+',
          duration: '2 Temporadas',
          synopsis:
            'Um estrategista implacável usa leitura comportamental para resolver crimes impossíveis enquanto esconde seu próprio passado.',
          poster: posterMente,
        },
        {
          id: 'mar-selvagem',
          rank: 5,
          title: 'Mar Selvagem',
          genre: 'Animação · Aventura',
          year: '2026',
          rating: 'Livre',
          duration: '1h 42min',
          synopsis:
            'Uma tripulação improvável zarpa em um barco colorido rumo a uma ilha secreta cheia de criaturas falantes e tesouros perdidos.',
          poster: posterMar,
        },
        {
          id: 'coroa-das-sombras',
          rank: 6,
          title: 'Coroa das Sombras',
          genre: 'Fantasia · Série',
          year: '2025',
          rating: '16+',
          duration: '1 Temporada',
          synopsis:
            'Após a queda do último reino, um cavaleiro solitário busca a relíquia capaz de restaurar a luz em terras dominadas pelas cinzas.',
          poster: posterCoroa,
        },
      ],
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
          question: 'O que é a Kinoo?',
          answer:
            'A Kinoo é um serviço de streaming que oferece uma ampla variedade de séries, filmes, documentários e produções originais premiadas em milhares de aparelhos conectados à internet.',
        },
        {
          question: 'Quanto custa a Kinoo?',
          answer:
            'Assista à Kinoo no seu celular, tablet, Smart TV, notebook ou aparelho de streaming por uma taxa mensal única. Os planos variam de R$ 15,90 a R$ 45,90 por mês. Sem contrato nem taxas extras.',
        },
        {
          question: 'Onde posso assistir?',
          answer:
            'Assista onde quiser, quando quiser. Acesse sua conta Kinoo em kinoo.tv pelo computador ou em qualquer aparelho conectado com o aplicativo Kinoo, incluindo Smart TVs, smartphones e videogames.',
        },
        {
          question: 'Como faço para cancelar?',
          answer:
            'A Kinoo é flexível. Não há contratos nem compromissos. Você pode cancelar a sua conta na internet com apenas dois cliques, sem taxa de cancelamento.',
        },
        {
          question: 'O que eu posso assistir na Kinoo?',
          answer:
            'A Kinoo tem um grande catálogo de filmes, documentários, séries, animes e originais exclusivos premiados. Assista o quanto quiser, quando quiser.',
        },
        {
          question: 'A Kinoo é adequada para crianças?',
          answer:
            'A experiência infantil da Kinoo faz parte da sua assinatura para que as crianças se divirtam com segurança em um espaço dedicado e com controle parental por classificação etária.',
        },
      ],
      bottomCtaTitle: 'Quer se aventurar? Informe seu email para criar ou reiniciar sua assinatura.',
      bottomCtaPlaceholder: 'Email',
      bottomCtaButton: 'Vamos lá',
      bottomCtaError: 'Informe um e-mail válido para continuar.',
      footerQuestions: 'Dúvidas? Ligue para',
      footerPhone: '+55 11 94111-96973',
      footerCountry: 'Kinoo Brasil',
      footerNote: 'Kinoo Entretenimento · Streaming sem limites em alta definição e 4K HDR.',
      footerLinks: [
        {label: 'Perguntas frequentes', action: 'faq'},
        {label: 'Central de Ajuda', action: 'info', infoText: 'Atendimento 24h pelo +55 11 94111-96973 ou suporte@kinoo.tv.'},
        {label: 'Conta', action: 'login'},
        {label: 'Em alta', action: 'trending'},
        {label: 'Planos e preços', action: 'subscribe'},
        {label: 'Carreiras', action: 'info', infoText: 'Vagas abertas para engenharia, design e curadoria de cinema.'},
        {label: 'Resgatar cartão pré-pago', action: 'subscribe'},
        {label: 'Formas de assistir', action: 'faq'},
        {label: 'Termos de Uso', action: 'info', infoText: 'Assinatura mensal sem fidelidade, cancelável a qualquer momento.'},
        {label: 'Privacidade', action: 'info', infoText: 'Seus dados são protegidos com criptografia de ponta a ponta.'},
        {label: 'Preferências de cookies', action: 'info', infoText: 'Preferências essenciais ativas para reproduzir com estabilidade.'},
        {label: 'Entre em contato', action: 'info', infoText: 'Fale com nossa equipe em contato@kinoo.tv.'},
      ],
    },
  },
  en: {
    homeAria: 'Kinoo home page',
    languageAria: 'Select language',
    headlineLines: ['Movies, series', 'and much more,', 'guaranteed entertainment'],
    heroSubtext: 'Starting at $6.99. Cancel anytime.',
    subscribeCta: 'JOIN NOW',
    signIn: 'Sign In',
    myAccount: 'My account',
    subscribe: {
      closeAria: 'Close modal',
      emailStepTitle: 'Ready for an adventure?',
      emailStepSubtitle: 'Enter your email to create or restart your membership.',
      emailStepButton: 'Get Started',
      changeEmail: 'Change',
      setupStepLabel: 'Step 1 of 3',
      setupStepTitle: 'Finish setting up your account',
      setupStepBodyBefore: 'We will send a sign-up link to',
      setupStepBodyAfter: 'You can use Kinoo password-free on any device, anytime.',
      setupStepButton: 'Send link',
      checkEmailTitle: 'Check your email',
      checkEmailBodyBefore: 'We sent a sign-up link to',
      checkEmailBodyAfter: 'Tap the link in the email to finish setting up your account.',
      resendLink: 'Resend link',
      linkResent: 'Link resent!',
      preferPassword: 'I prefer to create a password',
      continueToPlans: 'Already confirmed · Choose a plan',
      passwordStepTitle: 'Create a password to start your membership',
      passwordStepSubtitle: 'Just a few more steps and you are done! We hate paperwork, too.',
      passwordPlaceholder: 'Add a password (min. 6 characters)',
      passwordError: 'Password must be at least 6 characters.',
      passwordStepButton: 'Next',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      planStepLabel: 'Step 2 of 3',
      title: 'Choose your plan',
      subtitle: 'Cancel anytime, no extra fees.',
      emailPlaceholder: 'Enter your best email',
      emailError: 'Please enter a valid email address.',
      submit: 'Continue membership',
      successTitle: 'Almost there!',
      successBodyPrefix: 'We sent the details for the',
      successBodyJoiner: 'plan to',
      backHome: 'OK',
      plans: [
        {id: 'ads', name: 'Standard with ads', price: '$6.99/mo', detail: '1080p · 2 simultaneous streams'},
        {id: 'standard', name: 'Standard', price: '$15.49/mo', detail: '1080p · Ad-free · Downloads'},
        {id: 'premium', name: 'Premium', price: '$22.99/mo', detail: '4K + HDR · 4 streams · Spatial audio'},
      ],
    },
    login: {
      closeAria: 'Close sign in modal',
      title: 'Sign in to Kinoo',
      subtitle: 'Access your account to continue watching.',
      emailPlaceholder: 'Email',
      passwordPlaceholder: 'Password',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      rememberMe: 'Remember me',
      emailError: 'Please enter a valid email address.',
      passwordError: 'Password must be at least 6 characters.',
      submit: 'Sign In',
      orDivider: 'or',
      googleButton: 'Continue with Google',
      invalidCredentialsError: 'Invalid email or password, or account not authorized.',
      emailNotVerifiedError: 'We sent a verification link to your email. Please verify before signing in.',
      emailProviderDisabledError: 'Email/Password sign-in is not enabled in Firebase Console yet. Use Continue with Google or enable Email/Password.',
      popupBlockedError: 'Please allow pop-ups in your browser to sign in with Google.',
      genericError: 'Unable to complete sign in right now. Please try again.',
      newPrefix: 'New to Kinoo?',
      newAction: 'Join now',
      successTitle: 'Welcome back!',
      successBodyPrefix: 'Signed in as',
      signOut: 'Sign out',
      backHome: 'Continue',
    },
    landing: {
      promoTitle: 'The Kinoo you love for just $6.99.',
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
      watchCta: 'Watch on Kinoo',
      trailerCta: 'Watch trailer',
      closeTrailerCta: 'Close trailer',
      castLabel: 'Cast',
      trendingItems: [
        {
          id: 'eclipse-noturno',
          rank: 1,
          title: 'Night Eclipse',
          genre: 'Thriller · Series',
          year: '2026',
          rating: '16+',
          duration: '1 Season',
          synopsis:
            'In a rain-drenched metropolis, a lone detective uncovers an underground network tied to unexplained citywide blackouts.',
          poster: posterEclipse,
        },
        {
          id: 'horizonte-vermelho',
          rank: 2,
          title: 'Crimson Horizon',
          genre: 'Sci-Fi · Movie',
          year: '2026',
          rating: '14+',
          duration: '2h 18m',
          synopsis:
            'When a colossal crimson eclipse destabilizes an orbital outpost, an astronaut must cross the void to save her crew.',
          poster: posterHorizonte,
        },
        {
          id: 'verao-na-estrada',
          rank: 3,
          title: 'Golden Coast',
          genre: 'Romance · Movie',
          year: '2025',
          rating: '12+',
          duration: '1h 54m',
          synopsis:
            'An impromptu sunset road trip along coastal cliffs turns a lifelong friendship into an unforgettable summer.',
          poster: posterVerao,
        },
        {
          id: 'mente-oculta',
          rank: 4,
          title: 'Hidden Mind',
          genre: 'Mystery · Series',
          year: '2026',
          rating: '16+',
          duration: '2 Seasons',
          synopsis:
            'A sharp strategist uses behavioral analysis to crack impossible cases while concealing his own past.',
          poster: posterMente,
        },
        {
          id: 'mar-selvagem',
          rank: 5,
          title: 'Wild Cove',
          genre: 'Animation · Adventure',
          year: '2026',
          rating: 'G',
          duration: '1h 42m',
          synopsis:
            'An unlikely crew sets sail on a vibrant adventure toward a hidden island brimming with talking wildlife and lost treasure.',
          poster: posterMar,
        },
        {
          id: 'coroa-das-sombras',
          rank: 6,
          title: 'Crown of Shadows',
          genre: 'Fantasy · Series',
          year: '2025',
          rating: '16+',
          duration: '1 Season',
          synopsis:
            'After the fall of the last kingdom, a solitary knight seeks a forgotten relic to restore light to the ash-swept realm.',
          poster: posterCoroa,
        },
      ],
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
          question: 'What is Kinoo?',
          answer: 'Kinoo is a streaming service offering award-winning series, movies, documentaries, and originals on thousands of internet-connected devices.',
        },
        {
          question: 'How much does Kinoo cost?',
          answer: 'Watch Kinoo on your smartphone, tablet, Smart TV, laptop, or streaming device for one fixed monthly fee with no contracts.',
        },
        {
          question: 'Where can I watch?',
          answer: 'Watch anywhere, anytime. Sign in with your Kinoo account to watch instantly on the web or on any connected device.',
        },
        {
          question: 'How do I cancel?',
          answer: 'Kinoo is flexible. There are no pesky contracts and no commitments. Cancel online in two clicks with zero cancellation fees.',
        },
        {
          question: 'What can I watch on Kinoo?',
          answer: 'Kinoo features an expansive library of feature films, documentaries, series, anime, and exclusive originals.',
        },
        {
          question: 'Is Kinoo good for kids?',
          answer: 'The Kinoo Kids experience is included in your membership with dedicated parental controls and age-appropriate curation.',
        },
      ],
      bottomCtaTitle: 'Ready for an adventure? Enter your email to create or restart your membership.',
      bottomCtaPlaceholder: 'Email',
      bottomCtaButton: 'Get Started',
      bottomCtaError: 'Please enter a valid email address.',
      footerQuestions: 'Questions? Call',
      footerPhone: '+55 11 94111-96973',
      footerCountry: 'Kinoo Brazil',
      footerNote: 'Kinoo Entertainment · Unlimited streaming in HD and 4K HDR.',
      footerLinks: [
        {label: 'FAQ', action: 'faq'},
        {label: 'Help Center', action: 'info', infoText: '24/7 support at +55 11 94111-96973 or support@kinoo.tv.'},
        {label: 'Account', action: 'login'},
        {label: 'Trending', action: 'trending'},
        {label: 'Plans & Pricing', action: 'subscribe'},
        {label: 'Careers', action: 'info', infoText: 'Open roles in engineering, design, and film curation.'},
        {label: 'Redeem Gift Cards', action: 'subscribe'},
        {label: 'Ways to Watch', action: 'faq'},
        {label: 'Terms of Use', action: 'info', infoText: 'Monthly subscription with no lock-in, cancel anytime.'},
        {label: 'Privacy', action: 'info', infoText: 'Your data is protected with end-to-end encryption.'},
        {label: 'Cookie Preferences', action: 'info', infoText: 'Essential playback preferences are active.'},
        {label: 'Contact Us', action: 'info', infoText: 'Reach our team at contact@kinoo.tv.'},
      ],
    },
  },
  es: {
    homeAria: 'Página de inicio de Kinoo',
    languageAria: 'Seleccionar idioma',
    headlineLines: ['Películas, series', 'y mucho más,', 'entretenimiento garantizado'],
    heroSubtext: 'Desde US$ 5,99. Cancela cuando quieras.',
    subscribeCta: 'SUSCRÍBETE YA',
    signIn: 'Iniciar sesión',
    myAccount: 'Mi cuenta',
    subscribe: {
      closeAria: 'Cerrar ventana',
      emailStepTitle: '¿Listo para la aventura?',
      emailStepSubtitle: 'Ingresa tu email para crear o reiniciar tu suscripción.',
      emailStepButton: 'Comenzar',
      changeEmail: 'Cambiar',
      setupStepLabel: 'Paso 1 de 3',
      setupStepTitle: 'Termina de configurar tu cuenta',
      setupStepBodyBefore: 'Enviaremos un enlace de suscripción a',
      setupStepBodyAfter: 'Podrás usar Kinoo sin contraseña en cualquier dispositivo, cuando quieras.',
      setupStepButton: 'Enviar enlace',
      checkEmailTitle: 'Revisa tu correo',
      checkEmailBodyBefore: 'Enviamos un enlace de suscripción a',
      checkEmailBodyAfter: 'Toca el enlace del correo para terminar de configurar tu cuenta.',
      resendLink: 'Reenviar enlace',
      linkResent: '¡Enlace reenviado!',
      preferPassword: 'Prefiero crear una contraseña',
      continueToPlans: 'Ya confirmé mi correo · Elegir plan',
      passwordStepTitle: 'Crea una contraseña para iniciar tu suscripción',
      passwordStepSubtitle: '¡Faltan pocos pasos! A nosotros tampoco nos gustan los formularios.',
      passwordPlaceholder: 'Agrega una contraseña (mín. 6 caracteres)',
      passwordError: 'La contraseña debe tener al menos 6 caracteres.',
      passwordStepButton: 'Siguiente',
      showPasswordAria: 'Mostrar contraseña',
      hidePasswordAria: 'Ocultar contraseña',
      planStepLabel: 'Paso 2 de 3',
      title: 'Elige tu plan',
      subtitle: 'Cancela cuando quieras, sin cargos adicionales.',
      emailPlaceholder: 'Ingresa tu correo electrónico',
      emailError: 'Ingresa un correo válido para continuar.',
      submit: 'Continuar suscripción',
      successTitle: '¡Casi listo!',
      successBodyPrefix: 'Enviamos los detalles del plan',
      successBodyJoiner: 'a',
      backHome: 'OK',
      plans: [
        {id: 'ads', name: 'Estándar con anuncios', price: 'US$ 5,99/mes', detail: '1080p · 2 pantallas a la vez'},
        {id: 'standard', name: 'Estándar', price: 'US$ 12,99/mes', detail: '1080p · Sin anuncios · Descargas'},
        {id: 'premium', name: 'Premium', price: 'US$ 17,99/mes', detail: '4K + HDR · 4 pantallas · Audio espacial'},
      ],
    },
    login: {
      closeAria: 'Cerrar inicio de sesión',
      title: 'Inicia sesión en Kinoo',
      subtitle: 'Accede a tu cuenta para seguir viendo.',
      emailPlaceholder: 'Correo electrónico',
      passwordPlaceholder: 'Contraseña',
      showPasswordAria: 'Mostrar contraseña',
      hidePasswordAria: 'Ocultar contraseña',
      rememberMe: 'Recuérdame',
      emailError: 'Ingresa un correo electrónico válido.',
      passwordError: 'La contraseña debe tener al menos 6 caracteres.',
      submit: 'Iniciar sesión',
      orDivider: 'o',
      googleButton: 'Continuar con Google',
      invalidCredentialsError: 'Correo o contraseña incorrectos, o cuenta no autorizada.',
      emailNotVerifiedError: 'Enviamos un enlace de verificación a tu correo. Verifícalo antes de entrar.',
      emailProviderDisabledError: 'El inicio con correo/contraseña aún no está habilitado en Firebase Console. Usa Continuar con Google o activa Correo/Contraseña.',
      popupBlockedError: 'Permite las ventanas emergentes en el navegador para iniciar sesión con Google.',
      genericError: 'No se pudo completar el inicio de sesión. Inténtalo de nuevo.',
      newPrefix: '¿Primera vez en Kinoo?',
      newAction: 'Suscríbete ya',
      successTitle: '¡Bienvenido de nuevo!',
      successBodyPrefix: 'Has iniciado sesión con',
      signOut: 'Cerrar sesión',
      backHome: 'Continuar',
    },
    landing: {
      promoTitle: 'La Kinoo que te encanta por solo US$ 5,99.',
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
      watchCta: 'Ver en Kinoo',
      trailerCta: 'Ver tráiler',
      closeTrailerCta: 'Cerrar tráiler',
      castLabel: 'Reparto',
      trendingItems: [
        {
          id: 'eclipse-noturno',
          rank: 1,
          title: 'Eclipse Nocturno',
          genre: 'Suspenso · Serie',
          year: '2026',
          rating: '16+',
          duration: '1 Temporada',
          synopsis:
            'En una metrópolis bajo lluvia constante, un detective descubre una red clandestina vinculada a apagones inexplicables.',
          poster: posterEclipse,
        },
        {
          id: 'horizonte-vermelho',
          rank: 2,
          title: 'Horizonte Carmesí',
          genre: 'Ciencia ficción · Película',
          year: '2026',
          rating: '14+',
          duration: '2h 18min',
          synopsis:
            'Cuando un eclipse carmesí altera la gravedad de una estación orbital, una astronauta cruza el abismo para salvar a su equipo.',
          poster: posterHorizonte,
        },
        {
          id: 'verao-na-estrada',
          rank: 3,
          title: 'Verano en la Costa',
          genre: 'Romance · Película',
          year: '2025',
          rating: '12+',
          duration: '1h 54min',
          synopsis:
            'Un viaje improvisado junto a los acantilados convierte una vieja amistad en el verano más inolvidable.',
          poster: posterVerao,
        },
        {
          id: 'mente-oculta',
          rank: 4,
          title: 'Mente Oculta',
          genre: 'Misterio · Serie',
          year: '2026',
          rating: '16+',
          duration: '2 Temporadas',
          synopsis:
            'Un brillante estratega descifra crímenes imposibles mediante lectura conductual mientras oculta su propio pasado.',
          poster: posterMente,
        },
        {
          id: 'mar-selvagem',
          rank: 5,
          title: 'Mar Salvaje',
          genre: 'Animación · Aventura',
          year: '2026',
          rating: 'ATP',
          duration: '1h 42min',
          synopsis:
            'Una tripulación inesperada zarpa hacia una isla secreta llena de naturaleza vibrante y tesoros olvidados.',
          poster: posterMar,
        },
        {
          id: 'coroa-das-sombras',
          rank: 6,
          title: 'Corona de Sombras',
          genre: 'Fantasía · Serie',
          year: '2025',
          rating: '16+',
          duration: '1 Temporada',
          synopsis:
            'Tras la caída del último reino, un caballero solitario busca la reliquia capaz de devolver la luz al mundo.',
          poster: posterCoroa,
        },
      ],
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
          question: '¿Qué es Kinoo?',
          answer: 'Kinoo es un servicio de streaming con una gran variedad de series, películas, documentales y originales premiados en miles de dispositivos.',
        },
        {
          question: '¿Cuánto cuesta Kinoo?',
          answer: 'Disfruta Kinoo en tu teléfono, tablet, Smart TV o computadora por una tarifa mensual única, sin contratos ni cargos ocultos.',
        },
        {
          question: '¿Dónde puedo ver Kinoo?',
          answer: 'Ve donde quieras, cuando quieras. Inicia sesión en la web o en la app de Kinoo en cualquier dispositivo compatible.',
        },
        {
          question: '¿Cómo cancelo?',
          answer: 'Kinoo es flexible. Sin contratos ni compromisos: puedes cancelar en línea en dos clics sin penalizaciones.',
        },
        {
          question: '¿Qué puedo ver en Kinoo?',
          answer: 'Kinoo ofrece un amplio catálogo de películas, documentales, series, anime y originales exclusivos.',
        },
        {
          question: '¿Es bueno Kinoo para los niños?',
          answer: 'La experiencia infantil está incluida en tu suscripción con controles parentales dedicados.',
        },
      ],
      bottomCtaTitle: '¿Listo para la aventura? Ingresa tu email para crear o reiniciar tu suscripción.',
      bottomCtaPlaceholder: 'Email',
      bottomCtaButton: 'Comenzar',
      bottomCtaError: 'Ingresa un correo electrónico válido.',
      footerQuestions: '¿Preguntas? Llama al',
      footerPhone: '+55 11 94111-96973',
      footerCountry: 'Kinoo Brasil',
      footerNote: 'Kinoo Entretenimiento · Streaming ilimitado en HD y 4K HDR.',
      footerLinks: [
        {label: 'Preguntas frecuentes', action: 'faq'},
        {label: 'Centro de ayuda', action: 'info', infoText: 'Atención 24/7 en +55 11 94111-96973 o soporte@kinoo.tv.'},
        {label: 'Cuenta', action: 'login'},
        {label: 'Tendencias', action: 'trending'},
        {label: 'Planes y precios', action: 'subscribe'},
        {label: 'Empleo', action: 'info', infoText: 'Vacantes en ingeniería, diseño y curaduría.'},
        {label: 'Canjear tarjeta regalo', action: 'subscribe'},
        {label: 'Formas de ver', action: 'faq'},
        {label: 'Términos de uso', action: 'info', infoText: 'Suscripción mensual sin permanencia obligatoria.'},
        {label: 'Privacidad', action: 'info', infoText: 'Tus datos están protegidos con cifrado de extremo a extremo.'},
        {label: 'Preferencias de cookies', action: 'info', infoText: 'Preferencias esenciales activas.'},
        {label: 'Contáctanos', action: 'info', infoText: 'Escríbenos a contacto@kinoo.tv.'},
      ],
    },
  },
};
