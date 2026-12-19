import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const FROM = process.env.EMAIL_FROM || 'DataPilot <noreply@datapilot.app>';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendEmail({ to, subject, html }) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('SMTP credentials are required in production');
    }
    console.log(`[Email Dev Mode] To: ${to}`);
    console.log(`[Email Dev Mode] Subject: ${subject}`);
    console.log(`[Email Dev Mode] Body: ${html}`);
    return { success: true, dev: true };
  }

  await transporter.sendMail({ from: FROM, to, subject, html });
  return { success: true };
}

export async function sendVerificationEmail(email, token) {
  const url = `${FRONTEND_URL}/verify-email?token=${token}`;
  return sendEmail({
    to: email,
    subject: 'Verify your DataPilot account',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Welcome to DataPilot!</h2>
        <p>Please verify your email address to get started.</p>
        <a href="${url}" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">
          Verify Email
        </a>
        <p style="color: #666; font-size: 14px;">This link expires in 24 hours.</p>
        <p style="color: #666; font-size: 14px;">If you didn't create an account, you can ignore this email.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(email, token) {
  const url = `${FRONTEND_URL}/reset-password/${token}`;
  return sendEmail({
    to: email,
    subject: 'Reset your DataPilot password',
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Password Reset</h2>
        <p>Click the button below to reset your password.</p>
        <a href="${url}" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">
          Reset Password
        </a>
        <p style="color: #666; font-size: 14px;">This link expires in 1 hour.</p>
        <p style="color: #666; font-size: 14px;">If you didn't request this, you can ignore this email.</p>
      </div>
    `,
  });
}

export async function sendInvitationEmail(email, orgName, token) {
  const safeOrgName = escapeHtml(orgName);
  const url = `${FRONTEND_URL}/invite/${encodeURIComponent(token)}`;
  return sendEmail({
    to: email,
    subject: `You've been invited to join ${orgName} on DataPilot`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Team Invitation</h2>
        <p>You've been invited to join <strong>${safeOrgName}</strong> on DataPilot.</p>
        <a href="${url}" style="display: inline-block; background: #6366f1; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">
          Accept Invitation
        </a>
        <p style="color: #666; font-size: 14px;">This invitation expires in 7 days.</p>
      </div>
    `,
  });
}
