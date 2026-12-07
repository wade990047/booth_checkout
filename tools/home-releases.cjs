const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const start = '<!-- home-releases:start -->';
const end = '<!-- home-releases:end -->';
const escape = value => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

function render(entries) {
  if (!Array.isArray(entries)) throw Error('Release entries must be an array');
  const ids = new Set();
  for (const entry of entries) {
    for (const key of ['id', 'title', 'description']) {
      if (typeof entry[key] !== 'string' || !entry[key].trim()) throw Error('Missing release ' + key);
    }
    if (ids.has(entry.id)) throw Error('Duplicate release id: ' + entry.id);
    ids.add(entry.id);
    if (!['draft', 'published'].includes(entry.status)) throw Error('Invalid release status');
    if (entry.status === 'published' && (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date) ||
        !Number.isFinite(Date.parse(entry.date)) || new Date(entry.date).toISOString().slice(0,10) !== entry.date)) {
      throw Error('Invalid publication date');
    }
  }
  const published = entries.filter(entry => entry.status === 'published').sort((a,b) => b.date.localeCompare(a.date));
  const timeline = list => {
    const groups = new Map();
    for (const entry of list) {
      if (!groups.has(entry.date)) groups.set(entry.date, []);
      groups.get(entry.date).push(entry);
    }
    return '<div class="timeline">' + [...groups].map(([date, items]) =>
      `<article class="release"><time datetime="${date}">${date.replaceAll('-', '.')}</time><div><ul class="release-list">` +
      items.map(item => `<li data-version="${escape(item.id)}"><h3>${escape(item.title)}</h3><p>${escape(item.description)}</p></li>`).join('') +
      '</ul></div></article>').join('') + '</div>';
  };
  let html = timeline(published.slice(0,2));
  const older = published.slice(2);
  if (older.length) {
    const range = `${older.at(-1).date.replaceAll('-', '.')}–${older[0].date.replaceAll('-', '.')}`;
    html += `<details class="older"><summary>查看完整歷史（${range}）<span>從第一版開始的所有更新</span></summary>${timeline(older)}</details>`;
  }
  return html;
}

function update(html, entries) {
  if (html.split(start).length !== 2 || html.split(end).length !== 2 || html.indexOf(end) < html.indexOf(start)) {
    throw Error('Homepage release markers missing or duplicated');
  }
  return html.slice(0, html.indexOf(start) + start.length) + render(entries) + html.slice(html.indexOf(end));
}

function generate(target = path.join(root, 'pages/home/index.html')) {
  const entries = JSON.parse(fs.readFileSync(path.join(root, 'tools/home-releases.json'), 'utf8'));
  const previous = fs.readFileSync(target, 'utf8');
  const next = update(previous, entries);
  if (previous !== next) fs.writeFileSync(target, next);
}

module.exports = {render, update, generate};
if (require.main === module) { generate(); console.log('Homepage release history updated.'); }
