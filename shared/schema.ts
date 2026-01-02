
import { pgTable, text, serial, boolean, timestamp, jsonb, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  isAdmin: boolean("is_admin").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const discordTokens = pgTable("discord_tokens", {
  id: serial("id").primaryKey(),
  token: text("token").notNull().unique(),
  status: text("status").default("valid").notNull(), // valid, invalid
  addedAt: timestamp("added_at").defaultNow(),
});

export const accessKeys = pgTable("access_keys", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  tokensAllocated: integer("tokens_allocated").notNull(), 
  isUsed: boolean("is_used").default(false).notNull(),
  maxUses: integer("max_uses").default(1).notNull(),
  uses: integer("uses").default(0).notNull(),
  expiresAt: timestamp("expires_at"),
  durationDays: integer("duration_days").default(30),
  // Store editable config for the key/active job
  config: jsonb("config").$type<{
    prefix?: string;
    delayMinutes?: number;
    channelId?: string;
    targetUserIds?: string[];
    vouchWords?: string[];
    repWords?: string[];
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const vouchJobs = pgTable("vouch_jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  accessKeyId: integer("access_key_id").references(() => accessKeys.id),
  targetUserIds: text("target_user_ids").array().notNull(),
  prefix: text("prefix").notNull(),
  delayMinutes: integer("delay_minutes").notNull(),
  channelId: text("channel_id").notNull(),
  accessKeyUsed: text("access_key_used"),
  status: text("status").default("pending").notNull(), // pending, running, completed, failed
  createdAt: timestamp("created_at").defaultNow(),
});

// === SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertTokenSchema = createInsertSchema(discordTokens).omit({ id: true, addedAt: true, status: true });
export const insertKeySchema = createInsertSchema(accessKeys).omit({ id: true, createdAt: true, isUsed: true, uses: true });
export const insertJobSchema = createInsertSchema(vouchJobs).omit({ id: true, createdAt: true, status: true, userId: true, accessKeyId: true });

// === TYPES ===

export type User = typeof users.$inferSelect;
export type DiscordToken = typeof discordTokens.$inferSelect;
export type AccessKey = typeof accessKeys.$inferSelect;
export const globalSettings = pgTable("global_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: jsonb("value").notNull(),
});

export const insertGlobalSettingsSchema = createInsertSchema(globalSettings).omit({ id: true });
export type GlobalSetting = typeof globalSettings.$inferSelect;

// Request Types
export const generateKeySchema = z.object({
  tokensAllocated: z.number().min(1),
  durationDays: z.number().min(1).default(30),
  maxUses: z.number().min(1).default(1),
});

export const updateKeyConfigSchema = z.object({
  prefix: z.string().optional(),
  delayMinutes: z.coerce.number().min(0).optional(),
  channelId: z.string().optional(),
  targetUserIds: z.string().optional(), // Comma separated
});

export const startVouchSchema = z.object({
  accessKey: z.string(),
  targetUserIds: z.string(), // Comma separated string from input
  prefix: z.string(),
  delayMinutes: z.coerce.number().min(0),
  channelId: z.string(),
});
