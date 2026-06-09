import Database from "better-sqlite3";
import crypto from "crypto";
import path from "path";

const DB_FILE = path.resolve(process.cwd(), "cropyield.db");
let db: Database.Database | null = null;

function getDb() {
  if (db) return db;

  db = new Database(DB_FILE);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE VIEW IF NOT EXISTS profiles AS
      SELECT id, email, name, created_at FROM users;

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS predictions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      crop TEXT NOT NULL,
      area REAL NOT NULL,
      temperature REAL NOT NULL,
      rainfall REAL NOT NULL,
      humidity REAL NOT NULL,
      nitrogen REAL NOT NULL,
      phosphorus REAL NOT NULL,
      potassium REAL NOT NULL,
      ph REAL NOT NULL,
      yield_ton_per_hectare REAL NOT NULL,
      kg_per_acre REAL NOT NULL,
      mann_per_acre REAL NOT NULL,
      estimated_production_tons REAL NOT NULL,
      estimated_production_mann REAL NOT NULL,
      yield_category TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_predictions_user_id ON predictions(user_id);
  `);

  return db;
}

type DbUser = {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  created_at: string;
};

export type AuthUser = Omit<DbUser, "password_hash">;

function hashPassword(password: string) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

export function createUser(email: string, password: string, name: string): AuthUser {
  const db = getDb();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const password_hash = hashPassword(password);
  db.prepare(
    `INSERT INTO users (id, email, password_hash, name, created_at) VALUES (?, ?, ?, ?, ?)`
  ).run(id, email, password_hash, name, createdAt);
  return { id, email, name, created_at: createdAt };
}

export function findUserByEmail(email: string): DbUser | null {
  const db = getDb();
  const row = db
    .prepare(`SELECT id, email, password_hash, name, created_at FROM users WHERE email = ? LIMIT 1`)
    .get(email.toLowerCase().trim());
  return row ? (row as DbUser) : null;
}

export function findUserById(id: string): DbUser | null {
  const db = getDb();
  const row = db
    .prepare(`SELECT id, email, password_hash, name, created_at FROM users WHERE id = ? LIMIT 1`)
    .get(id);
  return row ? (row as DbUser) : null;
}

export function verifyUserPassword(password: string, passwordHash: string) {
  return hashPassword(password) === passwordHash;
}

export function createSession(userId: string) {
  const db = getDb();
  const token = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(`INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)`)
    .run(token, userId, createdAt, expiresAt);
  return token;
}

export function revokeSession(token: string) {
  const db = getDb();
  db.prepare(`DELETE FROM sessions WHERE token = ?`).run(token);
}

export function getUserBySessionToken(token: string): AuthUser | null {
  const db = getDb();
  const row = db
    .prepare(`
      SELECT users.id, users.email, users.name, users.created_at
      FROM sessions
      JOIN users ON sessions.user_id = users.id
      WHERE sessions.token = ?
        AND sessions.expires_at > ?
      LIMIT 1
    `)
    .get(token, new Date().toISOString());
  return row ? (row as AuthUser) : null;
}

function normalizeColumns(select: string | string[] | undefined, allowed: string[]) {
  if (!select || select === "*") return "*";
  const columns = Array.isArray(select) ? select : select.split(",").map((col) => col.trim());
  const safeColumns = columns.filter((column) => allowed.includes(column));
  return safeColumns.length ? safeColumns.join(", ") : "*";
}

function buildFilterClause(filters: Array<{ field: string; operator?: string; value?: unknown }>, allowed: string[]) {
  const clauses: string[] = [];
  const params: unknown[] = [];
  filters.forEach((filter) => {
    if (!allowed.includes(filter.field)) return;
    if (filter.value === undefined) return;
    const operator = filter.operator ?? "=";
    if (operator !== "=") return;
    clauses.push(`${filter.field} = ?`);
    params.push(filter.value);
  });
  return { clause: clauses.length ? clauses.join(" AND ") : "", params };
}

export function queryTable(options: {
  table: string;
  select?: string | string[];
  filters?: Array<{ field: string; operator?: string; value?: unknown }>;
  order?: { field: string; ascending?: boolean };
  limit?: number;
  count?: boolean;
  head?: boolean;
  currentUserId: string;
}) {
  const table = options.table;
  const currentUserId = options.currentUserId;
  const allowedColumns = table === "predictions"
    ? [
        "id",
        "user_id",
        "created_at",
        "crop",
        "area",
        "temperature",
        "rainfall",
        "humidity",
        "nitrogen",
        "phosphorus",
        "potassium",
        "ph",
        "yield_ton_per_hectare",
        "kg_per_acre",
        "mann_per_acre",
        "estimated_production_tons",
        "estimated_production_mann",
        "yield_category",
      ]
    : ["id", "email", "name", "created_at"];
  const tableName = table === "profiles" ? "profiles" : table;
  if (table !== "predictions" && table !== "profiles") {
    throw new Error(`Unsupported table: ${table}`);
  }

  const columns = normalizeColumns(options.select, allowedColumns);
  const filters = options.filters ?? [];
  const baseClauses: string[] = [];
  const params: unknown[] = [];

  if (table === "predictions") {
    baseClauses.push("user_id = ?");
    params.push(currentUserId);
  }

  if (table === "profiles") {
    baseClauses.push("id = ?");
    params.push(currentUserId);
  }

  const { clause, params: filterParams } = buildFilterClause(filters, allowedColumns);
  if (clause) {
    baseClauses.push(clause);
    params.push(...filterParams);
  }

  const where = baseClauses.length ? `WHERE ${baseClauses.join(" AND ")}` : "";
  const orderBy = options.order?.field && allowedColumns.includes(options.order.field)
    ? `ORDER BY ${options.order.field} ${options.order.ascending === false ? "DESC" : "ASC"}`
    : "";
  const limit = options.limit ? `LIMIT ${options.limit}` : "";
  const db = getDb();

  if (options.count) {
    const countRow = db.prepare(`SELECT COUNT(*) AS count FROM ${tableName} ${where}`).get(...params) as { count: number };
    if (options.head) {
      return { data: null, count: countRow.count, error: null };
    }
    const rows = db.prepare(`SELECT ${columns} FROM ${tableName} ${where} ${orderBy} ${limit}`).all(...params);
    return { data: rows, count: countRow.count, error: null };
  }

  const rows = db.prepare(`SELECT ${columns} FROM ${tableName} ${where} ${orderBy} ${limit}`).all(...params);
  return { data: rows, error: null };
}

export function insertTable(options: {
  table: string;
  payload: any[];
  currentUserId: string;
}) {
  if (options.table !== "predictions") {
    throw new Error(`Insert not supported for table: ${options.table}`);
  }
  const db = getDb();
  const statement = db.prepare(
    `INSERT INTO predictions (
      id, user_id, created_at, crop, area, temperature, rainfall, humidity,
      nitrogen, phosphorus, potassium, ph, yield_ton_per_hectare,
      kg_per_acre, mann_per_acre, estimated_production_tons,
      estimated_production_mann, yield_category
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const results = options.payload.map((payload) => {
    const record = {
      id: payload.id,
      user_id: options.currentUserId,
      created_at: payload.created_at,
      crop: payload.crop,
      area: payload.area,
      temperature: payload.temperature,
      rainfall: payload.rainfall,
      humidity: payload.humidity,
      nitrogen: payload.nitrogen,
      phosphorus: payload.phosphorus,
      potassium: payload.potassium,
      ph: payload.ph,
      yield_ton_per_hectare: payload.yield_ton_per_hectare,
      kg_per_acre: payload.kg_per_acre,
      mann_per_acre: payload.mann_per_acre,
      estimated_production_tons: payload.estimated_production_tons,
      estimated_production_mann: payload.estimated_production_mann,
      yield_category: payload.yield_category,
    };

    statement.run(
      record.id,
      record.user_id,
      record.created_at,
      record.crop,
      record.area,
      record.temperature,
      record.rainfall,
      record.humidity,
      record.nitrogen,
      record.phosphorus,
      record.potassium,
      record.ph,
      record.yield_ton_per_hectare,
      record.kg_per_acre,
      record.mann_per_acre,
      record.estimated_production_tons,
      record.estimated_production_mann,
      record.yield_category,
    );

    return record;
  });

  return { data: results, error: null };
}

