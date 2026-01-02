
import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import MemoryStore from "memorystore";

const scryptAsync = promisify(scrypt);
const SessionStore = MemoryStore(session);

// Crypto helpers for hardcoded simple auth (since we generate random strings, we can just store them as is or hash them. I'll hash them for security even if generated)
async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // === AUTH SETUP ===
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "secret",
      resave: false,
      saveUninitialized: false,
      store: new SessionStore({ checkPeriod: 86400000 }),
      cookie: { secure: process.env.NODE_ENV === "production" },
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user) return done(null, false);
        const isValid = await comparePasswords(password, user.password);
        if (!isValid) return done(null, false);
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    })
  );

  passport.serializeUser((user: any, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // === AUTH ROUTES ===

  app.post(api.auth.signup.path, async (req, res) => {
    // Generate random credentials
    const username = Math.random().toString(36).substring(2, 12); // e.g., 4Kha01b20sk
    const password = Math.random().toString(36).substring(2, 18); // e.g., KiGYWOWNDHSAVIUY
    
    const hashedPassword = await hashPassword(password);
    const user = await storage.createUser({
      username,
      password: hashedPassword,
      isAdmin: false, // Default not admin
    });

    // Return the RAW credentials for the user to save
    res.status(201).json({ ...user, password: password }); 
  });

  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    res.status(200).json(req.user);
  });

  app.post(api.auth.logout.path, (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.status(200).json({ message: "Logged out" });
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json(null);
    res.json(req.user);
  });

  // === ADMIN ROUTES ===
  
  // Middleware to check admin
  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  };

  app.get(api.admin.listTokens.path, requireAdmin, async (req, res) => {
    const tokens = await storage.getTokens();
    res.json(tokens);
  });

  app.post(api.admin.addToken.path, requireAdmin, async (req, res) => {
    const input = api.admin.addToken.input.parse(req.body);
    const tokenStrings = input.token.split("\n").map(t => t.trim()).filter(t => t.length > 0);
    const results = [];
    for (const tokenStr of tokenStrings) {
      const token = await storage.addToken(tokenStr);
      results.push(token);
    }
    res.status(201).json(results[0]); // Return first or summary
  });

  app.get(api.admin.listKeys.path, requireAdmin, async (req, res) => {
    const keys = await storage.getKeys();
    res.json(keys.map(k => ({ ...k, type: "Auto Vouch" })));
  });

  app.delete("/api/admin/keys/:id", requireAdmin, async (req, res) => {
    const id = parseInt(req.params.id);
    await storage.deleteKey(id);
    res.json({ message: "Key deleted" });
  });

  app.post(api.admin.generateKey.path, requireAdmin, async (req, res) => {
    const input = api.admin.generateKey.input.parse(req.body);
    // Default 30 days duration
    const durationDays = input.durationDays || 30;
    // const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);
    // User requested "expire after 30 days when redeemed". So we don't set expiresAt here.
    
    const key = await storage.createKey({
      tokensAllocated: input.tokensAllocated,
      maxUses: input.maxUses || 1,
      // expiresAt: expiresAt, // Removed immediate expiration
      expiresAt: null as any, // Will be set on activation. Cast to any to bypass TS strict check if schema requires Date (it is nullable in schema but maybe created with Date in interface)
      durationDays: durationDays,
    } as any); // Cast to any to allow durationDays which is added to schema but maybe not type yet
    res.status(201).json(key);
  });

  // Update Key Config
  app.post("/api/keys/:id/config", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const id = parseInt(req.params.id);
    const user = req.user as any;

    const key = await storage.getKeyById(id);
    if (!key) return res.status(404).json({ message: "Key not found" });

    // Check permission: Admin or the user who owns the active job for this key
    const job = await storage.getJobByAccessKey(id);
    const isOwner = job && job.userId === user.id;
    
    if (!user.isAdmin && !isOwner) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const input = z.object({
        prefix: z.string().optional(),
        delayMinutes: z.coerce.number().min(0).optional(),
        channelId: z.string().optional(),
        targetUserIds: z.string().optional(),
        vouchWords: z.string().optional(),
        repWords: z.string().optional(),
    }).parse(req.body);

    // Update key config
    let updatedConfig = { ...(key.config || {}), ...input };
    
    // Process lists
    if (input.targetUserIds) {
        updatedConfig.targetUserIds = input.targetUserIds.split(",").map(id => id.trim()).filter(id => id.length > 0);
    }

    await storage.updateKeyConfig(id, updatedConfig);
    
    // Also update any active jobs for this key
    const jobUpdates: any = {};
    if (input.prefix !== undefined) jobUpdates.prefix = input.prefix;
    if (input.delayMinutes !== undefined) jobUpdates.delayMinutes = input.delayMinutes;
    if (input.channelId !== undefined) jobUpdates.channelId = input.channelId;
    if (updatedConfig.targetUserIds !== undefined) jobUpdates.targetUserIds = updatedConfig.targetUserIds;
    
    if (Object.keys(jobUpdates).length > 0) {
      await storage.updateActiveJobForKey(id, jobUpdates);
    }

    res.json({ message: "Key and active jobs updated" });
  });

  // Stop/Start Job
  app.post("/api/jobs/:id/status", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { status } = z.object({ status: z.enum(["running", "stopped"]) }).parse(req.body);
    const jobId = parseInt(req.params.id);
    const job = await storage.getJob(jobId);
    if (!job || job.userId !== (req.user as any).id) return res.status(403).json({ message: "Forbidden" });
    
    // If stopping, just update status
    if (status === "stopped") {
      await storage.updateJobStatus(jobId, "stopped");
      return res.json({ message: "Job stopped" });
    }

    // If starting, ensure only one active loop exists
    // We update status to 'running' and then call startVouchProcess
    await storage.updateJobStatus(jobId, "running");
    startVouchProcess(jobId);
    
    res.json({ message: `Job ${status}` });
  });
  
  // Clear Activity
  app.post("/api/admin/clear-activity", requireAdmin, async (req, res) => {
      await storage.clearAllJobs();
      res.json({ message: "Activity cleared" });
  });

  app.get("/api/admin/global-words", requireAdmin, async (req, res) => {
    const words = await storage.getGlobalSetting("globalWords") || [];
    res.json({ words });
  });

  app.post("/api/admin/global-words", requireAdmin, async (req, res) => {
    const { words } = z.object({
      words: z.string(),
    }).parse(req.body);

    const wordList = words.split("\n").map(w => w.trim()).filter(w => w.length > 0);
    await storage.updateGlobalSetting("globalWords", wordList);
    res.json({ message: "Updated successfully" });
  });
  
  // === VOUCH ROUTES ===

  app.post(api.vouch.start.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    try {
      const input = api.vouch.start.input.parse(req.body);
      
      // 1. Validate Key
      const key = await storage.getKey(input.accessKey);
      if (!key) {
        return res.status(403).json({ message: "Invalid Access Key" });
      }

      // Check Expiry
      if (key.expiresAt && new Date() > new Date(key.expiresAt)) {
          return res.status(403).json({ message: "Key Expired" });
      }

      // Activate if needed
      if (!key.expiresAt && key.durationDays) {
          await storage.activateKey(key.id, key.durationDays);
      }

      // Check Uses
      if (key.uses >= 1) {
          return res.status(403).json({ message: "Key Already Used" });
      }

      // 2. Parse User IDs
      const userIds = input.targetUserIds.split(",").map(id => id.trim()).filter(id => id.length > 0);
      if (userIds.length === 0) {
        return res.status(400).json({ message: "No valid User IDs provided" });
      }

      // 3. Create Job
      const job = await storage.createJob({
        userId: (req.user as any).id,
        accessKeyId: key.id,
        targetUserIds: userIds,
        prefix: input.prefix,
        delayMinutes: input.delayMinutes,
        channelId: input.channelId,
        accessKeyUsed: key.key, // Add this
      });

      // 4. Mark key used / increment uses
      await storage.incrementKeyUses(key.id);
      
      // Save config to key for future updates
      await storage.updateKeyConfig(key.id, {
          prefix: input.prefix,
          delayMinutes: input.delayMinutes,
          channelId: input.channelId,
          targetUserIds: userIds
      });

      // 5. Start Background Process (Simulated for MVP)
      startVouchProcess(job.id);

      res.status(201).json({ message: "Vouch process started", jobId: job.id });

    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        console.error(err);
        res.status(500).json({ message: "Internal Server Error" });
      }
    }
  });

  app.get(api.vouch.listJobs.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Admins see all jobs, regular users see only their own
    if ((req.user as any).isAdmin) {
        const allJobs = await storage.getAllJobs();
        // We need the expiresAt join for the history view
        // Since getAllJobs doesn't join, let's create a specific method or handle it here
        const jobsWithExpiry = await Promise.all(allJobs.map(async (job) => {
            const key = await storage.getKeyById(job.accessKeyId!);
            return { ...job, expiresAt: key?.expiresAt || null };
        }));
        return res.json(jobsWithExpiry);
    }
    
    const jobs = await storage.getUserJobs((req.user as any).id);
    res.json(jobs);
  });
  
  // === SEED ADMIN USER ===
  await seedAdmin();

  return httpServer;
}

