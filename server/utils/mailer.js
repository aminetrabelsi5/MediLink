/* =====================================================================
   mailer.js — envoi d'e-mails avec nodemailer
   - Si un serveur SMTP est configuré dans .env (SMTP_HOST…), l'e-mail est vraiment envoyé.
   - Sinon (développement), l'e-mail est affiché dans la console du serveur :
     on peut ainsi tester la réinitialisation du mot de passe sans boîte mail.
   ===================================================================== */
import nodemailer from 'nodemailer';
import { config } from '../config.js';

const transporter = config.smtp.host
  ? nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined
    })
  : null;

export const mailIsConfigured = () => !!transporter;

// Envoie un e-mail texte. Ne lève jamais d'erreur vers l'utilisateur : un problème d'envoi est noté dans la console.
export async function sendMail({ to, subject, text, replyTo }) {
  if (!transporter) {
    console.log(`\n[E-mail non envoyé : SMTP non configuré]\nÀ : ${to}\nObjet : ${subject}\n${text}\n`);
    return false;
  }
  try {
    await transporter.sendMail({ from: config.mailFrom, to, subject, text, replyTo });
    return true;
  } catch (err) {
    console.error("[E-mail] Échec de l'envoi à", to, ':', err.message);
    return false;
  }
}
