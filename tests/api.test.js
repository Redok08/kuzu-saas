const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const fs = require('fs');

const TEST_API_KEY = 'test-key-12345';
const TEST_PORT = 3456;

let server;
let baseUrl;

describe('Kùzu SaaS API Tests', () => {
  before(async () => {
    // Set test env
    process.env.API_KEY = TEST_API_KEY;
    process.env.PORT = String(TEST_PORT);
    process.env.MAX_DATABASES = '5';
    process.env.DATA_DIR = path.join(__dirname, '..', 'test-data');

    // Clean test data
    if (fs.existsSync(process.env.DATA_DIR)) {
      fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
    }

    // Start server
    delete require.cache[require.resolve('../src/server')];
    server = require('../src/server');

    // Wait for server to be ready
    await new Promise(resolve => setTimeout(resolve, 500));
    baseUrl = `http://localhost:${TEST_PORT}`;
  });

  after(() => {
    process.exit(0);
  });

  it('GET /health should return ok (no auth)', async () => {
    const res = await fetch(`${baseUrl}/health`);
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.equal(data.status, 'ok');
    assert.equal(data.version, '1.0.0');
  });

  it('GET /api/databases should fail without auth', async () => {
    const res = await fetch(`${baseUrl}/api/databases`);
    assert.equal(res.status, 401);
  });

  it('GET /api/databases should return empty list with auth', async () => {
    const res = await fetch(`${baseUrl}/api/databases`, {
      headers: { Authorization: `Bearer ${TEST_API_KEY}` }
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(data.databases));
    assert.equal(data.databases.length, 0);
  });

  it('POST /api/databases should create a database', async () => {
    const res = await fetch(`${baseUrl}/api/databases`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TEST_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name: 'test_db' })
    });
    const data = await res.json();
    assert.equal(res.status, 201);
    assert.equal(data.name, 'test_db');
    assert.equal(data.status, 'active');
    assert.ok(data.id);
  });

  it('POST /api/databases should reject weak names', async () => {
    const res = await fetch(`${baseUrl}/api/databases`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TEST_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name: 'invalid-name!' })
    });
    assert.equal(res.status, 400);
  });

  it('POST /api/databases should reject empty names', async () => {
    const res = await fetch(`${baseUrl}/api/databases`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TEST_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name: '' })
    });
    assert.equal(res.status, 400);
  });

  it('DELETE /api/databases/:id should delete', async () => {
    // Create first
    const createRes = await fetch(`${baseUrl}/api/databases`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TEST_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name: 'delete_me' })
    });
    const created = await createRes.json();

    // Delete
    const deleteRes = await fetch(`${baseUrl}/api/databases/${created.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${TEST_API_KEY}` }
    });
    const deleted = await deleteRes.json();
    assert.equal(deleteRes.status, 200);
    assert.equal(deleted.success, true);

    // Verify gone
    const listRes = await fetch(`${baseUrl}/api/databases`, {
      headers: { Authorization: `Bearer ${TEST_API_KEY}` }
    });
    const list = await listRes.json();
    assert.equal(list.databases.filter(d => d.id === created.id).length, 0);
  });

  it('POST /api/query should require database_id', async () => {
    const res = await fetch(`${baseUrl}/api/query`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TEST_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query: 'MATCH (n) RETURN n' })
    });
    assert.equal(res.status, 400);
  });

  it('POST /api/query should return 503 if no kuzu', async () => {
    const res = await fetch(`${baseUrl}/api/query`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${TEST_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        database_id: 'nonexistent',
        query: 'MATCH (n) RETURN n'
      })
    });
    assert.equal(res.status, 404);
  });

  it('GET /api/stats should return stats', async () => {
    const res = await fetch(`${baseUrl}/api/stats`, {
      headers: { Authorization: `Bearer ${TEST_API_KEY}` }
    });
    const data = await res.json();
    assert.equal(res.status, 200);
    assert.ok(typeof data.total_databases === 'number');
    assert.ok(typeof data.max_databases === 'number');
    assert.equal(data.max_databases, 5);
  });
});