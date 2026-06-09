import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const authSignUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
});

const authSignInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const querySchema = z.object({
  table: z.string(),
  select: z.union([z.string(), z.array(z.string())]).optional(),
  filters: z.array(z.object({ field: z.string(), operator: z.string().optional(), value: z.any() })).optional(),
  order: z.object({ field: z.string(), ascending: z.boolean().optional() }).optional(),
  limit: z.number().int().positive().optional(),
  count: z.enum(["exact", "planned", "estimated"]).optional(),
  head: z.boolean().optional(),
  operation: z.enum(["select", "insert", "update"]).optional(),
  payload: z.any().optional(),
});

function extractTokenFromHeader(header: string | null) {
  if (!header?.startsWith("Bearer ")) return null;
  return header.replace(/^Bearer\s+/, "").trim();
}

function parseClientSessionToken(rawToken: string | null) {
  if (!rawToken) return null;
  try {
    const raw = Buffer.from(rawToken, "base64").toString("utf-8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || typeof parsed.token !== "string") return null;
    return parsed as { token: string; user?: { id: string; email: string; name: string; created_at: string } };
  } catch {
    return null;
  }
}

async function getRequestUser() {
  const { getRequest } = await import("@tanstack/react-start/server");
  const request = getRequest();
  const authHeader = request?.headers?.get("authorization") ?? null;
  const clientToken = parseClientSessionToken(extractTokenFromHeader(authHeader));
  const token = clientToken?.token ?? null;
  if (!token) {
    return null;
  }
  const { getUserBySessionToken } = await import("./sqlite.server");
  return getUserBySessionToken(token);
}

export const signUpUser = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => authSignUpSchema.parse(input ?? {}))
  .handler(async ({ data }) => {
    const { createUser, findUserByEmail } = await import("./sqlite.server");
    const email = data.email.toLowerCase().trim();
    if (findUserByEmail(email)) {
      return { data: null, error: { message: "Email already registered." } };
    }

    try {
      const user = createUser(email, data.password, data.name.trim());
      return { data: { user }, error: null };
    } catch (error) {
      return { data: null, error: { message: "Unable to create account." } };
    }
  });

export const signInUser = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => authSignInSchema.parse(input ?? {}))
  .handler(async ({ data }) => {
    const { findUserByEmail, verifyUserPassword, createSession } = await import("./sqlite.server");
    const email = data.email.toLowerCase().trim();
    const user = findUserByEmail(email);
    if (!user || !verifyUserPassword(data.password, user.password_hash)) {
      return { data: null, error: { message: "Invalid email or password." } };
    }

    const token = createSession(user.id);
    const clientToken = createClientSessionToken(token, {
      id: user.id,
      email: user.email,
      name: user.name,
      created_at: user.created_at,
    });

    return {
      data: {
        session: {
          access_token: clientToken,
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            created_at: user.created_at,
          },
        },
      },
      error: null,
    };
  });

export const signOutUser = createServerFn({ method: "POST" })
  .handler(async () => {
    const { revokeSession } = await import("./sqlite.server");
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const authHeader = request?.headers?.get("authorization") ?? null;
    const clientToken = parseClientSessionToken(extractTokenFromHeader(authHeader));
    const token = clientToken?.token ?? null;
    if (token) {
      revokeSession(token);
    }
    return { data: null, error: null };
  });

export const getCurrentUser = createServerFn({ method: "POST" })
  .handler(async () => {
    const user = await getRequestUser();
    return { user };
  });

export const dbQuery = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => querySchema.parse(input ?? {}))
  .handler(async ({ data }) => {
    const { queryTable, insertTable, updateTable } = await import("./sqlite.server");
    const user = await getRequestUser();
    if (!user) {
      throw new Error("Unauthorized");
    }

    if (data.operation === "insert") {
      const payload = Array.isArray(data.payload) ? data.payload : [data.payload];
      const result = insertTable({ table: data.table, payload, currentUserId: user.id });
      return result;
    }

    if (data.operation === "update") {
      const result = updateTable({
        table: data.table,
        payload: data.payload ?? {},
        filters: data.filters,
        currentUserId: user.id,
      });
      return result;
    }

    const result = queryTable({
      table: data.table,
      select: data.select,
      filters: data.filters,
      order: data.order,
      limit: data.limit,
      count: !!data.count,
      head: data.head,
      currentUserId: user.id,
    });
    return result;
  });

function createClientSessionToken(token: string, user: { id: string; email: string; name: string; created_at: string }) {
  return Buffer.from(JSON.stringify({ token, user })).toString("base64");
}
