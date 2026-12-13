// ══════════════════════════════════════════════════════════════════════
// FILE LOCATION:  src/utils/server/companyAdminWelcomeEmail.ts   (NEW — server only)
// The "Your VeroCV login details" email a new company admin gets when the sales
// team creates their account (same look as the manager welcome email).
// ══════════════════════════════════════════════════════════════════════

import { esc, nl2br, sendMail } from '@/utils/server/salesTeam'

export interface CompanyAdminWelcomeInput {
  to: string
  firstName: string
  loginEmail: string
  password: string
  loginUrl: string
  companyName: string
  senderName?: string
  note?: string
  replyTo?: string
  language: 'sv' | 'en'
}

const TEXT = {
  sv: {
    subject: (c: string) => `Välkommen till VeroCV – dina inloggningsuppgifter${c ? ` (${c})` : ''}`,
    hi: (n: string) => `Hej ${n}!`,
    intro: (c: string) =>
      `Nu är ${c ? `<b>${esc(c)}</b>` : 'ert företag'} på plats i VeroCV och du har fått ett konto som företagsadmin. Här är dina inloggningsuppgifter:`,
    email: 'E-post',
    password: 'Lösenord',
    login: 'Logga in på VeroCV',
    next: 'När du har loggat in kan du lägga till företagets logga och uppgifter under <b>Inställningar</b> och skapa konton åt era chefer.',
    note: (s?: string) => `Meddelande från ${s ? esc(s) : 'VeroCV'}`,
    change: 'Byt lösenord efter första inloggningen: <b>Inställningar → Säkerhet</b>.',
    keep: 'Dela inte dina inloggningsuppgifter med någon. Har du frågor? Svara bara på det här mejlet.',
    bye: 'Varmt välkommen!<br/>VeroCV',
    linkHint: 'Fungerar inte knappen? Kopiera länken:',
  },
  en: {
    subject: (c: string) => `Welcome to VeroCV – your login details${c ? ` (${c})` : ''}`,
    hi: (n: string) => `Hi ${n}!`,
    intro: (c: string) =>
      `${c ? `<b>${esc(c)}</b>` : 'Your company'} is now set up in VeroCV, and you have a company admin account. Here are your login details:`,
    email: 'Email',
    password: 'Password',
    login: 'Log in to VeroCV',
    next: "Once you're logged in, add your company logo and details under <b>Settings</b> and create accounts for your managers.",
    note: (s?: string) => `Message from ${s ? esc(s) : 'VeroCV'}`,
    change: 'Please change your password after your first login: <b>Settings → Security</b>.',
    keep: "Don't share your login details with anyone. Questions? Just reply to this email.",
    bye: 'Welcome aboard!<br/>VeroCV',
    linkHint: 'Button not working? Copy this link:',
  },
}

export async function sendCompanyAdminWelcomeEmail(i: CompanyAdminWelcomeInput) {
  const tx = TEXT[i.language]
  const row = (label: string, value: string, mono = false) => `
    <tr>
      <td style="padding:10px 14px;color:#64748b;font-size:13px;width:110px;border-bottom:1px solid #e2e8f0">${label}</td>
      <td style="padding:10px 14px;font-size:14px;font-weight:600;border-bottom:1px solid #e2e8f0;${mono ? "font-family:Consolas,monospace;letter-spacing:.5px" : ''}">${esc(value)}</td>
    </tr>`
  const html = `<!doctype html><html><body style="margin:0;background:#f1f5f9">
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:32px 16px;color:#0f172a;font-size:14px;line-height:1.6">
    <div style="background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">
      <div style="background:#051650;color:#fff;padding:18px 24px;font-size:18px;font-weight:bold">VeroCV</div>
      <div style="padding:24px">
        <p style="margin:0 0 12px;font-size:16px;font-weight:bold">${tx.hi(esc(i.firstName))}</p>
        <p style="margin:0 0 16px">${tx.intro(i.companyName)}</p>
        <table style="border-collapse:collapse;width:100%;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px">
          ${row(tx.email, i.loginEmail)}${row(tx.password, i.password, true)}
        </table>
        <div style="text-align:center;margin:24px 0">
          <a href="${esc(i.loginUrl)}" style="display:inline-block;background:#051650;color:#fff;text-decoration:none;padding:12px 26px;border-radius:10px;font-weight:bold">${tx.login}</a>
        </div>
        <p style="margin:0 0 12px">${tx.next}</p>
        ${i.note ? `<div style="margin:16px 0;padding:12px 14px;background:#eff6ff;border-left:3px solid #051650;border-radius:8px"><p style="margin:0 0 4px;font-size:12px;color:#64748b">${tx.note(i.senderName)}</p><p style="margin:0">${nl2br(i.note)}</p></div>` : ''}
        <p style="margin:0 0 8px;color:#475569;font-size:13px">${tx.change}</p>
        <p style="margin:0 0 16px;color:#475569;font-size:13px">${tx.keep}</p>
        <p style="margin:0">${tx.bye}</p>
        <p style="margin:20px 0 0;color:#94a3b8;font-size:12px">${tx.linkHint}<br/><span style="word-break:break-all">${esc(i.loginUrl)}</span></p>
      </div>
    </div>
  </div></body></html>`
  return sendMail({ to: [i.to], replyTo: i.replyTo, subject: tx.subject(i.companyName), html })
}
