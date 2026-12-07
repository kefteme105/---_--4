import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const number = Number(process.argv[2] ?? 10);
if (![10, 12].includes(number)) throw new Error('Укажите номер практики: 10 или 12.');

const apiDir = path.join(root, `practice-${number}`);
const clientDir = path.join(root, 'client-practice-08');
if (!existsSync(path.join(apiDir, 'node_modules')) || !existsSync(path.join(clientDir, 'node_modules'))) {
  throw new Error('Сначала установите зависимости командой npm.cmd ci в папках практики и клиента.');
}

if (number === 12) {
  const db = spawnSync(process.execPath, [path.join(root, 'tools/start-db.mjs')], {
    cwd: root,
    windowsHide: true,
    stdio: 'inherit',
  });
  if (db.status !== 0) throw new Error('PostgreSQL не запустился.');
}

const apiPort = 5505;
const clientPort = 5173;
const children = [];
const launch = (args, cwd, env = {}) => {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: 'inherit',
    windowsHide: true,
  });
  children.push(child);
  return child;
};

launch(['--env-file-if-exists=.env', 'src/server.js'], apiDir, { API_PORT: String(apiPort) });
launch(
  ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(clientPort), '--strictPort'],
  clientDir,
  { VITE_API_URL: `http://127.0.0.1:${apiPort}/api` },
);

const url = `http://127.0.0.1:${clientPort}`;
let ready = false;
for (let attempt = 0; attempt < 40; attempt += 1) {
  try {
    const [api, client] = await Promise.all([
      fetch(`http://127.0.0.1:${apiPort}/api/tasks`),
      fetch(url),
    ]);
    if (api.ok && client.ok) {
      ready = true;
      break;
    }
  } catch {
    // Серверы ещё запускаются.
  }
  await new Promise(resolve => setTimeout(resolve, 250));
}

if (!ready) {
  for (const child of children) child.kill();
  throw new Error('Сайт не запустился. Убедитесь, что порты 5505 и 5173 свободны.');
}

console.log(`Сайт ПР${number}: ${url}`);
console.log('Для остановки нажмите Ctrl+C.');
const browser = path.join(process.env.LOCALAPPDATA ?? '', 'Yandex/YandexBrowser/Application/browser.exe');
spawn(existsSync(browser) ? browser : 'explorer.exe', [url], {
  detached: true,
  stdio: 'ignore',
  windowsHide: true,
}).unref();

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    for (const child of children) child.kill(signal);
    process.exit(0);
  });
}

await new Promise((resolve, reject) => {
  for (const child of children) child.once('error', reject);
  children[0].once('exit', resolve);
});
