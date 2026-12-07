// Главная страница: берётся с agents.balibaza.com в момент захода, поэтому изменения там видны здесь сразу.
const SOURCE = 'https://agents.balibaza.com/';
const TAG = '<script src="/bb.js"></script>\n';

function inject(html) {
  return html.includes('</body>') ? html.replace('</body>', TAG + '</body>') : html + TAG;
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
