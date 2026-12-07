const fs = require('fs');
const path = require('path');

const htmlPath = path.resolve(__dirname, '../public/index.html');
if (!fs.existsSync(htmlPath)) {
  console.error('index.html not found at', htmlPath);
  process.exit(1);
}

let html = fs.readFileSync(htmlPath, 'utf8');

const pwaHead = [
  '  <meta name="theme-color" content="#090C10" />',
  '  <meta name="apple-mobile-web-app-capable" content="yes" />',
  '  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
  '  <meta name="apple-mobile-web-app-title" content="FIREGUARD" />',
  '  <link rel="manifest" href="/manifest.json" />',
  '  <link rel="apple-touch-icon" href="/icons/icon-192.png" />',
  '  <style>html,body,#root{background-color:#090C10;}</style>',
].join('\n');

const swScript = `<script>
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').then(function (reg) {
      reg.update();
    }).catch(function () {});
  });
}
</script>`;

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `${pwaHead}\n</head>`);
}

if (!html.includes("serviceWorker.register('/sw.js')")) {
  html = html.replace('</body>', `${swScript}\n</body>`);
}

fs.writeFileSync(htmlPath, html, 'utf8');
console.log('Injected PWA meta tags and service worker registration into public/index.html');
