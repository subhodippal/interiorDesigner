// Builds a single, self-contained .html file: the whole app + your project. Open it in any browser to view
// the design in 3D (preview mode), or import it back through File → Open project file.
const BS = String.fromCharCode(92);
const esc = s => s.split('<').join(BS + 'u003c').split(String.fromCharCode(0x2028)).join(BS + 'u2028').split(String.fromCharCode(0x2029)).join(BS + 'u2029');

export async function buildStandaloneHTML(projectJSON) {
  const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error('Could not read ' + u); return r.text(); };
  const sources = {}, queue = ['main.js'];
  while (queue.length) {
    const f = queue.pop(); if (sources[f]) continue;
    const src = await get('js/' + f);
    sources[f] = src.replace(/((?:from|import)\s*)(['"])\.\/([\w.-]+\.js)\2/g, (m, a, q, n) => { queue.push(n); return `${a}${q}rc/${n}${q}`; });
  }
  const css = await get('css/style.css');
  let html = await get('index.html');
  html = html.replace(/<link rel="stylesheet"[^>]*>/, () => '<style>\n' + css + '\n</style>')
    .replace(/<script type="importmap">[\s\S]*?<\/script>/, () => '')
    .replace(/<script type="module"[^>]*><\/script>/, () => '');
  const boot = `<script id="roomcraft-project" type="application/json">${esc(projectJSON)}</script>
<script id="roomcraft-src" type="application/json">${esc(JSON.stringify(sources))}</script>
<script>
(function () {
  window.__RC_VIEWER = true;
  try { window.__RC_PROJECT = JSON.parse(document.getElementById('roomcraft-project').textContent); } catch (e) {}
  var src = JSON.parse(document.getElementById('roomcraft-src').textContent), map = {
    'three': 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
    'three/addons/': 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/' };
  for (var k in src) map['rc/' + k] = URL.createObjectURL(new Blob([src[k]], { type: 'text/javascript' }));
  var im = document.createElement('script'); im.type = 'importmap'; im.textContent = JSON.stringify({ imports: map }); document.head.appendChild(im);
  var m = document.createElement('script'); m.type = 'module'; m.textContent = "import 'rc/main.js';"; document.body.appendChild(m);
})();
</script>`;
  return html.replace('</body>', () => boot + '\n</body>');
}

/** Pull the project JSON back out of an exported .html file. */
export function projectFromHTML(text) {
  const m = text.match(/<script id="roomcraft-project" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('This HTML file has no RoomCraft project in it');
  return m[1];
}
