import { dbQuery, signInUser, signUpUser, signOutUser, getCurrentUser } from "@/lib/db.functions";
import { getBrowserSession, setBrowserSession, clearBrowserSession, onAuthStateChange, parseClientSessionToken } from "@/lib/auth-token";

function createDbQuery(table: string) {
  let selectedColumns: string | string[] = "*";
  let options: any = undefined;
  let filters: Array<{ field: string; value: any }> = [];
  let orderBy: { field: string; ascending?: boolean } | null = null;
  let limitCount: number | null = null;

  const executeSelect = async () => {
    const result = await dbQuery({
      data: {
        table,
        select: selectedColumns,
        filters,
        order: orderBy ?? undefined,
        limit: limitCount ?? undefined,
        count: options?.count,
        head: options?.head,
        operation: "select",
      },
    });
    return result;
  };

  const query = {
    select(cols?: string, opts?: any) {
      selectedColumns = cols ?? "*";
      options = opts;
      return query;
    },
    eq(field: string, value: any) {
      filters.push({ field, value });
      return query;
    },
    order(field: string, opts: { ascending?: boolean } = {}) {
      orderBy = { field, ascending: opts.ascending };
      return query;
    },
    limit(count: number) {
      limitCount = count;
      return query;
    },
    async maybeSingle() {
      const result = await executeSelect();
      const data = Array.isArray(result.data) ? result.data[0] ?? null : result.data;
      return { data, error: result.error };
    },
    async single() {
      const result = await executeSelect();
      const rows = Array.isArray(result.data) ? result.data : [];
      if (rows.length !== 1) {
        return { data: null, error: { message: `Expected a single row but found ${rows.length}.` } };
      }
      return { data: rows[0], error: null };
    },
    async insert(payload: any) {
      const result = await dbQuery({
        data: {
          table,
          payload,
          operation: "insert",
        },
      });
      return result;
    },
    async update(payload: any) {
      const result = await dbQuery({
        data: {
          table,
          payload,
          filters,
          operation: "update",
        },
      });
      return result;
    },
    throwOnError() {
      return query;
    },
    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
    ): Promise<TResult1 | TResult2> {
      return executeSelect().then(onfulfilled as any, onrejected as any);
    },
  };

  return query;
}

function getLocalSession() {
  return getBrowserSession();
}

export const supabase = {
  auth: {
    onAuthStateChange: (cb: any) => onAuthStateChange(cb),
    getSession: async () => ({ data: { session: getLocalSession() }, error: null }),
    getUser: async () => {
      const session = getLocalSession();
      if (!session?.access_token) {
        return { data: { user: null }, error: null };
      }
      try {
        const result = await getCurrentUser();
        return { data: { user: result?.user ?? null }, error: null };
      } catch {
        return { data: { user: null }, error: null };
      }
    },
    signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
      const result = await signInUser({ data: { email, password } });
      if (result?.data?.session) {
        setBrowserSession(result.data.session);
        const event = new CustomEvent("supabase-auth-change", { detail: { session: result.data.session } });
        window.dispatchEvent(event);
      }
      return result;
    },
    signUp: async ({ email, password, options }: any) =>
      signUpUser({ data: { email, password, name: options?.data?.name } }),
    signOut: async () => {
      const result = await signOutUser();
      clearBrowserSession();
      const event = new CustomEvent("supabase-auth-change", { detail: { session: null } });
      window.dispatchEvent(event);
      return result;
    },
    getClaims: async (token: string) => {
      const parsed = parseClientSessionToken(token);
      return {
        data: {
          claims: parsed?.user ? { sub: parsed.user.id, email: parsed.user.email } : null,
        },
        error: null,
      };
    },
  },
  from: (table: string) => createDbQuery(table),
};

