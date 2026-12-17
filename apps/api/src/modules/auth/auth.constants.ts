export const STUDENT_SESSION_COOKIE = "sid_student";
export const ADMIN_SESSION_COOKIE = "sid_admin";
export const GOOGLE_OAUTH_STATE_COOKIE = "google_oauth_state";
export const GOOGLE_PENDING_SIGNUP_TTL_SECONDS = 15 * 60;

export interface SessionTokenPayload {
  sub: string;
  role: "student" | "admin";
  sessionVersion: number;
}

/**
 * Jeton court (15 min) remis après un échange OAuth Google réussi sans compte élève
 * existant — il ne crée AUCUNE ligne en base ; le front doit soumettre un profil complet
 * (username/filière/téléphone) à /auth/student/google/complete-signup pour créer le compte.
 */
export interface GooglePendingSignupPayload {
  purpose: "google_pending_signup";
  googleSub: string;
  email: string;
  fullName: string;
}

export const PASSWORD_RESET_TTL_SECONDS = 30 * 60;

/**
 * `sessionVersionAtIssue` lie le jeton à la version de session de l'élève au moment de l'envoi :
 * si le mot de passe est déjà changé (ou le jeton déjà utilisé, puisque la réinitialisation
 * incrémente `sessionVersion`), un jeton réutilisé est rejeté sans table de jetons dédiée.
 */
export interface PasswordResetPayload {
  purpose: "password_reset";
  studentId: string;
  sessionVersionAtIssue: number;
}

/** Fenêtre pendant laquelle le code à 6 chiffres envoyé par e-mail reste valide. */
export const EMAIL_VERIFICATION_CODE_TTL_SECONDS = 10 * 60;
/** Durée de vie du jeton "pending" — plus longue que le code pour permettre un renvoi. */
export const EMAIL_VERIFICATION_PENDING_TTL_SECONDS = 30 * 60;
export const EMAIL_VERIFICATION_MAX_ATTEMPTS = 5;

/**
 * Jeton court remis après signup/login tant que l'e-mail n'est pas vérifié — ne donne AUCUN
 * accès (pas de cookie de session) ; sert uniquement à prouver, lors de l'appel à verify-code,
 * à quel compte le code à 6 chiffres saisi par l'élève doit être comparé.
 */
export interface EmailVerificationPendingPayload {
  purpose: "email_verification_pending";
  studentId: string;
}
