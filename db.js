const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DB_PATH = path.join(__dirname, 'data.db');
const exists = fs.existsSync(DB_PATH);

const db = new Database(DB_PATH);

function prepareSchema() {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      hospitalId INTEGER,
      ambulanceId TEXT,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS hospitals (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      lat REAL,
      lng REAL,
      intensive_total INTEGER DEFAULT 0,
      intensive_available INTEGER DEFAULT 0,
      emergency_total INTEGER DEFAULT 0,
      emergency_available INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS ambulances (
      id TEXT PRIMARY KEY,
      lat REAL,
      lng REAL,
      status TEXT,
      destination TEXT
    );

    CREATE TABLE IF NOT EXISTS incidents (
      id INTEGER PRIMARY KEY,
      lat REAL,
      lng REAL,
      location TEXT,
      priority TEXT,
      type TEXT,
      comment TEXT,
      time TEXT,
      assignedTo TEXT
    );
  `);

  // If the DB already existed before we added assignedTo, ensure column exists
  try {
    const info = db.prepare("PRAGMA table_info(incidents)").all();
    const hasAssigned = info.some(c => c.name === 'assignedTo');
    if (!hasAssigned) {
      db.prepare('ALTER TABLE incidents ADD COLUMN assignedTo TEXT').run();
    }
  } catch (e) {
    console.warn('Failed to verify/add assignedTo column for incidents:', e && e.message);
  }
}

function seedDefaults() {
  // Seed users if empty
  const userCount = db.prepare('SELECT COUNT(1) as c FROM users').get().c;
  if (userCount === 0) {
    const insert = db.prepare('INSERT INTO users (name,email,password,role,hospitalId,ambulanceId,createdAt) VALUES (?,?,?,?,?,?,?)');
    const now = new Date().toISOString();
    insert.run('Админ', 'admin@hospital.bg', 'admin123', 'admin', null, null, now);
    insert.run('Доктор Иванов', 'doctor@hospital.bg', 'doctor123', 'hospital', 1, null, now);
    insert.run('Парамедик Петров', 'paramedic@ambulance.bg', 'paramedic123', 'ambulance', null, 'AMB-001', now);
    insert.run('Оператор Стоянова', 'operator@callcenter.bg', 'operator123', 'callcenter', null, null, now);
  }

  // Seed hospitals
  const hospCount = db.prepare('SELECT COUNT(1) as c FROM hospitals').get().c;
  if (hospCount === 0) {
    const insert = db.prepare('INSERT INTO hospitals (id,name,lat,lng,intensive_total,intensive_available,emergency_total,emergency_available) VALUES (?,?,?,?,?,?,?,?)');
    insert.run(1, "УМБАЛ 'Св. Иван Рилски'", 42.6850, 23.3180, 20, 5, 30, 12);
    insert.run(2, "УМБАЛ 'Александровска'", 42.7100, 23.3300, 15, 3, 25, 8);
    insert.run(3, "УМБАЛ 'Пирогов'", 42.6800, 23.3500, 18, 7, 28, 15);
    insert.run(4, "МБАЛ 'Софиямед'", 42.7000, 23.3000, 12, 2, 20, 6);
    insert.run(5, "МБАЛ 'Св. София'", 42.6950, 23.3400, 10, 4, 22, 10);
  }

  // Seed ambulances
  const ambCount = db.prepare('SELECT COUNT(1) as c FROM ambulances').get().c;
  if (ambCount === 0) {
    const insert = db.prepare('INSERT INTO ambulances (id,lat,lng,status,destination) VALUES (?,?,?,?,?)');
    insert.run('AMB-001', 42.6900, 23.3200, 'available', null);
    insert.run('AMB-002', 42.7050, 23.3150, 'on-call', null);
    insert.run('AMB-003', 42.6750, 23.3250, 'available', null);
    insert.run('AMB-004', 42.7100, 23.3450, 'on-call', null);
    insert.run('AMB-005', 42.6850, 23.3350, 'available', null);
  }

  // Seed incidents (empty by default)
}

prepareSchema();
seedDefaults();

module.exports = db;
