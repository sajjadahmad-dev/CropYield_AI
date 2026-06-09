type AuthUser = {
  id: string;
  email: string;
  name: string;
  created_at: string;
};

export type AuthSession = {
  access_token: string;
  user: AuthUser;
};

const SESSION_KEY = "cropYieldAI.session";
const AUTH_COOKIE_NAME = "cropAuthToken";
const isBrowser = typeof window !== "undefined" && typeof window.localStorage !== "undefined";

function base64Encode(value: string) {
  if (isBrowser) return window.btoa(value);
  return Buffer.from(value, "utf-8").toString("base64");
}

function base64Decode(value: string) {
  if (isBrowser) return window.atob(value);
  return Buffer.from(value, "base64").toString("utf-8");
}

function parseCookies(cookieString: string) {
  return cookieString.split(";").reduce<Record<string, string>>((acc, cookie) => {
    const [rawName, rawValue] = cookie.split("=");
    if (!rawName) return acc;
    acc[rawName.trim()] = decodeURIComponent((rawValue ?? "").trim());
    return acc;
  }, {});
}

export function getCookieValue(name: string, cookieString?: string) {
  const cookies = parseCookies(cookieString ?? (isBrowser ? document.cookie : ""));
  return cookies[name] ?? null;
}

function setCookie(name: string, value: string) {
  if (!isBrowser) return;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
}

function clearCookie(name: string) {
  if (!isBrowser) return;
  document.cookie = `${name}=; path=/; max-age=0; samesite=lax`;
}

export function createClientSessionToken(token: string, user: AuthUser) {
  return base64Encode(JSON.stringify({ token, user }));
}

export function parseClientSessionToken(rawToken: string | null) {
  if (!rawToken) return null;
  try {
    const value = base64Decode(rawToken);
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || typeof parsed.token !== "string") return null;
    return parsed as { token: string; user?: AuthUser };
  } catch {
    return null;
  }
}

export function getBrowserSession(): AuthSession | null {
  if (!isBrowser) return null;
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) {
    const rawToken = getCookieValue(AUTH_COOKIE_NAME);
    if (!rawToken) return null;
    const parsed = parseClientSessionToken(rawToken);
    if (!parsed?.user) return null;
    return { access_token: rawToken, user: parsed.user };
  }

  try {
    const stored = JSON.parse(raw);
    if (!stored || typeof stored !== "object" || typeof stored.access_token !== "string" || typeof stored.user !== "object") {
      window.localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return stored as AuthSession;
  } catch {
    window.localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function getBrowserToken() {
  const session = getBrowserSession();
  return session?.access_token ?? null;
}

export function setBrowserSession(session: AuthSession) {
  if (!isBrowser) return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  setCookie(AUTH_COOKIE_NAME, session.access_token);
}

export function clearBrowserSession() {
  if (!isBrowser) return;
  window.localStorage.removeItem(SESSION_KEY);
  clearCookie(AUTH_COOKIE_NAME);
}

export function dispatchAuthStateChange() {
  if (!isBrowser) return;
  const event = new CustomEvent("supabase-auth-change", {
    detail: { session: getBrowserSession() },
  });
  window.dispatchEvent(event);
}

export function onAuthStateChange(callback: (event: string, session: AuthSession | null) => void) {
  if (!isBrowser) {
    return { data: { subscription: { unsubscribe: () => {} } } };
  }

  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<{ session: AuthSession | null }>;
    callback("SIGNED_IN", customEvent.detail.session);
  };
  window.addEventListener("supabase-auth-change", listener);
  return {
    data: {
      subscription: {
        unsubscribe: () => window.removeEventListener("supabase-auth-change", listener),
      },
    },
  };
}
