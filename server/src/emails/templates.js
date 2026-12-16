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
    headers: { "List-Unsubscribe": `<${link}>` },
  };
}
