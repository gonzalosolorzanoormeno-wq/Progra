const fs = require('node:fs/promises');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { Client } = require('pg');

async function freePort() {
  const listener = net.createServer();
  listener.listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const port = listener.address().port;
  await new Promise((resolve) => listener.close(resolve));
  return port;
}

async function startFixture() {
  const url = new URL(process.env.TEST_DATABASE_URL);
  const database = decodeURIComponent(url.pathname.slice(1));

  // Nunca limpiar la base del proyecto: esta prueba solo admite una BD local de prueba.
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    !/^tfc_test_[a-z0-9_]+$/.test(database)
  ) {
    throw new Error(
      'TEST_DATABASE_URL debe apuntar a localhost y una BD llamada tfc_test_...'
    );
  }

  const client = new Client({ connectionString: url.href });
  await client.connect();
  await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  const root = path.resolve(__dirname, '..');
  const migrationDirectory = path.join(root, 'db', 'migrations');

  for (const file of (await fs.readdir(migrationDirectory))
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    const migration = await fs.readFile(path.join(migrationDirectory, file), 'utf8');
    await client.query(
      migration.split('-- migrate:down')[0].replace('-- migrate:up', '')
    );
  }

  const port = await freePort();
  const server = spawn(process.execPath, ['server.js'], {
    cwd: root,
    windowsHide: true,
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT: String(port),
      DB_HOST: url.hostname,
      DB_PORT: url.port || '5432',
      DB_NAME: database,
      DB_USER: decodeURIComponent(url.username),
      DB_PASS: decodeURIComponent(url.password),
      DB_SSL: 'false',
      DB_POOL_MAX: '10',
      DEMO_MODE: 'true',
      SESSION_SECRET: randomBytes(32).toString('hex'),
      LOGGING: 'false',
      SQL_LOGGING: 'false',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  server.stdout.on('data', (chunk) => {
    output += chunk;
  });
  server.stderr.on('data', (chunk) => {
    output += chunk;
  });
  const base = `http://127.0.0.1:${port}`;

  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw new Error(output);
    try {
      const response = await fetch(base);
      if (response.ok) break;
    } catch {}
    if (attempt === 99) throw new Error('El servidor no inició. ' + output);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  function browserClient() {
    let cookie = '';
    return async function request(route, method = 'GET', body) {
      const response = await fetch(base + route, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(cookie ? { Cookie: cookie } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const cookies = response.headers.getSetCookie();
      if (cookies.length) cookie = cookies.map((value) => value.split(';')[0]).join('; ');
      const data = await response.json().catch(() => null);
      return { status: response.status, body: data, headers: response.headers };
    };
  }

  return {
    base,
    client,
    browserClient,
    async close() {
      server.kill();
      if (server.exitCode === null) await once(server, 'exit');
      await client.end();
    },
  };
}

module.exports = { startFixture };
