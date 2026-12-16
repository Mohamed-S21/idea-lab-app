// The text of the emails, in English or French (the member's language).
// Plain text only: simple, readable everywhere, and nothing to escape.
import { env } from "../config/env.js";
import { unsubscribeSignature } from "../utils/tokens.js";

export function resetPasswordEmail(user, token) {
  const link = `${env.clientUrl}/reset-password?token=${encodeURIComponent(token)}`;
  if (user.language === "FR") {
    return {
      subject: "DAUST IDEA LAB - Nouveau mot de passe",
      text: `Bonjour ${user.firstName},\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 30 minutes, une seule fois) :\n${link}\n\nSi vous n'avez rien demandé, ignorez cet email : votre mot de passe ne change pas.\n\nDAUST IDEA LAB`,
    };
  }
  return {
    subject: "DAUST IDEA LAB - Reset your password",
    text: `Hello ${user.firstName},\n\nTo choose a new password, open this link (valid for 30 minutes, once):\n${link}\n\nIf you did not ask for this, ignore this email: your password does not change.\n\nDAUST IDEA LAB`,
  };
}

export function unsubscribeLink(userId) {
  return `${env.clientUrl}/unsubscribe?u=${userId}&s=${unsubscribeSignature(userId)}`;
}

// A group email from the admin, with a greeting and an unsubscribe link.
export function groupEmail(user, subject, message) {
  const link = unsubscribeLink(user.id);
  const text =
    user.language === "FR"
      ? `Bonjour ${user.firstName},\n\n${message}\n\n--\nDAUST IDEA LAB\nNe plus recevoir ces emails : ${link}`
      : `Hello ${user.firstName},\n\n${message}\n\n--\nDAUST IDEA LAB\nStop receiving these emails: ${link}`;
  return {
    to: user.email,
    subject,
    text,
    // Lets mail apps show their own "Unsubscribe" button.
    headers: { "List-Unsubscribe": `<${link}>` },
  };
}
