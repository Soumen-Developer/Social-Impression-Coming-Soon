/**
 * Haqdara - the Google Sheet behind the page.
 * 1. Paste this whole file into Extensions > Apps Script, replacing what is there.
 * 2. Choose "setup" at the top and press Run. It builds the tabs.
 * 3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 */
const TABS = {
  Settings: ['Setting', 'Value', 'What it does'],
  Emails: ['When', 'Email', 'Name'],
  Haqnamas: ['When sealed', 'Id', 'Haqnama (locked)', 'Letter (locked)', 'Their signature (locked)', 'When signed']
};
const DEFAULTS = [
  ['Release date', new Date('2027-01-04T00:00:00+05:30'), 'The countdown ends and letters unlock at midnight, India time'],
  ['Pre-save date', new Date('2027-01-04T00:00:00+05:30'), 'The pre-save link is shown from midnight on this day, India time'],
  ['Pre-save link', '', 'Before release: where "Save our song" goes. Must start with https://'],
  ['Listen link', '', 'From release day: where "Save our song" and "Abhi suno" go'],
  ['Spotify profile', 'https://open.spotify.com/artist/0LkRQvoXzFq9vtfY2kPjXH', 'Shows the "Follow on Spotify" button']
];

function setup() {
  const book = SpreadsheetApp.getActive();
  book.setSpreadsheetTimeZone('Asia/Kolkata');
  Object.keys(TABS).forEach(name => {
    const tab = book.getSheetByName(name) || book.insertSheet(name), head = TABS[name];
    tab.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#172230').setFontColor('#ffd58c');
    tab.setFrozenRows(1);
  });
  const set = book.getSheetByName('Settings');
  const have = rows(set).map(r => r[0]);
  DEFAULTS.filter(d => have.indexOf(d[0]) < 0).forEach(d => set.appendRow(d));
  set.getRange('B2:B').setHorizontalAlignment('left');
  ['Release date', 'Pre-save date'].forEach(d => set.getRange(rows(set).map(r => r[0]).indexOf(d) + 2, 2).setNumberFormat('d mmmm yyyy'));
  set.setColumnWidth(1, 150).setColumnWidth(2, 330).setColumnWidth(3, 460);
  const mail = book.getSheetByName('Emails');
  mail.setColumnWidth(1, 160).setColumnWidth(2, 280).setColumnWidth(3, 200);
  mail.getRange('A2:A').setNumberFormat('d mmm yyyy, h:mm am/pm');
  const deeds = book.getSheetByName('Haqnamas');
  deeds.getRange('A2:A').setNumberFormat('d mmm yyyy, h:mm am/pm');
  deeds.getRange('F2:F').setNumberFormat('d mmm yyyy, h:mm am/pm');
  const blank = book.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0) book.deleteSheet(blank);
}

function rows(tab) { const n = tab.getLastRow() - 1; return n > 0 ? tab.getRange(2, 1, n, tab.getLastColumn()).getValues() : []; }
function tab(name) { return SpreadsheetApp.getActive().getSheetByName(name); }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
// Text from strangers must never run as a formula
function plain(s) { return /^[=+\-@'\t\r]/.test(s) ? "'" + s : s; }
function locked(s, max) { return typeof s === 'string' && s.length > 20 && s.length <= max && /^[A-Za-z0-9+\/]+=*$/.test(s); }

function settings() {
  const s = {};
  rows(tab('Settings')).forEach(r => { s[r[0]] = r[1]; });
  const time = v => v instanceof Date ? v.getTime() : 0, opens = time(s['Pre-save date']), link = v => /^https:\/\/[^\s"<>]+$/.test(String(v || '').trim()) ? String(v).trim() : '';
  return { release: time(s['Release date']), presaveAt: opens, presave: Date.now() >= opens ? link(s['Pre-save link']) : '', listen: link(s['Listen link']), follow: link(s['Spotify profile']) };
}
function find(id) {
  if (!/^[0-9a-f]{32}$/.test(id || '')) return 0;
  const t = tab('Haqnamas'), n = t.getLastRow() - 1;
  if (n < 1) return 0;
  const i = t.getRange(2, 2, n, 1).getValues().findIndex(r => r[0] === id);
  return i < 0 ? 0 : i + 2;
}

function doGet(e) {
  const id = e && e.parameter && e.parameter.l, s = settings();
  if (!id) return reply(Object.assign({ ok: true }, s));
  const at = find(id);
  if (!at) return reply({ error: 'none' });
  const r = tab('Haqnamas').getRange(at, 1, 1, 6).getValues()[0], cut = v => String(v || '').replace(/^x:/, '');
  // The letter leaves this sheet only once the song is out
  return reply({ ok: true, deed: cut(r[2]), sig: cut(r[4]), note: s.release && Date.now() >= s.release ? cut(r[3]) : '' });
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (x) { return reply({ error: 'bad' }); }
  if (!b || typeof b !== 'object') return reply({ error: 'bad' });
  const cache = CacheService.getScriptCache(), key = 'n' + Math.floor(Date.now() / 60000), n = Number(cache.get(key) || 0);
  if (n > 300) return reply({ error: 'busy' });
  cache.put(key, String(n + 1), 120);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return reply({ error: 'busy' });
  try {
    if (b.do === 'seal') {
      if (!locked(b.deed, 45000) || !locked(b.note, 12000)) return reply({ error: 'bad' });
      const id = Utilities.getUuid().replace(/-/g, '');
      tab('Haqnamas').appendRow([new Date(), id, 'x:' + b.deed, 'x:' + b.note, '', '']);
      return reply({ ok: true, id: id });
    }
    if (b.do === 'sign') {
      const at = find(b.id);
      if (!at) return reply({ error: 'none' });
      if (!locked(b.sig, 45000)) return reply({ error: 'bad' });
      const t = tab('Haqnamas');
      if (t.getRange(at, 5).getValue()) return reply({ error: 'signed' });
      t.getRange(at, 5, 1, 2).setValues([['x:' + b.sig, new Date()]]);
      return reply({ ok: true });
    }
    if (b.website) return reply({ ok: true });               // a bot filled the hidden box
    const email = String(b.email || '').trim().toLowerCase(), name = String(b.name || '').trim().slice(0, 40);
    if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return reply({ error: 'email' });
    const t = tab('Emails');
    if (!rows(t).some(r => String(r[1]).toLowerCase() === email)) t.appendRow([new Date(), plain(email), plain(name)]);
    return reply({ ok: true });
  } finally { lock.releaseLock(); }
}
