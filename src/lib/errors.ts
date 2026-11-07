/** Traduit les erreurs courantes de Supabase en messages clairs, en français. */
export function frenchError(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error);
  const m = raw.toLowerCase();
  if (m.includes('invalid login credentials')) return 'E-mail ou mot de passe incorrect.';
  if (m.includes('email not confirmed')) return "Ton e-mail n'est pas encore confirmé : ouvre le lien reçu par e-mail.";
  if (m.includes('user already registered') || m.includes('already been registered'))
    return 'Un compte existe déjà avec cet e-mail. Connecte-toi, ou utilise « Mot de passe oublié ».';
  if (m.includes('password should be at least') || m.includes('weak password'))
    return 'Choisis un mot de passe plus long (8 caractères au moins).';
  if (m.includes('rate limit') || m.includes('too many requests') || m.includes('for security purposes'))
    return 'Trop de tentatives. Attends une minute avant de réessayer.';
  if (m.includes('unable to validate email') || m.includes('invalid email'))
    return "Cette adresse e-mail n'est pas valide.";
  if (m.includes('same password') || m.includes('different from the old'))
    return "Choisis un mot de passe différent de l'ancien.";
  if (m.includes('failed to fetch') || m.includes('network'))
    return 'Pas de connexion. Vérifie ton réseau et réessaie.';
  if (m.includes('jwt') || m.includes('connexion requise')) return 'Ta session a expiré. Reconnecte-toi.';
  if (m.includes('duplicate key')) return 'Cet élément existe déjà.';
  if (m.includes('row-level security') || m.includes('permission denied'))
    return "Tu n'as pas accès à cet élément. Recharge la page.";
  if (m.includes('check constraint')) return "Une valeur n'est pas acceptée. Vérifie ta saisie.";
  return raw || 'Une erreur est survenue. Réessaie.';
}
