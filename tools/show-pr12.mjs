import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const database = spawnSync(process.execPath, [path.join(root, 'tools/start-db.mjs')], {
  cwd: root,
  stdio: 'inherit',
  windowsHide: true,
});

if (database.status !== 0) process.exit(database.status ?? 1);

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const report = spawnSync(npmCommand, ['run', 'report:query'], {
  cwd: path.join(root, 'practice-12'),
  stdio: 'inherit',
  windowsHide: true,
  shell: process.platform === 'win32',
});

process.exit(report.status ?? 1);
