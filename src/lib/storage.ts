/**
 * Accès au localStorage sans planter : certains navigateurs (navigation privée stricte,
 * cookies bloqués) lèvent une erreur au lieu de lire ou d'écrire.
 */
export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Stockage indisponible : la démo ne sera simplement pas retrouvée au prochain passage.
  }
}

export function removeStorage(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Rien à faire.
  }
}

/** Vrai si le navigateur garde ce qu'on y écrit (sinon, la connexion sera perdue en actualisant). */
export function storageWorks() {
  try {
    const k = 'finapp-storage-test';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}
