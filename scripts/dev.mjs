import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const npmCli = process.env.npm_execpath;
if (!npmCli) {
  console.error('Run this script through npm: npm run dev');
  process.exit(1);
}

const services = [
  { name: 'server', cwd: resolve('server') },
  { name: 'client', cwd: resolve('client') }
];

const children = services.map(({ name, cwd }) => {
  const child = spawn(process.execPath, [npmCli, 'run', 'dev'], {
    cwd,
    stdio: 'inherit',
    env: { ...process.env, FORCE_COLOR: '1' }
  });
  child.on('error', error => {
    console.error(`[${name}] ${error.message}`);
    stop(1);
  });
  child.on('exit', (code, signal) => {
    if (!stopping) {
      console.error(`[${name}] exited (${signal || code || 0}); stopping the other service.`);
      stop(code || 1);
    }
  });
  return child;
});

let stopping = false;
function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill('SIGINT');
  }
  const timeout = setTimeout(() => {
    for (const child of children) {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
    }
    process.exit(exitCode);
  }, 1500);
  timeout.unref();
  Promise.all(children.map(child => new Promise(resolveExit => {
    if (child.exitCode !== null || child.signalCode !== null) resolveExit();
    else child.once('exit', resolveExit);
  }))).then(() => process.exit(exitCode));
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
