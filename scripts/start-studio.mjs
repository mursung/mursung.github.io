import fs from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {ROOT} from '../src/lib.mjs';

let running = null;
try {
  const session = JSON.parse(await fs.readFile(path.join(ROOT, '.local', 'studio-session.json'), 'utf8'));
  if (session.root === ROOT && Number.isInteger(session.port) && session.port > 0 && session.port <= 65535 && /^[a-f0-9]{64}$/.test(session.token)) {
    const response = await fetch(`http://127.0.0.1:${session.port}/api/status`, {
      headers: {'X-Studio-Token': session.token},
      signal: AbortSignal.timeout(1500),
    });
    if (response.ok) {
      const status = await response.json();
      if (typeof status.branch === 'string' && typeof status.remote === 'string') running = session;
    }
  }
} catch {}

if (running) {
  const url = `http://127.0.0.1:${running.port}/studio/login?token=${running.token}`;
  console.log(`Studio is already running.\n${url}`);
  if (!process.env.STUDIO_NO_OPEN) {
    const [command, args] = process.platform === 'win32'
      ? ['rundll32.exe', ['url.dll,FileProtocolHandler', url]]
      : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    const child = spawn(command, args, {detached: true, windowsHide: true, stdio: 'ignore'});
    child.on('error', () => {});
    child.unref();
  }
} else {
  const requestedPort = Number(process.env.STUDIO_PORT || 4310);
  const isPortAvailable = port => new Promise(resolve => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
  });
  let port = requestedPort;
  while (port < 65536 && !(await isPortAvailable(port))) port++;
  if (port > 65535) throw new Error('没有可用的本地端口，请设置 STUDIO_PORT 后重试。');
  if (port !== requestedPort) console.log(`端口 ${requestedPort} 已被占用，将改用端口 ${port}。`);
  process.env.STUDIO_PORT = String(port);
  await import('./studio.mjs');
}
