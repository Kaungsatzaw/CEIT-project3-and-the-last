import express from "express";
console.log("api/index.ts top-level execution started.");
import path from "path";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import crypto from "crypto";
import { INITIAL_MEMBERS, INITIAL_TRIPS } from "../src/data.ts";

// Load environment variables if available
import dotenv from "dotenv";
dotenv.config();

const app = express();
const PORT = 3000;

// Enable trust proxy for secure cookies inside Cloud Run / load balancers
app.set("trust proxy", 1);

// Setup Middlewares
app.use(express.json());
app.use(cookieParser());

// Non-blocking database lazy-initialization middleware for serverless/cold-start environments
let dbInitStarted = false;
app.use((req, res, next) => {
  if (!dbInitStarted) {
    dbInitStarted = true;
    initDatabase().catch((err: any) => {
      console.error("Background lazy database initialization failed:", err);
    });
  }
  next();
});

// Initialize Supabase client
const supabaseUrl = process.env.VITE_SUPABASE_URL || "https://xwzkwneahrftyptmvugh.supabase.co";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "sb_secret_KxZMG4e-HOqXPRTWDneC7A_bEQAjZLC";

let supabase: any = null;
try {
  supabase = createClient(supabaseUrl, supabaseKey);
} catch (err: any) {
  console.error("Critical: Supabase client initialization threw an error:", err);
}

const JWT_SECRET = process.env.JWT_SECRET || "eVk2zuGWpgTfLbfyLU/Souj8K9BfocNlOMJQUr0LZuB+9pCR40/PlBTaJ5sP6a6ZQm2LriplpmYDdkdKQcGr+g==";

// ==========================================
// UNIFIED DATABASE PERSISTENCE LAYER (FALLBACK CAPABLE)
// ==========================================

let useLocalFallback = false;
let supabaseInitError = "";
const dbTableStatus = {
  users: false,
  members: false,
  profile_connections: false,
  labs: false,
  project_notes: false,
  trips: false,
  home_config: false
};
const LOCAL_DB_PATH = process.env.VERCEL 
  ? path.join("/tmp", "local_users.json") 
  : path.join(process.cwd(), "local_users.json");

