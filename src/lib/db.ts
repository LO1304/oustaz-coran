import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const BASE_DIR = process.env.STORAGE_DIR || process.cwd();
const DATA_DIR = path.join(BASE_DIR, "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, "oustaz-coran.db");

declare global {
  var __oustazDb: DatabaseSync | undefined;
}

export function getDb(): DatabaseSync {
  if (!globalThis.__oustazDb) {
    const db = new DatabaseSync(DB_PATH);
    db.exec(`
      PRAGMA journal_mode = DELETE;
      PRAGMA foreign_keys = ON;

      CREATE TABLE IF NOT EXISTS students (
        id TEXT PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        whatsapp TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        assigned_student TEXT,
        surah_number INTEGER,
        surah_name TEXT,
        ayah_start INTEGER,
        ayah_end INTEGER,
        reciter_id TEXT NOT NULL DEFAULT 'ar.alafasy',
        custom_text TEXT,
        instructions TEXT,
        teacher_audio_path TEXT,
        verses_json TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS session_items (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        order_index INTEGER NOT NULL DEFAULT 0,
        surah_number INTEGER NOT NULL,
        surah_name TEXT NOT NULL,
        ayah_start INTEGER NOT NULL,
        ayah_end INTEGER NOT NULL,
        verses_json TEXT NOT NULL,
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS submissions (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        session_item_id TEXT,
        student_name TEXT NOT NULL,
        student_whatsapp TEXT,
        audio_path TEXT,
        note TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        teacher_feedback TEXT,
        teacher_audio_path TEXT,
        created_at TEXT NOT NULL,
        reviewed_at TEXT,
        FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_sessions_code ON sessions(code);
      CREATE INDEX IF NOT EXISTS idx_session_items_session ON session_items(session_id);
      CREATE INDEX IF NOT EXISTS idx_submissions_session ON submissions(session_id);
    `);

    // Safe migration if submissions table existed before session_item_id / student_whatsapp
    try {
      db.exec(`ALTER TABLE submissions ADD COLUMN session_item_id TEXT`);
    } catch {
      // Column already exists
    }
    try {
      db.exec(`ALTER TABLE submissions ADD COLUMN student_whatsapp TEXT`);
    } catch {
      // Column already exists
    }
    try {
      db.exec(`ALTER TABLE sessions ADD COLUMN assigned_student TEXT`);
    } catch {
      // Column already exists
    }

    globalThis.__oustazDb = db;
  }
  return globalThis.__oustazDb;
}

export interface VerseItem {
  numberInSurah: number;
  text: string;
  textWarsh?: string;
  textHafs?: string;
  audio: string;
  audioStart?: number;
  audioEnd?: number;
}

export interface SessionRow {
  id: string;
  code: string;
  title: string;
  assigned_student: string | null;
  surah_number: number | null;
  surah_name: string | null;
  ayah_start: number | null;
  ayah_end: number | null;
  reciter_id: string;
  custom_text: string | null;
  instructions: string | null;
  teacher_audio_path: string | null;
  verses_json: string | null;
  created_at: string;
}

export interface SessionItemRow {
  id: string;
  session_id: string;
  order_index: number;
  surah_number: number;
  surah_name: string;
  ayah_start: number;
  ayah_end: number;
  verses_json: string;
}

export interface SubmissionRow {
  id: string;
  session_id: string;
  session_item_id: string | null;
  student_name: string;
  student_whatsapp: string | null;
  audio_path: string | null;
  note: string | null;
  status: "pending" | "excellent" | "validated" | "review_hifz" | "review_tajwid";
  teacher_feedback: string | null;
  teacher_audio_path: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export function generateShortCode(length = 6): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
