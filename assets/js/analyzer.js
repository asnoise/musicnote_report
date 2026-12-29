// Parsing, validation and calculations
window.JD = {};
JD.fields = [['sl','Sl NO'],['isrc','ISRS','ISRC'],['song','Song Name'],['artist','Artist'],['label','Label'],['album','Album'],['platform','Platform'],['country','Country'],['month','Month/Year'],['streams','Streams'],['revenue','Revenue (INR)'],['wallet','Wallet Status'],['covered','Months Covered']];
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

JD.month = v => {
  let y, m, x, s = String(v).trim();
  if (typeof v === 'number' && v > 20000) ({y, m} = XLSX.SSF.parse_date_code(v));
  else if ((x = s.match(/^(\d{4})[-\/](\d{1,2})([-\/]\d{1,2})?$/))) [y, m] = [x[1], x[2]];
  else if ((x = s.match(/^(?:\d{1,2}[-\/])?(\d{1,2})[-\/](\d{4})$/))) [m, y] = [x[1], x[2]];
  else if ((x = s.match(/^([a-z]{3})[a-z]*[\s\-\/']*(\d{4}|\d{2})$/i))) {
    m = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(x[1].toLowerCase()) / 3 + 1;
    y = x[2].length === 2 ? '20' + x[2] : x[2];
  }
  return Number.isInteger(+m) && m >= 1 && m <= 12 ? y + '-' + String(m).padStart(2, '0') : null;
};
const num = v => {
  const s = String(v).replace(/[,₹\s]/g, '');
  return s && Number.isFinite(+s) ? +s : null;
};

JD.parse = async file => {
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) throw Error('Choose an XLSX, XLS or CSV file.');
  const wb = /\.csv$/i.test(file.name)
    ? XLSX.read(await file.text(), {type: 'string', raw: true})
    : XLSX.read(await file.arrayBuffer(), {type: 'array'});
  const grid = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {header: 1, defval: ''});
  if (!grid.length) throw Error('The first sheet is empty.');
  const heads = grid[0].map(norm);
  const idx = JD.fields.map(([, ...names]) => heads.findIndex(h => names.map(norm).includes(h)));
  const missing = JD.fields.filter((f, i) => idx[i] < 0).map(f => f[1]);
  if (missing.length) throw Error('Missing columns: ' + missing.join(', '));
  const rows = [], errors = [];
  grid.slice(1).forEach((line, n) => {
    if (line.every(c => String(c).trim() === '')) return;
    const r = {};
    JD.fields.forEach(([k], i) => r[k] = String(line[idx[i]] ?? '').trim());
    const month = JD.month(line[idx[8]]), streams = num(r.streams), revenue = num(r.revenue);
    const bad = [!month && 'Month/Year', streams === null && 'Streams', revenue === null && 'Revenue'].filter(Boolean);
    if (bad.length) return errors.push(`Row ${n + 2}: invalid ${bad.join(', ')}`);
    ['song','artist','label','album','platform','country'].forEach(k => r[k] ||= 'Unknown');
    const w = r.wallet.toLowerCase();
    r.wallet = w ? w[0].toUpperCase() + w.slice(1) : 'Unspecified';
    rows.push(Object.assign(r, {month, year: month.slice(0, 4), streams, revenue}));
  });
  if (!rows.length) throw Error('No valid rows found. ' + errors.slice(0, 3).join('; '));
  return {rows, errors};
};

JD.group = (rows, key, byName) => {
  const map = new Map();
  rows.forEach(r => {
    const id = key === 'song' && r.isrc ? r.isrc : r[key];
    const g = map.get(id) || {name: r[key], streams: 0, revenue: 0};
    g.streams += r.streams; g.revenue += r.revenue; map.set(id, g);
  });
  return [...map.values()].sort(byName ? (a, b) => a.name.localeCompare(b.name) : (a, b) => b.revenue - a.revenue);
};
JD.money = n => 'INR ' + n.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
JD.summary = rows => {
  const sum = (a, k) => a.reduce((t, r) => t + r[k], 0);
  const revenue = sum(rows, 'revenue'), streams = sum(rows, 'streams');
  const count = k => JD.group(rows, k).length.toLocaleString('en-IN');
  const wallet = s => JD.money(sum(rows.filter(r => r.wallet === s), 'revenue'));
  return [['Total revenue', JD.money(revenue)], ['Total streams', streams.toLocaleString('en-IN')],
    ['Average per stream', 'INR ' + (streams ? revenue / streams : 0).toFixed(4)],
    ['Songs', count('song')], ['Artists', count('artist')], ['Labels', count('label')], ['Platforms', count('platform')],
    ['Wallet paid', wallet('Paid')], ['Wallet pending', wallet('Pending')], ['Wallet processing', wallet('Processing')]];
};