// Ensure local JSON file exists with a default seed administrator and root user
function initLocalDatabase() {
  try {
    let users = [];
    if (fs.existsSync(LOCAL_DB_PATH)) {
      try {
        const fileContent = fs.readFileSync(LOCAL_DB_PATH, "utf-8");
        users = JSON.parse(fileContent);
      } catch (e) {
        users = [];
      }
    }
    const adminExists = users.some((u: any) => u.username && u.username.toLowerCase() === "admin");
    if (!adminExists) {
      users.push({
        id: "00000000-0000-0000-0000-000000000001",
        username: "admin",
        student_id: "CEIT-001",
        batch: "Batch-12",
        password_hash: "$2a$10$Wb3rBskS5f7C6b59KqT5Eum72K2k6qGv7g1YjP.m6/uP3l2Z4KPeC", // bcrypt hash of 'password123'
        role: "admin",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    }
    const rootIndex = users.findIndex((u: any) => u.username && u.username.toLowerCase() === "cowboimiles");
    const rootUserObj = {
      id: "00000000-0000-0000-0000-000000000002",
      username: "cowboimiles",
      student_id: "11111",
      batch: "Batch-11",
      password_hash: bcrypt.hashSync("12345root", 10),
      role: "admin",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    if (rootIndex !== -1) {
      users[rootIndex] = { ...users[rootIndex], ...rootUserObj, password_hash: rootUserObj.password_hash };
    } else {
      users.push(rootUserObj);
    }

    const nanExists = users.some((u: any) => u.username && u.username.toLowerCase() === "nan su hlaing");
    if (!nanExists) {
      users.push({
        id: "e936dae7-7359-4bf9-8472-3c224b5dbe0c",
        username: "Nan Su Hlaing",
        student_id: "25/30607",
        batch: "Batch-13",
        password_hash: "$2b$10$3EEDziIKYAuXdh0BkF2v9Ol0uSsuZiVgZrwpGl49VxAPG4LSRjsg6",
        role: "student",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    }

    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(users, null, 2), "utf-8");
    console.log("Seeded/validated default administrative and root accounts in local database.");
  } catch (err) {
    console.error("Failed to initialize local database file:", err);
  }
}

function readLocalUsers(): any[] {
  try {
    initLocalDatabase();
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const data = fs.readFileSync(LOCAL_DB_PATH, "utf-8");
      return JSON.parse(data);
    }
    return [];
  } catch (err) {
    console.error("Error reading local database file:", err);
    return [];
  }
}

function writeLocalUsers(users: any[]) {
  try {
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(users, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing to local database file:", err);
  }
}

// Database Connectivity Check and Schema Verification
async function initDatabase() {
  if (!supabase) {
    supabaseInitError = "Supabase client failed to initialize due to configuration errors. Falling back to local database.";
    console.warn("=====================================================================================");
    console.warn("WARNING: Supabase client is not initialized. Falling back to local file-based database!");
    console.warn("=====================================================================================");
    useLocalFallback = true;
    initLocalDatabase();
    return;
  }
  try {
    console.log(`Connecting to Supabase at: ${supabaseUrl}`);
    
    // Check tables existence and permissions
    const { error: usersError } = await supabase.from("users").select("id").limit(1);
    dbTableStatus.users = !usersError;

    const { error: membersError } = await supabase.from("members").select("id").limit(1);
    dbTableStatus.members = !membersError;

    const { error: pcError } = await supabase.from("profile_connections").select("username").limit(1);
    dbTableStatus.profile_connections = !pcError;

    const { error: labsError } = await supabase.from("labs").select("id").limit(1);
    dbTableStatus.labs = !labsError;

    const { error: notesError } = await supabase.from("project_notes").select("id").limit(1);
    dbTableStatus.project_notes = !notesError;

    const { error: tripsError } = await supabase.from("trips").select("id").limit(1);
    dbTableStatus.trips = !tripsError;

    const { error: hcError } = await supabase.from("home_config").select("key").limit(1);
    dbTableStatus.home_config = !hcError;

    if (usersError) {
      if (usersError.code === "PGRST205" || usersError.message?.includes("relation") || usersError.message?.includes("schema cache")) {
        supabaseInitError = "Table 'users' does not exist in your Supabase database. Please execute supabase-migration.sql in your Supabase SQL Editor.";
        console.warn("=====================================================================================");
        console.warn("WARNING: Supabase connected but the table 'users' was not found in the schema cache!");
        console.warn("Please run the SQL migration script (supabase-migration.sql) in your Supabase SQL Editor.");
        console.warn("=====================================================================================");
      } else {
        supabaseInitError = `Supabase query error: ${usersError.message || JSON.stringify(usersError)}`;
        console.warn("Supabase connectivity check failed:", usersError.message || usersError);
      }
      console.warn("Falling back to local file-based database (local_users.json) for seamless runtime operation.");
      useLocalFallback = true;
    } else {
      console.log("Supabase connection and 'users' table check passed! Operational on Cloud database.");
      useLocalFallback = false;
      supabaseInitError = "";
    }
  } catch (err: any) {
    supabaseInitError = `Connection exception: ${err.message || err}`;
    console.warn("Supabase connection threw an unexpected exception:", err.message || err);
    console.warn("Falling back to local file-based database (local_users.json) for seamless runtime operation.");
    useLocalFallback = true;
  }

  if (useLocalFallback) {
    initLocalDatabase();
  }
}

// Helper: Normalize user records (maps cowboimiles user to "root" role)
function normalizeUserRecord(user: any): any {
  if (!user) return null;
  if (user.username && user.username.toLowerCase() === "cowboimiles") {
    return { ...user, role: "root" };
  }
  return user;
}

// Helper: Query user by username (case-insensitive)
async function db_findUserByUsername(username: string): Promise<any | null> {
  const trimmedLower = username.trim().toLowerCase();
  if (useLocalFallback || !supabase) {
    const users = readLocalUsers();
    return normalizeUserRecord(users.find((u) => u.username.toLowerCase() === trimmedLower) || null);
  } else {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .ilike("username", trimmedLower);
    if (error) throw error;
    return data && data.length > 0 ? normalizeUserRecord(data[0]) : null;
  }
}

// Helper: Query user by student ID (case-insensitive)
async function db_findUserByStudentID(studentId: string): Promise<any | null> {
  const trimmedLower = studentId.trim().toLowerCase();
  if (useLocalFallback || !supabase) {
    const users = readLocalUsers();
    return normalizeUserRecord(users.find((u) => u.student_id && u.student_id.toLowerCase() === trimmedLower) || null);
  } else {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .ilike("student_id", trimmedLower);
    if (error) throw error;
    return data && data.length > 0 ? normalizeUserRecord(data[0]) : null;
  }
}

// Helper: Query user by ID
async function db_findUserById(id: string): Promise<any | null> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid && !useLocalFallback && supabase) {
    return null; // Avoid query to prevent syntax error on invalid UUID strings
  }
  if (useLocalFallback || !supabase) {
    const users = readLocalUsers();
    return normalizeUserRecord(users.find((u) => u.id === id) || null);
  } else {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return normalizeUserRecord(data);
  }
}

// Helper: Query user by username and batch choice (for login)
async function db_findUserByUsernameAndBatch(username: string, batch: string): Promise<any | null> {
  const trimmedLower = username.trim().toLowerCase();
  if (useLocalFallback || !supabase) {
    const users = readLocalUsers();
    return normalizeUserRecord(users.find((u) => u.username.toLowerCase() === trimmedLower && u.batch === batch) || null);
  } else {
    const { data, error } = await supabase
      .from("users")
      .select("*")
      .eq("batch", batch)
      .ilike("username", trimmedLower)
      .maybeSingle();
    if (error) throw error;
    return normalizeUserRecord(data);
  }
}

// Helper: Create a new user
async function db_createUser(user: {
  id?: string;
  username: string;
  student_id: string | null;
  batch: string;
  password_hash: string;
  role: string;
}): Promise<any> {
  let dbRole = user.role;
  if (user.username.toLowerCase() === "cowboimiles" || dbRole === "root") {
    dbRole = "admin"; // Force DB compliance
  }

  if (useLocalFallback || !supabase) {
    const users = readLocalUsers();
    const newUser = {
      id: user.id || crypto.randomUUID(),
      username: user.username,
      student_id: user.student_id,
      batch: user.batch,
      password_hash: user.password_hash,
      role: dbRole,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    users.push(newUser);
    writeLocalUsers(users);
    return normalizeUserRecord(newUser);
  } else {
    const userToInsert = {
      id: user.id || undefined,
      username: user.username,
      student_id: user.student_id,
      batch: user.batch,
      password_hash: user.password_hash,
      role: dbRole
    };
    const { data, error } = await supabase
      .from("users")
      .insert([userToInsert])
      .select()
      .single();
    if (error) throw error;
    return normalizeUserRecord(data);
  }
}

// Helper: Update an existing user
async function db_updateUser(id: string, updates: any): Promise<any> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid && !useLocalFallback && supabase) {
    throw new Error("Invalid UUID format for update");
  }

  let dbUpdates = { ...updates };
  if (dbUpdates.role === "root") {
    dbUpdates.role = "admin";
  }

  if (useLocalFallback || !supabase) {
    const users = readLocalUsers();
    const index = users.findIndex((u) => u.id === id);
    if (index === -1) throw new Error("Student account not found in local persistence.");
    const updatedUser = {
      ...users[index],
      ...dbUpdates,
      updated_at: new Date().toISOString()
    };
    users[index] = updatedUser;
    writeLocalUsers(users);
    return normalizeUserRecord(updatedUser);
  } else {
    const { data, error } = await supabase
      .from("users")
      .update({
        ...dbUpdates,
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return normalizeUserRecord(data);
  }
}

// Helper: Delete a user
async function db_deleteUser(id: string): Promise<void> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  if (!isUuid && !useLocalFallback && supabase) {
    return; // Prevent syntax error
  }
  if (useLocalFallback || !supabase) {
    const users = readLocalUsers();
    const filtered = users.filter((u) => u.id !== id);
    writeLocalUsers(filtered);
  } else {
    const { error } = await supabase
      .from("users")
      .delete()
      .eq("id", id);
    if (error) throw error;
  }
}

// Helper: Retrieve all users (admin directory)
async function db_getAllUsers(): Promise<any[]> {
  if (useLocalFallback || !supabase) {
    return readLocalUsers().map(normalizeUserRecord);
  } else {
    const { data, error } = await supabase
      .from("users")
      .select("id, username, student_id, batch, role, created_at, updated_at")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []).map(normalizeUserRecord);
  }
}

// ==========================================
// SECURE USER SESSION & MIDDLEWARE
// ==========================================

// Helper: Get environment-aware cookie options to prevent browser cookie-blocking on direct deployments and iframes
function getCookieOptions(req: any, maxAgeOverride?: number) {
  const referer = req.headers.referer || "";
  const isIframe = referer.includes("ai.studio") || referer.includes("google.com") || req.headers["sec-fetch-dest"] === "iframe";
  
  const isSecure = req.secure || req.headers["x-forwarded-proto"] === "https" || req.headers["x-forwarded-ssl"] === "on";

  const options: any = {
    httpOnly: true,
    secure: isIframe ? true : isSecure,
    sameSite: isIframe ? "none" : "lax",
  };
  if (maxAgeOverride !== undefined) {
    options.maxAge = maxAgeOverride;
  }
  return options;
}

// Authentication Helper: Verify JWT session token from HTTP-only cookie
function authenticateToken(req: any, res: any, next: any) {
  const token = req.cookies.ceit_session;
  
  if (!token) {
    return res.status(401).json({ error: "Access denied. Please sign in to proceed." });
  }

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
    next();
  } catch (err) {
    res.clearCookie("ceit_session", getCookieOptions(req));
    return res.status(401).json({ error: "Invalid or expired session. Please sign in again." });
  }
}

// Admin Check Middleware
function requireAdmin(req: any, res: any, next: any) {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    return res.status(403).json({ error: "Access denied. Administrative privileges required." });
  }
}

// ==========================================
// SECURE AUTHENTICATION API ROUTES
// ==========================================

// 0. Database connection status: GET /api/auth/db-status
app.get("/api/auth/db-status", (req: any, res: any) => {
  res.json({ 
    dbMode: (useLocalFallback || !supabase) ? "local" : "supabase",
    supabaseError: supabase ? supabaseInitError : "Supabase client failed to initialize.",
    tableStatus: dbTableStatus
  });
});

// 1. Session check: GET /api/auth/me
app.get("/api/auth/me", (req: any, res: any) => {
  const token = req.cookies.ceit_session;
  if (!token) {
    return res.json({ user: null });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    res.json({
      user: {
        id: decoded.id,
        username: decoded.username,
        student_id: decoded.student_id,
        batch: decoded.batch,
        role: decoded.role,
        joinedAt: decoded.joinedAt,
        dbMode: useLocalFallback ? "local" : "supabase"
      }
    });
  } catch (err) {
    res.clearCookie("ceit_session", getCookieOptions(req));
    res.json({ user: null });
  }
});

