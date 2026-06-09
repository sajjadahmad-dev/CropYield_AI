type LocalUser = {
  id: string;
  email: string;
  password: string;
  name: string;
  created_at: string;
};

type LocalPrediction = {
  id: string;
  userId: string;
  created_at: string;
  crop: string;
  area: number;
  temperature: number;
  rainfall: number;
  humidity: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  yield_ton_per_hectare: number;
  kg_per_acre: number;
  mann_per_acre: number;
  estimated_production_tons: number;
  estimated_production_mann: number;
  yield_category: string;
};

type LocalDb = {
  users: LocalUser[];
  predictions: LocalPrediction[];
};

type AuthUser = Omit<LocalUser, 'password'>;

type AuthSession = {
  access_token: string;
  user: AuthUser;
};

const STORAGE_KEY = "cropYieldAI.localDb";
const SESSION_KEY = "cropYieldAI.session";
const AUTH_COOKIE_NAME = "cropAuthToken";
const DEFAULT_DB: LocalDb = {
  users: [],
  predictions: [],
};

const isBrowser = typeof window !== "undefined" && typeof window.localStorage !== "undefined";

function randomId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function base64Encode(value: string) {
  if (isBrowser) return btoa(value);
  return Buffer.from(value, "utf-8").toString("base64");
}

function base64Decode(value: string) {
  if (isBrowser) return atob(value);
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

function getLocalDb(): LocalDb {
  if (!isBrowser) return DEFAULT_DB;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DB));
    return DEFAULT_DB;
  }
  try {
    const db = JSON.parse(raw) as LocalDb;
    if (!db || typeof db !== "object" || !Array.isArray(db.users) || !Array.isArray(db.predictions)) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DB));
      return DEFAULT_DB;
    }
    return db;
  } catch {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DB));
    return DEFAULT_DB;
  }
}

function saveLocalDb(db: LocalDb) {
  if (!isBrowser) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function getBrowserToken() {
  if (!isBrowser) return null;
  return window.localStorage.getItem(SESSION_KEY) ?? getCookieValue(AUTH_COOKIE_NAME);
}

function setBrowserToken(token: string) {
  if (!isBrowser) return;
  window.localStorage.setItem(SESSION_KEY, token);
  setCookie(AUTH_COOKIE_NAME, token);
}

function clearBrowserToken() {
  if (!isBrowser) return;
  window.localStorage.removeItem(SESSION_KEY);
  clearCookie(AUTH_COOKIE_NAME);
}

function parseAuthToken(token: string | null) {
  if (!token) return null;
  try {
    const value = base64Decode(token);
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as AuthUser;
  } catch {
    return null;
  }
}

function getUserFromToken(token: string | null) {
  const user = parseAuthToken(token);
  return user ? { id: user.id, email: user.email, name: user.name, created_at: user.created_at } : null;
}

function dispatchAuthStateChange() {
  if (!isBrowser) return;
  const event = new CustomEvent("supabase-auth-change", {
    detail: { session: getSession() },
  });
  window.dispatchEvent(event);
}

export function getSession() {
  const token = isBrowser ? getBrowserToken() : null;
  const user = getUserFromToken(token);
  if (!user) return null;
  return { access_token: token ?? "", user };
}

export function getUser() {
  const user = isBrowser ? getUserFromToken(getBrowserToken()) : null;
  return { user };
}

export function getClaims(token?: string) {
  const user = getUserFromToken(token ?? (isBrowser ? getBrowserToken() : null));
  return {
    data: {
      claims: user ? { sub: user.id, email: user.email } : null,
    },
    error: null,
  };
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

function sanitizeUser(user: LocalUser): AuthUser {
  const { password, ...safeUser } = user;
  return safeUser;
}

function createAuthTokenForUser(user: LocalUser) {
  return base64Encode(JSON.stringify({
    id: user.id,
    email: user.email,
    name: user.name,
    created_at: user.created_at,
  }));
}

export function signUpUser({
  email,
  password,
  name,
}: {
  email: string;
  password: string;
  name?: string;
}) {
  if (!isBrowser) {
    return { data: null, error: { message: "Registration is only available in the browser." } };
  }

  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail || !password) {
    return { data: null, error: { message: "Email and password are required." } };
  }

  const db = getLocalDb();
  if (db.users.some((user) => user.email === trimmedEmail)) {
    return { data: null, error: { message: "Email already registered." } };
  }

  const user: LocalUser = {
    id: randomId(),
    email: trimmedEmail,
    password,
    name: name?.trim() || trimmedEmail.split("@")[0],
    created_at: new Date().toISOString(),
  };

  db.users.push(user);
  saveLocalDb(db);

  const token = createAuthTokenForUser(user);
  setBrowserToken(token);
  
  // Delay auth state change for signup so the message can be shown
  setTimeout(() => dispatchAuthStateChange(), 1500);

  return {
    data: {
      user: sanitizeUser(user),
      session: { access_token: token, user: sanitizeUser(user) },
    },
    error: null,
  };
}

export function signInUser({ email, password }: { email: string; password: string }) {
  if (!isBrowser) {
    return { data: null, error: { message: "Sign-in is only available in the browser." } };
  }

  const trimmedEmail = email.trim().toLowerCase();
  const db = getLocalDb();
  const user = db.users.find((item) => item.email === trimmedEmail);
  if (!user || user.password !== password) {
    return { data: null, error: { message: "Invalid email or password." } };
  }

  const token = createAuthTokenForUser(user);
  setBrowserToken(token);
  dispatchAuthStateChange();

  return {
    data: {
      user: sanitizeUser(user),
      session: { access_token: token, user: sanitizeUser(user) },
    },
    error: null,
  };
}

export function signOutUser() {
  if (!isBrowser) {
    return { data: null, error: null };
  }
  clearBrowserToken();
  dispatchAuthStateChange();
  return { data: null, error: null };
}

export function getDbRecords(table: string) {
  const db = getLocalDb();
  return (db as any)[table] ?? [];
}

export function saveDbRecords(table: string, records: any[]) {
  const db = getLocalDb();
  (db as any)[table] = records;
  saveLocalDb(db);
}

export function savePrediction(prediction: LocalPrediction) {
  const db = getLocalDb();
  db.predictions = [prediction, ...(db.predictions ?? [])];
  saveLocalDb(db);
}

export function getProfile(userId: string) {
  const db = getLocalDb();
  const user = db.users.find((item) => item.id === userId);
  if (!user) return null;
  const { password, ...profile } = user;
  return profile;
}

export function getCurrentUserPredictions(userId: string) {
  const db = getLocalDb();
  return (db.predictions ?? []).filter((item) => item.userId === userId);
}
