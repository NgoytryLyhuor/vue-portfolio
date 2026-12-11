import { boolean, index, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Print order requests. Prices are computed on the server from shared/pricing.ts. */
export const orders = mysqlTable(
  "orders",
  {
    id: int("id").autoincrement().primaryKey(),
    /** Private link token for the customer's status page (/r/:token). */
    token: varchar("token", { length: 40 }).notNull().unique(),
    printId: varchar("printId", { length: 64 }).notNull(),
    /** Title at the time of the order, so renamed prints keep old orders readable. */
    printTitle: varchar("printTitle", { length: 160 }).notNull(),
    size: varchar("size", { length: 16 }).notNull(),
    material: varchar("material", { length: 16 }).notNull(),
    frame: varchar("frame", { length: 24 }).notNull(),
    priceCents: int("priceCents").notNull(),
    editionNo: int("editionNo").notNull(),
    status: mysqlEnum("status", ["received", "printing", "shipped", "cancelled"]).default("received").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    phone: varchar("phone", { length: 32 }),
    address1: varchar("address1", { length: 160 }).notNull(),
    address2: varchar("address2", { length: 160 }),
    city: varchar("city", { length: 80 }).notNull(),
    state: varchar("state", { length: 2 }).notNull(),
    zip: varchar("zip", { length: 10 }).notNull(),
    note: text("note"),
    trackingCarrier: varchar("trackingCarrier", { length: 24 }),
    trackingNumber: varchar("trackingNumber", { length: 64 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
    printingAt: timestamp("printingAt"),
    shippedAt: timestamp("shippedAt"),
    cancelledAt: timestamp("cancelledAt"),
  },
  t => [index("orders_status_idx").on(t.status), index("orders_print_idx").on(t.printId)],
);
export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

/** Per-print switch the owner flips in /admin (prints themselves live in brand.config). */
export const printSettings = mysqlTable("print_settings", {
  printId: varchar("printId", { length: 64 }).primaryKey(),
  available: boolean("available").default(true).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/** Small key/value table; holds the "sample data seeded" marker. */
export const appMeta = mysqlTable("app_meta", {
  key: varchar("key", { length: 64 }).primaryKey(),
  value: text("value"),
});