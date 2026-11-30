import { spawn, spawnSync } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

function isPortFree(port) {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', () => resolve(false));
    tester.once('listening', () => {
      tester.close(() => resolve(true));
    });
    tester.listen(port);
  });
}

function killTree(child) {
  if (!child || child.killed || !child.pid) return;
  if (isWin) {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    child.kill('SIGINT');
  }
}

function launch(name, cwd, args) {
  const child = spawn(npmCmd, args, {
    cwd,
    stdio: 'inherit',
    shell: isWin,
  });

  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  return child;
}

const [backendFree, frontendFree] = await Promise.all([isPortFree(5000), isPortFree(5173)]);

if (!backendFree || !frontendFree) {
  const busy = [];
  if (!backendFree) busy.push('5000 (backend)');
  if (!frontendFree) busy.push('5173 (frontend)');
  console.error(
    `[KisanVaani] Port ${busy.join(' and ')} already in use. Close the existing KisanVaani terminal/process first, then run "npm run dev" again.`
  );
  if (isWin) {
    console.error('Tip (PowerShell): Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force');
  }
  process.exit(1);
}

console.log('Starting KisanVaani backend (port 5000) and frontend (port 5173)...');
const serverProc = launch('server', path.join(rootDir, 'server'), ['run', 'dev']);
const clientProc = launch('client', path.join(rootDir, 'client'), ['run', 'dev']);

let shuttingDown = false;
function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  killTree(serverProc);
  killTree(clientProc);
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
