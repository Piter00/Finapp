/**
 * Stockage de la session Supabase qui résiste à Safari.
 *
 * Sur iPhone, Safari perdait la session à l'actualisation alors que l'app d'écran d'accueil
 * la gardait. On écrit donc la session à deux endroits : le localStorage (comme avant) et
 * des cookies propres au site, découpés en morceaux de moins de 4 Ko. À la lecture, le
 * localStorage reste prioritaire ; s'il est vide, on reprend la copie des cookies.
 */

const CHUNK = 3500; // octets encodés par cookie (limite d'environ 4 Ko par cookie, nom compris)
const MAX_CHUNKS = 10;
const MAX_AGE = 60 * 60 * 24 * 400; // 400 jours, le maximum accepté par les navigateurs

function cookieNames(): string[] {
  try {
    return document.cookie
      .split(';')
      .map((c) => c.trim().split('=')[0])
      .filter(Boolean);
  } catch {
    return [];
  }
}

function readCookie(name: string): string | null {
  try {
    const prefix = `${name}=`;
    const found = document.cookie
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(prefix));
    return found ? found.slice(prefix.length) : null;
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string, maxAge: number) {
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${name}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
  } catch {
    // Cookies bloqués : il reste le localStorage.
  }
}

function removeCookies(key: string) {
  for (const name of cookieNames()) if (name === key || name.startsWith(`${key}.`)) writeCookie(name, '', 0);
}

export function readCookieValue(key: string): string | null {
  const count = Number(readCookie(`${key}.n`));
  if (!count || count > MAX_CHUNKS) return null;
  let encoded = '';
  for (let i = 0; i < count; i++) {
    const part = readCookie(`${key}.${i}`);
    if (part === null) return null; // copie incomplète : on l'ignore
    encoded += part;
  }
  try {
    return decodeURIComponent(encoded);
  } catch {
    return null;
  }
}

function writeCookieValue(key: string, value: string) {
  // On découpe la valeur encodée, sans jamais couper une séquence « %XX ».
  const encoded = encodeURIComponent(value);
  const parts: string[] = [];
  let i = 0;
  while (i < encoded.length) {
    let end = Math.min(i + CHUNK, encoded.length);
    const cut = encoded.lastIndexOf('%', end - 1);
    if (cut > end - 3 && cut >= i && end < encoded.length) end = cut;
    parts.push(encoded.slice(i, end));
    i = end;
  }
  removeCookies(key);
  if (!parts.length || parts.length > MAX_CHUNKS) return;
  parts.forEach((part, i) => writeCookie(`${key}.${i}`, part, MAX_AGE));
  writeCookie(`${key}.n`, String(parts.length), MAX_AGE);
}

function local(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Adaptateur passé à Supabase (`auth.storage`). */
export const durableAuthStorage = {
  getItem(key: string): string | null {
    let fromLocal: string | null = null;
    try {
      fromLocal = local()?.getItem(key) ?? null;
    } catch {
      fromLocal = null;
    }
    if (fromLocal) return fromLocal;
    const fromCookie = readCookieValue(key);
    if (fromCookie) {
      // On remet la copie dans le localStorage pour les prochaines lectures.
      try {
        local()?.setItem(key, fromCookie);
      } catch {
        // Rien à faire.
      }
    }
    return fromCookie;
  },
  setItem(key: string, value: string) {
    try {
      local()?.setItem(key, value);
    } catch {
      // Stockage indisponible : la copie des cookies prend le relais.
    }
    writeCookieValue(key, value);
  },
  removeItem(key: string) {
    try {
      local()?.removeItem(key);
    } catch {
      // Rien à faire.
    }
    removeCookies(key);
  },
};

const ERROR_KEYS = ['error', 'error_code', 'error_description'];

/**
 * Paramètres d'erreur laissés dans l'adresse par un lien d'e-mail expiré ou déjà utilisé
 * (`#error=…&error_description=…`). Tant qu'ils y restent, Supabase efface la session à
 * chaque actualisation. Renvoie le message s'il y en a un.
 */
export function readAuthErrorFromUrl(): string | null {
  try {
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
    const query = url.searchParams;
    const description = hash.get('error_description') || query.get('error_description');
    if (!description && !hash.get('error') && !query.get('error')) return null;
    return description || 'Le lien reçu par e-mail ne marche plus.';
  } catch {
    return null;
  }
}

/** Retire ces paramètres de l'adresse, pour que la prochaine actualisation reparte propre. */
export function clearAuthErrorFromUrl() {
  try {
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
    for (const k of ERROR_KEYS) {
      hash.delete(k);
      url.searchParams.delete(k);
    }
    url.hash = hash.toString();
    window.history.replaceState(window.history.state, '', url.toString());
  } catch {
    // Rien à faire.
  }
}
