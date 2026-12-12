export type EmailLocale = 'pt' | 'en' | 'es';

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Fallback below
  }
  return 'https://kinoo.tv';
}

function normalizeLocale(lang?: string): EmailLocale {
  if (lang === 'en' || lang === 'es' || lang === 'pt') return lang;
  return 'pt';
}

function wrapKinooEmailShell(params: {
  locale: EmailLocale;
  preheader: string;
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  footerSecurityNote: string;
  appUrl: string;
}): string {
  const langAttr = params.locale === 'pt' ? 'pt-BR' : params.locale;
  const safeAppUrl = escapeHtml(sanitizeUrl(params.appUrl));
  const brandSub =
    params.locale === 'en'
      ? 'Kinoo Entertainment · High-definition & 4K HDR streaming'
      : params.locale === 'es'
        ? 'Kinoo Entretenimiento · Streaming ilimitado en HD y 4K HDR'
        : 'Kinoo Entretenimento · Streaming ilimitado em HD e 4K HDR';

  return `<!DOCTYPE html>
<html lang="${langAttr}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="dark" />
  <meta name="supported-color-schemes" content="dark" />
  <title>${escapeHtml(params.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#000000;color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    ${escapeHtml(params.preheader)}
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#000000;background-image:radial-gradient(ellipse at top,#290407 0%,#080202 45%,#000000 100%);">
    <tr>
      <td align="center" style="padding:36px 16px 44px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#080202;border:1px solid #7c1216;border-radius:24px;overflow:hidden;box-shadow:0 24px 64px rgba(229,9,20,0.22);">
          <tr>
            <td style="height:4px;background:linear-gradient(90deg,#7c1216 0%,#E50914 50%,#ff474e 100%);font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:32px 32px 12px 32px;">
              <a href="${safeAppUrl}" style="text-decoration:none;display:inline-block;">
                <span style="display:inline-block;font-size:26px;font-weight:900;letter-spacing:0.14em;color:#E50914;line-height:1;">KINOO</span>
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:6px 32px 32px 32px;">
              <p style="margin:0 0 10px 0;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#ff4d55;">
                ${escapeHtml(params.eyebrow)}
              </p>
              <h1 style="margin:0 0 18px 0;font-size:26px;line-height:1.22;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">
                ${escapeHtml(params.heading)}
              </h1>
              ${params.bodyHtml}
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:28px;border-top:1px solid rgba(255,255,255,0.1);">
                <tr>
                  <td style="padding-top:18px;font-size:12px;line-height:1.6;color:rgba(255,255,255,0.58);">
                    ${escapeHtml(params.footerSecurityNote)}
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:10px;font-size:11px;line-height:1.5;color:rgba(255,255,255,0.4);">
                    ${escapeHtml(brandSub)}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildConfirmationEmail(input: {
  name: string;
  confirmUrl: string;
  otpCode?: string;
  expiresInMinutes: number;
  locale?: string;
  appUrl: string;
}): RenderedEmail {
  const locale = normalizeLocale(input.locale);
  const safeName = escapeHtml(input.name);
  const safeUrl = escapeHtml(sanitizeUrl(input.confirmUrl));
  const safeOtp = input.otpCode ? escapeHtml(input.otpCode) : '';

  const copy = {
    pt: {
      subject: 'Confirme seu e-mail para ativar sua conta Kinoo',
      preheader: 'Falta só um clique para liberar seu acesso completo à Kinoo.',
      eyebrow: 'Confirmação de cadastro',
      heading: `Bem-vindo à Kinoo, ${input.name}!`,
      intro: `Olá, <strong style="color:#ffffff;">${safeName}</strong>. Recebemos seu cadastro na Kinoo. Para garantir a segurança da sua conta e liberar o acesso completo, confirme seu endereço de e-mail abaixo:`,
      cta: 'Verificar meu e-mail',
      otpIntro: `Se preferir, digite este código de 6 dígitos na tela de verificação (válido por ${input.expiresInMinutes} minutos):`,
      linkFallback: `Ou copie e cole este link seguro no navegador (expira em ${input.expiresInMinutes} minutos):`,
      footer: 'Se você não criou uma conta na Kinoo, ignore este e-mail com segurança. Nenhuma assinatura será ativada sem confirmação.',
    },
    en: {
      subject: 'Confirm your email to activate your Kinoo account',
      preheader: 'One click left to unlock full access to Kinoo.',
      eyebrow: 'Account confirmation',
      heading: `Welcome to Kinoo, ${input.name}!`,
      intro: `Hi <strong style="color:#ffffff;">${safeName}</strong>, thanks for signing up for Kinoo. To protect your account and unlock full access, please verify your email address below:`,
      cta: 'Verify my email',
      otpIntro: `Or enter this 6-digit verification code on the verification screen (valid for ${input.expiresInMinutes} minutes):`,
      linkFallback: `Or copy and paste this secure link into your browser (expires in ${input.expiresInMinutes} minutes):`,
      footer: 'If you did not create a Kinoo account, you can safely ignore this message.',
    },
    es: {
      subject: 'Confirma tu correo para activar tu cuenta Kinoo',
      preheader: 'Solo falta un clic para activar tu acceso completo a Kinoo.',
      eyebrow: 'Confirmación de registro',
      heading: `¡Bienvenido a Kinoo, ${input.name}!`,
      intro: `Hola, <strong style="color:#ffffff;">${safeName}</strong>. Recibimos tu registro en Kinoo. Para proteger tu cuenta y habilitar el acceso completo, confirma tu correo electrónico:`,
      cta: 'Verificar mi correo',
      otpIntro: `Si lo prefieres, ingresa este código de 6 dígitos en la pantalla de verificación (válido por ${input.expiresInMinutes} minutos):`,
      linkFallback: `O copia y pega este enlace seguro en tu navegador (expira en ${input.expiresInMinutes} minutos):`,
      footer: 'Si no creaste una cuenta en Kinoo, puedes ignorar este correo de forma segura.',
    },
  }[locale];

  const otpSection = safeOtp
    ? `<div style="margin:22px 0;padding:18px 20px;border-radius:16px;background-color:#120305;border:1px solid rgba(229,9,20,0.45);text-align:center;">
         <p style="margin:0 0 8px 0;font-size:12px;color:rgba(255,255,255,0.72);">${escapeHtml(copy.otpIntro)}</p>
         <p style="margin:0;font-size:32px;font-weight:800;letter-spacing:0.28em;color:#ffffff;font-family:'SFMono-Regular',Consolas,Monaco,monospace;">${safeOtp}</p>
       </div>`
    : '';

  const bodyHtml = `
    <p style="margin:0 0 22px 0;font-size:15px;line-height:1.65;color:rgba(255,255,255,0.82);">
      ${copy.intro}
    </p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px 0;">
      <tr>
        <td style="border-radius:999px;background:linear-gradient(180deg,#FF1F27 0%,#CC0710 100%);box-shadow:0 6px 24px rgba(229,9,20,0.35);">
          <a href="${safeUrl}" style="display:inline-block;padding:14px 30px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;letter-spacing:0.03em;">
            ${escapeHtml(copy.cta)}
          </a>
        </td>
      </tr>
    </table>
    ${otpSection}
    <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:rgba(255,255,255,0.6);">
      ${escapeHtml(copy.linkFallback)}
    </p>
    <p style="margin:0;font-size:12px;line-height:1.55;word-break:break-all;color:#ff6b71;">
      <a href="${safeUrl}" style="color:#ff6b71;text-decoration:underline;">${safeUrl}</a>
    </p>`;

  const html = wrapKinooEmailShell({
    locale,
    preheader: copy.preheader,
    eyebrow: copy.eyebrow,
    heading: copy.heading,
    bodyHtml,
    footerSecurityNote: copy.footer,
    appUrl: input.appUrl,
  });

  const text = [
    copy.heading,
    '',
    `${copy.cta}: ${sanitizeUrl(input.confirmUrl)}`,
    input.otpCode ? `Código de verificação (6 dígitos): ${input.otpCode} (válido por ${input.expiresInMinutes} min)` : '',
    '',
    copy.footer,
  ]
    .filter(Boolean)
    .join('\n');

  return {subject: copy.subject, html, text};
}

export function buildRecoveryEmail(input: {
  name: string;
  resetUrl: string;
  expiresInMinutes: number;
  locale?: string;
  appUrl: string;
}): RenderedEmail {
  const locale = normalizeLocale(input.locale);
  const safeName = escapeHtml(input.name);
  const safeUrl = escapeHtml(sanitizeUrl(input.resetUrl));

  const copy = {
    pt: {
      subject: 'Redefinição de senha da sua conta Kinoo',
      preheader: 'Use este link único para criar uma nova senha com segurança.',
      eyebrow: 'Recuperação de senha',
      heading: 'Crie uma nova senha na Kinoo',
      intro: `Olá, <strong style="color:#ffffff;">${safeName}</strong>. Recebemos uma solicitação para redefinir a senha da sua conta Kinoo. Este link é exclusivo, de uso único e válido por <strong style="color:#ffffff;">${input.expiresInMinutes} minutos</strong>.`,
      cta: 'Criar nova senha',
      warning: 'Não solicitou esta alteração? Sua senha atual continua protegida. Caso suspeite de acesso indevido, recomendamos ignorar este link e revisar sua senha na conta.',
      linkFallback: 'Ou copie e cole o link seguro no navegador:',
      footer: 'Por segurança, este link será invalidado automaticamente após o primeiro uso ou ao expirar.',
    },
    en: {
      subject: 'Reset your Kinoo account password',
      preheader: 'Use this single-use link to set a new password safely.',
      eyebrow: 'Password recovery',
      heading: 'Create a new Kinoo password',
      intro: `Hi <strong style="color:#ffffff;">${safeName}</strong>, we received a request to reset your Kinoo password. This link is unique, single-use, and valid for <strong style="color:#ffffff;">${input.expiresInMinutes} minutes</strong>.`,
      cta: 'Set new password',
      warning: 'Did not request this? Your current password stays safe—simply ignore this email.',
      linkFallback: 'Or copy and paste this secure link into your browser:',
      footer: 'For security, this link expires automatically after a single use or timeout.',
    },
    es: {
      subject: 'Restablece la contraseña de tu cuenta Kinoo',
      preheader: 'Usa este enlace único para crear una nueva contraseña de forma segura.',
      eyebrow: 'Recuperación de contraseña',
      heading: 'Crea una nueva contraseña en Kinoo',
      intro: `Hola, <strong style="color:#ffffff;">${safeName}</strong>. Recibimos una solicitud para restablecer tu contraseña de Kinoo. Este enlace es exclusivo, de un solo uso y válido por <strong style="color:#ffffff;">${input.expiresInMinutes} minutos</strong>.`,
      cta: 'Crear nueva contraseña',
      warning: '¿No solicitaste este cambio? Tu contraseña actual sigue protegida; puedes ignorar este mensaje.',
      linkFallback: 'O copia y pega este enlace seguro en tu navegador:',
      footer: 'Por seguridad, este enlace se invalida automáticamente tras el primer uso o al expirar.',
    },
  }[locale];

  const bodyHtml = `
    <p style="margin:0 0 22px 0;font-size:15px;line-height:1.65;color:rgba(255,255,255,0.82);">
      ${copy.intro}
    </p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px 0;">
      <tr>
        <td style="border-radius:999px;background:linear-gradient(180deg,#FF1F27 0%,#CC0710 100%);box-shadow:0 6px 24px rgba(229,9,20,0.35);">
          <a href="${safeUrl}" style="display:inline-block;padding:14px 30px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;letter-spacing:0.03em;">
            ${escapeHtml(copy.cta)}
          </a>
        </td>
      </tr>
    </table>
    <div style="margin:0 0 20px 0;padding:14px 16px;border-radius:14px;background-color:#190305;border:1px solid rgba(229,9,20,0.35);">
      <p style="margin:0;font-size:13px;line-height:1.55;color:rgba(255,255,255,0.82);">
        ${escapeHtml(copy.warning)}
      </p>
    </div>
    <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:rgba(255,255,255,0.6);">
      ${escapeHtml(copy.linkFallback)}
    </p>
    <p style="margin:0;font-size:12px;line-height:1.55;word-break:break-all;color:#ff6b71;">
      <a href="${safeUrl}" style="color:#ff6b71;text-decoration:underline;">${safeUrl}</a>
    </p>`;

  const html = wrapKinooEmailShell({
    locale,
    preheader: copy.preheader,
    eyebrow: copy.eyebrow,
    heading: copy.heading,
    bodyHtml,
    footerSecurityNote: copy.footer,
    appUrl: input.appUrl,
  });

  const text = [
    copy.heading,
    '',
    `${copy.cta}: ${sanitizeUrl(input.resetUrl)}`,
    '',
    copy.warning,
    copy.footer,
  ].join('\n');

  return {subject: copy.subject, html, text};
}

export function buildWelcomeEmail(input: {
  name: string;
  locale?: string;
  appUrl: string;
}): RenderedEmail {
  const locale = normalizeLocale(input.locale);
  const safeName = escapeHtml(input.name);
  const safeUrl = escapeHtml(sanitizeUrl(input.appUrl));

  const copy = {
    pt: {
      subject: 'Conta confirmada! Tudo pronto para explorar a Kinoo',
      preheader: 'Seu e-mail foi verificado. Entre e descubra filmes e séries em 4K HDR.',
      eyebrow: 'Boas-vindas à Kinoo',
      heading: `Tudo pronto, ${input.name}!`,
      intro: `Seu e-mail foi verificado com sucesso, <strong style="color:#ffffff;">${safeName}</strong>. A Kinoo reúne cinema em alta definição, séries em destaque no catálogo atualizado e acesso multiplataforma.`,
      stepsTitle: 'Como começar agora:',
      steps: [
        'Explore os destaques em alta e filtre por filmes ou séries.',
        'Veja trailers, sinopses e elenco em qualquer título.',
        'Gerencie sua conta e preferências no menu superior em "Minha conta".',
      ],
      cta: 'Acessar a Kinoo',
      footer: 'Você recebeu este e-mail porque concluiu a verificação da sua conta Kinoo.',
    },
    en: {
      subject: 'Email confirmed! Welcome to Kinoo',
      preheader: 'Your account is active. Start exploring movies and series on Kinoo.',
      eyebrow: 'Welcome to Kinoo',
      heading: `You're all set, ${input.name}!`,
      intro: `Your email has been verified, <strong style="color:#ffffff;">${safeName}</strong>. Kinoo brings curated trending cinema, trailers, and multi-device streaming together in one place.`,
      stepsTitle: 'Getting started:',
      steps: [
        'Browse Trending Now and filter by movies or series.',
        'Open any title card to preview trailers, ratings, and cast details.',
        'Manage your profile and active session anytime in "My account".',
      ],
      cta: 'Explore Kinoo',
      footer: 'You received this email because you verified your Kinoo account.',
    },
    es: {
      subject: '¡Correo confirmado! Todo listo en Kinoo',
      preheader: 'Tu cuenta ya está activa. Explora películas y series en Kinoo.',
      eyebrow: 'Bienvenido a Kinoo',
      heading: `¡Todo listo, ${input.name}!`,
      intro: `Tu correo fue verificado con éxito, <strong style="color:#ffffff;">${safeName}</strong>. Disfruta películas, series y estrenos en alta definición desde cualquier dispositivo.`,
      stepsTitle: 'Cómo empezar:',
      steps: [
        'Explora las tendencias y filtra por películas o series.',
        'Abre cualquier título para ver sinopsis, reparto y tráiler.',
        'Administra tu perfil y sesión segura desde "Mi cuenta".',
      ],
      cta: 'Ir a Kinoo',
      footer: 'Recibiste este mensaje porque completaste la verificación de tu cuenta Kinoo.',
    },
  }[locale];

  const stepsHtml = copy.steps
    .map(
      (step) =>
        `<tr><td style="padding:5px 0;font-size:14px;line-height:1.55;color:rgba(255,255,255,0.82);">&#8226;&nbsp;&nbsp;${escapeHtml(step)}</td></tr>`,
    )
    .join('');

  const bodyHtml = `
    <p style="margin:0 0 18px 0;font-size:15px;line-height:1.65;color:rgba(255,255,255,0.82);">
      ${copy.intro}
    </p>
    <div style="margin:0 0 24px 0;padding:18px 20px;border-radius:16px;background-color:#120305;border:1px solid rgba(124,18,22,0.85);">
      <p style="margin:0 0 8px 0;font-size:13px;font-weight:700;color:#ffffff;">${escapeHtml(copy.stepsTitle)}</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        ${stepsHtml}
      </table>
    </div>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
      <tr>
        <td style="border-radius:999px;background:linear-gradient(180deg,#FF1F27 0%,#CC0710 100%);box-shadow:0 6px 24px rgba(229,9,20,0.35);">
          <a href="${safeUrl}" style="display:inline-block;padding:14px 30px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;letter-spacing:0.03em;">
            ${escapeHtml(copy.cta)}
          </a>
        </td>
      </tr>
    </table>`;

  const html = wrapKinooEmailShell({
    locale,
    preheader: copy.preheader,
    eyebrow: copy.eyebrow,
    heading: copy.heading,
    bodyHtml,
    footerSecurityNote: copy.footer,
    appUrl: input.appUrl,
  });

  const text = [
    copy.heading,
    '',
    copy.stepsTitle,
    ...copy.steps.map((s) => `- ${s}`),
    '',
    `${copy.cta}: ${sanitizeUrl(input.appUrl)}`,
  ].join('\n');

  return {subject: copy.subject, html, text};
}