export function updateTable(options: {
  table: string;
  filters?: Array<{ field: string; operator?: string; value?: unknown }>;
  payload: Record<string, unknown>;
  currentUserId: string;
}) {
  if (options.table !== "predictions") {
    throw new Error(`Update not supported for table: ${options.table}`);
  }

  const editableColumns = [
    "crop",
    "area",
    "temperature",
    "rainfall",
    "humidity",
    "nitrogen",
    "phosphorus",
    "potassium",
    "ph",
    "yield_ton_per_hectare",
    "kg_per_acre",
    "mann_per_acre",
    "estimated_production_tons",
    "estimated_production_mann",
    "yield_category",
  ];

  const updateKeys = Object.keys(options.payload).filter((key) => editableColumns.includes(key));
  if (updateKeys.length === 0) {
    return { data: [], error: null };
  }

  const setClauses = updateKeys.map((key) => `${key} = ?`).join(", ");
  const values = updateKeys.map((key) => options.payload[key]);

  const filters = options.filters ?? [];
  const { clause, params } = buildFilterClause(filters, ["id", ...editableColumns]);
  const where = [`user_id = ?`];
  const whereParams: unknown[] = [options.currentUserId];
  if (clause) {
    where.push(clause);
    whereParams.push(...params);
  }
  const sql = `UPDATE predictions SET ${setClauses} WHERE ${where.join(" AND ")}`;
  const db = getDb();
  db.prepare(sql).run(...values, ...whereParams);

  const rows = db.prepare(`SELECT * FROM predictions WHERE ${where.join(" AND ")}`).all(...whereParams);
  return { data: rows, error: null };
}
