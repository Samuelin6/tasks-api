const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

/**
 * Crea (o abre) la base de datos SQLite y asegura que el esquema exista.
 * Usa el módulo SQLite integrado en Node.js: sin dependencias nativas que compilar.
 * @param {string} dbPath Ruta del archivo, o ':memory:' para una BD en memoria (tests).
 */
function createDatabase(dbPath = process.env.DB_PATH || './data/tasks.db') {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(dbPath)), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      title        TEXT    NOT NULL,
      description  TEXT,
      is_completed INTEGER NOT NULL DEFAULT 0,
      created_at   TEXT    NOT NULL,
      updated_at   TEXT    NOT NULL
    )
  `);

  return db;
}

module.exports = { createDatabase };