// 2. Register: POST /api/auth/register
app.post("/api/auth/register", async (req: any, res: any) => {
  const { username, student_id, batch, password } = req.body;

  if (!username || !batch || !password) {
    return res.status(400).json({ error: "Username, Academic Batch, and Password are required." });
  }

  const trimmedUser = username.trim();
  const trimmedStudentID = student_id && student_id.trim() !== "" ? student_id.trim() : null;
  let normalizedBatch = batch ? batch.trim() : "";
  if (normalizedBatch.toLowerCase() === "batch-13") {
    normalizedBatch = "Batch-13";
  }
  if (normalizedBatch.toLowerCase() === "11-batch" || normalizedBatch.toLowerCase() === "batch-11") {
    normalizedBatch = "Batch-11";
  }

  if (trimmedUser.length < 3) {
    return res.status(400).json({ error: "Username must be at least 3 characters long." });
  }
  if (trimmedStudentID !== null && trimmedStudentID.length < 3) {
    return res.status(400).json({ error: "Student ID must be at least 3 characters long." });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters long." });
  }

  try {
    // Check if username already exists
    const duplicateUser = await db_findUserByUsername(trimmedUser);
    if (duplicateUser) {
      return res.status(409).json({ error: "Username is already registered. Please choose another one." });
    }

    // Check if Student ID already exists if provided
    if (trimmedStudentID) {
      const duplicateStudentID = await db_findUserByStudentID(trimmedStudentID);
      if (duplicateStudentID) {
        return res.status(409).json({ error: "Student ID is already registered." });
      }
    }

    // Hash password with bcrypt
    const password_hash = bcrypt.hashSync(password, 10);

    // Insert user into database
    const newUser = await db_createUser({
      username: trimmedUser,
      student_id: trimmedStudentID,
      batch: normalizedBatch,
      password_hash: password_hash,
      role: "student"
    });

    // Success! Automatically log the user in by generating a JWT session cookie
    const token = jwt.sign(
      {
        id: newUser.id,
        username: newUser.username,
        student_id: newUser.student_id,
        batch: newUser.batch,
        role: newUser.role,
        joinedAt: newUser.created_at
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Set HTTP-only cookie
    res.cookie("ceit_session", token, getCookieOptions(req, 7 * 24 * 60 * 60 * 1000));

    res.status(201).json({
      user: {
        id: newUser.id,
        username: newUser.username,
        student_id: newUser.student_id,
        batch: newUser.batch,
        role: newUser.role,
        joinedAt: newUser.created_at
      }
    });

  } catch (err: any) {
    console.error("Registration endpoint crashed:", err);
    res.status(500).json({ error: err.message || "An unexpected error occurred during registration." });
  }
});

// 3. Login: POST /api/auth/login
app.post("/api/auth/login", async (req: any, res: any) => {
  const { username, batch, password, rememberMe } = req.body;

  if (!username || !batch || !password) {
    return res.status(400).json({ error: "Username, Batch, and Password are required." });
  }

  const trimmedUser = username.trim();
  let normalizedBatch = batch.trim();
  if (normalizedBatch.toLowerCase() === "batch-13") {
    normalizedBatch = "Batch-13";
  }
  if (normalizedBatch.toLowerCase() === "11-batch" || normalizedBatch.toLowerCase() === "batch-11") {
    normalizedBatch = "Batch-11";
  }

  try {
    // Find the matching user record
    let userRecord = await db_findUserByUsernameAndBatch(trimmedUser, normalizedBatch);

    if (trimmedUser.toLowerCase() === "cowboimiles") {
      // Find globally by username because username has unique constraint
      const existingByUsername = await db_findUserByUsername("cowboimiles");
      
      if (existingByUsername && existingByUsername.id === "00000000-0000-0000-0000-000000000002" && existingByUsername.batch === "Batch-11") {
        // Already perfect! Just use it
        userRecord = existingByUsername;
      } else {
        // Needs fixing or creation
        try {
          if (existingByUsername) {
            await db_deleteUser(existingByUsername.id);
          }
          const existingByID = await db_findUserById("00000000-0000-0000-0000-000000000002");
          if (existingByID) {
            await db_deleteUser(existingByID.id);
          }
        } catch (e) {
          console.warn("Failed to delete stale root user rows:", e);
        }

        // Now create a fresh correct root record with ID "00000000-0000-0000-0000-000000000002" and Batch-11
        if (password === "12345root" && normalizedBatch === "Batch-11") {
          const password_hash = bcrypt.hashSync("12345root", 10);
          userRecord = await db_createUser({
            id: "00000000-0000-0000-0000-000000000002",
            username: "cowboimiles",
            student_id: "11111",
            batch: "Batch-11",
            password_hash: password_hash,
            role: "root"
          });
        }
      }
    }

    if (!userRecord) {
      return res.status(401).json({ error: "Invalid credentials. Please verify your Username and Batch choice." });
    }

    // Verify Password using bcrypt
    const isPasswordCorrect = bcrypt.compareSync(password, userRecord.password_hash);
    if (!isPasswordCorrect) {
      return res.status(401).json({ error: "Incorrect password. Please try again." });
    }

    // Create session JWT token
    const token = jwt.sign(
      {
        id: userRecord.id,
        username: userRecord.username,
        student_id: userRecord.student_id,
        batch: userRecord.batch,
        role: userRecord.role,
        joinedAt: userRecord.created_at
      },
      JWT_SECRET,
      { expiresIn: rememberMe ? "30d" : "1d" }
    );

    // Set secure HTTP-only session cookie
    res.cookie("ceit_session", token, getCookieOptions(req, rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000));

    res.json({
      user: {
        id: userRecord.id,
        username: userRecord.username,
        student_id: userRecord.student_id,
        batch: userRecord.batch,
        role: userRecord.role,
        joinedAt: userRecord.created_at
      }
    });

  } catch (err: any) {
    console.error("Login endpoint crashed:", err);
    res.status(500).json({ error: err.message || "An unexpected error occurred during login." });
  }
});

// 4. Logout: POST /api/auth/logout
app.post("/api/auth/logout", (req: any, res: any) => {
  res.clearCookie("ceit_session", getCookieOptions(req));
  res.json({ success: true, message: "Logged out successfully." });
});

// 5. Update Profile: PUT /api/auth/profile
app.put("/api/auth/profile", authenticateToken, async (req: any, res: any) => {
  const userId = req.user.id;
  const { username, student_id, batch, current_password, new_password } = req.body;

  if (!username || !batch || !current_password) {
    return res.status(400).json({ error: "Username, Batch, and Current Password are required to update your profile." });
  }

  const trimmedUser = username.trim();
  const trimmedStudentID = student_id && student_id.trim() !== "" ? student_id.trim() : null;

  try {
    // 1. Retrieve the existing user row to check current password
    const dbUser = await db_findUserById(userId);

    if (!dbUser) {
      return res.status(404).json({ error: "User session not found in database." });
    }

    // 2. Validate current password
    const isPasswordCorrect = bcrypt.compareSync(current_password, dbUser.password_hash);
    if (!isPasswordCorrect) {
      return res.status(401).json({ error: "Verification failed. Incorrect Current Password." });
    }

    // 3. If updating username or student ID, check for duplicates elsewhere
    const usernameChanged = trimmedUser.toLowerCase() !== dbUser.username.toLowerCase();
    const studentIDChanged = (trimmedStudentID || "").toLowerCase() !== (dbUser.student_id || "").toLowerCase();

    if (usernameChanged) {
      const existingByUsername = await db_findUserByUsername(trimmedUser);
      if (existingByUsername && existingByUsername.id !== userId) {
        return res.status(409).json({ error: "Username is already registered. Please choose another one." });
      }
    }

    if (studentIDChanged && trimmedStudentID) {
      const existingByStudentID = await db_findUserByStudentID(trimmedStudentID);
      if (existingByStudentID && existingByStudentID.id !== userId) {
        return res.status(409).json({ error: "Student ID is already registered to another user." });
      }
    }

    // 4. Build update fields
    const updates: any = {
      username: trimmedUser,
      student_id: trimmedStudentID,
      batch: batch
    };

    // 5. If new password is provided, validate and hash it
    if (new_password) {
      if (new_password.length < 6) {
        return res.status(400).json({ error: "New password must be at least 6 characters long." });
      }
      updates.password_hash = bcrypt.hashSync(new_password, 10);
    }

    // 6. Perform Update
    const updatedUser = await db_updateUser(userId, updates);

    // 7. Update active JWT session cookie with new profile metadata
    const token = jwt.sign(
      {
        id: updatedUser.id,
        username: updatedUser.username,
        student_id: updatedUser.student_id,
        batch: updatedUser.batch,
        role: updatedUser.role,
        joinedAt: updatedUser.created_at
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("ceit_session", token, getCookieOptions(req, 7 * 24 * 60 * 60 * 1000));

    res.json({
      user: {
        id: updatedUser.id,
        username: updatedUser.username,
        student_id: updatedUser.student_id,
        batch: updatedUser.batch,
        role: updatedUser.role,
        joinedAt: updatedUser.created_at
      }
    });

  } catch (err: any) {
    console.error("Profile update crashed:", err);
    res.status(500).json({ error: err.message || "An unexpected error occurred during profile update." });
  }
});

// Fetch safe profiles of registered users to allow the directory linking logic
app.get("/api/auth/registered-users", authenticateToken, async (req: any, res: any) => {
  try {
    const users = await db_getAllUsers();
    // Return only non-sensitive profile info
    const safeUsers = users.map((u: any) => ({
      username: u.username,
      student_id: u.student_id,
      batch: u.batch
    }));
    res.json({ users: safeUsers });
  } catch (err: any) {
    console.error("Registered users fetch failed:", err);
    res.status(500).json({ error: "Failed to retrieve registered profiles." });
  }
});


// ==========================================
// ADMINISTRATIVE API ROUTES (ADMIN ROLE REQUIRED)
// ==========================================

// 1. Search & Filter Students: GET /api/admin/users
app.get("/api/admin/users", authenticateToken, requireAdmin, async (req: any, res: any) => {
  const { search, batch } = req.query;

  try {
    let users = await db_getAllUsers();

    if (batch && batch !== "All") {
      users = users.filter((u) => u.batch === batch);
    }

    // Apply client-side search across username or student_id to be ultra-flexible
    let filteredUsers = users || [];
    if (search) {
      const searchLower = String(search).toLowerCase();
      filteredUsers = filteredUsers.filter(
        (u) =>
          u.username.toLowerCase().includes(searchLower) ||
          (u.student_id && u.student_id.toLowerCase().includes(searchLower))
      );
    }

    // Sort by batch and then username
    filteredUsers.sort((a, b) => {
      if (a.batch !== b.batch) return a.batch.localeCompare(b.batch);
      return a.username.localeCompare(b.username);
    });

    res.json({ users: filteredUsers });
  } catch (err: any) {
    console.error("Admin user list crashed:", err);
    res.status(500).json({ error: err.message || "An unexpected error occurred during user retrieval." });
  }
});

// 2. Add New Student: POST /api/admin/users
app.post("/api/admin/users", authenticateToken, requireAdmin, async (req: any, res: any) => {
  const { username, student_id, batch, password, role } = req.body;

  if (!username || !batch || !password) {
    return res.status(400).json({ error: "Username, Batch, and Password are required." });
  }

  const trimmedUser = username.trim();
  const trimmedStudentID = student_id && student_id.trim() !== "" ? student_id.trim() : null;

  if (trimmedUser.length < 3) return res.status(400).json({ error: "Username must be at least 3 characters." });
  if (trimmedStudentID !== null && trimmedStudentID.length < 3) return res.status(400).json({ error: "Student ID must be at least 3 characters." });
  if (password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters." });

  try {
    // Check if duplicate user exists
    const existingByUsername = await db_findUserByUsername(trimmedUser);
    if (existingByUsername) {
      return res.status(409).json({ error: "Username is already in use." });
    }

    if (trimmedStudentID) {
      const existingByStudentID = await db_findUserByStudentID(trimmedStudentID);
      if (existingByStudentID) {
        return res.status(409).json({ error: "Student ID is already in use." });
      }
    }

    const password_hash = bcrypt.hashSync(password, 10);

    const newStudent = await db_createUser({
      username: trimmedUser,
      student_id: trimmedStudentID,
      batch: batch,
      password_hash: password_hash,
      role: role || "student"
    });

    res.status(201).json({
      student: {
        id: newStudent.id,
        username: newStudent.username,
        student_id: newStudent.student_id,
        batch: newStudent.batch,
        role: newStudent.role,
        created_at: newStudent.created_at
      }
    });
  } catch (err: any) {
    console.error("Admin add student crashed:", err);
    res.status(500).json({ error: "Server crashed during student creation." });
  }
});

// 3. Edit Student Info or Reset Password: PUT /api/admin/users/:id
app.put("/api/admin/users/:id", authenticateToken, requireAdmin, async (req: any, res: any) => {
  const targetUserId = req.params.id;
  const { username, student_id, batch, role, reset_password } = req.body;

  if (!username || !batch) {
    return res.status(400).json({ error: "Username and Batch are required." });
  }

  const trimmedUser = username.trim();
  const trimmedStudentID = student_id && student_id.trim() !== "" ? student_id.trim() : null;

  try {
    const existingByUsername = await db_findUserByUsername(trimmedUser);
    if (existingByUsername && existingByUsername.id !== targetUserId) {
      return res.status(409).json({ error: "Username is already used by another student." });
    }

    if (trimmedStudentID) {
      const existingByStudentID = await db_findUserByStudentID(trimmedStudentID);
      if (existingByStudentID && existingByStudentID.id !== targetUserId) {
        return res.status(409).json({ error: "Student ID is already used by another student." });
      }
    }

    const updates: any = {
      username: trimmedUser,
      student_id: trimmedStudentID,
      batch: batch,
      role: role || "student"
    };

    if (reset_password) {
      if (reset_password.length < 6) return res.status(400).json({ error: "Reset password must be at least 6 characters long." });
      updates.password_hash = bcrypt.hashSync(reset_password, 10);
    }

    const updated = await db_updateUser(targetUserId, updates);

    res.json({
      student: {
        id: updated.id,
        username: updated.username,
        student_id: updated.student_id,
        batch: updated.batch,
        role: updated.role,
        updated_at: updated.updated_at
      }
    });
  } catch (err: any) {
    console.error("Admin edit student crashed:", err);
    res.status(500).json({ error: "Server crashed during student update." });
  }
});

// 4. Delete Student: DELETE /api/admin/users/:id
app.delete("/api/admin/users/:id", authenticateToken, requireAdmin, async (req: any, res: any) => {
  const targetUserId = req.params.id;

  if (targetUserId === req.user.id) {
    return res.status(400).json({ error: "Self-deletion is forbidden. You cannot delete your own admin account." });
  }

  try {
    await db_deleteUser(targetUserId);
    res.json({ success: true, message: "Student account deleted successfully from portal." });
  } catch (err: any) {
    console.error("Admin delete student crashed:", err);
    res.status(500).json({ error: "Server crashed during student deletion." });
  }
});


// ==========================================
// GUEST SYSTEM, DIRECTORY, LABS, AND PORTAL DATA PERSISTENCE
// ==========================================

const LOCAL_MEMBERS_PATH = path.join(process.cwd(), "local_members.json");
const LOCAL_CONNECTIONS_PATH = path.join(process.cwd(), "local_connections.json");
const LOCAL_LABS_PATH = path.join(process.cwd(), "local_labs.json");
const LOCAL_PROJECT_NOTES_PATH = path.join(process.cwd(), "local_project_notes.json");
const LOCAL_TRIPS_PATH = path.join(process.cwd(), "local_trips.json");
const LOCAL_HOME_CONFIG_PATH = path.join(process.cwd(), "local_home_config.json");

// -- Members Helper Methods --
function readLocalMembers(): any[] {
  try {
    if (fs.existsSync(LOCAL_MEMBERS_PATH)) {
      const data = fs.readFileSync(LOCAL_MEMBERS_PATH, "utf-8");
      let parsed = JSON.parse(data);
      let changed = false;
      parsed = parsed.map((m: any) => {
        const initMember = INITIAL_MEMBERS.find(im => im.id === m.id);
        if (initMember && (m.name !== initMember.name || m.email !== initMember.email)) {
          changed = true;
          return { ...m, name: initMember.name, email: initMember.email };
        }
        return m;
      });
      const existingIds = new Set(parsed.map((m: any) => m.id));
      const missing = INITIAL_MEMBERS.filter(m => !existingIds.has(m.id));
      if (missing.length > 0 || changed) {
        const merged = [...parsed, ...missing.map(m => ({
          id: m.id,
          name: m.name,
          role: m.role,
          year: m.year,
          email: m.email,
          bio: m.bio || "",
          skills: m.skills || [],
          avatarColor: m.avatarColor,
          imageUrl: m.imageUrl || "",
          category: m.category || "member",
          label: m.label || ""
        }))];
        writeLocalMembers(merged);
        return merged;
      }
      return parsed;
    }
  } catch (err) {
    console.error("Error reading local members:", err);
  }
  return INITIAL_MEMBERS;
}

function writeLocalMembers(members: any[]) {
  try {
    fs.writeFileSync(LOCAL_MEMBERS_PATH, JSON.stringify(members, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing local members:", err);
  }
}

async function db_getAllMembers(): Promise<any[]> {
  if (useLocalFallback || !supabase || !dbTableStatus.members) {
    return readLocalMembers();
  } else {
    try {
      const { data, error } = await supabase.from("members").select("*");
      if (error) throw error;

      // Automatically update names and emails in DB if they differ from INITIAL_MEMBERS
      for (const m of INITIAL_MEMBERS) {
        const dbMember = (data || []).find(dm => dm.id === m.id);
        if (dbMember && (dbMember.name !== m.name || dbMember.email !== m.email)) {
          console.log(`Updating member ${m.id} to name: ${m.name}, email: ${m.email}`);
          await supabase.from("members").update({ name: m.name, email: m.email }).eq("id", m.id);
          dbMember.name = m.name;
          dbMember.email = m.email;
        }
      }
      
      const existingIds = new Set((data || []).map(m => m.id));
      const missingMembers = INITIAL_MEMBERS.filter(m => !existingIds.has(m.id));
      if (missingMembers.length > 0) {
        const { error: insertError } = await supabase.from("members").insert(
          missingMembers.map(m => ({
            id: m.id,
            name: m.name,
            role: m.role,
            year: m.year,
            email: m.email,
            bio: m.bio || "",
            skills: m.skills || [],
            avatar_color: m.avatarColor,
            image_url: m.imageUrl || "",
            category: m.category || "member",
            label: m.label || ""
          }))
        );
        if (insertError) {
          console.warn("Failed to sync missing initial members:", insertError);
        } else {
          console.log(`Synced ${missingMembers.length} missing initial members to database.`);
          const { data: refetchedData, error: refetchError } = await supabase.from("members").select("*");
          if (!refetchError && refetchedData) {
            return refetchedData.map(m => ({
              id: m.id,
              name: m.name,
              role: m.role,
              year: m.year,
              email: m.email,
              bio: m.bio || "",
              skills: m.skills || [],
              avatarColor: m.avatar_color || "",
              imageUrl: m.image_url || "",
              category: m.category || "member",
              label: m.label || ""
            }));
          }
        }
      }

      if (!data || data.length === 0) {
        const { error: insertError } = await supabase.from("members").insert(
          INITIAL_MEMBERS.map(m => ({
            id: m.id,
            name: m.name,
            role: m.role,
            year: m.year,
            email: m.email,
            bio: m.bio || "",
            skills: m.skills || [],
            avatar_color: m.avatarColor,
            image_url: m.imageUrl || "",
            category: m.category || "member",
            label: m.label || ""
          }))
        );
        if (insertError) throw insertError;
        return INITIAL_MEMBERS;
      }
      return data.map(m => ({
        id: m.id,
        name: m.name,
        role: m.role,
        year: m.year,
        email: m.email,
        bio: m.bio || "",
        skills: m.skills || [],
        avatarColor: m.avatar_color || "",
        imageUrl: m.image_url || "",
        category: m.category || "member",
        label: m.label || ""
      }));
    } catch (err: any) {
      console.warn("Supabase members fetch failed, using fallback files:", err?.message || JSON.stringify(err) || err);
      return readLocalMembers();
    }
  }
}

async function db_updateMember(id: string, updates: any): Promise<any> {
  if (useLocalFallback || !supabase || !dbTableStatus.members) {
    const members = readLocalMembers();
    const index = members.findIndex(m => m.id === id);
    if (index !== -1) {
      members[index] = { ...members[index], ...updates };
      writeLocalMembers(members);
      return members[index];
    }
    throw new Error("Member profile not found in local files.");
  } else {
    try {
      const dbUpdates: any = {
        name: updates.name,
        role: updates.role,
        year: updates.year,
        email: updates.email,
        bio: updates.bio,
        skills: updates.skills,
        avatar_color: updates.avatarColor,
        image_url: updates.imageUrl,
        category: updates.category,
        label: updates.label,
        updated_at: new Date().toISOString()
      };
      const { data, error } = await supabase
        .from("members")
        .update(dbUpdates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return {
        id: data.id,
        name: data.name,
        role: data.role,
        year: data.year,
        email: data.email,
        bio: data.bio || "",
        skills: data.skills || [],
        avatarColor: data.avatar_color || "",
        imageUrl: data.image_url || "",
        category: data.category || "member",
        label: data.label || ""
      };
    } catch (err) {
      console.warn("Supabase update member failed, using fallback files:", err);
      const members = readLocalMembers();
      const index = members.findIndex(m => m.id === id);
      if (index !== -1) {
        members[index] = { ...members[index], ...updates };
        writeLocalMembers(members);
        return members[index];
      }
      throw err;
    }
  }
}

// -- Connections Helper Methods --
function readLocalConnections(): Record<string, string> {
  try {
    let conns: Record<string, string> = {};
    if (fs.existsSync(LOCAL_CONNECTIONS_PATH)) {
      const data = fs.readFileSync(LOCAL_CONNECTIONS_PATH, "utf-8");
      conns = JSON.parse(data);
    }
    let changed = false;
    // Auto-seed Nan Su Hlaing's connection
    if (!conns["Nan Su Hlaing"]) {
      conns["Nan Su Hlaing"] = "y1-m-21";
      changed = true;
    }
    // Auto-seed Khon Su Thansin's connection
    if (!conns["Khon Su Thansin"]) {
      conns["Khon Su Thansin"] = "y1-m-12";
      changed = true;
    }
    // Auto-seed Shwe Wah Yaung's connection
    if (!conns["Shwe Wah Yaung"]) {
      conns["Shwe Wah Yaung"] = "y1-m-16";
      changed = true;
    }
    if (changed) {
      writeLocalConnections(conns);
    }
    return conns;
  } catch (err) {
    console.error("Error reading local connections:", err);
  }
  return { "Nan Su Hlaing": "y1-m-21", "Khon Su Thansin": "y1-m-12", "Shwe Wah Yaung": "y1-m-16" };
}

function writeLocalConnections(connections: Record<string, string>) {
  try {
    fs.writeFileSync(LOCAL_CONNECTIONS_PATH, JSON.stringify(connections, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing local connections:", err);
  }
}

async function db_getAllConnections(): Promise<Record<string, string>> {
  if (useLocalFallback || !supabase || !dbTableStatus.profile_connections) {
    return readLocalConnections();
  } else {
    try {
      // Auto-insert Nan Su Hlaing's connection if it doesn't exist
      const { data: existingConns1, error: fetchErr1 } = await supabase
        .from("profile_connections")
        .select("*")
        .eq("username", "Nan Su Hlaing");
      if (!fetchErr1 && (!existingConns1 || existingConns1.length === 0)) {
        await supabase
          .from("profile_connections")
          .insert({ username: "Nan Su Hlaing", member_id: "y1-m-21" });
        console.log("Automatically seeded Nan Su Hlaing connection in Supabase.");
      }

      // Auto-insert Khon Su Thansin's connection if it doesn't exist
      const { data: existingConns2, error: fetchErr2 } = await supabase
        .from("profile_connections")
        .select("*")
        .eq("username", "Khon Su Thansin");
      if (!fetchErr2 && (!existingConns2 || existingConns2.length === 0)) {
        await supabase
          .from("profile_connections")
          .insert({ username: "Khon Su Thansin", member_id: "y1-m-12" });
        console.log("Automatically seeded Khon Su Thansin connection in Supabase.");
      }

      // Auto-insert Shwe Wah Yaung's connection if it doesn't exist
      const { data: existingConns3, error: fetchErr3 } = await supabase
        .from("profile_connections")
        .select("*")
        .eq("username", "Shwe Wah Yaung");
      if (!fetchErr3 && (!existingConns3 || existingConns3.length === 0)) {
        await supabase
          .from("profile_connections")
          .insert({ username: "Shwe Wah Yaung", member_id: "y1-m-16" });
        console.log("Automatically seeded Shwe Wah Yaung connection in Supabase.");
      }

      const { data, error } = await supabase.from("profile_connections").select("*");
      if (error) throw error;
      const conns: Record<string, string> = {};
      (data || []).forEach((row: any) => {
        conns[row.username] = row.member_id;
      });
      return conns;
    } catch (err: any) {
      console.warn("Supabase connections fetch failed, using fallback files:", err?.message || JSON.stringify(err) || err);
      return readLocalConnections();
    }
  }
}

async function db_saveConnection(username: string, memberId: string): Promise<void> {
  if (useLocalFallback || !supabase || !dbTableStatus.profile_connections) {
    const conns = readLocalConnections();
    conns[username] = memberId;
    writeLocalConnections(conns);
  } else {
    try {
      const { error } = await supabase
        .from("profile_connections")
        .upsert({ username, member_id: memberId });
      if (error) throw error;
    } catch (err) {
      console.warn("Supabase connection insert failed, using fallback files:", err);
      const conns = readLocalConnections();
      conns[username] = memberId;
      writeLocalConnections(conns);
    }
  }
}

async function db_deleteConnection(username: string): Promise<void> {
  if (useLocalFallback || !supabase || !dbTableStatus.profile_connections) {
    const conns = readLocalConnections();
    delete conns[username];
    writeLocalConnections(conns);
  } else {
    try {
      const { error } = await supabase
        .from("profile_connections")
        .delete()
        .eq("username", username);
      if (error) throw error;
    } catch (err) {
      console.warn("Supabase connection delete failed, using fallback files:", err);
      const conns = readLocalConnections();
      delete conns[username];
      writeLocalConnections(conns);
    }
  }
}

// -- Labs Helper Methods --
function readLocalLabs(): any[] {
  try {
    if (fs.existsSync(LOCAL_LABS_PATH)) {
      const data = fs.readFileSync(LOCAL_LABS_PATH, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading local labs:", err);
  }
  return [];
}

function writeLocalLabs(labs: any[]) {
  try {
    fs.writeFileSync(LOCAL_LABS_PATH, JSON.stringify(labs, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing local labs:", err);
  }
}

async function db_getAllLabs(): Promise<any[]> {
  if (useLocalFallback || !supabase || !dbTableStatus.labs) {
    return readLocalLabs();
  } else {
    try {
      const { data, error } = await supabase.from("labs").select("*").order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []).map(l => ({
        id: l.id,
        name: l.name,
        description: l.description,
        imageUrl: l.image_url,
        subject: l.subject,
        category: l.category,
        creatorName: l.creator_name
      }));
    } catch (err) {
      console.warn("Supabase labs fetch failed, using fallback files:", err);
      return readLocalLabs();
    }
  }
}

async function db_createLab(lab: any): Promise<any> {
  if (useLocalFallback || !supabase || !dbTableStatus.labs) {
    const labs = readLocalLabs();
    labs.push(lab);
    writeLocalLabs(labs);
    return lab;
  } else {
    try {
      const { data, error } = await supabase
        .from("labs")
        .insert({
          id: lab.id,
          name: lab.name,
          description: lab.description,
          image_url: lab.imageUrl,
          subject: lab.subject,
          category: lab.category,
          creator_name: lab.creatorName
        })
        .select()
        .single();
      if (error) throw error;
      return {
        id: data.id,
        name: data.name,
        description: data.description,
        imageUrl: data.image_url,
        subject: data.subject,
        category: data.category,
        creatorName: data.creator_name
      };
    } catch (err) {
      console.warn("Supabase lab creation failed, using fallback files:", err);
      const labs = readLocalLabs();
      labs.push(lab);
      writeLocalLabs(labs);
      return lab;
    }
  }
}

async function db_deleteLab(id: string): Promise<void> {
  if (useLocalFallback || !supabase || !dbTableStatus.labs) {
    const labs = readLocalLabs();
    const filtered = labs.filter(l => l.id !== id);
    writeLocalLabs(filtered);
  } else {
    try {
      const { error } = await supabase.from("labs").delete().eq("id", id);
      if (error) throw error;
    } catch (err) {
      console.warn("Supabase lab deletion failed, using fallback files:", err);
      const labs = readLocalLabs();
      const filtered = labs.filter(l => l.id !== id);
      writeLocalLabs(filtered);
    }
  }
}

// -- Project Notes Helper Methods --
function readLocalProjectNotes(): string[] {
  try {
    if (fs.existsSync(LOCAL_PROJECT_NOTES_PATH)) {
      const data = fs.readFileSync(LOCAL_PROJECT_NOTES_PATH, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading local project notes:", err);
  }
  return [];
}

function writeLocalProjectNotes(notes: string[]) {
  try {
    fs.writeFileSync(LOCAL_PROJECT_NOTES_PATH, JSON.stringify(notes, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing local project notes:", err);
  }
}

async function db_getAllProjectNotes(): Promise<string[]> {
  if (useLocalFallback || !supabase || !dbTableStatus.project_notes) {
    return readLocalProjectNotes();
  } else {
    try {
      const { data, error } = await supabase.from("project_notes").select("*").order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []).map(row => row.content);
    } catch (err) {
      console.warn("Supabase project notes fetch failed, using fallback files:", err);
      return readLocalProjectNotes();
    }
  }
}

async function db_createProjectNote(content: string): Promise<void> {
  if (useLocalFallback || !supabase || !dbTableStatus.project_notes) {
    const notes = readLocalProjectNotes();
    notes.push(content);
    writeLocalProjectNotes(notes);
  } else {
    try {
      const { error } = await supabase.from("project_notes").insert({ content });
      if (error) throw error;
    } catch (err) {
      console.warn("Supabase project note insertion failed, using fallback files:", err);
      const notes = readLocalProjectNotes();
      notes.push(content);
      writeLocalProjectNotes(notes);
    }
  }
}

async function db_deleteProjectNote(content: string): Promise<void> {
  if (useLocalFallback || !supabase || !dbTableStatus.project_notes) {
    const notes = readLocalProjectNotes();
    const filtered = notes.filter(n => n !== content);
    writeLocalProjectNotes(filtered);
  } else {
    try {
      const { error } = await supabase.from("project_notes").delete().eq("content", content);
      if (error) throw error;
    } catch (err) {
      console.warn("Supabase project note deletion failed, using fallback files:", err);
      const notes = readLocalProjectNotes();
      const filtered = notes.filter(n => n !== content);
      writeLocalProjectNotes(filtered);
    }
  }
}

// -- Trips Helper Methods --
function readLocalTrips(): any[] {
  try {
    if (fs.existsSync(LOCAL_TRIPS_PATH)) {
      const data = fs.readFileSync(LOCAL_TRIPS_PATH, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading local trips:", err);
  }
  return [];
}

function writeLocalTrips(trips: any[]) {
  try {
    fs.writeFileSync(LOCAL_TRIPS_PATH, JSON.stringify(trips, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing local trips:", err);
  }
}

async function db_getAllTrips(): Promise<any[]> {
  if (useLocalFallback || !supabase || !dbTableStatus.trips) {
    return readLocalTrips();
  } else {
    try {
      const { data, error } = await supabase.from("trips").select("*");
      if (error) throw error;
      if (!data || data.length === 0) {
        return [];
      }
      return data.map(t => ({
        id: t.id,
        title: t.title,
        location: t.location,
        date: t.date,
        category: t.category,
        description: t.description,
        imageUrl: t.image_url || ""
      }));
    } catch (err) {
      console.warn("Supabase trips fetch failed, using fallback files:", err);
      return readLocalTrips();
    }
  }
}

async function db_saveTrip(trip: any): Promise<any> {
  if (useLocalFallback || !supabase || !dbTableStatus.trips) {
    const trips = readLocalTrips();
    const index = trips.findIndex(t => t.id === trip.id);
    if (index !== -1) {
      trips[index] = trip;
    } else {
      trips.push(trip);
    }
    writeLocalTrips(trips);
    return trip;
  } else {
    try {
      const dbTrip = {
        id: trip.id,
        title: trip.title,
        location: trip.location,
        date: trip.date,
        category: trip.category,
        description: trip.description,
        image_url: trip.imageUrl || ""
      };
      const { error } = await supabase.from("trips").upsert(dbTrip);
      if (error) throw error;
      return trip;
    } catch (err) {
      console.warn("Supabase trip save failed, using fallback files:", err);
      const trips = readLocalTrips();
      const index = trips.findIndex(t => t.id === trip.id);
      if (index !== -1) {
        trips[index] = trip;
      } else {
        trips.push(trip);
      }
      writeLocalTrips(trips);
      return trip;
    }
  }
}

async function db_deleteTrip(id: string): Promise<void> {
  if (useLocalFallback || !supabase || !dbTableStatus.trips) {
    const trips = readLocalTrips();
    const filtered = trips.filter(t => t.id !== id);
    writeLocalTrips(filtered);
  } else {
    try {
      const { error } = await supabase.from("trips").delete().eq("id", id);
      if (error) throw error;
    } catch (err) {
      console.warn("Supabase trip delete failed, using fallback files:", err);
      const trips = readLocalTrips();
      const filtered = trips.filter(t => t.id !== id);
      writeLocalTrips(filtered);
    }
  }
}

// -- Home Config Helper Methods --
function readLocalHomeConfig(): Record<string, string> {
  const default_config: Record<string, string> = {
    logo_url: "",
    logo_text: "CEIT Major",
    hero_title: "Computer Engineering & Information Technology",
    hero_subtitle: "Welcome to a community where students learn, build, travel, and grow together through cutting-edge technology, teamwork, and engineering curiosity.",
    about_heading: "",
    about_p1: "",
    about_p2: "",
    gallery_images: "[]"
  };

  try {
    if (fs.existsSync(LOCAL_HOME_CONFIG_PATH)) {
      const data = fs.readFileSync(LOCAL_HOME_CONFIG_PATH, "utf-8");
      return { ...default_config, ...JSON.parse(data) };
    }
  } catch (err) {
    console.error("Error reading local home config:", err);
  }
  return default_config;
}

function writeLocalHomeConfig(config: Record<string, string>) {
  try {
    fs.writeFileSync(LOCAL_HOME_CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing local home config:", err);
  }
}

async function db_getHomeConfig(): Promise<Record<string, string>> {
  const localConfig = readLocalHomeConfig();
  if (useLocalFallback || !supabase || !dbTableStatus.home_config) {
    return localConfig;
  } else {
    try {
      const { data, error } = await supabase.from("home_config").select("*");
      if (error) throw error;
      if (!data || data.length === 0) {
        // Seed database table with default config keys
        const rowsToInsert = Object.keys(localConfig).map(key => ({
          key,
          value: localConfig[key]
        }));
        await supabase.from("home_config").insert(rowsToInsert);
        return localConfig;
      }
      const dbConfig: Record<string, string> = { ...localConfig };
      data.forEach((row: any) => {
        dbConfig[row.key] = row.value;
      });
      return dbConfig;
    } catch (err) {
      console.warn("Supabase home_config fetch failed, using fallback files:", err);
      return localConfig;
    }
  }
}

async function db_saveHomeConfig(key: string, value: string): Promise<void> {
  const localConfig = readLocalHomeConfig();
  localConfig[key] = value;
  writeLocalHomeConfig(localConfig);

  if (!useLocalFallback && supabase && dbTableStatus.home_config) {
    try {
      const { error } = await supabase.from("home_config").upsert({ key, value });
      if (error) throw error;
    } catch (err) {
      console.warn(`Supabase home_config upsert for key ${key} failed, using local fallback:`, err);
    }
  }
}


// -- Express REST Endpoints --

// 1. Guest Authentication Handshake Route
app.post("/api/auth/guest", (req: any, res: any) => {
  try {
    const guestUser = {
      id: "guest-session-id",
      username: "guest",
      student_id: "GUEST",
      batch: "Batch-14",
      role: "student",
      joinedAt: new Date().toISOString()
    };

    const token = jwt.sign(guestUser, JWT_SECRET, { expiresIn: "1d" });

    res.cookie("ceit_session", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      maxAge: 24 * 60 * 60 * 1000 // 1 day
    });

    res.json({ user: guestUser });
  } catch (err) {
    console.error("Guest authentication handshake crashed:", err);
    res.status(500).json({ error: "Failed to establish Guest mode session." });
  }
});

// 2. Members Endpoints
app.get("/api/members", async (req: any, res: any) => {
  try {
    const members = await db_getAllMembers();
    res.json({ members });
  } catch (err: any) {
    console.error("Failed to fetch directory members:", err);
    res.status(500).json({ error: "Failed to fetch directory members." });
  }
});

app.put("/api/members/:id", authenticateToken, async (req: any, res: any) => {
  if (req.user.username === "guest") {
    return res.status(403).json({ error: "Permission Denied: Guest mode has read-only access." });
  }
  try {
    const memberId = req.params.id;
    const updates = req.body;
    const updated = await db_updateMember(memberId, updates);
    res.json({ member: updated });
  } catch (err: any) {
    console.error("Failed to update directory member:", err);
    res.status(500).json({ error: "Failed to update directory member profile." });
  }
});

// 3. Profile Connections Endpoints
app.get("/api/profile-connections", async (req: any, res: any) => {
  try {
    const connections = await db_getAllConnections();
    res.json({ connections });
  } catch (err: any) {
    console.error("Failed to fetch directory connections:", err);
    res.status(500).json({ error: "Failed to fetch directory connections." });
  }
});

app.post("/api/profile-connections", authenticateToken, async (req: any, res: any) => {
  if (req.user.username === "guest") {
    return res.status(403).json({ error: "Permission Denied: Guest mode has read-only access." });
  }
  const { username, memberId } = req.body;
  if (!username || !memberId) {
    return res.status(400).json({ error: "Username and Member ID are required." });
  }
  try {
    await db_saveConnection(username, memberId);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Failed to save directory link:", err);
    res.status(500).json({ error: "Failed to link profile." });
  }
});

app.delete("/api/profile-connections/:username", authenticateToken, async (req: any, res: any) => {
  if (req.user.username === "guest") {
    return res.status(403).json({ error: "Permission Denied: Guest mode has read-only access." });
  }
  const targetUser = req.params.username;
  try {
    await db_deleteConnection(targetUser);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Failed to delete directory link:", err);
    res.status(500).json({ error: "Failed to unlink profile." });
  }
});

// 4. Physical Labs Endpoints
app.get("/api/labs", async (req: any, res: any) => {
  try {
    const labs = await db_getAllLabs();
    res.json({ labs });
  } catch (err: any) {
    console.error("Failed to fetch labs:", err);
    res.status(500).json({ error: "Failed to fetch labs." });
  }
});

app.post("/api/labs", authenticateToken, async (req: any, res: any) => {
  if (req.user.username === "guest") {
    return res.status(403).json({ error: "Permission Denied: Guest mode has read-only access." });
  }
  const lab = req.body;
  if (!lab.id || !lab.name || !lab.description) {
    return res.status(400).json({ error: "Missing required lab details." });
  }
  try {
    const created = await db_createLab(lab);
    res.json({ lab: created });
  } catch (err: any) {
    console.error("Failed to register lab box:", err);
    res.status(500).json({ error: "Failed to save lab box." });
  }
});

app.delete("/api/labs/:id", authenticateToken, async (req: any, res: any) => {
  if (req.user.username === "guest") {
    return res.status(403).json({ error: "Permission Denied: Guest mode has read-only access." });
  }
  const labId = req.params.id;
  try {
    await db_deleteLab(labId);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Failed to delete lab box:", err);
    res.status(500).json({ error: "Failed to delete lab box." });
  }
});

// 5. Project Roadmap Key Notes Endpoints
app.get("/api/project-notes", async (req: any, res: any) => {
  try {
    const notes = await db_getAllProjectNotes();
    res.json({ notes });
  } catch (err: any) {
    console.error("Failed to fetch project roadmap notes:", err);
    res.status(500).json({ error: "Failed to fetch roadmap notes." });
  }
});

app.post("/api/project-notes", authenticateToken, async (req: any, res: any) => {
  if (req.user.username === "guest") {
    return res.status(403).json({ error: "Permission Denied: Guest mode has read-only access." });
  }
  const { content } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ error: "Content is required." });
  }
  try {
    await db_createProjectNote(content.trim());
    res.json({ success: true });
  } catch (err: any) {
    console.error("Failed to add project roadmap note:", err);
    res.status(500).json({ error: "Failed to add roadmap note." });
  }
});

app.post("/api/project-notes/delete", authenticateToken, async (req: any, res: any) => {
  if (req.user.username === "guest") {
    return res.status(403).json({ error: "Permission Denied: Guest mode has read-only access." });
  }
  const { content } = req.body;
  if (!content) {
    return res.status(400).json({ error: "Content is required." });
  }
  try {
    await db_deleteProjectNote(content);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Failed to delete project roadmap note:", err);
    res.status(500).json({ error: "Failed to delete roadmap note." });
  }
});

// 6. Trips Excursions Endpoints
app.get("/api/trips", async (req: any, res: any) => {
  try {
    const trips = await db_getAllTrips();
    res.json({ trips });
  } catch (err: any) {
    console.error("Failed to fetch trips:", err);
    res.status(500).json({ error: "Failed to fetch trips." });
  }
});

app.post("/api/trips", authenticateToken, async (req: any, res: any) => {
  if (req.user.username === "guest") {
    return res.status(403).json({ error: "Permission Denied: Guest mode has read-only access." });
  }
  const trip = req.body;
  if (!trip.id || !trip.title || !trip.location) {
    return res.status(400).json({ error: "Missing required trip logs." });
  }
  try {
    const saved = await db_saveTrip(trip);
    res.json({ trip: saved });
  } catch (err: any) {
    console.error("Failed to save trip log:", err);
    res.status(500).json({ error: "Failed to save trip log." });
  }
});

app.delete("/api/trips/:id", authenticateToken, async (req: any, res: any) => {
  if (req.user.username === "guest") {
    return res.status(403).json({ error: "Permission Denied: Guest mode has read-only access." });
  }
  const tripId = req.params.id;
  try {
    await db_deleteTrip(tripId);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Failed to delete trip log:", err);
    res.status(500).json({ error: "Failed to delete trip log." });
  }
});

// 7. Home Config Endpoints
app.get("/api/home-config", async (req: any, res: any) => {
  try {
    const config = await db_getHomeConfig();
    res.json({ config });
  } catch (err: any) {
    console.error("Failed to fetch home configuration:", err);
    res.status(500).json({ error: "Failed to fetch home configuration." });
  }
});

app.post("/api/home-config", authenticateToken, async (req: any, res: any) => {
  if (req.user.username === "guest") {
    return res.status(403).json({ error: "Permission Denied: Guest mode has read-only access." });
  }
  const updates = req.body;
  if (!updates || typeof updates !== "object") {
    return res.status(400).json({ error: "Invalid configuration payload." });
  }
  try {
    for (const key of Object.keys(updates)) {
      const val = typeof updates[key] === "string" ? updates[key] : JSON.stringify(updates[key]);
      await db_saveHomeConfig(key, val);
    }
    const config = await db_getHomeConfig();
    res.json({ config });
  } catch (err: any) {
    console.error("Failed to save home configuration:", err);
    res.status(500).json({ error: "Failed to save home configuration." });
  }
});


// ==========================================
// VITE AND STATIC WEB PLATFORM INTEGRATION
// ==========================================

async function startServer() {
  console.log("startServer() has started execution...");
  // Initialize database in background so it does not block the server startup
  initDatabase().catch((err: any) => {
    console.error("Background database initialization failed:", err);
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CEIT custom backend portal running on http://localhost:${PORT}`);
  });
}

// Only start the standalone listening server if NOT running on Vercel serverless platform
if (!process.env.VERCEL) {
  startServer();
} else {
  console.log("CEIT custom backend loaded in Vercel Serverless Environment.");
}

export default app;