export function buildOtpEmail(input: {
  name: string;
  code: string;
  expiresInMinutes: number;
  maxAttempts: number;
  locale?: string;
  appUrl: string;
}): RenderedEmail {
  const locale = normalizeLocale(input.locale);
  const safeName = escapeHtml(input.name);
  const safeCode = escapeHtml(input.code);

  const copy = {
    pt: {
      subject: `Seu código de verificação Kinoo: ${input.code}`,
      preheader: `Código de 6 dígitos válido por ${input.expiresInMinutes} minutos.`,
      eyebrow: 'Código de verificação',
      heading: 'Confirme sua identidade na Kinoo',
      intro: `Olá, <strong style="color:#ffffff;">${safeName}</strong>. Use o código numérico de 6 dígitos abaixo para validar seu e-mail:`,
      validity: `Válido por ${input.expiresInMinutes} minutos · Uso único · Máximo de ${input.maxAttempts} tentativas.`,
      footer: 'Nunca compartilhe este código com ninguém. A equipe da Kinoo jamais solicitará seu código por telefone ou mensagem.',
    },
    en: {
      subject: `Your Kinoo verification code: ${input.code}`,
      preheader: `6-digit verification code valid for ${input.expiresInMinutes} minutes.`,
      eyebrow: 'Verification code',
      heading: 'Verify your email on Kinoo',
      intro: `Hi <strong style="color:#ffffff;">${safeName}</strong>, enter the 6-digit code below to confirm your email:`,
      validity: `Valid for ${input.expiresInMinutes} minutes · Single use · Up to ${input.maxAttempts} attempts.`,
      footer: 'Never share this code with anyone. Kinoo support will never ask you for this code.',
    },
    es: {
      subject: `Tu código de verificación Kinoo: ${input.code}`,
      preheader: `Código de 6 dígitos válido por ${input.expiresInMinutes} minutos.`,
      eyebrow: 'Código de verificación',
      heading: 'Verifica tu correo en Kinoo',
      intro: `Hola, <strong style="color:#ffffff;">${safeName}</strong>. Ingresa el siguiente código de 6 dígitos para confirmar tu correo:`,
      validity: `Válido por ${input.expiresInMinutes} minutos · Un solo uso · Máximo ${input.maxAttempts} intentos.`,
      footer: 'Nunca compartas este código con nadie. El equipo de Kinoo nunca te lo solicitará.',
    },
  }[locale];

  const bodyHtml = `
    <p style="margin:0 0 20px 0;font-size:15px;line-height:1.65;color:rgba(255,255,255,0.82);">
      ${copy.intro}
    </p>
    <div style="margin:0 0 20px 0;padding:24px 20px;border-radius:18px;background-color:#120305;border:1px solid #E50914;text-align:center;">
      <p style="margin:0;font-size:38px;font-weight:900;letter-spacing:0.3em;color:#ffffff;font-family:'SFMono-Regular',Consolas,Monaco,monospace;">
        ${safeCode}
      </p>
      <p style="margin:12px 0 0 0;font-size:12px;color:rgba(255,255,255,0.68);">
        ${escapeHtml(copy.validity)}
      </p>
    </div>`;

  const html = wrapKinooEmailShell({
    locale,
    preheader: copy.preheader,
    eyebrow: copy.eyebrow,
    heading: copy.heading,
    bodyHtml,
    footerSecurityNote: copy.footer,
    appUrl: input.appUrl,
  });

  const text = [
    copy.heading,
    '',
    `Código: ${input.code}`,
    copy.validity,
    '',
    copy.footer,
  ].join('\n');

  return {subject: copy.subject, html, text};
}