// Background Process Simulation
async function startVouchProcess(jobId: number) {
  console.log(`[Job ${jobId}] Starting vouch process`);
  
  // Get tokens
  const tokens = await storage.getTokens();
  if (tokens.length === 0) {
    console.log(`[Job ${jobId}] No tokens available!`);
    await storage.updateJobStatus(jobId, "failed");
    return;
  }
  
  await storage.updateJobStatus(jobId, "running");

  // We need to re-fetch job config in the loop to support "Update" feature
  
  let userIndex = 0;
  
  const processLoop = async () => {
      // Re-fetch job to get latest config
      const job = await storage.getJob(jobId);
      if (!job || job.status !== 'running') {
          console.log(`[Job ${jobId}] Stopped or not found.`);
          return; // Stop
      }
      
      // Check if key is still valid
      const key = await storage.getKeyById(job.accessKeyId!);
      if (key && key.expiresAt && new Date() > new Date(key.expiresAt)) {
          console.log(`[Job ${jobId}] Key expired. Stopping.`);
          await storage.updateJobStatus(jobId, "completed"); 
          return;
      }

      const userIds = job.targetUserIds;
      if (!userIds || userIds.length === 0) {
          console.log(`[Job ${jobId}] No user IDs available.`);
          await storage.updateJobStatus(jobId, "failed");
          return;
      }

      const channelId = job.channelId;
      const prefix = job.prefix;
      const delayMs = job.delayMinutes * 60 * 1000;
      
      // Choose a random user every time from the original list
      const userId = userIds[Math.floor(Math.random() * userIds.length)];
      
      // Random Token Position
      const randomTokenIndex = Math.floor(Math.random() * tokens.length);
      const token = tokens[randomTokenIndex];
      
      // Use global words exclusively
      const globalWords = await storage.getGlobalSetting("globalWords") || [];
      const pool = globalWords.length > 0 ? globalWords : [
          `trusted`,
          `legit`,
          `Big vouch`,
          `vouching for this guy`
      ];
      
      const randomWord = pool[Math.floor(Math.random() * pool.length)];
      const message = `${prefix} <@${userId}> ${randomWord}`;

      console.log(`[Job ${jobId}] Sending: "${message}" using token ${token.id} to user ${userId}...`);
      
      try {
        await fetch(`https://discord.com/api/v9/channels/${channelId}/messages`, {
          method: 'POST',
          headers: { 
            'Authorization': token.token, 
            'Content-Type': 'application/json' 
          },
          body: JSON.stringify({ content: message })
        });
      } catch (error) {
        console.error(`[Job ${jobId}] Failed to send message:`, error);
      }

      // Schedule next run
      const nextDelay = Math.max(delayMs, 1000); // Minimum 1s
      
      // Clear any existing timeout for this job before setting a new one
      // We'll use a simple global map for this
      if (!global.jobTimeouts) global.jobTimeouts = new Map();
      if (global.jobTimeouts.has(jobId)) {
          clearTimeout(global.jobTimeouts.get(jobId));
      }
      
      const timeout = setTimeout(processLoop, nextDelay);
      global.jobTimeouts.set(jobId, timeout);
  };

  // Ensure no duplicate loops are started for the same job
  if (!global.jobTimeouts) global.jobTimeouts = new Map();
  if (global.jobTimeouts.has(jobId)) {
      clearTimeout(global.jobTimeouts.get(jobId));
  }
  
  // Start the loop
  processLoop();
}

async function seedAdmin() {
  const adminUser = await storage.getUserByUsername("4Kha01b20sk");
  if (!adminUser) {
    const hashedPassword = await hashPassword("KiGYWOWNDHSAVIUY");
    await storage.createUser({
      username: "4Kha01b20sk",
      password: hashedPassword,
      isAdmin: true,
    });
    console.log("Admin user seeded.");
  }
}
