
import { db } from "./db";
import {
  users, discordTokens, accessKeys, vouchJobs, globalSettings,
  type User, type DiscordToken, type AccessKey, type VouchJob,
  type InsertUser
} from "@shared/schema";
import { eq, sql, getTableColumns } from "drizzle-orm";

export interface IStorage {
  // User
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Tokens
  getTokens(): Promise<DiscordToken[]>;
  addToken(token: string): Promise<DiscordToken>;
  
  // Keys
  getKeys(): Promise<AccessKey[]>;
  createKey(input: { tokensAllocated: number; maxUses: number; expiresAt: Date }): Promise<AccessKey>;
  getKeyById(id: number): Promise<AccessKey | undefined>;
  getKey(key: string): Promise<AccessKey | undefined>;
  updateKeyConfig(id: number, config: any): Promise<void>;
  deleteKey(id: number): Promise<void>;
  updateActiveJobForKey(accessKeyId: number, config: any): Promise<void>;
  clearAllJobs(): Promise<void>;
  incrementKeyUses(id: number): Promise<void>;
  updateJobStatus(id: number, status: string): Promise<void>;
  getJob(id: number): Promise<VouchJob | undefined>;
  getAllJobs(): Promise<VouchJob[]>;
  getUserJobs(userId: number): Promise<VouchJob[]>;
  getJobByAccessKey(accessKeyId: number): Promise<VouchJob | undefined>;
  createJob(job: any): Promise<VouchJob>;
  getGlobalSetting(key: string): Promise<any>;
  updateGlobalSetting(key: string, value: any): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getGlobalSetting(key: string): Promise<any> {
    const [setting] = await db.select().from(globalSettings).where(eq(globalSettings.key, key));
    return setting?.value;
  }

  async updateGlobalSetting(key: string, value: any): Promise<void> {
    const existing = await this.getGlobalSetting(key);
    if (existing !== undefined) {
      await db.update(globalSettings).set({ value }).where(eq(globalSettings.key, key));
    } else {
      await db.insert(globalSettings).values({ key, value });
    }
  }
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getTokens(): Promise<DiscordToken[]> {
    return await db.select().from(discordTokens);
  }

  async addToken(token: string): Promise<DiscordToken> {
    const [newToken] = await db.insert(discordTokens).values({ token }).returning();
    return newToken;
  }

  async getKeys(): Promise<AccessKey[]> {
    return await db.select().from(accessKeys);
  }

  async createKey(input: { tokensAllocated: number; maxUses: number; expiresAt: Date }): Promise<AccessKey> {
    const key = Math.random().toString(36).substring(2, 7);
    const [newKey] = await db.insert(accessKeys).values({
      key,
      tokensAllocated: input.tokensAllocated,
      maxUses: 1, // Enforce single use
      expiresAt: input.expiresAt,
    }).returning();
    return newKey;
  }

  async getKey(key: string): Promise<AccessKey | undefined> {
    const [found] = await db.select().from(accessKeys).where(eq(accessKeys.key, key));
    return found;
  }

  async getKeyById(id: number): Promise<AccessKey | undefined> {
    const [found] = await db.select().from(accessKeys).where(eq(accessKeys.id, id));
    return found;
  }

  async updateKeyConfig(id: number, config: any): Promise<void> {
    await db.update(accessKeys).set({ config }).where(eq(accessKeys.id, id));
  }

  async deleteKey(id: number): Promise<void> {
    // Delete any jobs associated with this key first
    await db.delete(vouchJobs).where(eq(vouchJobs.accessKeyId, id));
    await db.delete(accessKeys).where(eq(accessKeys.id, id));
  }
  
  async updateActiveJobForKey(accessKeyId: number, config: any): Promise<void> {
    const updates: any = {};
    if (config.prefix !== undefined) updates.prefix = config.prefix;
    if (config.delayMinutes !== undefined) updates.delayMinutes = config.delayMinutes;
    if (config.channelId !== undefined) updates.channelId = config.channelId;
    if (config.targetUserIds !== undefined) updates.targetUserIds = config.targetUserIds;

    if (Object.keys(updates).length === 0) return;

    await db.update(vouchJobs)
        .set(updates)
        .where(
            sql`${vouchJobs.accessKeyId} = ${accessKeyId} AND ${vouchJobs.status} IN ('pending', 'running')`
        );
  }

  async clearAllJobs(): Promise<void> {
    await db.delete(vouchJobs);
  }

  async activateKey(id: number, durationDays: number): Promise<AccessKey> {
    const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);
    const [updatedKey] = await db
      .update(accessKeys)
      .set({ expiresAt })
      .where(eq(accessKeys.id, id))
      .returning();
    return updatedKey;
  }

  async incrementKeyUses(id: number): Promise<void> {
      await db.update(accessKeys).set({ 
          uses: sql`${accessKeys.uses} + 1`, 
          isUsed: true 
      }).where(eq(accessKeys.id, id));
  }
  
  async updateJobStatus(id: number, status: string): Promise<void> {
      await db.update(vouchJobs).set({ status }).where(eq(vouchJobs.id, id));
  }

  async getJob(id: number): Promise<VouchJob | undefined> {
    const [job] = await db.select().from(vouchJobs).where(eq(vouchJobs.id, id));
    return job;
  }

  async getJobByAccessKey(accessKeyId: number): Promise<VouchJob | undefined> {
    const [job] = await db.select().from(vouchJobs).where(eq(vouchJobs.accessKeyId, accessKeyId)).limit(1);
    return job;
  }

  async getAllJobs(): Promise<VouchJob[]> {
    return await db.select().from(vouchJobs);
  }

  async getUserJobs(userId: number): Promise<(VouchJob & { expiresAt: Date | null; tokensAllocated: number })[]> {
    const results = await db
      .select({
        ...getTableColumns(vouchJobs),
        expiresAt: accessKeys.expiresAt,
        tokensAllocated: accessKeys.tokensAllocated
      })
      .from(vouchJobs)
      .leftJoin(accessKeys, eq(vouchJobs.accessKeyId, accessKeys.id))
      .where(eq(vouchJobs.userId, userId));
    return results as any;
  }

  async createJob(job: any): Promise<VouchJob> {
    const [newJob] = await db.insert(vouchJobs).values(job).returning();
    return newJob;
  }
}

export const storage = new DatabaseStorage();
