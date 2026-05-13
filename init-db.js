/**
 * Simple Database Initialization Script
 * DJOLOGBAHA Registry v2.2.9
 * Works on all platforms (Windows, Linux, Mac)
 */

const fs = require('fs');
const path = require('path');

console.log('========================================');
console.log('DJOLOGBAHA Database Initialization');
console.log('Version 2.2.9');
console.log('========================================');
console.log('');

// Check if better-sqlite3 is available
let Database;
try {
  Database = require('better-sqlite3');
} catch (err) {
  console.error('ERROR: better-sqlite3 not installed!');
  console.error('');
  console.error('Please install it first:');
  console.error('  cd backend');
  console.error('  npm install better-sqlite3 --legacy-peer-deps');
  console.error('');
  process.exit(1);
}

// Paths
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'djologbaha-registry.db');
const SCHEMA_FILE = path.join(__dirname, 'database', 'schema.sql');

// Create data directory if it doesn't exist
if (!fs.existsSync(DATA_DIR)) {
  console.log('Creating data directory...');
  fs.mkdirSync(DATA_DIR, { recursive: true });
  console.log('  - Data directory created');
}

// Check if database already exists
const dbExists = fs.existsSync(DB_PATH);
if (dbExists) {
  console.log('WARNING: Database already exists!');
  console.log(`  Path: ${DB_PATH}`);
  console.log('');
  console.log('Do you want to recreate it? (This will DELETE all data)');
  console.log('Press Ctrl+C to cancel, or wait 5 seconds to continue...');
  console.log('');
  
  // Wait 5 seconds
  const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));
  (async () => {
    await wait(5000);
    continueInit();
  })();
} else {
  continueInit();
}

function continueInit() {
  console.log('Initializing database...');
  console.log('');

  try {
    // Remove old database if exists
    if (fs.existsSync(DB_PATH)) {
      fs.unlinkSync(DB_PATH);
      console.log('  - Old database removed');
    }

    // Create database connection
    const db = new Database(DB_PATH);
    console.log('  - Database created');

    // Enable WAL mode
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    console.log('  - WAL mode enabled');

    // Read schema file
    if (!fs.existsSync(SCHEMA_FILE)) {
      console.error('ERROR: Schema file not found!');
      console.error(`  Expected: ${SCHEMA_FILE}`);
      db.close();
      process.exit(1);
    }

    const schema = fs.readFileSync(SCHEMA_FILE, 'utf8');
    console.log('  - Schema loaded');

    // Execute schema
    db.exec(schema);
    console.log('  - Schema applied');

    // Insert sample data
    console.log('');
    console.log('Creating sample data...');

    // Sample license
    db.prepare(`
      INSERT INTO licenses (
        license_key, license_type, owner_email, owner_name,
        max_agents, status, issued_at, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'DJOLO-FREE-SAMPLE-123456',
      'FREE',
      'demo@djologbaha.com',
      'Demo User',
      1,
      'ACTIVE',
      new Date().toISOString(),
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
    );
    console.log('  - Sample license created');

    // Sample API key
    const crypto = require('crypto');
    const apiKey = 'DJOLO_API_' + crypto.randomBytes(16).toString('hex').toUpperCase();
    const apiSecret = crypto.randomBytes(32).toString('hex');
    const hashedSecret = crypto.createHash('sha256').update(apiSecret).digest('hex');

    db.prepare(`
      INSERT INTO api_keys (
        api_key, api_secret, owner_type, owner_name,
        permissions, rate_limit, status, created_at, total_requests
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      apiKey,
      hashedSecret,
      'SYSTEM',
      'Admin',
      JSON.stringify(['*']),
      1000,
      'ACTIVE',
      new Date().toISOString(),
      0
    );
    console.log('  - Sample API key created');

    // Close database
    db.close();

    console.log('');
    console.log('========================================');
    console.log('Database initialized successfully!');
    console.log('========================================');
    console.log('');
    console.log('Database location:');
    console.log(`  ${DB_PATH}`);
    console.log('');
    console.log('Sample API Credentials:');
    console.log(`  API Key:    ${apiKey}`);
    console.log(`  API Secret: ${apiSecret}`);
    console.log('');
    console.log('Sample License Key:');
    console.log('  DJOLO-FREE-SAMPLE-123456');
    console.log('');
    console.log('Next steps:');
    console.log('  1. Start backend:  cd backend && npm start');
    console.log('  2. Start frontend: cd frontend && npm start');
    console.log('');

  } catch (error) {
    console.error('');
    console.error('ERROR: Database initialization failed!');
    console.error('');
    console.error('Error:', error.message);
    console.error('');
    process.exit(1);
  }
}