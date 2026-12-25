/**
 * Sahara Motors ERP - High Performance LAN Web Server
 * Serves the frontend application to any device on the local Wi-Fi / Ethernet network.
 * Binds to 0.0.0.0:5503 with automatic MIME detection and no-cache headers.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 5503;
const ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.pdf': 'application/pdf',
    '.map': 'application/json'
};

const server = http.createServer((req, res) => {
    // Enable CORS for LAN access & block indexing/crawling
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive, nosnippet, noimageindex');
    res.setHeader('Referrer-Policy', 'no-referrer');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    // Parse URL and decode path
    let reqPath = decodeURI(req.url.split('?')[0]);
    if (reqPath === '/' || reqPath === '') {
        reqPath = '/login.html';
    }

    let filePath = path.join(ROOT_DIR, reqPath);

    // Automatic path alias for vendor libraries
    if (reqPath.includes('/nouislider/distribute/')) {
        const aliasPath = path.join(ROOT_DIR, reqPath.replace('/nouislider/distribute/', '/nouislider/dist/'));
        if (fs.existsSync(aliasPath)) {
            filePath = aliasPath;
        }
    }

    // Prevent directory traversal
    if (!filePath.startsWith(ROOT_DIR)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('403 Forbidden');
        return;
    }

    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            // Check if file with .html exists
            const htmlCandidate = filePath + '.html';
            if (fs.existsSync(htmlCandidate)) {
                filePath = htmlCandidate;
            } else {
                res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end('<h3>404 Not Found</h3><p>The requested file does not exist on Sahara ERP.</p>');
                return;
            }
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        const etag = `"${stats.size}-${Math.floor(stats.mtimeMs)}"`;

        // Always serve version.json and sw.js fresh with zero cache so app updates trigger immediately
        if (path.basename(filePath) === 'version.json' || path.basename(filePath) === 'sw.js') {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        } else if (['.html', '.js', '.css'].includes(ext)) {
            res.setHeader('ETag', etag);
            res.setHeader('Cache-Control', 'no-cache, must-revalidate');
            if (req.headers['if-none-match'] === etag) {
                res.writeHead(304);
                res.end();
                return;
            }
        } else {
            res.setHeader('Cache-Control', 'public, max-age=86400');
        }

        res.writeHead(200, { 'Content-Type': contentType });
        const stream = fs.createReadStream(filePath);
        stream.pipe(res);
    });
});

server.listen(PORT, '0.0.0.0', () => {
    console.log('=============================================================');
    console.log('       SAHARA MOTORS ERP - LAN FRONTEND SERVER ONLINE        ');
    console.log('=============================================================');
    console.log(`Port: ${PORT} (Listening on all network interfaces 0.0.0.0)`);
    console.log('');
    console.log('Access from this computer:');
    console.log(`  http://localhost:${PORT}/login.html`);
    console.log(`  http://127.0.0.1:${PORT}/login.html`);
    console.log('');
    console.log('Access from ANY laptop, tablet, or phone on the SAME Wi-Fi:');
    
    const ifaces = os.networkInterfaces();
    let foundWifi = false;
    for (const name in ifaces) {
        ifaces[name].forEach(iface => {
            if (iface.family === 'IPv4' && !iface.internal) {
                console.log(`  -> http://${iface.address}:${PORT}/login.html (${name})`);
                foundWifi = true;
            }
        });
    }
    console.log('=============================================================');
});
