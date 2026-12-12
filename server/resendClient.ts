import {Resend} from 'resend';
import type {RenderedEmail} from './emailTemplates.ts';

let resendInstance: Resend | null = null;
let cachedKey = '';

function getResendApiKey(): string | null {
  const key = process.env.RESEND_API_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

export function getResendFromEmail(): string | null {
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  return from && from.length > 0 ? from : null;
}

export function isResendConfigured(): boolean {
  return Boolean(getResendApiKey() && getResendFromEmail());
}

function getResendClient(): Resend | null {
  const apiKey = getResendApiKey();
  if (!apiKey) return null;
  if (!resendInstance || cachedKey !== apiKey) {
    resendInstance = new Resend(apiKey);
    cachedKey = apiKey;
  }
  return resendInstance;
}

export interface SendEmailResult {
  sent: boolean;
  reason?: 'RESEND_NOT_CONFIGURED' | 'RESEND_DOMAIN_REQUIRED' | 'RESEND_SEND_FAILED';
  messageId?: string;
}

export async function sendTransactionalEmail(params: {
  to: string;
  email: RenderedEmail;
}): Promise<SendEmailResult> {
  const client = getResendClient();
  const from = getResendFromEmail();

  if (!client || !from) {
    return {sent: false, reason: 'RESEND_NOT_CONFIGURED'};
  }

  try {
    const {data, error} = await client.emails.send({
      from,
      to: [params.to],
      subject: params.email.subject,
      html: params.email.html,
      text: params.email.text,
    });

    if (error) {
      const msg = (error.message || '').toLowerCase();
      console.error('Resend send rejected:', error.name || 'unknown_error', msg);
      if (
        msg.includes('only send testing emails') ||
        msg.includes('verify a domain') ||
        msg.includes('domain is not verified')
      ) {
        return {sent: false, reason: 'RESEND_DOMAIN_REQUIRED'};
      }
      return {sent: false, reason: 'RESEND_SEND_FAILED'};
    }

    return {
      sent: true,
      messageId: data?.id,
    };
  } catch (err) {
    console.error('Resend request failed:', err instanceof Error ? err.message : 'unknown');
    return {sent: false, reason: 'RESEND_SEND_FAILED'};
  }
}
