require('dotenv').config();
const path = require('path');
const fs = require('fs');
const fastify = require('fastify')({ logger: { level: process.env.LOG_LEVEL || 'info' } });
const Database = require('better-sqlite3');
const { nanoid } = require('nanoid');

// ─── Config ─────────────────────────────────────────────────────
const API_KEY = process.env.API_KEY || 'dev-key-change-me';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const SQLITE_PATH = process.env.SQLITE_PATH || path.join(DATA_DIR, 'metadata.db');
const MAX_DB = parseInt(process.env.MAX_DATABASES || '10', 10);
const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '0.0.0.0';

fs.mkdirSync(DATA_DIR, { recursive: true });

// ─── SQLite Metadata Store ──────────────────────────────────────
const meta = new Database(SQLITE_PATH);
meta.pragma('journal_mode = WAL');
meta.exec(`
  CREATE TABLE IF NOT EXISTS databases (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    last_used_at TEXT DEFAULT (datetime('now')),
    query_count INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active'
  )
`);

// ─── KùzuDB Instance Manager ────────────────────────────────────
let kuzuAvailable = false;
try {
  // Try to load kuzu — if not available, log and use fallback
  require('kuzu');
  kuzuAvailable = true;
} catch (e) {
  fastify.log.warn('KùzuDB native module not found. Running in metadata-only mode.');
}

// ─── Auth Hook ──────────────────────────────────────────────────
fastify.addHook('onRequest', async (request, reply) => {
  if (request.url === '/health') return;

  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'Missing or invalid API key' });
  }
  const token = authHeader.slice(7);
  if (token !== API_KEY) {
    return reply.status(401).send({ error: 'Invalid API key' });
  }
});

// ─── Rate Limiting ──────────────────────────────────────────────
fastify.register(require('@fastify/rate-limit'), {
  max: parseInt(process.env.RATE_LIMIT_PER_MINUTE || '100', 10),
  timeWindow: '1 minute'
});

// ─── CORS ───────────────────────────────────────────────────────
fastify.register(require('@fastify/cors'), {
  origin: '*',
  methods: ['GET', 'POST', 'DELETE', 'PUT']
});

// ─── Routes ─────────────────────────────────────────────────────

// Health Check
fastify.get('/health', async (request, reply) => {
  return {
    status: 'ok',
    version: '1.0.0',
    kuzu_available: kuzuAvailable,
    databases: meta.prepare('SELECT COUNT(*) as count FROM databases').get().count,
    uptime: process.uptime()
  };
});

// List Databases
fastify.get('/api/databases', async (request, reply) => {
  const dbs = meta.prepare('SELECT * FROM databases ORDER BY created_at DESC').all();
  return { databases: dbs };
});

// Create Database
fastify.post('/api/databases', async (request, reply) => {
  const { name } = request.body || {};

  if (!name || typeof name !== 'string' || name.length < 1 || name.length > 128) {
    return reply.status(400).send({ error: 'Database name is required (1-128 chars)' });
  }

  // Validate name (alphanumeric + underscores only)
  if (!/^[a-zA-Z0-9_]+$/.test(name)) {
    return reply.status(400).send({ error: 'Name must be alphanumeric (underscores allowed)' });
  }

  // Check limits
  const count = meta.prepare('SELECT COUNT(*) as count FROM databases').get().count;
  if (count >= MAX_DB) {
    return reply.status(429).send({ error: `Maximum database limit (${MAX_DB}) reached` });
  }

  const id = nanoid(12);

  // Create Kùzu database if available
  if (kuzuAvailable) {
    try {
      const kuzu = require('kuzu');
      const dbPath = path.join(DATA_DIR, 'databases', id);
      fs.mkdirSync(dbPath, { recursive: true });
      const db = new kuzu.Database(dbPath);
      const conn = new kuzu.Connection(db);
      await conn.close();
    } catch (err) {
      fastify.log.error(`Failed to create Kùzu DB: ${err.message}`);
    }
  }

  meta.prepare('INSERT INTO databases (id, name) VALUES (?, ?)').run(id, name);

  reply.status(201).send({ id, name, status: 'active' });
});

