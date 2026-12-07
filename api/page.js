// Главная страница: берётся с agents.balibaza.com в момент захода, поэтому изменения там видны здесь сразу.
const SOURCE = 'https://agents.balibaza.com/';
// Тёмная тема включена по умолчанию; ставится до отрисовки, чтобы страница не мигала белым.
const HEAD = `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="/bb.css">
<script>try{document.documentElement.dataset.theme=localStorage.getItem('bb-theme')==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}</script>
`;
const TAG = '<script src="/bb.js"></script>\n<script src="/bb-ui.js"></script>\n';

function inject(html) {
  const withHead = html.includes('</head>') ? html.replace('</head>', HEAD + '</head>') : HEAD + html;
  return withHead.includes('</body>') ? withHead.replace('</body>', TAG + '</body>') : withHead + TAG;
}

module.exports = async function page(req, res) {
  try {
    const upstream = await fetch(SOURCE, { signal: AbortSignal.timeout(8000) });
    if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
    const html = inject(await upstream.text());
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    res.end(html);
  } catch {
    // Их сайт недоступен: партнёр видит прежний хаб вместо ошибки.
    res.statusCode = 302;
    res.setHeader('Location', '/old/' + new URL(req.url, 'http://localhost').search);
    res.setHeader('Cache-Control', 'no-store');
    res.end();
  }
};
module.exports.inject = inject;
