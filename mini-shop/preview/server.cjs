const http = require('node:http');
const { readFileSync } = require('node:fs');
const path = require('node:path');

const html = readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const scripts = [
  path.join(__dirname, 'app.js'),
  path.join(__dirname, '../pages/shop/index.js')
].map(file => readFileSync(file, 'utf8')).join('\n;\n');
const preview = html.replace('<!-- preview-scripts -->', () => scripts);
if (process.argv.includes('--html')) {
  process.stdout.write(preview);
} else {
  const port = Number(process.env.PORT || 3100);
  http.createServer((req, res) => {
    if (new URL(req.url, 'http://localhost').pathname !== '/') {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff'
    }).end(preview);
  }).listen(port, '0.0.0.0', () => console.log('Shop preview listening on port ' + port));
}