// Delete Database
fastify.delete('/api/databases/:id', async (request, reply) => {
  const { id } = request.params;
  const db = meta.prepare('SELECT * FROM databases WHERE id = ?').get(id);

  if (!db) {
    return reply.status(404).send({ error: 'Database not found' });
  }

  // Delete Kùzu data
  const dbPath = path.join(DATA_DIR, 'databases', id);
  if (fs.existsSync(dbPath)) {
    fs.rmSync(dbPath, { recursive: true, force: true });
  }

  meta.prepare('DELETE FROM databases WHERE id = ?').run(id);
  return { success: true, id };
});

// Execute Query
fastify.post('/api/query', async (request, reply) => {
  const { database_id, query } = request.body || {};

  if (!database_id) {
    return reply.status(400).send({ error: 'database_id is required' });
  }
  if (!query || typeof query !== 'string') {
    return reply.status(400).send({ error: 'query is required' });
  }

  // Validate DB exists
  const db = meta.prepare('SELECT * FROM databases WHERE id = ?').get(database_id);
  if (!db) {
    return reply.status(404).send({ error: 'Database not found' });
  }

  if (!kuzuAvailable) {
    return reply.status(503).send({
      error: 'KùzuDB not available',
      hint: 'Install kuzu package: npm install kuzu',
      mockResult: {
        columns: ['result'],
        rows: [['KùzuDB engine not installed']]
      }
    });
  }

  try {
    const kuzu = require('kuzu');
    const dbPath = path.join(DATA_DIR, 'databases', database_id);
    const kuzuDb = new kuzu.Database(dbPath);
    const conn = new kuzu.Connection(kuzuDb);

    const result = await conn.query(query);

    // Update stats
    meta.prepare('UPDATE databases SET query_count = query_count + 1, last_used_at = datetime(\'now\') WHERE id = ?')
      .run(database_id);

    await conn.close();

    return {
      columns: result.columns,
      rows: result.rows,
      numRows: result.rows.length
    };
  } catch (err) {
    return reply.status(400).send({ error: `Query execution failed: ${err.message}` });
  }
});

// Stats
fastify.get('/api/stats', async (request, reply) => {
  const total = meta.prepare('SELECT COUNT(*) as count FROM databases').get().count;
  const totalQueries = meta.prepare('SELECT COALESCE(SUM(query_count), 0) as total FROM databases').get().total;
  const mostActive = meta.prepare('SELECT * FROM databases ORDER BY query_count DESC LIMIT 5').all();

  return {
    total_databases: total,
    total_queries: totalQueries,
    max_databases: MAX_DB,
    kuzu_available: kuzuAvailable,
    most_active: mostActive
  };
});

// Run query by database name (convenience)
fastify.post('/api/databases/:name/query', async (request, reply) => {
  const { name } = request.params;
  const { query } = request.body || {};

  const db = meta.prepare('SELECT * FROM databases WHERE name = ?').get(name);
  if (!db) {
    return reply.status(404).send({ error: `Database '${name}' not found` });
  }

  request.body = { database_id: db.id, query };
  return fastify.inject({
    method: 'POST',
    url: '/api/query',
    headers: request.headers,
    payload: { database_id: db.id, query }
  }).then(res => {
    return JSON.parse(res.body);
  });
});

// ─── Start Server ───────────────────────────────────────────────
const start = async () => {
  try {
    await fastify.listen({ port: PORT, host: HOST });
    fastify.log.info(`Kùzu SaaS server running at http://${HOST}:${PORT}`);
    fastify.log.info(`KùzuDB available: ${kuzuAvailable}`);
    fastify.log.info(`API Key: ${API_KEY.substring(0, 8)}...`);
    fastify.log.info(`Max databases: ${MAX_DB}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();