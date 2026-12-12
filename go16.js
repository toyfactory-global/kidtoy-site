const fs = require('fs');
const https = require('https');
const KEY = '9f2c7d41ab3e5b68c0d9f4a7e1b28c63';
const urls = [...fs.readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const body = JSON.stringify({ host: 'kidtoycn.com', key: KEY, keyLocation: `https://kidtoycn.com/${KEY}.txt`, urlList: urls });
const req = https.request(
  { hostname: 'api.indexnow.org', path: '/indexnow', method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) } },
  (r) => { console.log('indexnow', urls.length, '->', r.statusCode); r.resume(); }
);
req.on('error', (e) => console.log('err', e.message));
req.end(body);
