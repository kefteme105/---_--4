import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const localDb = 'D:/DATA/.tip-pr10-14-postgres';
const dataDir = path.join(localDb, 'data');
const ctl = path.join(localDb, 'runtime/bin/pg_ctl.exe');
const ready = path.join(localDb, 'runtime/bin/pg_isready.exe');

if (!existsSync(ctl)) {
  console.error('Локальный PostgreSQL не найден.');
  process.exit(1);
}

const status = spawnSync(ctl, ['-D', dataDir, 'status'], {
  windowsHide: true,
  stdio: 'ignore',
});

if (status.status !== 0) {
  const started = spawnSync(
    ctl,
    ['-D', dataDir, '-l', path.join(localDb, 'server.log'), '-o', '-p 5544 -h 127.0.0.1', 'start'],
    { windowsHide: true, stdio: 'inherit' },
  );
  if (started.status !== 0) process.exit(started.status ?? 1);
}

for (let attempt = 0; attempt < 30; attempt += 1) {
  const check = spawnSync(ready, ['-h', '127.0.0.1', '-p', '5544'], {
    windowsHide: true,
    stdio: 'ignore',
  });
  if (check.status === 0) {
    console.log('PostgreSQL готов: 127.0.0.1:5544');
    process.exit(0);
  }
  await new Promise((resolve) => setTimeout(resolve, 200));
}

console.error('PostgreSQL не успел запуститься.');
process.exit(1);
