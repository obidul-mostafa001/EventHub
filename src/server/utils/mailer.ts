import nodemailer from 'nodemailer';

export interface EmailSendResult {
  configured: boolean;
  sent: boolean;
  error?: string;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim();

  if (!host || !user || !pass || !from) {
    return null;
  }
  return { host, port, user, pass, from };
}

export async function sendEmailIfConfigured(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<EmailSendResult> {
  const smtp = getSmtpConfig();
  if (!smtp) {
    return { configured: false, sent: false };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    });

    await transporter.sendMail({
      from: smtp.from,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });

    return { configured: true, sent: true };
  } catch (err) {
    console.error('SMTP email delivery failed:', err);
    return {
      configured: true,
      sent: false,
      error: err instanceof Error ? err.message : 'SMTP delivery failed',
    };
  }
}
