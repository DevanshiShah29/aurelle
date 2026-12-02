import { DatabaseSync } from 'node:sqlite'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import { poolOptions } from '../server/neon.mjs'

const { Pool } = pg
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DB_PATH = process.env.AURELLE_DB ?? path.join(ROOT, 'data', 'aurelle.db')

for (const file of ['.env.local', '.env']) {
  const filePath = path.join(ROOT, file)
  if (!existsSync(filePath)) continue
  try {
    process.loadEnvFile(filePath)
  } catch {
    // Ignore optional env files.
  }
}

const DATABASE_URL = process.env.DATABASE_URL?.trim()
if (!DATABASE_URL) {
  console.error('DATABASE_URL is required to sync SQLite from Neon.')
  process.exit(1)
}

async function main() {
  mkdirSync(path.dirname(DB_PATH), { recursive: true })
  const pool = new Pool(poolOptions(DATABASE_URL, 2))

  try {
    const stateRes = await pool.query(
      "SELECT id, data, revision, updated_at FROM aurelle_state WHERE id = 'main'",
    )
    const imagesRes = await pool.query(
      'SELECT id, mime, bytes, byte_size, kind, label, source_url, page_url, credit, width, height, created_at FROM aurelle_images',
    )
    const historyRes = await pool.query(
      "SELECT data, created_at FROM aurelle_state_history WHERE state_id = 'main' ORDER BY id ASC",
    )

    const db = new DatabaseSync(DB_PATH)
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 3000;
      CREATE TABLE IF NOT EXISTS app_state (
        id TEXT PRIMARY KEY,
        json TEXT NOT NULL,
        bytes INTEGER NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS state_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        json TEXT NOT NULL,
        bytes INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS aurelle_images (
        id TEXT PRIMARY KEY,
        mime TEXT NOT NULL,
        bytes BLOB NOT NULL,
        byte_size INTEGER NOT NULL,
        kind TEXT,
        label TEXT,
        source_url TEXT,
        page_url TEXT,
        credit TEXT,
        width INTEGER,
        height INTEGER,
        created_at TEXT NOT NULL
      );
    `)

    db.exec('BEGIN IMMEDIATE')
    try {
      db.exec('DELETE FROM aurelle_images')
      const insertImg = db.prepare(`
        INSERT INTO aurelle_images (id, mime, bytes, byte_size, kind, label, source_url, page_url, credit, width, height, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      for (const row of imagesRes.rows) {
        insertImg.run(
          row.id,
          row.mime,
          row.bytes,
          row.byte_size,
          row.kind ?? null,
          row.label ?? null,
          row.source_url ?? null,
          row.page_url ?? null,
          row.credit ?? null,
          row.width ?? null,
          row.height ?? null,
          new Date(row.created_at).toISOString(),
        )
      }

      if (stateRes.rows[0]) {
        const row = stateRes.rows[0]
        const json = JSON.stringify(row.data)
        const bytes = Buffer.byteLength(json)
        db.exec('DELETE FROM app_state')
        db.prepare(
          'INSERT INTO app_state (id, json, bytes, revision, updated_at) VALUES (?, ?, ?, ?, ?)',
        ).run(row.id, json, bytes, Number(row.revision), new Date(row.updated_at).toISOString())
      }

      db.exec('DELETE FROM state_history')
      const insertHist = db.prepare(
        'INSERT INTO state_history (json, bytes, created_at) VALUES (?, ?, ?)',
      )
      for (const row of historyRes.rows) {
        const json = JSON.stringify(row.data)
        insertHist.run(json, Buffer.byteLength(json), new Date(row.created_at).toISOString())
      }

      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }

    db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
    db.exec('VACUUM')
    db.close()

    console.log(
      `Synced SQLite (${DB_PATH}): ${imagesRes.rows.length} images, ${historyRes.rows.length} history snapshots.`,
    )
  } finally {
    await pool.end()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
