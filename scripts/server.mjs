import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { networkInterfaces } from 'node:os';

const root = path.resolve(import.meta.dirname, '../dist');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';

http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
    if (!file.startsWith(root + path.sep)) throw new Error('Forbidden');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': `${types[path.extname(file)] || 'application/octet-stream'}; charset=utf-8`, 'Cache-Control':'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}).listen(port, host, () => {
  console.log(`Komputer: http://localhost:${port}`);
  if (host !== '0.0.0.0') return;
  const addresses = Object.entries(networkInterfaces())
    .filter(([name]) => !/^(utun|awdl|llw)/.test(name))
    .flatMap(([, list]) => list ?? [])
    .filter(address => address.family === 'IPv4' && !address.internal)
    .map(address => `http://${address.address}:${port}`);
  for (const address of addresses) console.log(`HP (Wi-Fi yang sama): ${address}`);
  if (!addresses.length) console.log('Alamat Wi-Fi belum ditemukan. Sambungkan komputer ke Wi-Fi lalu coba lagi.');
});
