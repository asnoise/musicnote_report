// PDF, Excel and CSV downloads (all generated in the browser)
const table = rows => rows.map(r => Object.fromEntries(JD.fields.map(([k, h]) => [h, r[k]])));
const grouped = (rows, k) => JD.group(rows, k, k === 'month' || k === 'year');
const stamp = ext => `jonom-royalty-${new Date().toISOString().slice(0, 10)}.${ext}`;

JD.csv = rows => {
  const safe = table(rows).map(o => Object.fromEntries(Object.entries(o).map(([k, v]) =>
    [k, typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v])));
  const text = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(safe));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + text], {type: 'text/csv'}));
  a.download = stamp('csv'); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

JD.excel = rows => {
  const wb = XLSX.utils.book_new();
  const add = (name, data) => XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), name);
  add('Records', table(rows));
  add('Summary', JD.summary(rows).map(([Metric, Value]) => ({Metric, Value})));
  ['song','artist','platform','country','month','year','wallet'].forEach(k => add('By ' + k, grouped(rows, k)));
  XLSX.writeFile(wb, stamp('xlsx'));
};

JD.pdf = rows => {
  const doc = new jspdf.jsPDF();
  doc.setFillColor(10, 20, 64); doc.rect(0, 0, 210, 30, 'F');
  try {
    const img = document.getElementById('logo'), c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    const w = Math.min(40, 20 * c.width / c.height);
    doc.addImage(c.toDataURL('image/png'), 'PNG', 10, 5, w, w * c.height / c.width);
  } catch (e) { console.warn('Logo not added to PDF', e); }
  doc.setTextColor(255); doc.setFontSize(15); doc.text('Jonom Digital Royalty Report', 55, 18);
  doc.autoTable({startY: 36, head: [['Metric', 'Value']], body: JD.summary(rows)});
  [['song','Top 10 songs',10],['artist','Top 10 artists',10],['platform','Top 10 platforms',10],['country','Countries'],['month','Monthly'],['year','Yearly'],['wallet','Wallet status']].forEach(([k, title, top]) =>
    doc.autoTable({head: [[title, 'Streams', 'Revenue']], body: grouped(rows, k).slice(0, top).map(g => [g.name, g.streams.toLocaleString('en-IN'), JD.money(g.revenue)])}));
  document.querySelectorAll('#charts canvas').forEach((c, i) => {
    if (i % 2 === 0) doc.addPage();
    const h = Math.min(120, 190 * c.height / c.width), w = h * c.width / c.height, y = 12 + (i % 2) * 138;
    doc.setTextColor(0); doc.setFontSize(11); doc.text(c.getAttribute('aria-label'), 10, y);
    doc.addImage(c.toDataURL('image/png'), 'PNG', 10, y + 4, w, h);
  });
  doc.save(stamp('pdf'));
};
