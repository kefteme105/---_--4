import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));

function run(title, command, args, cwd, env = {}) {
  console.log(`\n========== ${title} ==========`);
  const result = spawnSync(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: 'inherit',
    windowsHide: true,
  });
  if (result.status !== 0) {
    console.error(`\nПроверка не пройдена: ${title}`);
    process.exit(result.status ?? 1);
  }
}

const npm = process.platform === 'win32' ? (process.env.ComSpec ?? 'cmd.exe') : 'npm';
const npmTestArgs = process.platform === 'win32'
  ? ['/d', '/s', '/c', 'npm.cmd test']
  : ['test'];

run('ПР10 — 174 теста', npm, npmTestArgs, path.join(root, 'practice-10'));
run('Запуск PostgreSQL', process.execPath, ['tools/start-db.mjs'], root);

const practice11 = path.join(root, 'practice-11');
const envLine = readFileSync(path.join(practice11, '.env'), 'utf8')
  .split(/\r?\n/)
  .find(line => line.startsWith('DATABASE_URL='));
if (!envLine) throw new Error('В practice-11/.env не найден DATABASE_URL.');
const databaseUrl = new URL(envLine.slice('DATABASE_URL='.length).trim());
const psql = 'D:/DATA/.tip-pr10-14-postgres/runtime/bin/psql.exe';
run(
  'ПР11 — 41 проверка схемы',
  psql,
  [
    '-X', '-h', databaseUrl.hostname, '-p', databaseUrl.port,
    '-U', decodeURIComponent(databaseUrl.username),
    '-d', databaseUrl.pathname.slice(1),
    '-v', 'ON_ERROR_STOP=1',
    '-f', 'checks/schema.check.sql',
  ],
  practice11,
  { PGPASSWORD: decodeURIComponent(databaseUrl.password) },
);

run('ПР12 — 28 тестов', npm, npmTestArgs, path.join(root, 'practice-12'));

console.log('\n========== ИТОГ ==========');
console.log('ПР10: 174 теста — PASS');
console.log('ПР11: 41 проверка — PASS');
console.log('ПР12: 28 тестов — PASS');
console.log('КР4 готова к защите.');
