// Interface: upload, filters, charts and tables
(() => {
const $id = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const filters = [['artist','Artist'],['label','Label'],['song','Song'],['album','Album'],['platform','Platform'],['country','Country'],['month','Month/Year'],['wallet','Wallet status']];
const charts = [['song','Top 10 songs by revenue'],['artist','Top 10 artists by revenue'],['platform','Top 10 platforms by revenue'],['country','Top 10 countries: revenue and streams'],['month','Monthly revenue and streams'],['year','Yearly revenue and streams'],['wallet','Revenue by wallet status']];
let data = null, view = [], made = [], dt = null, job = 0;
Chart.defaults.color = '#8f9bc4';

const note = (type, html) => $id('messages').innerHTML = `<div class="alert alert-${type} mb-2">${html}</div>`;
const rowsHtml = (head, body) => `<thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;

function clear(keepInput) {
  job++; data = null; view = [];
  made.forEach(c => c.destroy()); made = [];
  if (dt) { dt.clear().destroy(); dt = null; }
  ['messages','preview','records','breakdown','kpis','charts','filters'].forEach(id => $id(id).innerHTML = '');
  $id('dash').hidden = true; $id('analyse').disabled = true;
  if (!keepInput) $id('file').value = '';
}

$id('file').onchange = async e => {
  const file = e.target.files[0];
  clear(true);
  if (!file) return;
  const mine = job;
  note('info', 'Reading file…');
  try {
    const result = await JD.parse(file);
    if (mine !== job) return;
    data = result;
    const n = data.errors.length;
    note(n ? 'warning' : 'success', `${data.rows.length} valid rows.` + (n ? ` <b>${n} rows are excluded from all totals:</b><br>${data.errors.slice(0, 20).map(esc).join('<br>')}` : ''));
    $id('preview').innerHTML = rowsHtml(JD.fields.map(f => f[1]), data.rows.slice(0, 10).map(r => JD.fields.map(f => r[f[0]])));
    $id('analyse').disabled = false;
  } catch (err) { if (mine === job) note('danger', esc(err.message)); }
};

$id('analyse').onclick = () => {
  $id('filters').innerHTML = filters.map(([k, label]) => `<div class="col-6 col-md-3"><label for="f-${k}">${label}</label><select id="f-${k}" data-key="${k}" class="form-select"><option value="">All</option>${[...new Set(data.rows.map(r => r[k]))].sort().map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('')}</select></div>`).join('');
  $id('dash').hidden = false;
  render();
};

function render() {
  const picked = [...document.querySelectorAll('#filters select')].filter(s => s.value);
  view = data.rows.filter(r => picked.every(s => r[s.dataset.key] === s.value));
  $id('kpis').innerHTML = JD.summary(view).map(([k, v]) => `<div class="col-6 col-md-4 col-xl"><div class="glass kpi">${k}<b>${v}</b></div></div>`).join('');
  made.forEach(c => c.destroy());
  $id('charts').innerHTML = charts.map(([k, t]) => `<div class="col-lg-6"><div class="glass h-100"><h2 class="h6">${t}</h2><div class="chart"><canvas id="c-${k}" aria-label="${t}" role="img"></canvas></div></div></div>`).join('');
  made = charts.map(([k]) => {
    const time = k === 'month' || k === 'year', dual = time || k === 'country', pie = k === 'wallet';
    let g = JD.group(view, k, time);
    if (!time && !pie) g = g.slice(0, 10);
    const sets = [{label: 'Revenue (INR)', data: g.map(x => x.revenue), backgroundColor: pie ? ['#3b82f6','#a855f7','#22d3ee','#818cf8','#f472b6'] : '#3b82f6', xAxisID: 'x', yAxisID: 'y'}];
    if (dual) sets.push({label: 'Streams', data: g.map(x => x.streams), backgroundColor: '#a855f7', xAxisID: 'x', yAxisID: 'y1'});
    if (pie) sets.forEach(s => { delete s.xAxisID; delete s.yAxisID; });
    return new Chart($id('c-' + k), {type: pie ? 'doughnut' : 'bar', data: {labels: g.map(x => x.name), datasets: sets},
      options: {maintainAspectRatio: false, animation: false, indexAxis: dual || pie ? 'x' : 'y',
        scales: dual ? {y1: {position: 'right', grid: {display: false}}} : pie ? {} : {x: {}, y: {}}}});
  });
  breakdown();
  if (dt) dt.clear().rows.add(view).draw();
  else dt = jQuery('#records').DataTable({data: view, deferRender: true,
    columns: JD.fields.map(([k, h]) => ({data: k, title: h, render: jQuery.fn.dataTable.render.text()}))});
}

function breakdown() {
  const k = $id('group').value;
  $id('breakdown').innerHTML = rowsHtml(['Name','Streams','Revenue','Per stream (INR)'], JD.group(view, k, k === 'month' || k === 'year').map(g => [g.name, g.streams.toLocaleString('en-IN'), JD.money(g.revenue), g.streams ? (g.revenue / g.streams).toFixed(4) : '0']));
}

$id('filters').onchange = render;
$id('group').onchange = breakdown;
$id('reset').onclick = () => { document.querySelectorAll('#filters select').forEach(s => s.value = ''); dt.search(''); render(); };
$id('clear').onclick = () => clear();
$id('print').onclick = () => window.print();
[['pdf','pdf'],['xlsx','excel'],['csv','csv']].forEach(([id, fn]) => $id(id).onclick = () => view.length ? JD[fn](view) : alert('No rows match these filters.'));
window.addEventListener('pagehide', () => clear());
})();
