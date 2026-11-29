import { createReadStream } from 'node:fs';
import { mkdtemp, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { buildSite } from './build.mjs';

const host = '127.0.0.1';
const port = Number(process.env.PORT ?? 4173);
const chinesePreview = process.env.PREVIEW_LANGUAGE === 'zh';
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535');
}

const out = await mkdtemp(join(tmpdir(), 'ke-ma-preview-'));
await buildSite({ out, assistantEndpoint: process.env.ASSISTANT_ENDPOINT });

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8',
};

async function fileInfo(file) {
  try {
    return await stat(file);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
  }
}

const server = createServer(async (request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, `http://${host}:${port}`).pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  if (chinesePreview && /^\/(?:(?:about|research|publications|portfolio|teaching|contact)\/?)?$/.test(pathname)) {
    const destination = pathname.endsWith('/') ? pathname : `${pathname}/`;
    response.writeHead(302, { Location: `/zh${destination}`, 'Cache-Control': 'no-store' }).end();
    return;
  }

  let file = resolve(out, `.${pathname}`);
  if (pathname.includes('\0') || (file !== out && !file.startsWith(out + sep))) {
    response.writeHead(400).end();
    return;
  }

  try {
    if ((await fileInfo(file))?.isDirectory()) file = join(file, 'index.html');
    let info = await fileInfo(file);
    const status = info?.isFile() ? 200 : 404;
    if (status === 404) {
      file = pathname.startsWith('/zh/') ? join(out, 'zh/404.html') : join(out, '404.html');
      info = await stat(file);
    }
    response.writeHead(status, {
      'Cache-Control': 'no-store',
      'Content-Type': contentTypes[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': info.size,
      'X-Robots-Tag': 'noindex, nofollow',
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    await pipeline(createReadStream(file), response);
  } catch (error) {
    if (response.headersSent) response.destroy();
    else response.writeHead(500).end();
    if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.error(error.message);
  }
});

server.listen(port, host, () => console.log(`Preview: http://${host}:${port}/ (Ctrl+C to stop)`));
