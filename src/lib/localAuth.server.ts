import { getCookieValue } from '@/lib/localAuth';

const AUTH_COOKIE_NAME = "cropAuthToken";

function base64Decode(value: string) {
  return Buffer.from(value, "base64").toString("utf-8");
}

function parseAuthToken(token: string | null) {
  if (!token) return null;
  try {
    const value = base64Decode(token);
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerUser() {
  const { getRequest } = await import("@tanstack/react-start/server");
  const request = getRequest();
  const cookieString = request?.headers?.get("cookie") ?? "";
  const token = getCookieValue(AUTH_COOKIE_NAME, cookieString);
  const user = parseAuthToken(token);
  return user ? { id: user.id, email: user.email, name: user.name, created_at: user.created_at } : null;
}
