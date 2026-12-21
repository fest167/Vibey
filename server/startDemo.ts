import { spawn, type ChildProcess } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const tsxCli = path.join(rootDir, 'node_modules', 'tsx', 'dist', 'cli.mjs');

function startService(name: string, scriptPath: string, extraEnv: Record<string, string>): ChildProcess {
  const child = spawn(process.execPath, [tsxCli, scriptPath], {
    cwd: rootDir,
    env: { ...process.env, ...extraEnv },
    stdio: 'inherit',
  });
  child.on('exit', (code, signal) => {
    console.log(`[DEMO] ${name} exited (code=${code ?? 'null'}, signal=${signal ?? 'null'})`);
  });
  return child;
}

console.log('=== Starting Vibey Local Demo (Web :3000 + ESP32 WS :3001) ===');
console.log('Press Ctrl+C to stop both servers.\n');

const wsServer = startService('WS-Audio (:3001)', 'server/wsAudioServer.ts', {
  WS_PORT: process.env.WS_PORT || '3001',
  VIBEY_PUBLIC_API_URL: process.env.VIBEY_PUBLIC_API_URL || 'http://127.0.0.1:3000',
});

const webServer = startService('Vibey-Web (:3000)', 'server.ts', {
  VIBEY_WS_PUBLIC_URL: process.env.VIBEY_WS_PUBLIC_URL || 'http://127.0.0.1:3001',
});

let shuttingDown = false;
const shutdown = () => {
  if (shuttingDown) return;
  shuttingDown = true;
  wsServer.kill();
  webServer.kill();
  setTimeout(() => process.exit(0), 400);
};

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
