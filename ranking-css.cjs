// Controle: node ranking-css-v2-local.cjs
// Toepassen: node ranking-css-v2-local.cjs --apply
// No Git commands, no network requests, no changes to any other files.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const file = path.resolve('src/App.css');
const expectedHash = 'a05a22b0072f4aad30cf89d21e007a32232f70a305d76e8074aabf1d8910c9b6';
const ranges = [[715, 741], [986, 988], [1149, 1161], [1168, 1173], [1178, 1184], [1555, 1575], [2722, 2727], [2746, 2750], [3873, 3880], [5445, 5465], [5476, 5480]];
const css = String.raw`
/* 09. Spelersranglijst */

.players-ranking-page {
  width: 100%; max-width: 1400px; min-width: 0;
  margin: 0 auto; padding: 24px; text-align: left;
  color: var(--text-color);
}
.players-ranking-header {
  margin-bottom: 20px; padding: 24px 26px;
  border: 1px solid var(--border-color); border-left: 5px solid var(--accent);
  border-radius: var(--radius-lg);
  background: linear-gradient(115deg, var(--accent-soft), transparent 75%), var(--card-background);
  box-shadow: var(--shadow-card);
}
.players-ranking-header h1 { margin: 0 0 5px; font-size: 28px; }
.players-ranking-header p { margin: 0; color: var(--muted-text-color); font-size: 14px; }
.ranking-panel {
  min-width: 0; border: 1px solid var(--border-color);
  border-radius: var(--radius-lg); background: var(--card-background);
  box-shadow: var(--shadow-card);
}
.ranking-categories, .ranking-stat-options {
  display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 20px;
  border-bottom: 1px solid var(--border-color);
}
.app .players-ranking-page button:not(.modal-close) {
  font-size: 14px; min-height: 40px; padding: 8px 12px;
  overflow-wrap: anywhere;
}
.app .players-ranking-page .ranking-categories button {
  background: transparent; color: var(--muted-text-color);
  border: 1px solid transparent; border-radius: 0;
}
.app .players-ranking-page .ranking-categories button.active {
  color: var(--text-color); border-bottom: 3px solid var(--accent);
}
.app .players-ranking-page .ranking-stat-options button,
.app .players-ranking-page .ranking-pagination button,
.app .players-ranking-page .ranking-selected-teams button,
.app .players-ranking-page .ranking-clear-teams {
  color: var(--text-color); background: var(--secondary-background);
  border: 1px solid var(--border-color); border-radius: var(--radius-sm);
}
.app .players-ranking-page .ranking-stat-options button.active {
  background: var(--accent-soft); border-color: var(--accent); color: var(--text-color);
}
.app .players-ranking-page button:not(:disabled):hover { border-color: var(--accent); }
.ranking-filters {
  display: flex; flex-wrap: wrap; gap: 14px; padding: 16px 20px;
  align-items: flex-start;
}
.ranking-field, .ranking-club-filter {
  flex: 1 1 170px; min-width: 0;
  display: flex; flex-direction: column; gap: 5px;
  font-size: 13px; font-weight: 600;
}
.ranking-search { flex-grow: 1.5; }
.app .ranking-field input, .app .ranking-field select,
.app .ranking-club-dropdown input[type="search"], .ranking-club-details summary {
  width: 100%; min-width: 0; min-height: 44px; padding: 9px 12px;
  border: 1px solid var(--border-color); border-radius: var(--radius-sm);
  background: var(--input-background); color: var(--text-color);
  font-family: inherit; font-size: 16px; font-weight: 400;
}
.app.dark .ranking-field select, .app.dark .ranking-field input, .app.dark .ranking-club-dropdown { color-scheme: dark; }
.ranking-club-details { position: relative; }
.ranking-club-details summary {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  cursor: pointer; list-style: none;
}
.ranking-club-details summary::-webkit-details-marker { display: none; }
.ranking-club-details summary span:first-child { overflow-wrap: anywhere; min-width: 0; }
.ranking-chevron { flex: 0 0 8px; width: 8px; height: 8px; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(45deg); }
.ranking-club-details[open] .ranking-chevron { transform: rotate(225deg); }
.ranking-club-details summary:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
.ranking-club-dropdown {
  position: absolute; z-index: 20; top: calc(100% + 6px); left: 0;
  width: max(100%, 260px); max-width: calc(100vw - 48px);
  display: grid; gap: 8px; padding: 12px;
  border: 1px solid var(--border-color); border-radius: var(--radius-md);
  background: var(--card-background); box-shadow: var(--shadow-card-hover);
}
.ranking-club-options { max-height: 250px; overflow-y: auto; display: grid; gap: 2px; }
.ranking-club-option { display: flex; align-items: center; gap: 9px; min-height: 42px; padding: 6px 4px; cursor: pointer; font-weight: 400; }
.ranking-club-option:hover { background: var(--accent-soft); }
.app .ranking-club-option input[type="checkbox"] { width: 18px; height: 18px; min-height: 0; flex: 0 0 18px; margin: 0; padding: 0; accent-color: var(--accent); }
.ranking-club-option img { width: 24px; height: 24px; object-fit: contain; flex-shrink: 0; }
.ranking-club-option span { overflow-wrap: anywhere; min-width: 0; }
.ranking-no-clubs { margin: 8px 0; color: var(--muted-text-color); }
.app .players-ranking-page .ranking-close-clubs { background: var(--accent-hover); border-color: var(--accent-hover); color: #fff; }
.ranking-selected-teams { flex-basis: 100%; display: flex; gap: 6px; flex-wrap: wrap; }
.app .players-ranking-page .ranking-selected-teams button { display: inline-flex; align-items: center; gap: 8px; min-height: 34px; padding: 5px 10px; font-size: 13px; }
.ranking-leader {
  margin: 0 20px 8px; padding: 14px 18px; display: flex; align-items: center; gap: 15px;
  background: var(--accent-soft); border-left: 3px solid var(--accent); border-radius: var(--radius-md);
}
.ranking-leader img { width: 48px; height: 48px; object-fit: contain; flex-shrink: 0; }
.ranking-leader-player { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; overflow-wrap: anywhere; }
.ranking-leader-player > span { font-size: 13px; color: var(--muted-text-color); }
.ranking-leader-player .ranking-leader-label { font-weight: 700; color: var(--text-color); font-size: 12px; }
.ranking-leader-player > strong { font-size: 17px; line-height: 1.3; }
.ranking-leader-value { flex-shrink: 0; font-size: clamp(18px, 3vw, 32px); font-variant-numeric: tabular-nums; color: var(--text-color); }
.ranking-table-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 16px 20px 12px; }
.ranking-table-heading h2 { font-size: 20px; margin: 0; scroll-margin-top: 85px; }
.ranking-table-heading > span { font-size: 13px; color: var(--muted-text-color); }
.ranking-table-wrapper { width: 100%; overflow-x: auto; }
.ranking-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 14px; font-variant-numeric: tabular-nums; text-align: left; color: var(--table-text-color); }
.ranking-table th, .ranking-table td { padding: 10px 12px; border-bottom: 1px solid var(--border-color); vertical-align: middle; overflow-wrap: anywhere; }
.ranking-table thead th { background: var(--secondary-background); color: var(--muted-text-color); font-size: 13px; }
.ranking-table thead th:first-child { width: 10%; text-align: center; }
.ranking-table thead th:nth-child(3) { width: 18%; text-align: center; }
.ranking-table thead th:last-child { width: 23%; text-align: right; color: var(--text-color); }
.ranking-table tbody tr:hover { background: var(--accent-soft); }
.ranking-table tbody tr:last-child > * { border-bottom: 0; }
.ranking-table .ranking-place, .ranking-table .ranking-position { text-align: center; color: var(--muted-text-color); }
.ranking-player { display: flex; align-items: center; gap: 10px; min-width: 0; }
.ranking-player img { width: 28px; height: 28px; flex-shrink: 0; object-fit: contain; }
.ranking-player-text { min-width: 0; display: flex; flex-direction: column; line-height: 1.35; }
.ranking-player-name { font-weight: 600; }
.ranking-player-team { font-size: 12px; font-weight: 400; color: var(--muted-text-color); }
.ranking-stat-value { text-align: right; font-weight: 700; }
.ranking-stat-unknown { color: var(--muted-text-color); font-weight: 400; }
.ranking-table .ranking-empty { padding: 24px; text-align: center; color: var(--muted-text-color); }
.ranking-pagination { padding: 14px 20px; border-top: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; font-size: 13px; }
.ranking-pagination-controls { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.ranking-pagination button:disabled { opacity: .5; cursor: not-allowed; transform: none; }
@media (max-width: 600px) {
  .players-ranking-page { padding: 12px 8px; }
  .players-ranking-header { padding: 16px 14px; margin-bottom: 14px; }
  .players-ranking-header h1 { font-size: 24px; }
  .ranking-categories, .ranking-stat-options { gap: 5px; padding: 8px 10px; }
  .ranking-categories { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .app .players-ranking-page button:not(.modal-close) { font-size: 13px; padding: 7px 9px; }
  .ranking-filters { padding: 12px; gap: 10px; }
  .ranking-field, .ranking-club-filter { flex-basis: 140px; }
  .ranking-search { flex-basis: 100%; }
  .ranking-club-dropdown { position: static; width: 100%; max-width: none; margin-top: 6px; }
  .ranking-club-filter:has(details[open]) { flex-basis: 100%; }
  .ranking-leader { margin: 0 10px 6px; padding: 12px; gap: 9px; }
  .ranking-leader img { width: 32px; height: 32px; }
  .ranking-leader-player > strong { font-size: 14px; }
  .ranking-table-heading { padding: 12px; }
  .ranking-table-heading h2 { font-size: 18px; }
  .ranking-table th, .ranking-table td { padding: 10px 6px; font-size: 12px; }
  .ranking-table thead th { font-size: 11px; }
  .ranking-table thead th:first-child { width: 11%; }
  .ranking-table thead th:nth-child(3) { width: 16%; }
  .ranking-table thead th:last-child { width: 25%; }
  .ranking-player { gap: 6px; }
  .ranking-player img { width: 21px; height: 21px; }
  .ranking-player-team { font-size: 11px; }
  .ranking-pagination { padding: 12px; justify-content: center; }
}
@media (prefers-reduced-motion: reduce) {
  .players-ranking-page button { transition: none; }
}
`.trimStart();
function fail(message) {
  console.error(message);
  process.exitCode = 1;
}
function hash(content) {
  return crypto.createHash('sha256').update(content.replace(/\n$/, ''), 'utf8').digest('hex');
}
function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || args.some(arg => arg !== '--apply')) return fail('Gebruik geen argument of alleen --apply.');
  if (!fs.existsSync(file)) return fail('src/App.css niet gevonden. Start in de hoofdmap van je repository.');
  const original = fs.readFileSync(file, 'utf8');
  const bom = original.startsWith('\uFEFF') ? '\uFEFF' : '';
  const body = original.slice(bom.length);
  if (/\r(?!\n)/.test(body) || (body.includes('\r\n') && body.replace(/\r\n/g, '').includes('\n'))) return fail('Onverwachte gemengde regeleinden. Niets gewijzigd.');
  const eol = body.includes('\r\n') ? '\r\n' : '\n';
  const normalized = body.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const startMarker = '/* 09. Spelersranglijst */';
  const endMarker = '/* 10. Spelers vergelijken */';
  const start = lines.indexOf(startMarker);
  const end = lines.indexOf(endMarker);
  if (start < 0 || end <= start || lines.lastIndexOf(startMarker) !== start || lines.lastIndexOf(endMarker) !== end) return fail('Sectie 09 of 10 niet eenduidig gevonden. Niets gewijzigd.');
  const rankingPattern = /(?:\.players-ranking-|\.ranking-)/;
  const outside = lines.slice(0, start).concat(lines.slice(end));
  if (lines.slice(start, end).join('\n').trim() === css.trim() && !outside.some(line => rankingPattern.test(line))) {
    console.log('Nieuwe CSS staat al bij sectie 09. Niets gewijzigd.');
    return;
  }
  if (hash(normalized) !== expectedHash || start !== 6289 || end !== 6467) return fail('App.css wijkt af van het aangeleverde CSS-bestand. Niets gewijzigd.');
  const updated = [...lines.slice(0, start), ...css.trimEnd().split('\n'), '', ...lines.slice(end)];
  for (const [a, b] of [...ranges].reverse()) {
    if (!outside.slice(a - 1, b).some(line => rankingPattern.test(line))) return fail('Een oude CSS-regel ontbreekt. Niets gewijzigd.');
    outside.splice(a - 1, b - a + 1);
    updated.splice(a - 1, b - a + 1);
  }
  if (outside.some(line => rankingPattern.test(line))) return fail('Er staan nog ranglijstregels buiten sectie 09. Niets gewijzigd.');
  if (!args.includes('--apply')) {
    console.log('Controle geslaagd. 11 verspreide ranglijstblokken en sectie 09 worden vervangen. Niets gewijzigd.');
    return;
  }
  const result = bom + updated.join(eol);
  fs.writeFileSync(file, result, 'utf8');
  console.log('Alle ranglijst-CSS staat nu bij sectie 09. Alleen src/App.css is gewijzigd.');
}
main();
