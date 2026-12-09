const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = 8085;
const DIR = __dirname;
const ARCTIC_HOST = 'arctic-shift.photon-reddit.com';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url, `http://localhost:${PORT}`);

  // Local CORS-free proxy strictly allowlisted to Project Arctic Shift /api/ endpoints
  if (reqUrl.pathname === '/api/arctic-proxy') {
    const apiPath = reqUrl.searchParams.get('path') || '';
    if (!apiPath.startsWith('/api/')) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid API path. Must start with /api/.' }));
      return;
    }

    const upstreamReq = https.request({
      hostname: ARCTIC_HOST,
      path: apiPath,
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'RedditJsonlViewer-Desktop/1.1'
      },
      timeout: 15000
    }, (upstreamRes) => {
      const headers = { 'Content-Type': upstreamRes.headers['content-type'] || 'application/json' };
      if (upstreamRes.headers['x-ratelimit-reset']) {
        headers['X-RateLimit-Reset'] = upstreamRes.headers['x-ratelimit-reset'];
      }
      res.writeHead(upstreamRes.statusCode || 200, headers);
      upstreamRes.pipe(res);
    });

    upstreamReq.on('error', (err) => {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    });
    upstreamReq.on('timeout', () => {
      upstreamReq.destroy(new Error('Upstream API timeout'));
    });
    upstreamReq.end();
    return;
  }

  let reqPath = reqUrl.pathname;
  if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(DIR, safePath);

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}/`);
});
