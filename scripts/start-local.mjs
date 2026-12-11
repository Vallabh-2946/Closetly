import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function isAvailable(port) {
  return new Promise(resolve => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, () => server.close(() => resolve(true)));
  });
}

let apiPort = 5000;
while (apiPort < 65536 && !(await isAvailable(apiPort))) apiPort += 1;
if (apiPort > 65535) throw new Error('No free port is available for the Closetly API.');

const env = {
  ...process.env,
  PORT: String(apiPort),
  VITE_DEV_API_TARGET: `http://127.0.0.1:${apiPort}`
};

console.log(`Starting Closetly API on port ${apiPort}. Vite will print the browser URL.`);
console.log('MongoDB must be running for registration and saved wardrobe data.');

const isWindows = process.platform === 'win32';
const child = spawn(isWindows ? (process.env.ComSpec || 'cmd.exe') : 'npm', isWindows
  ? ['/d', '/s', '/c', 'npm run dev']
  : ['run', 'dev'], {
  cwd: projectRoot,
  env,
  stdio: 'inherit'
});

child.on('error', error => {
  console.error(`Could not start Closetly: ${error.message}`);
  process.exitCode = 1;
});
child.on('exit', (code, signal) => {
  if (signal) console.log(`Closetly stopped (${signal}).`);
  process.exitCode = code ?? 1;
});
