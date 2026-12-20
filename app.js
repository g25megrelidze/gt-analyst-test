/* GT Analyst — test site. Plain JS, no build step. */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N = v => (v == null || v === '' || isNaN(v)) ? '—' : String(Math.round(+v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const D1 = v => (v == null || isNaN(v)) ? '—' : (+v).toFixed(1).replace('.', ',');
const M = v => (v == null || v === '' || isNaN(v)) ? '—' : (Math.abs(v) >= 1e6 ? (v/1e6).toFixed(1).replace('.', ',') + ' მლნ ₾' : Math.abs(v) >= 1e3 ? N(v/1e3) + ' ათ. ₾' : N(v) + ' ₾');
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
const mk = m => m ? `<span class="mk ${esc(m)}">${({confirmed:'დადასტურებული',proposed:'შემოთავაზებული',weak:'სუსტი',sample:'ნიმუში',ph:'მალე'})[m] || esc(m)}</span>` : '';
const yearOf = d => d ? String(d).slice(0, 4) : '';
const qOf = d => { if (!d) return ''; const m = +String(d).slice(5, 7); return m ? 'Q' + Math.ceil(m / 3) : ''; };

/* ---------- Real headline figures (from GT Analyst status notes of 19 Dec 2026) ---------- */
const FACTS = {
  scope: { tenders: 1676, whole: 1591, part: 84, not: 1, newRed: 45, src: 'Reader (ჩატი 6), 19 დეკ.; მონაცემი ლეპტოპიდან', mark: 'proposed' },
  export: { tenders: 92668, offers: 68417, lines: 58721, notes: 32019, research: 12446, src: 'ექსპორტი, 19 დეკ. 21:54' },
  library: { companies: 69695, multi: 486, buyers: 1304, contracts: 13604, plans: 15744, researchRead: 2003, researchAll: 4175, money2026: 520.5e6, moneyAll: 3842.9e6, src: 'ბიბლიოთეკა, 19 დეკ.' },
  vehicles: { gt: 47.9e6, gtN: 59, tegeta: 35.5e6, cm: 22.8e6, noGt: 297, noGtMoney: 85.9e6, single: 62, gtDq: 6, src: 'Economist (ჩატი 11), ავტომობილები 2025–26', mark: 'proposed' },
  waste: { contracts: 89, money: 11.27e6, orienti: 41, gt: 21, under: '2 / 3', src: 'Economist (ჩატი 11), კონტეინერები 2025–26', mark: 'proposed' },
  police: { rows: 47496229, files: 529, flows: 6249352, register: 2106571, live: '1,70–1,84 მლნ', src: 'police.ge, 7 ნაკრები, 2017 – 2026 Q3' },
  geo: { rows: 845014, headings: 34, src: 'საქსტატი, 2017 – ოქტ. 2026' },
  nbg: { days: 2880, src: 'ეროვნული ბანკი' },
  news: { read: 101, matched: 9901, archive: 175927, src: 'Reporter (ჩატი 8)' },
  cross: { total: 126, over: 42, gaps: 32, nodate: 46, codes: 6, src: 'ბიბლიოთეკა, ნაბიჯი 6' },
  tree: { cats: 14, types: 96, variants: 338 }
};

/* ---------- Data loading ---------- */
const FILES = ['manifest','tenders','offers','stage_sheet','contracts','plans_research','companies','police_summary','geostat_summary','news','cross_check'];
const D = { has: {}, sample: false };
async function getJSON(name) {
  for (const ext of ['.json', '.json.gz']) {
    try {
      const r = await fetch('/data/' + name + ext, { cache: 'no-cache' });
      if (!r.ok) continue;
      if (ext === '.json.gz' && 'DecompressionStream' in window && !(r.headers.get('content-encoding') || '').includes('gzip')) {
        const ds = r.body.pipeThrough(new DecompressionStream('gzip'));
        return JSON.parse(await new Response(ds).text());
      }
      return await r.json();
    } catch (e) { /* try next */ }
  }
  return null;
}
const pick = (o, ...ks) => { for (const k of ks) if (o[k] != null && o[k] !== '') return o[k]; return null; };
const bool = v => v === true || v === 1 || v === '1' || /^(true|yes|y|კი)$/i.test(String(v ?? ''));
const num = v => { if (v == null || v === '') return null; const n = +String(v).replace(/[\s,]/g, ''); return isNaN(n) ? null : n; };
function readNorm(v) { const s = String(v ?? '').toLowerCase(); if (/whole|full|complete|სრულ/.test(s)) return 'whole'; if (/part|ნაწილ/.test(s)) return 'part'; if (/new|red|ახალ/.test(s)) return 'new'; if (s) return 'not'; return 'not'; }
function normTender(t) {
  const no = pick(t, 'tender_no', 'tender', 'number', 'no', 'id');
  return {
    no: String(no || ''), title: pick(t, 'title', 'name', 'subject') || '', buyer: pick(t, 'buyer', 'buyer_name') || '', buyer_code: String(pick(t, 'buyer_code', 'buyer_id') || ''),
    cat: pick(t, 'category', 'cat') || 'სხვა', type: pick(t, 'type', 'product_type') || '', proc: pick(t, 'procedure', 'proc') || '', status: pick(t, 'status') || '',
    ann: pick(t, 'announced_date', 'announced', 'date') || '', dl: pick(t, 'deadline', 'deadline_date') || '',
    est: num(pick(t, 'estimated_gel', 'estimated', 'est_value')), con: num(pick(t, 'contract_gel', 'contract_value', 'contract')),
    winner: KA_NAME(pick(t, 'winner', 'winner_name') || ''), winner_code: String(pick(t, 'winner_code') || ''), bidders: num(pick(t, 'bidders', 'n_bidders', 'offers')),
    gt_bid: bool(pick(t, 'gt_bid')), gt_won: bool(pick(t, 'gt_won')), read: readNorm(pick(t, 'read_status', 'read')), region: pick(t, 'region') || '',
    url: pick(t, 'portal_url', 'url') || '', mark: pick(t, 'mark', 'confidence') || (D.sample ? 'sample' : 'proposed'),
    year: yearOf(pick(t, 'announced_date', 'announced', 'date')) || String(pick(t, 'year') || ''), q: qOf(pick(t, 'announced_date', 'announced', 'date')) || (pick(t, 'quarter') ? 'Q' + String(pick(t, 'quarter')).replace(/\D/g, '') : '')
  };
}
const KA_NAME = n => /^private person$/i.test(String(n).trim()) ? 'ფიზიკური პირი' : n;
const modelKey = (m, b) => { let k = String(m || '').toUpperCase().replace(/[-/_,.]+/g, ' ').replace(/\s+/g, ' ').trim(); const bk = brandKey(b); if (bk && k.startsWith(bk + ' ')) k = k.slice(bk.length + 1); return k; };
function normOffer(o) {
  return { no: String(pick(o, 'tender_no', 'tender', 'no') || ''), company: KA_NAME(pick(o, 'company', 'bidder', 'supplier') || ''), code: String(pick(o, 'company_code', 'code') || ''),
    price: num(pick(o, 'price_gel', 'price', 'amount')), brand: pick(o, 'brand') || '', model: pick(o, 'model') || '',
    ok: pick(o, 'qualified') == null ? null : bool(pick(o, 'qualified')), dq: pick(o, 'disqualification_reason', 'dq_reason', 'reason') || '',
    had: pick(o, 'certificates_had') || '', miss: pick(o, 'certificates_missing') || '', st: pick(o, 'status_ka') || '', status: String(pick(o, 'status') || ''), won: String(pick(o, 'status') || '') === 'won' };
}
async function loadAll() {
  const got = await Promise.all(FILES.map(getJSON));
  FILES.forEach((f, i) => { if (got[i] != null) { D[f] = got[i]; D.has[f] = true; } });
  const arr = x => Array.isArray(x) ? x : (x && (x.rows || x.data || x.items)) || [];
  if (!D.has.tenders) { D.sample = true; makeSample(); }
  else { D.T = arr(D.tenders).map(normTender); D.O = arr(D.offers).map(normOffer); }
  D.byNo = new Map(D.T.map(t => [t.no, t]));
  D.offBy = new Map(); D.O.forEach(o => { if (!D.offBy.has(o.no)) D.offBy.set(o.no, []); D.offBy.get(o.no).push(o); });
  // a winner chosen but contract not signed yet sits only in the offers file: copy it to the tender
  D.T.forEach(t => { if (t.winner) return; const w = (D.offBy.get(t.no) || []).find(o => o.won); if (w) { t.winner = w.company; t.winner_code = w.code; t.winSrc = 'offer'; t.wonPrice = w.price; } });
  D.T.forEach(t => { t.works = /^(construction|rehabilitation|repair works|building of)|road section|bypass|bridge crossing/i.test(t.title); });
  D.T.forEach(t => { t.hay = (t.no + ' ' + t.title + ' ' + t.buyer + ' ' + (t.winner || '') + ' ' + (t.type || '') + ' ' + (D.offBy.get(t.no) || []).map(o => o.brand + ' ' + o.model + ' ' + o.company).join(' ')).toLowerCase(); });
  D.cats = [...new Set(D.T.map(t => t.cat))].sort((a, b) => a.localeCompare(b, 'ka'));
  D.years = [...new Set(D.T.map(t => t.year).filter(Boolean))].sort();
  D.contracts = arr(D.contracts); D.plans = arr(D.plans_research); D.companiesF = arr(D.companies);
  D.newsA = arr(D.news); D.xc = arr(D.cross_check); D.geoA = arr(D.geostat_summary);
  buildCompanies();
  if (!D.sample) { const c = k => D.T.filter(t => t.read === k).length; const m = D.manifest || {}; FACTS.scope = { tenders: D.T.length, whole: c('whole'), part: c('part'), not: c('not'), newRed: c('new'), src: 'ექსპორტი ' + (m.export_date || ''), mark: 'proposed' }; }
}
function buildCompanies() {
  const m = new Map();
  const key = (name, code) => code || name;
  for (const o of D.O) {
    const k = key(o.company, o.code); if (!k) continue;
    if (!m.has(k)) m.set(k, { key: k, name: o.company, code: o.code, bids: 0, wins: 0, money: 0, dq: 0, cats: new Set(), brands: new Set(), tenders: new Set() });
    const c = m.get(k); c.bids++; c.tenders.add(o.no); if (o.ok === false) c.dq++; if (o.brand) c.brands.add(o.brand);
    const t = D.byNo.get(o.no); if (t) c.cats.add(t.cat);
  }
  for (const o of D.O) { if (!o.won) continue; const c = m.get(key(o.company, o.code)); const t = D.byNo.get(o.no); if (!c || !t) continue; c.wins++; c.money += t.con || 0; c.wonT = c.wonT || new Set(); c.wonT.add(o.no); }
  for (const t of D.T) {
    if (!t.winner) continue; const k = key(t.winner, t.winner_code);
    if (!m.has(k)) { m.set(k, { key: k, name: t.winner, code: t.winner_code, bids: 0, wins: 0, money: 0, dq: 0, cats: new Set(), brands: new Set(), tenders: new Set() }); }
    const c = m.get(k); c.cats.add(t.cat); c.tenders.add(t.no);
    if (!c.wonT || !c.wonT.has(t.no)) { c.wins++; c.money += t.con || 0; c.wonT = c.wonT || new Set(); c.wonT.add(t.no); }
  }
  // groups from the export (GT Group, Tegeta group)
  const GRP = new Map(); (D.companiesF || []).forEach(c => { if (c.group && c.code) GRP.set(String(c.code), /^GT/.test(c.group) ? 'GT ჯგუფი' : /Tegeta/i.test(c.group) ? 'თეგეტა ჯგუფი' : c.group); });
  D.grpOf = code => GRP.get(String(code || '')) || '';
  m.forEach(c => { c.group = D.grpOf(c.code); });
  // group entries (GT, Tegeta) for comparisons
  D.GRPS = [];
  [...new Set([...m.values()].map(c => c.group).filter(Boolean))].forEach(g => { const mem = [...m.values()].filter(c => c.group === g); const e = { key: 'grp:' + g, name: g, code: '', isGroup: true, members: mem, bids: new Set(D.O.filter(o => D.grpOf(o.code) === g).map(o => o.no)).size, wins: new Set(mem.flatMap(c => [...(c.wonT || [])])).size, money: mem.reduce((s, c) => s + c.money, 0), dq: mem.reduce((s, c) => s + c.dq, 0), cats: new Set(mem.flatMap(c => [...c.cats])), brands: new Set(mem.flatMap(c => [...c.brands])), tenders: new Set(mem.flatMap(c => [...c.tenders])), wonT: new Set(mem.flatMap(c => [...(c.wonT || [])])) }; D.GRPS.push(e); });
  D.C = [...m.values()].sort((a, b) => b.money - a.money);
  D.cBy = new Map(m); (D.GRPS || []).forEach(g => D.cBy.set(g.key, g));
}

/* ---------- Sample data (clearly marked) ---------- */
function makeSample() {
  const cats = { 'მსუბუქი ავტომობილები': ['სედანი', 'ჯიპი', 'პიკაპი'], 'ავტობუსები': ['ქალაქის ავტობუსი', 'მიკროავტობუსი'], 'ნაგავმზიდები': ['უკანა ჩატვირთვა', 'გვერდითი ჩატვირთვა'],
    'სახანძრო ტექნიკა': ['ავტოცისტერნა', 'ავტოკიბე'], 'მუნიციპალური ტექნიკა': ['ქუჩის საწმენდი', 'თოვლის საწმენდი'], 'სასოფლო-სამეურნეო ტექნიკა': ['ტრაქტორი', 'მისაბმელი'],
    'სამშენებლო ტექნიკა': ['ექსკავატორი', 'დამტვირთველი'], 'სატვირთო ავტომობილები': ['თვითმცლელი', 'ამწე-მანქანა'], 'ნარჩენების კონტეინერები': ['მიწისქვეშა', 'პლასტმასის', 'ლითონის'], 'ქუჩის განათება': ['LED სანათი'] };
  const buyers = ['ქალაქ თბილისის მუნიციპალიტეტის მერია', 'ბათუმის მერია', 'შსს საგანგებო სიტუაციების მართვის სამსახური', 'ქუთაისის მერია', 'გარემოს დაცვის სამინისტრო', 'თელავის მუნიციპალიტეტი', 'რუსთავის მერია', 'გორის მერია'];
  const cos = [['GT Group', '200119923'], ['კომპანია A', '400000001'], ['კომპანია B', '400000002'], ['კომპანია C', '400000003'], ['კომპანია D', '400000004'], ['კომპანია E', '400000005']];
  const brands = ['IVECO', 'Ford', 'Magirus', 'Dulevo', 'Sotkon', 'New Holland', 'Case', 'Shacman', 'BYD', 'Toyota', 'Hyundai', 'MAN'];
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const r = a => a[Math.floor(rnd() * a.length)];
  const T = [], O = []; let i = 0;
  for (const y of ['2024', '2025', '2026']) for (const [cat, types] of Object.entries(cats)) {
    const n = 4 + Math.floor(rnd() * 9);
    for (let k = 0; k < n; k++) {
      i++; const m = 1 + Math.floor(rnd() * 12), d = 1 + Math.floor(rnd() * 27); const ann = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const est = Math.round((50 + rnd() * 2500) * 1000); const nb = 1 + Math.floor(rnd() * 4); const no = (rnd() > .3 ? 'NAT' : 'SPA') + y.slice(2) + String(100000 + i * 37).slice(-7);
      const bidders = [...cos].sort(() => rnd() - .5).slice(0, nb); const prices = bidders.map(() => Math.round(est * (0.82 + rnd() * 0.2)));
      const dqi = nb > 1 && rnd() > .6 ? Math.floor(rnd() * nb) : -1; let wi = -1, best = Infinity;
      prices.forEach((p, j) => { if (j !== dqi && p < best) { best = p; wi = j; } });
      const st = y === '2026' && m >= 11 ? 'მიმდინარე' : rnd() > .9 ? 'შეწყვეტილი' : 'დასრულებული'; const done = st === 'დასრულებული';
      const t = { no, title: `${r(types)} — ${cat} (ნიმუში)`, buyer: r(buyers), buyer_code: '', cat, type: r(types), proc: r(['ელექტრონული', 'გამარტივებული', 'კონსოლიდირებული']), status: st, ann,
        dl: `${y}-${String(Math.min(12, m + 1)).padStart(2, '0')}-${String(d).padStart(2, '0')}`, est, con: done && wi >= 0 ? prices[wi] : null, winner: done && wi >= 0 ? bidders[wi][0] : '', winner_code: done && wi >= 0 ? bidders[wi][1] : '',
        bidders: nb, gt_bid: bidders.some(b => b[0] === 'GT Group'), gt_won: done && wi >= 0 && bidders[wi][0] === 'GT Group', read: y === '2026' && rnd() > .8 ? 'new' : rnd() > .93 ? 'part' : 'whole', region: '', url: '', mark: 'sample', year: y, q: 'Q' + Math.ceil(m / 3) };
      T.push(t);
      bidders.forEach((b, j) => O.push({ no, company: b[0], code: b[1], price: prices[j], brand: r(brands), model: 'მოდელი ' + (1 + Math.floor(rnd() * 9)), ok: j !== dqi, dq: j === dqi ? r(['საბუთი აკლდა', 'სერტიფიკატი არ ჰქონდა', 'სპეციფიკაცია არ შეესაბამებოდა', 'გარანტია არ წარმოადგინა']) : '', had: 'ISO 9001', miss: j === dqi ? 'EN 1846' : '' }));
    }
  }
  D.T = T; D.O = O;
}

/* ---------- Routing ---------- */
function route() {
  const h = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = h.split('?');
  const params = Object.fromEntries(new URLSearchParams(qs || ''));
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { parts, params };
}
function setParams(base, params) {
  const p = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => { if (v !== '' && v != null && v !== 'all') p.set(k, v); });
  const s = p.toString(); const nh = '#' + base + (s ? '?' + s : '');
  if (location.hash !== nh) history.replaceState(null, '', nh);
}
const link = (base, params = {}) => { const p = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => { if (v !== '' && v != null) p.set(k, v); }); const s = p.toString(); return '#' + base + (s ? '?' + s : ''); };
const V = () => $('#view');
const PAGES = {};
function render() {
  const { parts, params } = route(); const k = parts[0] || '';
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.dataset.sec === ({ tender: 'tenders', company: 'companies', buyer: 'companies', buyers: 'companies', h2h: 'companies', brand: 'brands', category: 'tenders', watch: 'watch' }[k] || k)));
  window.scrollTo(0, 0);
  if (!PAGES[k]) { V().innerHTML = `<div class="glass panel empty-state">ეს გვერდი არ არსებობს. <a href="#/">მთავარზე დაბრუნება</a></div>`; document.title = 'GT Analyst'; return; }
  try { PAGES[k](parts, params); } catch (e) { console.error(e); V().innerHTML = `<div class="glass panel">შეცდომა: ${esc(e.message)}</div>`; }
  V().querySelectorAll('.tablewrap,.sheetwrap').forEach(e => { if (e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight) { e.tabIndex = 0; e.setAttribute('aria-label', 'ცხრილი, გადახვევა ისრებით'); } });
  const h1 = V().querySelector('h1'); document.title = (k && h1 ? h1.textContent.trim().slice(0, 60) + ' · ' : '') + 'GT Analyst';
}
function dataBar() {
  const b = $('#databar');
  if (D.sample) b.innerHTML = `<span class="mk sample">ნიმუში</span> ტენდერების ცხრილები ჯერ ნიმუშის მონაცემებზეა: რეალური ექსპორტი ლეპტოპიდან ჯერ არ ჩამოსულა. სათაური რიცხვები (მაგ. 1 676 ტენდერი) რეალურია.`;
  else { const m = D.manifest || {}; b.innerHTML = `<span class="mk confirmed">რეალური</span> მონაცემები: ${N(D.T.length)} ტენდერი, ${N(D.O.length)} შეთავაზება${m.export_date ? ' · ექსპორტი ' + esc(m.export_date) : ''}`; }
}
const crumbs = (...xs) => `<div class="crumbs">${xs.map(([t, h]) => h ? `<a href="${h}">${esc(t)}</a>` : esc(t)).join(' › ')}</div>`;
const sampleNote = () => D.sample ? `<div class="banner sample"><span class="mk sample">ნიმუში</span> ამ გვერდის ცხრილი ნიმუშის მონაცემებით მუშაობს, რომ ფუნქციები გამოსცადოთ. რეალური ტენდერები გამოჩნდება, როცა ლეპტოპიდან ექსპორტი ჩამოვა.</div>` : '';
const placeholder = (what, why) => `<div class="banner ph"><span class="mk ph">მალე</span> ${esc(what)}${why ? ': ' + esc(why) : ''}</div>`;

/* ---------- Filters ---------- */
const FKEYS = ['cat', 'type', 'year', 'q', 'buyer', 'proc', 'status', 'gtbid', 'gtwon', 'read', 'sup', 'brand', 'vmin', 'vmax', 's'];
function applyFilters(rows, f) {
  const s = (f.s || '').toLowerCase(); const sT = searchTerms(s);
  let offerTenders = null;
  if (f.sup || f.brand) {
    offerTenders = new Set(D.O.filter(o => (!f.sup || (o.company + ' ' + o.code).toLowerCase().includes(f.sup.toLowerCase())) && (!f.brand || brandKey(o.brand) === f.brand)).map(o => o.no));
  }
  return rows.filter(t => (!f.cat || t.cat === f.cat) && (!f.type || t.type === f.type) && (!f.year || t.year === f.year) && (!f.q || t.q === f.q) && (!f.buyer || t.buyer === f.buyer)
    && (!f.proc || t.proc === f.proc) && (!f.status || t.status === f.status) && (!f.gtbid || String(t.gt_bid) === f.gtbid) && (!f.gtwon || String(t.gt_won) === f.gtwon)
    && (!f.read || t.read === f.read) && (!f.vmin || (t.est || 0) >= +f.vmin) && (!f.vmax || (t.est || 0) <= +f.vmax)
    && (!offerTenders || offerTenders.has(t.no) || (f.sup && (t.winner || '').toLowerCase().includes(f.sup.toLowerCase())))
    && (!s || sT.some(w => (t.hay || '').includes(w))));
}
const uniq = (rows, k) => [...new Set(rows.map(r => r[k]).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b), 'ka'));
function sel(name, label, opts, val, labels = {}) {
  return `<label>${esc(label)}<select data-f="${name}"><option value="">ყველა</option>${opts.map(o => `<option value="${esc(o)}"${String(o) === String(val ?? '') ? ' selected' : ''}>${esc(labels[o] || o)}</option>`).join('')}</select></label>`;
}
function filterBar(f, extra = false) {
  const types = uniq(f.cat ? D.T.filter(t => t.cat === f.cat) : D.T, 'type');
  const yn = { true: 'კი', false: 'არა' };
  const adv = ['buyer', 'proc', 'status', 'sup', 'brand', 'vmin', 'vmax'].some(k => f[k]);
  const buyers = uniq(D.T, 'buyer');
  const act = FKEYS.filter(k => k !== 's' && f[k]);
  const yn2 = { true: 'კი', false: 'არა' };
  const chips = act.length ? `<div class="fchips">${act.map(k => `<button class="fchip" data-unf="${k}" title="მოხსნა">${FLABEL[k] || k}: ${esc((k === 'read' ? READ_L[f[k]] : (k === 'gtbid' || k === 'gtwon') ? yn2[f[k]] : f[k]) || f[k])} ✕</button>`).join('')}</div>` : '';
  const phone = window.innerWidth < 700;
  let h = `<div class="glass filters" id="fbar" data-extra="${extra ? 1 : 0}">${phone ? `<details class="fwrap"${act.length ? '' : ''}><summary>ფილტრები${act.length ? ` (${act.length})` : ''}</summary>` : ''}<div class="fgrid">` +
    sel('cat', 'კატეგორია', D.cats, f.cat) + sel('type', 'ტიპი', types, f.type) + sel('year', 'წელი', D.years, f.year) + sel('q', 'კვარტალი', ['Q1', 'Q2', 'Q3', 'Q4'], f.q) +
    sel('gtbid', 'GT-მ მონაწილეობა', ['true', 'false'], f.gtbid, yn) + sel('gtwon', 'GT-მ მოიგო', ['true', 'false'], f.gtwon, yn) +
    sel('read', 'წაკითხვა', ['whole', 'part', 'not', 'new'], f.read, READ_L) + `</div>
    <details class="adv"${adv ? ' open' : ''}><summary>მეტი ფილტრი</summary><div class="fgrid">` +
    `<label>შემსყიდველი<input data-f="buyer" list="buyers-dl" value="${esc(f.buyer || '')}" placeholder="დაიწყეთ წერა…"><datalist id="buyers-dl">${buyers.map(b => `<option value="${esc(b)}">`).join('')}</datalist></label>` +
    sel('proc', 'პროცედურა', uniq(D.T, 'proc'), f.proc) + sel('status', 'სტატუსი', uniq(D.T, 'status'), f.status);
  if (extra) h += `<label>მომწოდებელი<input data-f="sup" value="${esc(f.sup || '')}" placeholder="სახელი ან კოდი"></label>` + sel('brand', 'ბრენდი', topBrands(), f.brand) +
    `<label>ღირ. დან (₾)<input data-f="vmin" type="number" value="${esc(f.vmin || '')}"></label><label>მდე (₾)<input data-f="vmax" type="number" value="${esc(f.vmax || '')}"></label>`;
  h += `</div></details>${phone ? '</details>' : ''}${chips}<div class="factions"><span class="dim" id="fcount"></span><button class="btn small" id="fclear">ფილტრების გასუფთავება</button></div></div>`;
  return h;
}
const brandKey = b => { let k = String(b || '').split(/\s*(?:\+|\/|;|,|\(| ve )\s*/i)[0].trim(); for (let i = 0; i < 2; i++) k = k.replace(/[\s,]+(S\.p\.A\.?|Ltd\.?|Co\.?|GmbH|A\.Ş\.?|A\.S\.?|S\.A\.?|LLC|SRL|Inc\.?|D\.O\.O\.?|DOO|Motor Corporation|Corporation|Motors?)$/i, ''); k = k.toUpperCase(); return BRAND_ALIAS[k] || (/^FORD TRUCK/.test(k) ? 'FORD TRUCKS' : k); };
const BRAND_ALIAS = { 'FORD-WERKE': 'FORD', 'FORD WERKE': 'FORD', 'FORD OTOMOTIV SANAYI': 'FORD TRUCKS', 'FORD OTOMOTIV': 'FORD TRUCKS', 'LVECO': 'IVECO', 'MERCEDES BENZ': 'MERCEDES-BENZ', 'DAIMLER': 'MERCEDES-BENZ', 'TOYOTA MOTOR': 'TOYOTA', 'HYUNDAI MOTOR': 'HYUNDAI', 'VOLFORD': 'VOLFORD' };
let _tb; function topBrands() { if (_tb) return _tb; const m = groupSum(D.O.filter(o => o.brand), o => brandKey(o.brand)); _tb = m.filter(x => x.l && x.v >= 2).map(x => x.l).sort(); return _tb; }
const FLABEL = { cat: 'კატეგორია', type: 'ტიპი', year: 'წელი', q: 'კვარტალი', gtbid: 'GT მონაწ.', gtwon: 'GT მოიგო', read: 'წაკითხვა', buyer: 'შემსყიდველი', proc: 'პროცედურა', status: 'სტატუსი', sup: 'მომწოდებელი', brand: 'ბრენდი', vmin: 'დან', vmax: 'მდე' };
function wireFilters(base, f, rerender) {
  const bar = $('#fbar'); if (!bar) return;
  const extra = bar.dataset.extra === '1';
  const redrawBar = () => { const st = ['fwrap', 'adv'].map(c => { const d = bar.querySelector('details.' + c); return d ? d.open : null; }); bar.outerHTML = filterBar(f, extra); ['fwrap', 'adv'].forEach((c, i) => { const d = $('#fbar details.' + c); if (d && st[i]) d.open = true; }); wireFilters(base, f, rerender); };
  bar.querySelectorAll('[data-f]').forEach(el => el.addEventListener('change', () => { f[el.dataset.f] = el.value; if (el.dataset.f === 'cat') f.type = ''; setParams(base, f); redrawBar(); rerender(); }));
  bar.querySelectorAll('[data-unf]').forEach(el => el.addEventListener('click', () => { delete f[el.dataset.unf]; if (el.dataset.unf === 'cat') delete f.type; setParams(base, f); redrawBar(); rerender(); }));
  $('#fclear').onclick = () => { FKEYS.forEach(k => delete f[k]); setParams(base, f); redrawBar(); rerender(); };
  const n = applyFilters(D.T, f).length; const fc = $('#fcount'); if (fc) fc.textContent = `${N(n)} ტენდერი შეესაბამება`;
}

const MONTHS = ['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'];
const READ_L = { whole: 'სრულად წაკითხული', part: 'ნაწილობრივ', not: 'წაუკითხავი', new: 'ახალი (დამატებულია 19 დეკ.)' };
// watchlist (stored in this browser only)
const WL = { get: () => { try { return JSON.parse(localStorage.getItem('gta_watch') || '[]'); } catch (e) { return []; } }, has: no => WL.get().includes(no), toggle: no => { const L = WL.get(); const i = L.indexOf(no); if (i >= 0) L.splice(i, 1); else L.unshift(no); localStorage.setItem('gta_watch', JSON.stringify(L)); return i < 0; } };
const starBtn = no => `<button class="star${WL.has(no) ? ' on' : ''}" data-star="${esc(no)}" title="ჩემს სიაში დამატება" aria-label="ჩემს სიაში">${WL.has(no) ? '★' : '☆'}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-star]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const on = WL.toggle(b.dataset.star); document.querySelectorAll(`[data-star="${CSS.escape(b.dataset.star)}"]`).forEach(x => { x.classList.toggle('on', on); x.textContent = on ? '★' : '☆'; }); const c = $('#wlcount'); if (c) c.textContent = WL.get().length || ''; });
const readPill = r => `<span class="pill read-${r}">${READ_L[r] || r}</span>`;

/* ---------- CSV / exports ---------- */
function download(name, text, type = 'text/csv;charset=utf-8') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([type.startsWith('text/csv') ? '\ufeff' + text : text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function toCSV(rows, cols) { const q = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }; return [cols.map(c => q(c[1])).join(','), ...rows.map(r => cols.map(c => q(typeof c[0] === 'function' ? c[0](r) : r[c[0]])).join(','))].join('\n'); }
const TCOLS = [['no', 'ტენდერის №'], ['title', 'დასახელება'], ['buyer', 'შემსყიდველი'], ['cat', 'კატეგორია'], ['type', 'ტიპი'], ['proc', 'პროცედურა'], ['status', 'სტატუსი'], ['ann', 'გამოცხადდა'], ['dl', 'ვადა'], ['est', 'სავარაუდო ღირ. ₾'], ['con', 'ხელშეკრ. ₾'], ['bidders', 'მონაწილე'], ['winner', 'გამარჯვებული'], [r => r.gt_bid ? 'კი' : 'არა', 'GT მონაწილეობა'], [r => r.gt_won ? 'კი' : 'არა', 'GT მოიგო'], [r => READ_L[r.read], 'წაკითხვა'], ['mark', 'ნიშანი'], ['url', 'პორტალი']];
const DICT = [['no', 'ტენდერის ნომერი პორტალზე (tenders.procurement.gov.ge)', '—', 'სახელმწიფო შესყიდვების პორტალი'], ['est', 'სავარაუდო ღირებულება', 'GEL', 'პორტალი'], ['con', 'ხელშეკრულების ღირებულება', 'GEL (ეროვნული ბანკის კურსით)', 'CON ბარათი'], ['read', 'რამდენად წავიკითხეთ დოკუმენტები', 'whole/part/not/new', 'Reader'], ['mark', 'სანდოობის ნიშანი', 'confirmed / proposed (85+) / weak', 'ბიბლიოთეკა']];

/* ---------- Charts ---------- */
function bars(items, opt = {}) {
  const max = Math.max(1, ...items.map(i => i.v));
  return `<div class="bars">${items.map(i => `<div class="row"><div title="${esc(i.l)}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${i.h ? `<a href="${i.h}">${esc(i.l)}</a>` : esc(i.l)}</div><div class="track"><div class="fill${i.gt ? ' gt' : ''}" style="width:${(i.v / max * 100).toFixed(1)}%"></div></div><div class="v">${opt.money ? M(i.v) : N(i.v)}${i.x ? ' ' + i.x : ''}</div></div>`).join('')}</div>`;
}
// column chart in HTML so labels stay readable at any width; s.hl marks a highlighted bar (e.g. a partial year), s.part a second stacked value
function colChart(series, opt = {}) {
  const max = Math.max(1, ...series.map(s => s.v)); const f = v => opt.fmt ? opt.fmt(v) : opt.money ? M(v) : N(v);
  return `<div class="cchart" role="img" aria-label="${esc(series.map(s => s.l + ': ' + f(s.v)).join('; '))}">${series.map(s => `<div class="cc"><div class="ccv">${f(s.v)}</div><div class="ccbar${s.hl ? ' hl' : ''}" style="height:${Math.max(2, s.v / max * 100).toFixed(1)}%">${s.part ? `<i style="height:${Math.min(100, s.part / Math.max(1, s.v) * 100).toFixed(1)}%" title="${esc(opt.partLabel || '')}: ${f(s.part)}"></i>` : ''}</div><div class="ccl">${esc(s.l)}</div></div>`).join('')}</div>${opt.unit || opt.partLabel ? `<div class="ccu">${opt.unit ? esc(opt.unit) : ''}${opt.partLabel ? ` <span class="sw"></span> ${esc(opt.partLabel)}` : ''}</div>` : ''}`;
}

const groupSum = (rows, kf, vf = () => 1) => { const m = new Map(); rows.forEach(r => { const k = kf(r); if (k == null || k === '') return; m.set(k, (m.get(k) || 0) + vf(r)); }); return [...m.entries()].map(([l, v]) => ({ l, v })).sort((a, b) => b.v - a.v); };

const isGTo = o => D.grpOf(o.code) === 'GT ჯგუფი' || /GT Group|ჯი ტი|ჯი-თი/i.test(o.company);
const isGTn = n => /GT Group|ჯი ტი|ჯი-თი|^GT ჯგუფი$/i.test(n || '');
// winners board: groups (GT, Tegeta) counted together, everyone else by company
const entityOf = (name, code) => D.grpOf(code) || name;
function board(rows) {
  const nos = new Set(rows.map(t => t.no)); const m = new Map();
  const get = k => { if (!m.has(k)) m.set(k, { l: k, bidT: new Set(), wins: 0, money: 0, dq: 0 }); return m.get(k); };
  D.O.forEach(o => { if (!nos.has(o.no)) return; const r = get(entityOf(o.company, o.code)); r.bidT.add(o.no); if (o.won) { r.wins++; r.money += D.byNo.get(o.no).con || 0; } if (o.ok === false) r.dq++; });
  return [...m.values()].map(r => ({ ...r, bids: r.bidT.size, gt: r.l === 'GT ჯგუფი' })).sort((a, b) => b.money - a.money || b.wins - a.wins);
}

/* =================== PAGES =================== */
PAGES[''] = () => {
  const F = FACTS; const T = D.T; const today = new Date().toISOString().slice(0, 10);
  const newest = T.slice().sort((a, b) => String(b.ann).localeCompare(a.ann)).slice(0, 6);
  const due = T.filter(t => t.dl && t.dl >= today).sort((a, b) => a.dl.localeCompare(b.dl)).slice(0, 6);
  const gtW = T.filter(t => t.gt_won).sort((a, b) => String(b.ann).localeCompare(a.ann)).slice(0, 6);
  const gtBid = T.filter(t => t.gt_bid).length, gtWon = T.filter(t => t.gt_won).length;
  const money = T.reduce((s, t) => s + (t.con || 0), 0), gtMoney = T.filter(t => t.gt_won).reduce((s, t) => s + (t.con || 0), 0);
  const row = t => `<a class="lrow" href="#/tender/${encodeURIComponent(t.no)}"><span class="tn">${esc(t.no)}</span><span class="lt clamp1" title="${esc(t.title)}">${esc(t.title)}</span><span class="lm">${M(t.est || t.con)}</span></a>`;
  const cats = groupSum(T, t => t.cat);
  V().innerHTML = `<section class="hero">
    <div class="hero-badge">GT Group · ბაზრის ანალიტიკა</div>
    <h1>GT Analyst</h1>
    <p class="muted">სახელმწიფო შესყიდვები, ავტომობილების ბაზარი, იმპორტი და კონკურენცია ერთ ადგილას.</p>
    <a class="glass bigtile" href="#/tenders"><span>ტენდერების ინფორმაცია</span><small>${N(F.scope.tenders)} ტენდერი ორშაბათის არეალში · ${pct(F.scope.whole + F.scope.newRed, F.scope.tenders)} წაკითხული</small><span class="arrow">→</span></a>
  </section>
  ${(() => { const wk = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10); const d7 = T.filter(t => t.dl && t.dl >= today && t.dl <= wk).length; const nw = T.filter(t => t.read === 'new').length; const sig = researchLeads(new Date().getFullYear()).filter(r => !r.done).length; const wl = WL.get().length; return `<div class="weekstrip"><a href="#/tenders/upcoming"><b>${N(d7)}</b> ვადა 7 დღეში</a><a href="${link('/tenders/library', { read: 'new' })}"><b>${N(nw)}</b> ახალი ტენდერი</a><a href="#/tenders/upcoming"><b>${N(sig)}</b> ადრეული სიგნალი</a><a href="#/watch"><b>${N(wl)}</b> ჩემს სიაში</a></div>`; })()}
  <div class="kpis">
    <div class="glass kpi"><div class="v">${N(T.length)}</div><div class="l">ტენდერი, 2024–2026</div><div class="s">14 კატეგორია და კონტეინერები</div></div>
    <div class="glass kpi"><div class="v">${M(money)}</div><div class="l">ხელშეკრულებების თანხა</div><div class="s">${mk('proposed')}</div></div>
    <div class="glass kpi accent"><div class="v">${N(gtWon)} / ${N(gtBid)}</div><div class="l">GT-მ მოიგო / მონაწილეობდა</div><div class="s">${pct(gtWon, gtBid)} მოგება</div></div>
    <div class="glass kpi accent"><div class="v">${M(gtMoney)}</div><div class="l">GT-ის მოგებული თანხა</div><div class="s">${pct(gtMoney, money)} მთელი თანხის</div></div>
  </div>
  <div class="grid3">
    <div class="glass panel"><div class="phd"><h3>უახლესი ტენდერები</h3><a class="more" href="#/tenders/library?sort=ann">ყველა →</a></div>${newest.map(row).join('')}</div>
    <div class="glass panel"><div class="phd"><h3>უახლოესი ვადები</h3><a class="more" href="#/tenders/upcoming">კალენდარი →</a></div>${due.map(t => `<a class="lrow" href="#/tender/${encodeURIComponent(t.no)}"><span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span><span class="lt clamp1" title="${esc(t.title)}">${esc(t.title)}</span><span class="lm">${M(t.est)}</span></a>`).join('') || '<div class="dim">ბოლო ჩამოტვირთვაში ღია ვადა აღარ არის</div>'}</div>
    <div class="glass panel"><div class="phd"><h3>GT-ის ბოლო მოგებები</h3><a class="more" href="#/tenders/library?gtwon=true">ყველა →</a></div>${gtW.map(t => `<a class="lrow" href="#/tender/${encodeURIComponent(t.no)}"><span class="tn">${esc(t.no)}</span><span class="lt clamp1" title="${esc(t.title)}">${esc(t.title)}</span><span class="lm gt">${M(t.con || t.est)}</span></a>`).join('')}</div>
  </div>
  <div class="grid3">
    <div class="glass panel"><div class="phd"><h3>GT წლების მიხედვით</h3><a class="more" href="#/tenders/reports">ანგარიშები →</a></div><div class="tablewrap"><table class="data"><thead><tr><th>წელი</th><th>ტენდერი</th><th>GT მონაწ.</th><th>GT მოიგო</th><th>GT თანხა</th><th>წილი თანხაში</th></tr></thead><tbody>${D.years.map(y => { const R = T.filter(t => t.year === y); const m = R.reduce((s, t) => s + (t.con || 0), 0); const gm = R.filter(t => t.gt_won).reduce((s, t) => s + (t.con || 0), 0); return `<tr><td><a href="${link('/tenders/library', { year: y })}">${esc(y)}</a></td><td class="num">${N(R.length)}</td><td class="num">${N(R.filter(t => t.gt_bid).length)}</td><td class="num">${N(R.filter(t => t.gt_won).length)}</td><td class="num">${M(gm)}</td><td class="num"><b>${pct(gm, m)}</b></td></tr>`; }).join('')}</tbody></table></div></div>
    <div class="glass panel"><div class="phd"><h3>GT ჯგუფი და თეგეტა ჯგუფი</h3><a class="more" href="#/companies">კომპანიები →</a></div><div class="tablewrap"><table class="data"><thead><tr><th>წელი</th><th>GT ჯგუფი</th><th>თეგეტა ჯგუფი</th></tr></thead><tbody>${D.years.map(y => { const B = board(T.filter(t => t.year === y)); const g = B.find(r => r.l === 'GT ჯგუფი') || {}, tg = B.find(r => r.l === 'თეგეტა ჯგუფი') || {}; const lead = (g.money || 0) >= (tg.money || 0); return `<tr><td>${esc(y)}</td><td class="num${lead ? ' lead' : ''}"><b>${M(g.money || 0)}</b><div class="dim small">${N(g.wins || 0)} მოგება / ${N(g.bids || 0)}</div></td><td class="num${lead ? '' : ' lead'}"><b>${M(tg.money || 0)}</b><div class="dim small">${N(tg.wins || 0)} მოგება / ${N(tg.bids || 0)}</div></td></tr>`; }).join('')}</tbody></table></div><div class="sentence">მოგება / მონაწილეობა, ყველა კატეგორია. GT ჯგუფი = ჯი-თი გრუპი და ჯი-თი მოტორსი; თეგეტა ჯგუფი = ექსპორტის 7 კომპანია (შემოთავაზებული, სახელით).</div></div>
    <div class="glass panel"><div class="phd"><h3>სად არ ვმონაწილეობთ (თანხით)</h3><a class="more" href="${link('/tenders/library', { gtbid: 'false' })}">სია →</a></div>${bars(groupSum(T.filter(t => !t.gt_bid && t.winner), t => t.cat, t => t.con || 0).slice(0, 7).map(r => ({ ...r, h: link('/tenders/library', { cat: r.l, gtbid: 'false' }) })), { money: true })}<div class="sentence">დასრულებული ტენდერები, სადაც GT-ს შეთავაზება არ ჰქონდა.</div></div>
  </div>
  <h2>განყოფილებები</h2>
  <div class="tiles">
    <a class="glass tile" href="#/vehicles"><div class="t">ავტომობილების ბაზარი</div><div class="n">${N(F.police.register)}</div><div class="d">ავტომობილი რეესტრში · police.ge</div></a>
    <a class="glass tile" href="#/companies"><div class="t">კომპანიები და კონკურენცია</div><div class="n">${N(D.C.length)}</div><div class="d">კომპანია ორშაბათის არეალის ტენდერებში</div></a>
    <a class="glass tile" href="#/imports"><div class="t">იმპორტი და ვაჭრობა</div><div class="n">${N(F.geo.rows)}</div><div class="d">საქსტატის სტრიქონი, 2017–2026</div></a>
    <a class="glass tile" href="#/news"><div class="t">სიახლეები</div><div class="n">${N(D.newsA.length || F.news.matched)}</div><div class="d">ბოლო სათაურები</div></a>
  </div>
  <h2>კატეგორიები</h2>
  <div class="chips">${cats.map(c => `<a class="chip" href="#/category/${encodeURIComponent(c.l)}">${esc(c.l)} <b>${N(c.v)}</b></a>`).join('')}</div>`;
};

PAGES.tenders = (parts, params) => {
  const sub = parts[1];
  if (sub && TSUB[sub]) return TSUB[sub](params);
  hub(params);
};

function hub(params) {
  const f = { ...params }; const base = '/tenders';
  const mode = f.cols === 'q' ? 'q' : 'y';
  const cmode = f.color === 'gt' ? 'gt' : 'read';
  const vmode = f.val === 'money';
  const MS = v => v >= 1e6 ? D1(v / 1e6) + ' მლნ' : v >= 1e3 ? N(v / 1e3) + ' ათ.' : v ? N(v) : '0';
  const val = L => vmode ? L.reduce((s, t) => s + (t.con || 0), 0) : L.length;
  const F = FACTS.scope;
  const draw = () => {
    const rows = applyFilters(D.T, f);
    const cols = mode === 'q' ? D.years.flatMap(y => ['Q1', 'Q2', 'Q3', 'Q4'].map(q => [y, q])) : D.years.map(y => [y, null]);
    const byCat = new Map(); rows.forEach(t => { if (!byCat.has(t.cat)) byCat.set(t.cat, []); byCat.get(t.cat).push(t); });
    const open = new Set((f.open || '').split('|').filter(Boolean));
    const cell = (list, y, q, extra) => {
      const L = list.filter(t => t.year === y && (!q || t.q === q)); if (!L.length) return `<td class="c empty">·</td>`;
      const w = L.filter(t => t.read === 'whole').length, nw = L.filter(t => t.read === 'new').length, p = L.filter(t => t.read === 'part').length;
      const gb = L.filter(t => t.gt_bid).length, gw = L.filter(t => t.gt_won).length;
      let share = (w + nw) / L.length; let col = `hsl(${Math.round(32 + share * 118)} ${48 + share * 10}% ${27 + share * 3}%)`;
      if (cmode === 'gt') { share = gb / L.length; col = gw ? `hsl(172 ${55 + share * 25}% ${20 + share * 8}%)` : gb ? 'hsl(200 30% 24%)' : 'rgba(255,255,255,.05)'; }
      const h = link('/tenders/library', { ...extra, year: y, q: q || '' });
      return `<td class="c" style="background:${col}" title="${L.length} ტენდერი · GT მონაწილეობდა ${gb}, მოიგო ${gw} · სრულად წაკითხული ${w} · ნაწილობრივ ${p} · წაუკითხავი ${L.length - w - p - nw} · ახალი ${nw}" tabindex="0" onkeydown="if(event.key==='Enter')this.click()" onclick="location.hash='${h}'">${vmode ? MS(val(L)) : L.length}<div class="bar"><i style="width:${share * 100}%"></i></div></td>`;
    };
    const yL = D.years[D.years.length - 1], yP = D.years[D.years.length - 2];
    const growth = L => { const a = val(L.filter(t => t.year === yL)), b = val(L.filter(t => t.year === yP)); if (!b) return `<td class="gr dim">${a ? 'ახალი' : '—'}</td>`; const g = Math.round((a / b - 1) * 100); return `<td class="gr ${g > 0 ? 'up' : g < 0 ? 'down' : ''}" title="${esc(yL)}: ${a} · ${esc(yP)}: ${b}">${g > 0 ? '▲ +' : g < 0 ? '▼ ' : ''}${g}%</td>`; };
    let tb = '';
    for (const c of [...byCat.keys()].sort((a, b) => a.localeCompare(b, 'ka'))) {
      const L = byCat.get(c); const isOpen = open.has(c);
      tb += `<tr><td class="rowh" data-cat="${esc(c)}">${isOpen ? '▾' : '▸'} ${esc(c)}</td>${cols.map(([y, q]) => cell(L, y, q, { cat: c })).join('')}<td class="tot"><a href="#/category/${encodeURIComponent(c)}" title="კატეგორიის გვერდი">${vmode ? MS(val(L)) : N(L.length)} ›</a></td>${mode === 'y' ? growth(L) : ''}</tr>`;
      if (isOpen) for (const ty of uniq(L, 'type')) { const LT = L.filter(t => t.type === ty); tb += `<tr><td class="rowh sub">${esc(ty)}</td>${cols.map(([y, q]) => cell(LT, y, q, { cat: c, type: ty })).join('')}<td class="tot">${vmode ? MS(val(LT)) : N(LT.length)}</td>${mode === 'y' ? growth(LT) : ''}</tr>`; }
    }
    const gtBid = rows.filter(t => t.gt_bid).length, gtWon = rows.filter(t => t.gt_won).length;
    $('#hubbody').innerHTML = `
      <div class="glass panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
          <h3 style="margin:0">ტენდერების რუკა ${D.sample ? mk('sample') : mk('proposed')}</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><div class="seg"><button data-val="n" class="${vmode ? '' : 'on'}">რაოდენობა</button><button data-val="money" class="${vmode ? 'on' : ''}">თანხა</button></div><div class="seg"><button data-color="read" class="${cmode === 'read' ? 'on' : ''}">წაკითხვა</button><button data-color="gt" class="${cmode === 'gt' ? 'on' : ''}">GT-ის მონაწილეობა</button></div><div class="seg"><button data-cols="y" class="${mode === 'y' ? 'on' : ''}">წლები</button><button data-cols="q" class="${mode === 'q' ? 'on' : ''}">კვარტლები</button></div></div>
        </div>
        ${cmode === 'gt' ? `<div class="legend"><span><i style="background:hsl(172 80% 28%)"></i>GT მოიგო (რაც ღია, მით მეტი მონაწილეობა)</span><span><i style="background:hsl(200 30% 24%)"></i>GT მონაწილეობდა, არ მოუგია</span><span><i style="background:rgba(255,255,255,.12)"></i>GT არ მონაწილეობდა</span><span>თეთრი ზოლი: GT-ის მონაწილეობის წილი</span></div>` : ''}<div class="legend"${cmode === "gt" ? " style=\"display:none\"" : ""}><span><i style="background:hsl(150 58% 30%)"></i>სრულად წაკითხული</span><span><i style="background:hsl(91 53% 28.5%)"></i>ნახევრად</span><span><i style="background:hsl(32 48% 27%)"></i>ნაწილობრივ ან წაუკითხავი</span><span>თეთრი ზოლი: სრულად წაკითხულის წილი</span><span>სტრიქონზე დაჭერა: ტიპები · უჯრაზე დაჭერა: ბიბლიოთეკა</span></div>
        <div class="sheetwrap"><table class="sheet"><thead><tr><th class="rowh">კატეგორია / ტიპი</th>${cols.map(([y, q]) => `<th>${q ? y.slice(2) + ' ' + q : y}</th>`).join('')}<th>სულ</th>${mode === 'y' ? `<th title="${esc(D.years[D.years.length - 1])} წინა წელთან">ცვლ.</th>` : ''}</tr></thead><tbody>${tb || `<tr><td colspan="9" class="empty-state">ფილტრით ტენდერი ვერ მოიძებნა</td></tr>`}</tbody></table></div>
        ${vmode ? `<div class="sentence">თანხა = ხელმოწერილი ხელშეკრულებები. ${esc(D.years[D.years.length - 1])}-ის ბევრი ტენდერი ჯერ შეფასებაშია ან ხელშეკრულება მზადდება, ამიტომ ბოლო წლის თანხა და ცვლილება ჯერ დაბალია.</div>` : ''}<div class="sentence">ფილტრით: ${N(rows.length)} ტენდერი; GT მონაწილეობდა ${N(gtBid)}-ში (${pct(gtBid, rows.length)}), მოიგო ${N(gtWon)}.</div>
      </div>`;
    $('#hubbody').querySelectorAll('td.rowh[data-cat]').forEach(td => td.onclick = () => { const c = td.dataset.cat; open.has(c) ? open.delete(c) : open.add(c); f.open = [...open].join('|'); setParams(base, f); draw(); });
    $('#hubbody').querySelectorAll('[data-cols]').forEach(b => b.onclick = () => { f.cols = b.dataset.cols === 'q' ? 'q' : ''; setParams(base, f); hub(f); });
    $('#hubbody').querySelectorAll('[data-val]').forEach(b => b.onclick = () => { f.val = b.dataset.val === 'money' ? 'money' : ''; setParams(base, f); hub(f); });
    $('#hubbody').querySelectorAll('[data-color]').forEach(b => b.onclick = () => { f.color = b.dataset.color === 'gt' ? 'gt' : ''; setParams(base, f); hub(f); });
  };
  const T = D.T;
  const tiles = [
    ['library', 'ტენდერების ბიბლიოთეკა', N(T.length), 'ყველა ტენდერი ერთ ცხრილში'], ['similar', 'მსგავსი ტენდერები', '', 'შეთავაზებამდე: რა მოხდა მსგავსში'],
    ['upcoming', 'ახალი და მომავალი', N(T.filter(t => t.read === 'new').length), 'ახალი, ვადები, ხელახლა გამოცხადებული'], ['pipeline', 'გეგმიდან ხელშეკრულებამდე', N(D.contracts.length), 'კვლევა → ტენდერი → ხელშეკრულება'],
    ['prices', 'ფასები', N(D.O.filter(o => o.price).length), 'შეთავაზება ფასით'], ['results', 'შედეგები და გაკვეთილები', N(D.O.filter(o => o.ok === false).length), 'დისკვალიფიკაცია'],
    ['reports', 'ანგარიშები', '', 'გრაფიკები, Excel, AI-სთვის ექსპორტი']];
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ტენდერების ინფორმაცია']) + `<h1 class="pg">ტენდერების ინფორმაცია</h1>
    <p class="lead">მთელი სატენდერო ბაზარი ერთ ხედზე და რამდენი გვაქვს წაკითხული. ორშაბათის არეალი: GT-ის 14 კატეგორია და ნარჩენების კონტეინერები, 2024–2026.</p>
    <div class="kpis">
      <div class="glass kpi"><div class="v">${N(F.tenders)}</div><div class="l">ტენდერი არეალში</div><div class="s">${esc(F.src)} ${mk(F.mark)}</div></div>
      <div class="glass kpi"><div class="v">${N(F.whole)}</div><div class="l">სრულად წაკითხული (${pct(F.whole, F.tenders)})</div><div class="s">${N(F.whole)} / ${N(F.tenders)}</div></div>
      <div class="glass kpi"><div class="v">${N(F.part)}</div><div class="l">ნაწილობრივ წაკითხული</div><div class="s">ძირითადად სკანირებული PDF, სჭირდება OCR</div></div>
      <div class="glass kpi"><div class="v">${N(F.newRed)}</div><div class="l">ახალი ტენდერი</div><div class="s">დამატებულია 19 დეკ.</div></div>
      <div class="glass kpi"><div class="v">${N(FACTS.export.tenders)}</div><div class="l">ტენდერი ბიბლიოთეკაში (ყველა წელი)</div><div class="s">${esc(FACTS.export.src)}</div></div>
    </div>
    ${sampleNote()}${filterBar(f)}<div id="hubbody"></div>
    <h2>სამუშაო გვერდები</h2><div class="tiles">${tiles.map(([k, t, n, d]) => `<a class="glass tile" href="#/tenders/${k}"><div class="t">${t}</div>${n ? `<div class="n">${n}</div>` : ''}<div class="d">${d}</div></a>`).join('')}</div>`;
  wireFilters(base, f, draw); draw();
}

const TSUB = {};
TSUB.library = params => {
  const f = { ...params }; const base = '/tenders/library'; let sortK = f.sort || 'ann', dir = f.dir === 'asc' ? 1 : -1, page = 0; const PS = 100;
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ტენდერები', '#/tenders'], ['ბიბლიოთეკა']) + `<h1 class="pg">ტენდერების ბიბლიოთეკა</h1><p class="lead">ყველა ტენდერი ერთ სტრიქონად. ძიება ნომრით, დასახელებით, შემსყიდველით და გამარჯვებულით. ფილტრები მისამართში ინახება: ბმული შეგიძლიათ კოლეგას გაუგზავნოთ.</p>
  ${sampleNote()}${filterBar(f, true)}
  <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0"><input id="lsearch" placeholder="ძიება ბიბლიოთეკაში…" value="${esc(f.s || '')}" style="flex:1;min-width:240px"><button class="btn small" id="xcsv">Excel (CSV)</button><button class="btn small" id="xai">AI-სთვის ექსპორტი</button></div>
  <div id="lib"></div>`;
  const draw = () => {
    let rows = applyFilters(D.T, f);
    rows.sort((a, b) => { const x = a[sortK], y = b[sortK]; return (x == null) - (y == null) || (typeof x === 'number' ? (x - y) : String(x).localeCompare(String(y), 'ka')) * dir; });
    const total = rows.length; const pr = rows.slice(page * PS, page * PS + PS);
    const th = (k, l) => `<th data-k="${k}">${l}${sortK === k ? (dir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
    if (window.innerWidth < 700) { $('#lib').innerHTML = `<div class="glass panel">${pr.map(t => `<div class="lcard"><div class="lc1"><a class="tn" href="#/tender/${encodeURIComponent(t.no)}">${esc(t.no)}</a>${starBtn(t.no)}</div><a class="lct clamp2" href="#/tender/${encodeURIComponent(t.no)}">${esc(t.title)}</a><div class="dim small clamp1">${esc(t.buyer)}</div><div class="lc2"><span>${M(t.con || t.est)}</span><span>${esc(t.dl || t.ann || '')}</span>${t.gt_won ? '<span class="pill gt">GT მოიგო</span>' : t.gt_bid ? '<span class="pill">GT მონაწ.</span>' : ''}</div></div>`).join('') || '<div class="empty-state">ვერ მოიძებნა</div>'}</div><div class="pager">${N(total)} ტენდერი · გვერდი ${page + 1} / ${Math.max(1, Math.ceil(total / PS))} <button class="btn small" id="pp">‹</button><button class="btn small" id="pn">›</button></div>`;
      $('#pp').onclick = () => { if (page > 0) { page--; draw(); scrollTo(0, 0); } }; $('#pn').onclick = () => { if ((page + 1) * PS < total) { page++; draw(); scrollTo(0, 0); } };
      $('#xcsv').onclick = () => download('gt-analyst-tenders.csv', toCSV(rows, TCOLS)); $('#xai').onclick = () => aiExport(rows); return; }
    $('#lib').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr>${th('no', '№')}${th('title', 'დასახელება')}${th('buyer', 'შემსყიდველი')}${th('cat', 'კატეგორია')}${th('est', 'სავარ. ღირ.')}${th('ann', 'გამოცხ.')}${th('dl', 'ვადა')}${th('status', 'სტატუსი')}${th('bidders', 'მონ.')}${th('winner', 'გამარჯვებული')}${th('con', 'ხელშ.')}<th>GT</th>${th('read', 'წაკ.')}</tr></thead><tbody>
      ${pr.map(t => `<tr><td class="nowrap">${starBtn(t.no)}<a class="tn" href="#/tender/${encodeURIComponent(t.no)}">${esc(t.no)}</a></td><td class="tcell"><div class="clamp2" title="${esc(t.title)}">${esc(t.title)}</div><div class="dim small">${t.works ? '<span class="pill warn">სამუშაოები</span> ' : ''}${esc(t.type)}</div></td><td>${esc(t.buyer)}</td><td>${esc(t.cat)}</td><td class="num">${M(t.est)}</td><td class="num">${esc(t.ann)}</td><td class="num">${esc(t.dl)}</td><td>${esc(t.status)}</td><td class="num">${N(t.bidders)}</td><td>${t.winner ? `<a href="#/company/${encodeURIComponent(t.winner_code || t.winner)}">${esc(t.winner)}</a>` : '—'}</td><td class="num">${M(t.con)}</td><td>${t.gt_won ? '<span class="pill gt">მოიგო</span>' : t.gt_bid ? '<span class="pill">მონაწ.</span>' : ''}</td><td>${readPill(t.read)}</td></tr>`).join('') || `<tr><td colspan="13" class="empty-state">ვერ მოიძებნა</td></tr>`}
      </tbody></table></div><div class="pager">${N(total)} ტენდერი · გვერდი ${page + 1} / ${Math.max(1, Math.ceil(total / PS))} <button class="btn small" id="pp">‹</button><button class="btn small" id="pn">›</button></div>`;
    $('#lib').querySelectorAll('th[data-k]').forEach(h => h.onclick = () => { const k = h.dataset.k; if (sortK === k) dir = -dir; else { sortK = k; dir = -1; } f.sort = sortK; f.dir = dir > 0 ? 'asc' : ''; setParams(base, f); draw(); });
    $('#pp').onclick = () => { if (page > 0) { page--; draw(); } }; $('#pn').onclick = () => { if ((page + 1) * PS < total) { page++; draw(); } };
    $('#xcsv').onclick = () => download('gt-analyst-tenders.csv', toCSV(rows, TCOLS));
    $('#xai').onclick = () => aiExport(rows);
  };
  let tmo; $('#lsearch').oninput = e => { clearTimeout(tmo); tmo = setTimeout(() => { f.s = e.target.value; page = 0; setParams(base, f); draw(); }, 200); };
  wireFilters(base, f, () => { page = 0; draw(); }); draw();
};
function aiExport(rows) {
  const notes = `GT Analyst — AI-სთვის ექსპორტი\nშექმნილია: ${new Date().toISOString().slice(0, 10)}\nსტრიქონები: ${rows.length}\n${D.sample ? 'ყურადღება: ეს ნიმუშის მონაცემებია, არა რეალური.\n' : ''}\nსანდოობის ნიშნები: confirmed = დადასტურებული წყაროთი; proposed = Claude-ის შეფასება, 85+ ქულა; weak = სუსტი.\nპროცენტი ყოველთვის რაოდენობასთან ერთად უნდა იყოს ნაჩვენები.\n\nსვეტების ლექსიკონი:\n` + DICT.map(d => `- ${d[0]}: ${d[1]} (ერთეული: ${d[2]}; წყარო: ${d[3]})`).join('\n');
  download('gt-analyst-ai-export.json', JSON.stringify({ readme: notes, columns: DICT.map(d => ({ name: d[0], meaning: d[1], unit: d[2], source: d[3] })), rows }, null, 1), 'application/json');
}

PAGES.tender = parts => {
  const t = D.byNo.get(parts[1]);
  if (!t) { V().innerHTML = crumbs(['ტენდერები', '#/tenders']) + `<div class="glass panel empty-state">ტენდერი ${esc(parts[1])} ვერ მოიძებნა.</div>`; return; }
  const offs = (D.offBy.get(t.no) || []).slice().sort((a, b) => (a.price ?? 1e15) - (b.price ?? 1e15));
  const ks = D.contracts.filter(k => String(pick(k, 'tender_no') || '') === t.no);
  const sim = similarTo(t).slice(0, 5);
  V().innerHTML = crumbs(['ტენდერები', '#/tenders'], ['ბიბლიოთეკა', '#/tenders/library'], [t.no]) + `
  ${(() => { reannounced(); const r = D._reBy.get(t.no); return r ? `<div class="banner real">${r.from.no === t.no ? `ეს ტენდერი შეწყდა და ხელახლა გამოცხადდა: <a href="#/tender/${encodeURIComponent(r.to.no)}">${esc(r.to.no)}</a> (${esc(r.to.ann)})` : `ეს ხელახლა გამოცხადებული ტენდერია; წინა, შეწყვეტილი: <a href="#/tender/${encodeURIComponent(r.from.no)}">${esc(r.from.no)}</a> (${esc(r.from.ann)})`}. ${mk('proposed')}</div>` : ''; })()}${t.works ? `<div class="banner ph">ეს სამშენებლო სამუშაოა, არა ტექნიკის შესყიდვა. პორტალმა „${esc(t.cat)}“ კატეგორიაში ჩასვა, ამიტომ არეალშია, მაგრამ ფასებისა და მსგავსი ტენდერების სტატისტიკაში არ ითვლება.</div>` : ''}<div class="glass panel"><div class="card-head"><div><h1 class="pg tt" style="margin-top:0" title="${esc(t.title)}">${esc(t.title)}</h1><div class="muted">${starBtn(t.no)} ${esc(t.no)} <button class="btn tiny" onclick="navigator.clipboard&&navigator.clipboard.writeText('${esc(t.no)}');this.textContent='დაკოპირდა'">კოპირება</button> · ${t.buyer ? `<a href="#/buyer/${encodeURIComponent(t.buyer)}">${esc(t.buyer)}</a>` : ''}</div></div>
   <div>${mk(t.mark)} ${readPill(t.read)} ${t.url ? `<a class="btn small" href="${esc(t.url)}" target="_blank" rel="noopener">პორტალზე ნახვა ↗</a>` : `<a class="btn small" href="https://tenders.procurement.gov.ge/" target="_blank" rel="noopener">პორტალი ↗</a>`}</div></div>
   <div class="facts">${[['კატეგორია', `<a href="#/category/${encodeURIComponent(t.cat)}">${esc(t.cat)}</a>`], ['ტიპი', esc(t.type)], ['პროცედურა', esc(t.proc)], ['სტატუსი', esc(t.status)], ['გამოცხადდა', esc(t.ann)], ['ვადა', esc(t.dl) + (t.dl ? (() => { const d = Math.round((new Date(t.dl) - new Date(new Date().toISOString().slice(0, 10))) / 864e5); return d >= 0 ? ` <span class="pill warn">${d === 0 ? 'დღეს' : d + ' დღე'}</span>` : ''; })() : '')], ['სავარაუდო ღირებულება', M(t.est)], ['ხელშეკრულება', M(t.con)], ['მონაწილე', N(t.bidders)], ['გამარჯვებული', t.winner ? `<a href="#/company/${encodeURIComponent(t.winner_code || t.winner)}">${esc(t.winner)}</a>` : '—']].map(([l, v]) => `<div class="fact"><div class="l">${l}</div><div class="v">${v || '—'}</div></div>`).join('')}</div></div>
  <div class="glass panel"><h3>რა მოითხოვეს</h3>${placeholder('სპეციფიკაციის მოკლე შინაარსი, გამოცდილება, სერტიფიკატები, წარმოშობა, გარანტია, მიწოდების ვადა', 'ექსპორტის reading notes-დან შეივსება')}</div>
  <div class="glass panel"><h3>ვინ მონაწილეობდა</h3>${offs.length ? `<div class="tablewrap"><table class="data"><thead><tr><th>კომპანია</th><th>ფასი</th><th>ბრენდი / მოდელი</th><th>შედეგი</th><th>სერტიფიკატები</th></tr></thead><tbody>${offs.map(o => `<tr><td><a href="#/company/${encodeURIComponent(o.code || o.company)}">${esc(o.company)}</a>${isGTo(o) ? ' <span class="pill gt">GT</span>' : ''}</td><td class="num">${M(o.price)}</td><td>${brandLink(o.brand)} <span class="dim">${esc(o.model)}</span></td><td>${o.ok === false ? `<span class="pill bad">დისკვალიფიცირებული</span><div class="dim">${esc(o.dq)}</div>` : o.company === t.winner ? '<span class="pill gt">გამარჯვებული</span>' : o.st ? esc(o.st) : o.ok ? 'კვალიფიცირებული' : '—'}</td><td class="dim">${esc(o.had)}${o.miss ? `<div style="color:#ffb3b3">აკლდა: ${esc(o.miss)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="dim">შეთავაზებები არ არის ჩაწერილი.</div>'}</div>
  <div class="glass panel"><h3>ხელშეკრულება</h3>${ks.length ? ks.map(k => { const dd = pick(k, 'delivery_date'); const td = new Date().toISOString().slice(0, 10); const fx = [['მომწოდებელი', esc(pick(k, 'supplier')) + (isGTn(pick(k, 'supplier')) ? ' <span class="pill gt">GT</span>' : '')], ['ღირებულება', M(num(pick(k, 'value_gel'))) + (t.est && num(pick(k, 'value_gel')) ? ` <span class="dim small">· სავარაუდოს ${Math.round(100 * num(pick(k, 'value_gel')) / t.est)}%</span>` : '')], ['ხელმოწერა', esc(pick(k, 'signed_date') || '—')], ['მიწოდების ვადა', dd ? esc(dd) + (dd < td ? ' <span class="dim small">გავიდა</span>' : ` <span class="dim small">${Math.round((new Date(dd) - new Date(td)) / 864e5)} დღე დარჩა</span>`) : '—']]; return `<div class="kcard"><div class="dim small">№ ${esc(pick(k, 'contract_no'))}</div><dl class="kv">${fx.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>`; }).join('') : `<div class="dim">ხელშეკრულების ბარათი ${D.has.contracts ? 'ჯერ არ ჩანს' : 'ექსპორტით შემოვა'}.</div>`}${placeholder('საჩივრები', 'დავების საბჭოს დაფა ჯერ არ გროვდება')}</div>
  <div class="glass panel"><h3>მსგავსი ტენდერები</h3>${sim.map(simCard).join('') || '<div class="dim">ვერ მოიძებნა</div>'}<a class="btn small" href="#/tenders/similar?no=${encodeURIComponent(t.no)}">სრული შედარება ›</a></div>`;
};

// Georgian words people type → English words used in tender titles
const KA_EN = [[/ნაგავმზიდ|ნარჩენ.*მანქან|კომპაქტორ/, 'refuse garbage compactor collector waste'], [/ნაგვის ურნ|კონტეინერ|ურნა/, 'container bin waste'], [/მიწისქვეშ/, 'underground'], [/ტრაქტორ/, 'tractor'], [/ექსკავატორ/, 'excavator'], [/ბულდოზერ/, 'bulldozer'], [/გრეიდერ/, 'grader'], [/დამტვირთველ|ციცხვ/, 'loader backhoe'], [/თვითმცლელ/, 'tipper dump'], [/ამწე/, 'crane'], [/ავტოკოშკ|კალათ|კოშკ/, 'aerial platform basket bucket'], [/ავტობუს/, 'bus'], [/მიკროავტობუს/, 'minibus'], [/პიკაპ/, 'pickup'], [/ჯიპ|ყველგანმავალ/, 'suv 4x4'], [/სედან|მსუბუქ/, 'passenger car sedan'], [/სასწრაფ/, 'ambulance'], [/სახანძრ|ხანძ/, 'fire firefighting'], [/ცისტერნ|წყლის/, 'tank water tanker'], [/ასენიზაც|საკანალიზაც|კანალიზ/, 'sewer sludge vacuum'], [/ქუჩის საწმენდ|დამგვ|სარეცხ/, 'sweeper washer cleaning'], [/თოვლ/, 'snow plough'], [/მარილ|მომყრ/, 'salt spreader'], [/სატვირთ/, 'truck cargo'], [/მისაბმელ|მისაბმ/, 'trailer'], [/კომბაინ|სამკალ/, 'harvester combine'], [/გუთან|კულტივატორ/, 'plough cultivator'], [/შემასხურებ|შესხურ/, 'sprayer'], [/სათიბ|ბალახ/, 'mower grass'], [/ნავ|კატარღ/, 'boat'], [/ელექტრო|ელ\.? ?მობილ/, 'electric ev'], [/ჰიბრიდ/, 'hybrid'], [/ევაკუატორ/, 'tow evacuator'], [/სატკეპნ|კატკ/, 'roller'], [/ნაწილ/, 'parts']];
// a Georgian search word also looks for its English equivalents (tender titles are summarised in English)
const GENERIC_EN = new Set(['collector', 'waste', 'container', 'bin', 'truck', 'vehicle', 'car', 'machine', 'equipment', 'parts']);
function searchTerms(q) { q = String(q || '').toLowerCase().trim(); if (!q) return []; const ex = []; KA_EN.forEach(([re, en]) => { if (re.test(q)) en.split(' ').forEach((w, k) => { if (k === 0 || !GENERIC_EN.has(w)) ex.push(w); }); }); return [q, ...new Set(ex)]; }
const SIZE_RE = /(\d+(?:[.,]\d+)?)(?:\s*[-–]\s*(\d+(?:[.,]\d+)?))?\s*(m3|m³|მ3|მ³|cubic|კუბ|t\b|ტ\b|tonn|ტონ|hp|ცხ|seat|ადგილ|l\b|ლ\b|litre|ლიტრ)/i;
function sizeOf(text) { const m = String(text || '').match(SIZE_RE); if (!m) return null; const a = +m[1].replace(',', '.'), b = m[2] ? +m[2].replace(',', '.') : a; const u = m[3].toLowerCase(); const unit = /m3|m³|მ3|მ³|cub|კუბ/.test(u) ? 'm3' : /^t$|^ტ$|tonn|ტონ/.test(u) ? 't' : /hp|ცხ/.test(u) ? 'hp' : /seat|ადგილ/.test(u) ? 'seat' : 'l'; return { v: (a + b) / 2, unit }; }
function queryWords(text) {
  let q = String(text || '').toLowerCase(); KA_EN.forEach(([re, en]) => { if (re.test(q)) q += ' ' + en; });
  return [...new Set(q.split(/[^a-z0-9ა-ჰ]+/).filter(w => w.length > 2 && !/^\d+$/.test(w) && !['and', 'the', 'for', 'with'].includes(w)))];
}
// word rarity across all titles, so "backhoe" counts more than "new" or "buys"
function idf() { if (D._idf) return D._idf; const df = new Map(); D.T.forEach(x => { new Set((x.title + ' ' + x.type).toLowerCase().split(/[^a-z0-9ა-ჰ]+/)).forEach(w => { if (w.length > 2) df.set(w, (df.get(w) || 0) + 1); }); }); const n = D.T.length; D._df = w => { let d = df.get(w); if (d == null) { d = 0; for (const [k, v] of df) if (k.startsWith(w)) d += v; } return d; }; D._idf = w => Math.log((n + 1) / (D._df(w) + 1)); return D._idf; }
const STOPW = new Set(['new', 'buys', 'buy', 'one', 'two', 'three', 'four', 'five', 'six', 'units', 'unit', 'pieces', 'pcs', 'kinds', 'supply', 'purchase', 'procurement', 'tender', 'municipality', 'city', 'hall', 'llc', 'framework', 'consolidated', 'kinds', 'rows', 'lots', 'lot', 'items', 'year']);
// the part of a title that names the goods: "18 new closed-cab 4x4 backhoe loaders" out of a long sentence
function headOf(title) { const full = String(title || '').replace(/^.*?\bbuys\b/i, ''); const h = full.replace(/\([^)]*\)/g, ' ').replace(/^\s*(about|around|up to)\b/i, '').split(/[,;:]| with | for | bought | to be | judged | priced | from | under /i)[0]; const info = h.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 2 && !STOPW.has(w)); return info.length < 2 ? full.slice(0, 140) : h; }
function similarTo(t, text) {
  const undet = x => !x || !x.type || /განუსაზღვრ/.test(x.type);
  const own = !!(t && !text && undet(t)); if (own) text = headOf(t.title); // no product type: match on what the title says is bought
  const W = idf(); // keep the 6 most telling words that other tenders also use (a word only this tender has can never match)
  const words = queryWords(text).map(w => ({ w, k: W(w), d: D._df(w) })).filter(x => x.k > .6 && x.d >= (own ? 2 : 1) && !STOPW.has(x.w)).sort((a, b) => b.k - a.k).slice(0, 6);
  const wsum = words.reduce((s, x) => s + x.k, 0) || 1;
  const qsize = sizeOf(text) || (t && sizeOf(t.title));
  const textScore = x => { if (!words.length) return 0; const hay = (x.title + ' ' + x.type + ' ' + x.cat).toLowerCase(); return words.filter(q => hay.includes(q.w)).reduce((s, q) => s + q.k, 0) / wsum; };
  // learn the likely type from the best text matches
  let qtype = t && !undet(t) ? t.type : '';
  if (!qtype && words.length) { const top = D.T.filter(x => x.no !== (t && t.no) && !undet(x)).map(x => [x, textScore(x)]).filter(e => e[1] > .35).sort((a, b) => b[1] - a[1]).slice(0, 12); const tc = groupSum(top, e => e[0].type, e => e[1]); if (tc[0] && tc[0].v > .8) qtype = tc[0].l; }
  return D.T.filter(x => x.no !== (t && t.no) && (!x.works || (t && t.works))).map(x => {
    let s = 0; const why = [];
    if (qtype && x.type === qtype) { s += 35; why.push('იგივე ტიპი'); } else if (t && x.cat === t.cat) s += 8;
    const ts = textScore(x); s += ts * 45; if (ts >= .45) why.push('სიტყვები');
    if (qsize) { const xs = sizeOf(x.title); if (xs && xs.unit === qsize.unit) { const r = Math.abs(Math.log(xs.v / qsize.v)); const add = 20 * Math.max(0, 1 - r / .7); s += add; if (add > 12) why.push('ზომა ' + D1(xs.v).replace(',0', '') + ' ' + qsize.unit.replace('m3', 'მ³').replace('t', 'ტ')); else s -= 6; } }
    if (t && t.est && x.est) s += 8 * (1 - Math.min(1, Math.abs(Math.log(x.est / t.est)) / 1.5));
    if (t && x.buyer === t.buyer) s += 4;
    if (x.winner) s += 4;
    return { x, s, why };
  }).filter(r => r.s > 32).sort((a, b) => b.s - a.s).map(r => ({ ...r.x, _s: Math.round(Math.min(99, r.s)), _why: r.why }));
}


const simCard = x => { const w = (D.offBy.get(x.no) || []).find(o => o.won); const res = x.gt_won ? '<span class="pill gt">GT მოიგო</span>' : x.gt_bid && x.winner ? '<span class="pill lost">GT წააგო</span>' : x.gt_bid ? '<span class="pill">GT მონაწილეობს</span>' : ''; return `<a class="glass simcard" href="#/tender/${encodeURIComponent(x.no)}"><div class="sc1"><b class="clamp2">${esc(x.title)}</b><span class="score">${x._s}%</span></div><div class="sc2"><span class="tn">${esc(x.no)}</span><span>${esc(x.ann)}</span><span class="clamp1">${esc(x.buyer)}</span></div><div class="sc3"><span>გამარჯვებული: <b>${esc(x.winner || '—')}</b>${w && w.brand ? ` <span class="dim">(${esc(brandKey(w.brand))})</span>` : ''}</span><span>${x.con ? 'ხელშეკრულება ' + M(x.con) : w && w.price ? 'შეთავაზება ' + M(w.price) : ''}</span>${res}</div>${x._why && x._why.length ? `<div class="dim small">რატომ: ${x._why.map(esc).join(', ')}</div>` : ''}</a>`; };

TSUB.similar = params => {
  V().innerHTML = crumbs(['ტენდერები', '#/tenders'], ['მსგავსი ტენდერები']) + `<h1 class="pg">მსგავსი ტენდერები</h1><p class="lead">შეთავაზებამდე ნახეთ, რა მოხდა მსგავს ტენდერებში: ვინ მოიგო, რა ფასით, რა სერტიფიკატები მოითხოვეს.</p>${sampleNote()}
  <div class="split"><div class="glass panel"><h3>შეყვანა</h3><label class="dim">ტენდერის ნომერი</label><input id="sno" list="snos" value="${esc(params.no || '')}" style="width:100%;margin:4px 0 12px" placeholder="მაგ. NAT250015141"><datalist id="snos">${D.T.map(t => `<option value="${esc(t.no)}">`).join('')}</datalist>
  <label class="dim">ან აღწერეთ საჭიროება</label><input id="stext" value="${esc(params.q || '')}" style="width:100%;margin:4px 0 12px" placeholder="მაგ. 10 მ³ ნაგავმზიდი"><button class="btn primary" id="sgo">ძიება</button></div><div id="sres"></div></div>`;
  const go = () => {
    const no = $('#sno').value.trim(), q = $('#stext').value.trim(); setParams('/tenders/similar', { no, q });
    const t = D.byNo.get(no); if (!t && !q) { $('#sres').innerHTML = `<div class="glass panel empty-state">ჩაწერეთ ტენდერის ნომერი ან საჭიროება.</div>`; return; }
    const sim = similarTo(t, q).slice(0, 12);
    const won = sim.filter(x => x.gt_won).length, gtb = sim.filter(x => x.gt_bid && x.winner).length;
    const rivals = groupSum(sim.filter(x => x.winner), x => x.winner).slice(0, 5);
    const prices = sim.map(x => x.con).filter(Boolean).sort((a, b) => a - b);
    const certs = groupSum(sim.flatMap(x => (D.offBy.get(x.no) || []).flatMap(o => String(o.had || '').split(/[;,]/).map(s => s.trim()).filter(Boolean)).map(c => ({ c }))), r => r.c).slice(0, 8);
    $('#sres').innerHTML = `<div class="glass panel"><h3>${t ? 'ტენდერის მსგავსი: ' + esc(t.no) : 'შედეგი'}</h3>${sim.map(simCard).join('') || '<div class="dim">ვერ მოიძებნა</div>'}</div>
     <div class="grid2"><div class="glass panel"><h3>მოგების შანსი ${mk(D.sample ? 'sample' : 'proposed')}</h3><div class="kpi"><div class="v">${gtb ? pct(won, gtb) : '—'}</div><div class="l">GT-მ მოიგო ${won} / ${gtb} მსგავსი, სადაც მონაწილეობდა</div></div><div class="sentence">${rivals.length ? `ხშირი გამარჯვებული: ${esc(rivals[0].l)} (${rivals[0].v}-ჯერ).` : ''} ${prices.length ? `ხელშეკრულებების დიაპაზონი: ${M(prices[0])} – ${M(prices[prices.length - 1])}.` : ''} ეს შეფასებაა, არა დაპირება.</div></div>
     <div class="glass panel"><h3>ვინ იგებს მსგავსებში</h3>${bars(rivals.map(r => ({ l: r.l, v: r.v, x: "მოგება", gt: isGTn(r.l) })))}</div>
     <div class="glass panel"><h3>შეთავაზების ნაკრები: სერტიფიკატები</h3>${certs.length ? `<div class="chk">${certs.map(c => `<label><input type="checkbox"> ${esc(c.l)} <span class="dim">(${c.v})</span></label>`).join('')}</div>` : placeholder('სერტიფიკატების სია', 'იქ, სადაც tier 3 კითხვა გაკეთდა')}</div></div>`;
  };
  $('#sgo').onclick = go; $('#stext').onkeydown = e => { if (e.key === 'Enter') go(); };
  if (params.no || params.q) go();
  else { const today = new Date().toISOString().slice(0, 10); const pickL = D.T.filter(t => t.dl && t.dl >= today).sort((a, b) => a.dl.localeCompare(b.dl)).slice(0, 8); $('#sres').innerHTML = `<div class="glass panel"><h3>დაიწყეთ ღია ტენდერით</h3><p class="dim small">აირჩიეთ ტენდერი, რომელზეც შეთავაზებას ამზადებთ. გვერდი აჩვენებს მსგავსებს, მოგების შანსს და მეტოქეებს.</p>${pickL.map(t => `<a class="lrow two" href="#/tenders/similar?no=${encodeURIComponent(t.no)}"><span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span><span class="lt"><span class="clamp1">${esc(t.title)}</span><span class="clamp1 dim small">${esc(t.no)} · ${esc(t.buyer)}</span></span><span class="lm">${M(t.est)}</span></a>`).join('') || '<div class="dim">ღია ტენდერი არ არის</div>'}</div>`; }
};

// two-line tender row: left badge, title (1 line) + sub line, right value
const trow = (t, left, sub, right) => `<a class="lrow two" href="#/tender/${encodeURIComponent(t.no)}">${left}<span class="lt"><span class="clamp1" title="${esc(t.title)}">${esc(t.title)}</span><span class="clamp1 dim small">${esc(sub || '')}</span></span><span class="lm">${right || ''}</span></a>`;

const CPV_KA = { '34100000': 'ავტოსატრანსპორტო საშუალებები', 'waste-containers': 'ნარჩენების კონტეინერები', '16300000': 'სამკალი ტექნიკა', '16800000': 'სასოფლო ტექნიკის ნაწილები', '16100000': 'ნიადაგის დამამუშავებელი ტექნიკა', '43200000': 'მიწის სამუშაო ტექნიკა', '43300000': 'სამშენებლო ტექნიკა', '16400000': 'შემასხურებლები', '43100000': 'სამთო მოწყობილობა', '43400000': 'მინერალების გადამამუშავებელი ტექნიკა', '43600000': 'სამშენებლო ტექნიკის ნაწილები', '34500000': 'გემები და ნავები', '16700000': 'ტრაქტორები', '34200000': 'ძარები და მისაბმელები', '16600000': 'სპეციალური სასოფლო ტექნიკა' };
const bnorm = b => String(b || '').toLowerCase().replace(/[„“"'«»,.()\-]/g, ' ').replace(/^(შპს|სსიპ|ააიპ|სს|ა\(ა\)იპ)\s+/, '').replace(/\s+/g, ' ').trim();
// market research done, tender not seen yet (same buyer + category, same year or later)
function researchLeads(year) {
  const seen = new Set(D.T.filter(t => +t.year >= year).map(t => bnorm(t.buyer) + '|' + t.cat));
  return D.plans.filter(r => /research/.test(r.kind || '') && +r.year === year && r.buyer && CPV_KA[r.category]).map(r => ({ buyer: String(r.buyer).trim(), cat: CPV_KA[r.category], n: r.count || 1, money: num(r.money_gel) || 0, done: seen.has(bnorm(r.buyer) + '|' + CPV_KA[r.category]) }));
}

// re-announced: a cancelled tender followed by a later one from the same buyer, same category, with a close title
const twords = t => new Set(String(t.title).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !['with', 'their', 'from', 'over', 'planned', 'service', 'buys', 'tender', 'price', 'including'].includes(w)));
function reannounced() {
  if (D._re) return D._re; const out = [];
  const isCanc = t => /შეწყვ|ჩაშლ|cancel/i.test(t.status || '');
  const byB = new Map(); D.T.forEach(t => { const k = bnorm(t.buyer) + '|' + t.cat; if (!byB.has(k)) byB.set(k, []); byB.get(k).push(t); });
  D.T.filter(isCanc).forEach(c => { const cw = twords(c); let best = null, bs = 0; (byB.get(bnorm(c.buyer) + '|' + c.cat) || []).forEach(x => { if (x.no === c.no || !(String(x.ann) > String(c.ann))) return; const xw = twords(x); const inter = [...cw].filter(w => xw.has(w)).length; const j = inter / Math.max(1, new Set([...cw, ...xw]).size); if (j > bs) { bs = j; best = x; } }); if (best && bs >= .3) out.push({ from: c, to: best, j: bs }); });
  out.sort((a, b) => String(b.to.ann).localeCompare(String(a.to.ann))); D._re = out; D._reBy = new Map(); out.forEach(r => { D._reBy.set(r.from.no, r); D._reBy.set(r.to.no, r); }); return out;
}

TSUB.upcoming = () => {
  const now = new Date(); const ym = now.toISOString().slice(0, 7);
  const news = D.T.filter(t => t.read === 'new').sort((a, b) => String(b.ann).localeCompare(a.ann));
  const open = D.T.filter(t => t.dl && t.dl >= now.toISOString().slice(0, 10)).sort((a, b) => a.dl.localeCompare(b.dl));
  const cancelled = D.T.filter(t => /შეწყვ|cancel|ჩაშლ/i.test(t.status));
  const y = now.getFullYear(), m = now.getMonth(); const first = new Date(y, m, 1); const days = new Date(y, m + 1, 0).getDate(); const off = (first.getDay() + 6) % 7;
  const dlBy = groupSum(D.T.filter(t => (t.dl || '').startsWith(ym)), t => t.dl);
  V().innerHTML = crumbs(['ტენდერები', '#/tenders'], ['ახალი და მომავალი']) + `<h1 class="pg">ახალი და მომავალი</h1><p class="lead">რომ ტენდერზე გვიან არ გავიგოთ.</p>${sampleNote()}
   ${placeholder('დილის ელფოსტა და შეტყობინებები', 'საჭიროებს ღამის განახლებას და ელფოსტის გამგზავნს; დღევანდელი მონაცემი ბოლო ჩამოტვირთვის მდგომარეობაა')}
   <div class="grid2"><div class="glass panel"><h3>ახალი ტენდერები (${N(news.length)})</h3>${news.slice(0, 15).map(t => trow(t, `<span class="date">${esc((t.ann || '').slice(5).replace('-', '.'))}</span>`, t.buyer)).join('') || '<div class="dim">არ არის</div>'}</div>
   <div class="glass panel"><h3>ვადების კალენდარი · ${MONTHS[now.getMonth()]} ${now.getFullYear()}</h3><div class="cal">${['ორ', 'სა', 'ოთ', 'ხუ', 'პა', 'შა', 'კვ'].map(d => `<div class="h">${d}</div>`).join('')}${'<div></div>'.repeat(off)}${Array.from({ length: days }, (_, i) => { const ds = `${ym}-${String(i + 1).padStart(2, '0')}`; const L = D.T.filter(t => t.dl === ds); return `<div class="d"><b>${i + 1}</b>${L.slice(0, 2).map(t => `<a class="ev" href="#/tender/${encodeURIComponent(t.no)}" title="${esc(t.title)}">${esc(t.cat)}</a>`).join('')}${L.length > 2 ? `<span class="dim">+${L.length - 2}</span>` : ''}</div>`; }).join('')}</div></div>
   <div class="glass panel"><h3>ღია ტენდერები, უახლოესი ვადით</h3>${open.slice(0, 12).map(t => { const dd = Math.round((new Date(t.dl) - new Date(now.toISOString().slice(0, 10))) / 864e5); const sw = groupSum(similarTo(t).slice(0, 8).filter(x => x.winner), x => entityOf(x.winner, x.winner_code))[0]; return trow(t, `<span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span>`, `${dd <= 0 ? 'დღეს' : dd + ' დღე დარჩა'} · ${t.buyer}${sw ? ` · მსგავსებს ხშირად იგებს: ${sw.l} (${sw.v})` : ''}`, (t.gt_bid ? '<span class="pill gt">GT მონაწ.</span> ' : '') + M(t.est)); }).join('') || '<div class="dim">ღია ტენდერი არ არის ბოლო ჩამოტვირთვაში</div>'}</div>
   <div class="glass panel"><h3>შეწყვეტილი და ხელახლა გამოცხადებული (${N(cancelled.length)})</h3>${cancelled.slice(0, 12).map(t => trow(t, `<span class="tn">${esc(t.no)}</span>`, t.buyer, esc(t.status))).join('') || '<div class="dim">არ არის</div>'}${(() => { const R = reannounced(); return `<h3 style="margin-top:14px">ხელახლა გამოცხადდა (${N(R.length)}) ${mk('proposed')}</h3><p class="dim small">შეწყვეტილი ტენდერი და მოგვიანებით იმავე შემსყიდველის, იმავე კატეგორიის, ახლო სათაურის ტენდერი.</p>${R.slice(0, 8).map(r => `<div class="repair"><a class="tn" href="#/tender/${encodeURIComponent(r.from.no)}">${esc(r.from.no)}</a> <span class="dim">${esc(r.from.ann)}</span> → <a class="tn" href="#/tender/${encodeURIComponent(r.to.no)}">${esc(r.to.no)}</a> <span class="dim">${esc(r.to.ann)}</span>${r.to.winner ? ` · მოიგო ${esc(r.to.winner)}` : ''}<div class="clamp1 small">${esc(r.to.title)}</div></div>`).join('')}`; })()}</div></div>
   ${(() => { const yr = now.getFullYear(); const R = researchLeads(yr); const open = R.filter(r => !r.done); const byCat = groupSum(open, r => r.cat, r => r.n); return `<div class="glass panel"><div class="phd"><h3>ადრეული სიგნალი: ბაზრის კვლევა ჩატარდა, ტენდერი ჯერ არ ჩანს (${N(open.length)})</h3></div><p class="dim small">შემსყიდველმა ${yr} წელს ბაზრის კვლევა გამოაქვეყნა GT-ის კატეგორიაში, მაგრამ იმავე შემსყიდველის ტენდერი ამ კატეგორიაში ${yr}-ში ბიბლიოთეკაში არ არის. ${N(R.length - open.length)} კვლევას უკვე მოჰყვა ტენდერი.</p><div class="grid2"><div>${bars(byCat.slice(0, 10))}</div><div class="leadlist">${open.sort((a, b) => b.n - a.n).slice(0, 14).map(r => `<a class="lrow two" href="#/buyer/${encodeURIComponent(r.buyer)}"><span class="pill">${N(r.n)}</span><span class="lt"><span class="clamp1">${esc(r.buyer)}</span><span class="clamp1 dim small">${esc(r.cat)}</span></span><span class="lm"></span></a>`).join('')}</div></div></div>`; })()}`;
  void dlBy;
};

TSUB.pipeline = (params = {}) => {
  const L = FACTS.library; const K = D.contracts; const today = new Date().toISOString().slice(0, 10);
  const withDl = K.filter(k => pick(k, 'delivery_date')).length;
  const tBy = new Map(D.T.map(t => [t.no, t]));
  V().innerHTML = crumbs(['ტენდერები', '#/tenders'], ['გეგმიდან ხელშეკრულებამდე']) + `<h1 class="pg">გეგმიდან ხელშეკრულებამდე</h1><p class="lead">ბაზრის კვლევა ხშირად ტენდერს წინ უსწრებს, ტენდერს მოსდევს ხელშეკრულება და მიწოდება. აქ ჩანს, რამდენი გადადის შემდეგ საფეხურზე.</p>
  <div class="flow">${[['წლიური გეგმა', N(L.plans), 'ჩანაწერი ჩამოტვირთულია, ველებად ჯერ არ არის წაკითხული'], ['ბაზრის კვლევა', N(D.plans.filter(r => /research/.test(r.kind || '')).reduce((s, r) => s + (r.count || 1), 0)), 'GT-ის კატეგორიებში, 2025-დან'], ['ტენდერი', N(D.T.length), 'ბიბლიოთეკაში'], ['ხელშეკრულება', N(K.length), 'ხელმოწერის თარიღით'], ['მიწოდება', N(withDl), 'ხელშეკრულებაში მიწოდების ვადა წერია']].map(([t, n, d], i, a) => `<div class="glass st"><div class="dim">${t}</div><div class="kpi"><div class="v">${n}</div></div><div class="dim" style="font-size:12px">${d}</div></div>${i < a.length - 1 ? '<div class="ar">→</div>' : ''}`).join('')}</div>
  ${(() => { const yrs = [...new Set(D.plans.filter(r => /research/.test(r.kind || '')).map(r => +r.year))].filter(Boolean).sort(); const rows = []; yrs.forEach(y => { const R = researchLeads(y); const g = new Map(); R.forEach(r => { const e = g.get(r.cat) || { n: 0, done: 0 }; e.n += r.n; if (r.done) e.done += r.n; g.set(r.cat, e); }); g.forEach((e, c) => rows.push({ y, c, ...e })); }); const cats = [...new Set(rows.map(r => r.c))].sort((a, b) => rows.filter(r => r.c === b).reduce((s, r) => s + r.n, 0) - rows.filter(r => r.c === a).reduce((s, r) => s + r.n, 0)); const cell = (c, y) => { const r = rows.find(x => x.c === c && x.y === y); return r ? `<td class="num">${N(r.n)}</td><td class="num">${N(r.done)} <span class="dim small">(${Math.round(100 * r.done / r.n)}%)</span></td>` : '<td class="num dim">—</td><td class="num dim">—</td>'; }; const tot = y => { const R = rows.filter(r => r.y === y); const n = R.reduce((s, r) => s + r.n, 0), d = R.reduce((s, r) => s + r.done, 0); return n ? `${y}: ${N(n)} კვლევიდან ${N(d)} (${Math.round(100 * d / n)}%) მოჰყვა ტენდერი იმავე შემსყიდველისგან, იმავე კატეგორიაში` : ''; }; return `<div class="glass panel"><div class="phd"><h3>ბაზრის კვლევიდან ტენდერამდე ${mk('proposed')}</h3><a class="more" href="#/tenders/upcoming">ადრეული სიგნალები →</a></div><p class="sentence">${yrs.map(tot).filter(Boolean).join('. ')}.</p><p class="dim small">„მოჰყვა" ნიშნავს, რომ იმავე შემსყიდველის ტენდერი იმავე კატეგორიაში იმავე ან მომდევნო წელს ბიბლიოთეკაშია. მიმდინარე წლის რიცხვი ჯერ იზრდება.</p><div class="tablewrap"><table class="data"><thead><tr><th>კატეგორია</th>${yrs.map(y => `<th class="num">${y} კვლევა</th><th class="num">მოჰყვა ტენდერი</th>`).join('')}</tr></thead><tbody>${cats.map(c => `<tr><td>${esc(c)}</td>${yrs.map(y => cell(c, y)).join('')}</tr>`).join('')}</tbody></table></div></div>`; })()}
  <div class="glass panel"><div class="phd"><h3>ხელშეკრულებები (${N(K.length)})</h3><div class="filters inline"><input id="kq" type="search" placeholder="მომწოდებელი, შემსყიდველი ან ნომერი" aria-label="ხელშეკრულების ძიება" value="${esc(params.q || '')}"><select id="ky" aria-label="წელი"><option value="">ყველა წელი</option>${[...new Set(K.map(k => String(pick(k, 'signed_date') || '').slice(0, 4)).filter(Boolean))].sort().reverse().map(y => `<option${params.y === y ? ' selected' : ''}>${y}</option>`).join('')}</select><select id="ks" aria-label="დალაგება"><option value="date">ახალი პირველი</option><option value="value"${params.s === 'value' ? ' selected' : ''}>ღირებულებით</option><option value="due"${params.s === 'due' ? ' selected' : ''}>მიწოდება მალე</option></select></div></div><div id="kbody" class="ktable"></div></div>`;
  const draw = () => {
    const q = $('#kq').value.trim().toLowerCase(), y = $('#ky').value, so = $('#ks').value;
    let R = K.map(k => ({ k, t: tBy.get(pick(k, 'tender_no')) })).filter(({ k, t }) => (!y || String(pick(k, 'signed_date') || '').startsWith(y)) && (!q || [pick(k, 'supplier'), pick(k, 'tender_no'), pick(k, 'contract_no'), t && t.buyer, t && t.title].join(' ').toLowerCase().includes(q)));
    if (so === 'value') R.sort((a, b) => (num(pick(b.k, 'value_gel')) || 0) - (num(pick(a.k, 'value_gel')) || 0));
    else if (so === 'due') R = R.filter(r => (pick(r.k, 'delivery_date') || '') >= today).sort((a, b) => String(pick(a.k, 'delivery_date')).localeCompare(String(pick(b.k, 'delivery_date'))));
    else R.sort((a, b) => String(pick(b.k, 'signed_date') || '').localeCompare(String(pick(a.k, 'signed_date') || '')));
    const sum = R.reduce((s, r) => s + (num(pick(r.k, 'value_gel')) || 0), 0);
    $('#kbody').innerHTML = `<p class="sentence">${N(R.length)} ხელშეკრულება, ჯამი ${M(sum)}${so === 'due' ? ' (მიწოდების ვადა დღეს ან მოგვიანებით)' : ''}.</p><div class="tablewrap" tabindex="0"><table class="data"><thead><tr><th>${so === 'due' ? 'მიწოდების ვადა' : 'ხელმოწერა'}</th><th>ტენდერი</th><th>შემსყიდველი</th><th>მომწოდებელი</th><th class="num">ღირებულება</th><th>${so === 'due' ? 'ხელმოწერა' : 'მიწოდება'}</th></tr></thead><tbody>${R.slice(0, 200).map(({ k, t }) => { const dd = pick(k, 'delivery_date'); const gt = isGTn(pick(k, 'supplier')); const sg = esc(pick(k, 'signed_date') || '—'); const dl = dd ? `${esc(dd)}${dd < today ? ' <span class="dim small">გავიდა</span>' : ''}` : '<span class="dim">—</span>'; return `<tr${gt ? ' class="gtrow"' : ''}><td>${so === 'due' ? `<b>${dl}</b>` : sg}</td><td class="tcell"><a class="tn" href="#/tender/${encodeURIComponent(pick(k, 'tender_no'))}">${esc(pick(k, 'tender_no'))}</a>${t ? `<div class="clamp1 small dim" title="${esc(t.title)}">${esc(t.title)}</div>` : ''}</td><td class="small">${t ? `<a href="#/buyer/${encodeURIComponent(t.buyer)}">${esc(t.buyer)}</a>` : '—'}</td><td>${esc(pick(k, 'supplier'))}${gt ? ' <span class="pill gt">GT</span>' : ''}</td><td class="num">${M(num(pick(k, 'value_gel')))}</td><td>${so === 'due' ? sg : dl}</td></tr>`; }).join('')}</tbody></table></div>${R.length > 200 ? `<p class="dim small">ნაჩვენებია პირველი 200. დააზუსტეთ ძიება.</p>` : ''}`;
    history.replaceState(null, '', link('/tenders/pipeline', { q: $('#kq').value.trim() || undefined, y: y || undefined, s: so !== 'date' ? so : undefined }));
  };
  ['#kq', '#ky', '#ks'].forEach(id => $(id).addEventListener(id === '#kq' ? 'input' : 'change', draw)); draw();
};

TSUB.prices = params => {
  const f = { ...params };
  V().innerHTML = crumbs(['ტენდერები', '#/tenders'], ['ფასები']) + `<h1 class="pg">ფასები</h1><p class="lead">სამართლიანი ფასი შეთავაზებამდე: მომგებიანი და წაგებული შეთავაზებები ტიპის, წლისა და ბრენდის მიხედვით, ლარში.</p>${sampleNote()}<div class="glass filters" id="fbar">${sel('cat', 'კატეგორია', D.cats, f.cat)}${sel('year', 'წელი', D.years, f.year)}</div><div id="pbody"></div>`;
  const draw = () => {
    const offs = D.O.filter(o => o.price && D.byNo.get(o.no) && !D.byNo.get(o.no).works && (!f.cat || D.byNo.get(o.no).cat === f.cat) && (!f.year || D.byNo.get(o.no).year === f.year));
    const byType = new Map(); offs.forEach(o => { const t = D.byNo.get(o.no); const k = t.type || t.cat; if (!byType.has(k)) byType.set(k, []); byType.get(k).push(o); });
    const rows = [...byType.entries()].map(([k, L]) => { const p = L.map(o => o.price).sort((a, b) => a - b); const win = L.filter(o => o.won).map(o => o.price); const gt = L.filter(o => isGTo(o)).map(o => o.price); const med = a => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)] : null; return { k, n: L.length, min: p[0], max: p[p.length - 1], med: med(p), win: med(win), gt: med(gt) }; }).sort((a, b) => b.n - a.n);
    $('#pbody').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr><th>ტიპი</th><th>შეთავაზება</th><th>მინ.</th><th>მედიანა</th><th>მაქს.</th><th>გამარჯვებულის მედიანა</th><th>GT-ის მედიანა</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.k)}</td><td class="num">${N(r.n)}</td><td class="num">${M(r.min)}</td><td class="num">${M(r.med)}</td><td class="num">${M(r.max)}</td><td class="num">${M(r.win)}</td><td class="num">${M(r.gt)}</td></tr>`).join('')}</tbody></table></div><div class="grid2" style="margin-top:14px"><div class="glass panel"><h3>ბრენდები: შეთავაზება და მოგება</h3>${(() => { const bw = new Map(); offs.forEach(o => { const k = brandKey(o.brand); if (!k) return; const r = bw.get(k) || { l: k, n: 0, w: 0 }; r.n++; if (o.won) r.w++; bw.set(k, r); }); const L = [...bw.values()].sort((a, b) => b.w - a.w || b.n - a.n).slice(0, 15); return L.length ? `<div class="tablewrap"><table class="data"><thead><tr><th>ბრენდი</th><th>შეთავაზება</th><th>მოგება</th><th>მოგების წილი</th></tr></thead><tbody>${L.map(r => `<tr><td><a href="#/brand/${encodeURIComponent(r.l)}">${esc(r.l)}</a></td><td class="num">${N(r.n)}</td><td class="num">${N(r.w)}</td><td class="num">${pct(r.w, r.n)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="dim">ბრენდი არ არის მითითებული</div>'; })()}</div>
    <div class="glass panel"><h3>რას ნიშნავს</h3><div class="sentence">ბრენდზე დაჭერით ბიბლიოთეკა გაიხსნება ამ ბრენდის ტენდერებით. მოგების წილი = რამდენჯერ მოიგო შეთავაზებამ, რომელშიც ბრენდი იყო.</div></div></div><div class="sentence">სამშენებლო სამუშაოების ტენდერები (${N(D.T.filter(t => t.works).length)}, პორტალმა „ტრაქტორებში“ ჩასვა) ფასებში არ ითვლება. ფასი ერთ შეთავაზებაზეა, არა ერთეულზე. ერთეულის ფასს სჭირდება შესადარებელი ზომა (პროდუქტის ხეზე განთავსება), ეს შემდეგი ნაბიჯია. ${mk(D.sample ? 'sample' : 'proposed')}</div>`;
  };
  $('#fbar').querySelectorAll('[data-f]').forEach(el => el.onchange = () => { f[el.dataset.f] = el.value; setParams('/tenders/prices', f); draw(); }); draw();
};

TSUB.results = () => {
  const dq = D.O.filter(o => o.ok === false); const gtdq = dq.filter(o => isGTo(o));
  const reason = o => { const s = (o.dq || '').toLowerCase(); if (/სერტ|cert/.test(s)) return 'სერტიფიკატი'; if (/სპეც|spec|შეუსაბ/.test(s)) return 'სპეციფიკაცია'; if (/ფას|price/.test(s)) return 'ფასი'; return 'საბუთები'; };
  const noGt = D.T.filter(t => !t.gt_bid && /დასრულ|finish/i.test(t.status || 'დასრულ'));
  const lost = D.T.filter(t => t.gt_bid && !t.gt_won && t.winner);
  const VF = FACTS.vehicles;
  V().innerHTML = crumbs(['ტენდერები', '#/tenders'], ['შედეგები და გაკვეთილები']) + `<h1 class="pg">შედეგები და გაკვეთილები</h1><p class="lead">ვსწავლობთ იმაზე, რაც არ გამოვიდა, დადანაშაულების გარეშე.</p>
  ${(() => { const V2 = D.T.filter(t => t.cat === 'ავტოსატრანსპორტო საშუალებები' && (t.year === '2025' || t.year === '2026')); const vn = new Set(V2.map(t => t.no)); const gdq = D.O.filter(o => vn.has(o.no) && o.ok === false && D.grpOf(o.code) === 'GT ჯგუფი').length; const nog = V2.filter(t => !t.gt_bid); const wb = V2.filter(t => t.bidders); return `<div class="kpis"><div class="glass kpi"><div class="v">${N(gdq)}</div><div class="l">GT-ის დისკვალიფიკაცია, ავტომობილები 2025–26</div><div class="s">ექსპორტიდან, ${N(D.O.filter(o => vn.has(o.no) && D.grpOf(o.code) === 'GT ჯგუფი').length)} შეთავაზებიდან</div></div><div class="glass kpi"><div class="v">${N(nog.length)}</div><div class="l">ავტომობილის ტენდერი 2025–26 GT-ის შეთავაზების გარეშე</div><div class="s">${M(nog.reduce((s, t) => s + (t.con || 0), 0))} ხელშეკრულებებით</div></div><div class="glass kpi"><div class="v">${pct(wb.filter(t => t.bidders === 1).length, wb.length)}</div><div class="l">ერთი მონაწილით (ავტომობილები 2025–26)</div><div class="s">${N(wb.filter(t => t.bidders === 1).length)} / ${N(wb.length)} ტენდერი</div></div></div>`; })()}
  ${sampleNote()}
  <div class="grid2"><div class="glass panel"><h3>დისკვალიფიკაციის მიზეზები (ყველა)</h3>${bars(groupSum(dq, reason))}<h3 style="margin-top:14px">GT</h3>${gtdq.length ? bars(groupSum(gtdq, reason), {}) : '<div class="dim">არ არის</div>'}</div>
  <div class="glass panel"><h3>დისკვალიფიკაციები</h3><p class="dim small">მიზეზი ციტირებულია ოქმიდან, როგორც ბიბლიოთეკაშია (ხშირად ინგლისურად).</p>${dq.slice(0, 14).map(o => `<div style="margin:6px 0"><a class="tn" href="#/tender/${encodeURIComponent(o.no)}">${esc(o.no)}</a> · ${esc(o.company)} · <span class="dim clamp2" title="${esc(o.dq)}">${esc(o.dq)}</span></div>`).join('') || '<div class="dim">არ არის</div>'}</div>
  <div class="glass panel"><h3>ტენდერები GT-ის მონაწილეობის გარეშე (${N(noGt.length)})</h3>${bars(groupSum(noGt, t => t.cat, t => t.con || t.est || 0).slice(0, 10).map(r => ({ ...r, h: link('/tenders/library', { cat: r.l, gtbid: 'false' }) })), { money: true })}</div>
  <div class="glass panel"><h3>წაგებული შეთავაზებები (${N(lost.length)})</h3>${lost.slice(0, 12).map(t => { const offs = D.offBy.get(t.no) || []; const g = offs.find(o => isGTo(o)); const w = offs.find(o => o.company === t.winner); const gap = g && w && w.price ? Math.round((g.price / w.price - 1) * 100) : null; return `<div style="margin:6px 0"><a class="tn" href="#/tender/${encodeURIComponent(t.no)}">${esc(t.no)}</a> · მოიგო ${esc(t.winner)}${gap != null ? ` · ფასის სხვაობა ${gap > 0 ? '+' : ''}${gap}%` : ''}${g && g.ok === false ? ' · <span class="pill bad">GT დისკვალიფიცირებული</span>' : ''}</div>`; }).join('') || '<div class="dim">არ არის</div>'}</div></div>
  ${placeholder('საჩივრების ისტორია', 'დავების საბჭოს დაფა ჯერ არ გროვდება')}`;
};

TSUB.reports = params => {
  const f = { ...params };
  V().innerHTML = crumbs(['ტენდერები', '#/tenders'], ['ანგარიშები']) + `<h1 class="pg">ანგარიშები</h1><p class="lead">აირჩიეთ ფილტრები, გვერდი თავად ააწყობს გრაფიკებს და ცხრილებს პრეზენტაციისთვის. ექსპორტი: Excel და AI-სთვის (სუფთა მონაცემი, სვეტების ლექსიკონი და სანდოობის ნიშნების განმარტება).</p>${sampleNote()}${filterBar(f)}<div id="rbody"></div>`;
  const draw = () => {
    const rows = applyFilters(D.T, f); const won = rows.filter(t => t.winner);
    const byYear = D.years.map(y => ({ l: y, v: rows.filter(t => t.year === y).reduce((s, t) => s + (t.con || 0), 0) }));
    const top = groupSum(won, t => t.winner, t => t.con || 0).slice(0, 10);
    const tot = won.reduce((s, t) => s + (t.con || 0), 0); const gt = won.filter(t => t.gt_won).reduce((s, t) => s + (t.con || 0), 0);
    const single = rows.filter(t => t.bidders === 1).length, withB = rows.filter(t => t.bidders > 0).length;
    $('#rbody').innerHTML = `<div class="kpis"><div class="glass kpi"><div class="v">${N(rows.length)}</div><div class="l">ტენდერი</div></div><div class="glass kpi"><div class="v">${M(tot)}</div><div class="l">ხელშეკრულებების თანხა</div></div><div class="glass kpi"><div class="v">${pct(gt, tot)}</div><div class="l">GT-ის წილი თანხაში</div><div class="s">${M(gt)} / ${M(tot)}</div></div><div class="glass kpi"><div class="v">${pct(single, withB)}</div><div class="l">ერთი მონაწილით</div><div class="s">${N(single)} / ${N(withB)}</div></div></div>
    <div class="grid2"><div class="glass panel"><h3>ხელშეკრულებების თანხა წლების მიხედვით ${mk(D.sample ? 'sample' : 'proposed')}</h3>${colChart(byYear, { money: true })}<div class="sentence">${byYear.length ? `ყველაზე დიდი წელი: ${esc(byYear.slice().sort((a, b) => b.v - a.v)[0].l)}.` : ''}</div></div>
    <div class="glass panel"><h3>ვინ იგებს (თანხით)</h3>${bars(top.map(r => ({ ...r, gt: isGTn(r.l) })), { money: true })}<div class="sentence">${top[0] ? `პირველი: ${esc(top[0].l)}, ${pct(top[0].v, tot)} თანხის.` : ''}</div></div>
    <div class="glass panel"><h3>შემსყიდველები</h3>${bars(groupSum(rows, t => t.buyer).slice(0, 10))}</div>
    <div class="glass panel"><h3>ექსპორტი</h3><p class="dim">მონიშნული ფილტრით: ${N(rows.length)} სტრიქონი.</p><button class="btn" id="rx1">Excel (CSV)</button> <button class="btn primary" id="rx2">AI-სთვის ექსპორტი</button> <button class="btn" onclick="print()">ბეჭდვა / PDF</button>
    <h3 style="margin-top:16px">ჩამოსატვირთი</h3>${placeholder('ავტომობილების ბაზრის დიდი წიგნი (Registrar, ვერსია 3), პირველი ჩვენების პრეზენტაცია, Detective-ის პროფილები, Economist-ის გვერდები', 'ფაილები ლეპტოპზეა')}</div></div>`;
    $('#rx1').onclick = () => download('gt-analyst-report.csv', toCSV(rows, TCOLS)); $('#rx2').onclick = () => aiExport(rows);
  };
  wireFilters('/tenders/reports', f, draw); draw();
};

/* ---------- Vehicle market ---------- */
PAGES.vehicles = (parts, params = {}) => {
  const TB = new Set(D.O.map(o => brandKey(o.brand)).filter(Boolean));
  const P = FACTS.police; const ps = D.police_summary;
  const XD = d => String(d || '').replace(/bought ([\d.]+)/, (m, a) => `იყიდა ${N(+a)}`).replace(/legal-entity registrations ([\d.]+)/, (m, a) => `იურ. პირებზე რეგისტრაცია ${N(+a)}`).replace(/next quarter n\/a/, 'შემდეგი კვარტალი: არ არის').replace(/next quarter ([\d.]+)/, (m, a) => `შემდეგი კვარტალი ${N(+a)}`).replace(/imports ([\d.]+)/, (m, a) => `იმპორტი ${N(+a)}`).replace(/first registrations ([\d.]+)/, (m, a) => `პირველი რეგისტრაცია ${N(+a)}`);
  const XK = k => /state bought/.test(k) ? 'სახელმწიფომ მეტი იყიდა, ვიდრე იურიდიულ პირებზე დარეგისტრირდა' : /imports and first/.test(k) ? 'იმპორტი და პირველადი რეგისტრაცია ერთმანეთს არ ემთხვევა (წელი)' : /contract date/.test(k) ? 'მოგებული, მაგრამ ხელშეკრულების თარიღი არ არის' : /customs code/.test(k) ? 'საბაჟო კოდი ვაჭრობის ცხრილებში არ არის' : k;
  const fr = ps && Array.isArray(ps.first_registrations) ? ps.first_registrations : [];
  const years = [...new Set(fr.map(r => r.year))].sort();
  const byYear = years.map(y => ({ l: String(y), v: fr.filter(r => r.year === y).reduce((s, r) => s + (r.vehicles || 0), 0) }));
  const lastY = years[years.length - 1]; const lastQs = [...new Set(fr.filter(r => r.year === lastY).map(r => r.quarter))].sort();
  const fam = c => ({ CAR: 'მსუბუქი', LCV: 'მსუბუქი კომერციული', HCV: 'მძიმე სატვირთო', BUS: 'ავტობუსი', PSV: 'სპეციალური', MUN: 'მუნიციპალური', AGR: 'სასოფლო', CON: 'სამშენებლო', MAR: 'საზღვაო', EMR: 'სასწრაფო / სახანძრო', MOT: 'მოტოციკლი', TRL: 'მისაბმელი', OTH: 'სხვა' })[String(c).split('-')[0]] || '';
  const tl = t => /dictionary/.test(t) ? 'ლექსიკონში ჯერ არ არის' : `${t} · ${fam(t)}`;
  const byType = groupSum(fr.filter(r => r.year === lastY), r => tl(r.type), r => r.vehicles || 0).slice(0, 15);
  const top = ps && ps.top30_brands_by_year ? ps.top30_brands_by_year : {}; const topYears = Object.keys(top).sort(); const ty = topYears[topYears.length - 1];
  const gtBrands = /^(BMW|MINI|FORD|LAND ROVER|JAGUAR|SUZUKI|BYD|IVECO|SHACMAN|NEW HOLLAND|CASE|MANITOU)$/i;
  const fleet = ps && Array.isArray(ps.fleet_by_type) ? ps.fleet_by_type : []; const fd = [...new Set(fleet.map(r => r.picture_date))].sort().pop();
  const fleetT = groupSum(fleet.filter(r => r.picture_date === fd), r => tl(r.type), r => r.vehicles || 0).slice(0, 15);
  const xc = D.xc || [];
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ავტომობილების ბაზარი']) + `<h1 class="pg">ავტომობილების ბაზარი</h1><p class="lead">შსს-ის 7 ნაკრები (პირველადი რეგისტრაცია, აქტიური პარკი, იმპორტი, რე-ექსპორტი, ექსპორტი, მფლობელის შეცვლა, რეგისტრაციიდან მოხსნა), 2017 – 2026 Q3. პოლიციის მონაცემი, როგორც გამოქვეყნდა, დათვლილი GT Analyst-ის ტიპებით.</p>
  <div class="kpis"><div class="glass kpi"><div class="v">${N(P.register)}</div><div class="l">რეესტრში</div><div class="s">${esc(P.src)} ${mk('confirmed')}</div></div><div class="glass kpi"><div class="v">${P.live}</div><div class="l">რეალურად მოძრავი პარკი (შეფასება)</div><div class="s">${mk('proposed')}</div></div>${byYear.length ? `<div class="glass kpi"><div class="v">${N(byYear[byYear.length - 1].v)}</div><div class="l">პირველადი რეგისტრაცია, ${lastY} (${lastQs.join(', ')})</div><div class="s">police.ge ${mk('confirmed')}</div></div>` : ''}<div class="glass kpi"><div class="v">${N(P.rows)}</div><div class="l">სტრიქონი, ${N(P.files)} ფაილი</div></div></div>
  ${fr.length ? `<div class="glass panel"><div class="phd"><h3>ბაზრის რუკა: ტიპი × წელი ${mk('confirmed')}</h3><div class="seg"><button data-vm="fr" class="${params.vm !== 'fleet' ? 'on' : ''}">პირველადი რეგისტრაცია</button><button data-vm="fleet" class="${params.vm === 'fleet' ? 'on' : ''}">აქტიური პარკი</button></div></div><div id="vsheet"></div></div>` : ''}
  ${fr.length ? `<div class="grid2"><div class="glass panel"><h3>პირველადი რეგისტრაციები წლების მიხედვით ${mk('confirmed')}</h3>${colChart(byYear.map(b => ({ ...b, hl: String(b.l) === String(lastY) })), { unit: 'ათასი ავტომობილი; ბოლო სვეტი ნაწილობრივი წელია', fmt: v => D1(v / 1000).replace(',0', '') })}<div class="sentence">${lastY} წელი ${lastQs.join(', ')} კვარტლებს მოიცავს. 2025 Q4 გამოთვლილია, რადგან გამომცემელთან დაზიანებულია.</div></div>
  <div class="glass panel"><h3>${lastY}: ტიპების მიხედვით</h3>${bars(byType)}</div>
  ${ty ? `<div class="glass panel"><h3>ტოპ ბრენდები, ${ty}</h3>${bars((top[ty] || []).slice(0, 15).map(b => ({ l: b.brand, v: b.vehicles, gt: gtBrands.test(b.brand), h: TB.has(brandKey(b.brand)) ? '#/brand/' + encodeURIComponent(brandKey(b.brand)) : '' })))}<div class="sentence">მწვანე ზოლი: ბრენდი, რომელსაც GT Group წარმოადგენს. ბმული ბრენდზე: მისი ისტორია სახელმწიფო ტენდერებში.</div></div>` : ''}
  ${fleetT.length ? `<div class="glass panel"><h3>აქტიური პარკი ტიპების მიხედვით, ${esc(fd)}</h3>${bars(fleetT)}</div>` : ''}</div>` : placeholder('პოლიციის შეჯამება', 'ექსპორტში არ არის')}
  <div class="glass panel"><h3>სახელმწიფო და ბაზარი: შეუსაბამობები (${N(xc.length || FACTS.cross.total)}) ${mk('proposed')}</h3>${xc.length ? bars(groupSum(xc, x => XK(x.kind))) + `<div class="tablewrap" style="max-height:320px;margin-top:10px"><table class="data"><thead><tr><th>ტიპი</th><th>კვარტალი</th><th>რაოდენობა</th><th>დეტალი</th></tr></thead><tbody>${xc.slice(0, 60).map(x => `<tr><td>${esc(x.type_or_group)}</td><td>${esc(x.quarter)}</td><td class="num">${N(x.size)}</td><td class="dim">${esc(XD(x.detail))}</td></tr>`).join('')}</tbody></table></div>` : ''}<div class="sentence">ძირითადად ნაგავმზიდები და ავტობუსები: მოდელების სიის ხარვეზი.</div></div>
  <div class="tiles">${[['ბრენდის და მოდელის ბარათი', 'ერთი ბარათი თითოზე'], ['რეგიონები', 'რუკა'], ['მოძრაობა', 'რე-ექსპორტი, ექსპორტი, მფლობელის შეცვლა']].map(([t, d]) => `<div class="glass tile soon"><div class="t">${t}</div><div class="d">${d}</div><div style="margin-top:8px">${mk('ph')}</div></div>`).join('')}</div>`;
  const vs = $('#vsheet'); if (!vs) return;
  const open = new Set((params.vo || '').split('|').filter(Boolean));
  const drawV = () => {
    const fleetMode = params.vm === 'fleet';
    const src = fleetMode ? fleet.map(r => ({ type: r.type, y: String(r.picture_date).slice(0, 4), q: r.picture_date, v: r.vehicles || 0 })) : fr.map(r => ({ type: r.type, y: String(r.year), qq: r.quarter, v: r.vehicles || 0 }));
    // fleet: take the last picture of each year
    const lastPic = {}; if (fleetMode) src.forEach(r => { if (!lastPic[r.y] || r.q > lastPic[r.y]) lastPic[r.y] = r.q; });
    const rows = fleetMode ? src.filter(r => r.q === lastPic[r.y]) : src;
    const ys = [...new Set(rows.map(r => r.y))].sort();
    const famOf = t => /dictionary/.test(t) ? 'ND' : String(t).split('-')[0];
    const fams = groupSum(rows.filter(r => r.y === ys[ys.length - 1]), r => famOf(r.type), r => r.v).map(r => r.l);
    const cellRow = (lbl, L, cls, key) => { const vals = ys.map(y => L.filter(r => r.y === y).reduce((s, r) => s + r.v, 0)); const mx = Math.max(1, ...vals); const sq = y => L.filter(r => r.y === y && lastQs.includes(r.qq)).reduce((s, r) => s + r.v, 0); const a = fleetMode ? 0 : sq(ys[ys.length - 2]), b = fleetMode ? 0 : sq(ys[ys.length - 1]);
      return `<tr><td class="rowh ${cls}"${key ? ` data-vf="${esc(key)}"` : ''}>${lbl}</td>${vals.map((v, k) => `<td class="c vc" style="background:rgba(47,224,200,${(0.06 + 0.6 * v / mx).toFixed(2)})" title="${esc(ys[k])}: ${N(v)}">${v ? N(v) : '·'}</td>`).join('')}${fleetMode ? '' : `<td class="gr ${b > a ? 'up' : b < a ? 'down' : ''}" title="${esc(lastQs.join('–'))}: ${N(b)}, წინა წლის იგივე კვარტლები: ${N(a)}">${a ? (b >= a ? '▲ +' : '▼ ') + Math.round((b / a - 1) * 100) + '%' : '—'}</td>`}</tr>`; };
    let tb = '';
    fams.forEach(fm => { const L = rows.filter(r => famOf(r.type) === fm); const isO = open.has(fm); tb += cellRow(`${isO ? '▾' : '▸'} ${fm === 'ND' ? 'ლექსიკონში ჯერ არ არის' : esc(fam(fm + '-') || fm) + ` <span class="dim small">${esc(fm)}</span>`}`, L, '', fm);
      if (isO) [...new Set(L.map(r => r.type))].sort().forEach(ty => { tb += cellRow(esc(tl(ty)), L.filter(r => r.type === ty), 'sub'); }); });
    vs.innerHTML = `<div class="sheetwrap"><table class="sheet vsheet"><thead><tr><th class="rowh">ოჯახი / ტიპი</th>${ys.map(y => `<th>${esc(y)}</th>`).join('')}${fleetMode ? '' : `<th title="იგივე კვარტლები წინა წელთან">ცვლ. ${esc(lastQs[0] || '')}–${esc(lastQs[lastQs.length - 1] || '')}</th>`}</tr></thead><tbody>${tb}</tbody></table></div><div class="sentence">${fleetMode ? 'აქტიური პარკი ყოველი წლის ბოლო სურათით (ბოლო: ' + esc(fd) + ').' : 'პირველადი რეგისტრაციები; ' + esc(lastY) + ' მხოლოდ ' + esc(lastQs.join(', ')) + '. ცვლილება ადარებს იგივე კვარტლებს წინა წელს.'} ოჯახზე დაჭერით გაიხსნება ტიპები. ფერი: რაც ღია, მით მეტი ამ სტრიქონში.</div>`;
    vs.querySelectorAll('[data-vf]').forEach(td => td.onclick = () => { const k = td.dataset.vf; open.has(k) ? open.delete(k) : open.add(k); params.vo = [...open].join('|'); setParams('/vehicles', params); drawV(); });
  };
  document.querySelectorAll('[data-vm]').forEach(b => b.onclick = () => { params.vm = b.dataset.vm === 'fleet' ? 'fleet' : ''; setParams('/vehicles', params); document.querySelectorAll('[data-vm]').forEach(x => x.classList.toggle('on', x === b)); drawV(); });
  drawV();
};

/* ---------- Companies ---------- */
PAGES.companies = (parts, params = {}) => {
  const f = { ...params };
  V().innerHTML = crumbs(['მთავარი', '#/'], ['კომპანიები და კონკურენცია']) + `<h1 class="pg">კომპანიები და კონკურენცია</h1><p class="lead">ყველა მონაწილე, გამარჯვებული და შემსყიდველი ერთ გვერდზე. ბიბლიოთეკაში ${N(FACTS.library.companies)} კომპანიაა (${N(FACTS.library.multi)} რამდენიმე წერილობით).</p>
  <div class="glass panel"><div class="phd"><h3>ვინ იგებს</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><select id="bdy" aria-label="წელი"><option value="">ყველა წელი</option>${D.years.map(y => `<option${y === f.y ? ' selected' : ''}>${esc(y)}</option>`).join('')}</select><select id="bdc" aria-label="კატეგორია"><option value="">ყველა კატეგორია</option>${D.cats.map(c => `<option${c === f.c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div></div><div id="bdout"></div></div>
  ${sampleNote()}
  <div style="display:flex;gap:10px;margin:10px 0;flex-wrap:wrap"><input id="cs" placeholder="კომპანიის ძიება (სახელი ან კოდი)" value="${esc(f.s || '')}" style="flex:1;min-width:240px"><a class="btn" href="#/h2h">პირისპირ შედარება</a><a class="btn" href="#/buyers">შემსყიდველები</a></div><div id="cl"></div>
  <div class="tiles">${[['მომწოდებლების რუკა', 'რომელი კომპანია რომელ ბრენდს ყიდის'], ['კონკურენციის მიმოხილვა', 'ყოველკვირეული გვერდი თითო მეტოქეზე']].map(([t, d]) => `<div class="glass tile soon"><div class="t">${t}</div><div class="d">${d}</div><div style="margin-top:8px">${mk('ph')}</div></div>`).join('')}</div>`;
  const draw = () => {
    const s = (f.s || '').toLowerCase(); const L = D.C.filter(c => !s || (c.name + ' ' + c.code).toLowerCase().includes(s)).slice(0, 200);
    $('#cl').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr><th>კომპანია</th><th>კოდი</th><th>მონაწილეობა</th><th>მოგება</th><th>მოგებული თანხა</th><th>დისკვ.</th><th>კატეგორიები</th></tr></thead><tbody>${L.map(c => `<tr><td><a href="#/company/${encodeURIComponent(c.key)}">${esc(c.name)}</a></td><td class="dim">${esc(c.code)}</td><td class="num">${N(c.bids)}</td><td class="num">${N(c.wins)}</td><td class="num">${M(c.money)}</td><td class="num">${N(c.dq)}</td><td class="dim">${[...c.cats].slice(0, 3).map(esc).join(', ')}</td></tr>`).join('')}</tbody></table></div>`;
  };
  const drawB = () => { const R = D.T.filter(t => (!f.y || t.year === f.y) && (!f.c || t.cat === f.c)); const B = board(R).filter(r => r.wins).slice(0, 10); const tot = R.reduce((s, t) => s + (t.con || 0), 0);
    $('#bdout').innerHTML = `<div class="tablewrap"><table class="data"><thead><tr><th>კომპანია ან ჯგუფი</th><th>მოგება / მონაწილეობა</th><th>მოგების წილი</th><th>ხელშეკრულებების თანხა</th><th>წილი თანხაში</th></tr></thead><tbody>${B.map(r => `<tr class="${r.gt ? 'gtrow' : ''}"><td><a href="#/company/${encodeURIComponent(D.cBy.has('grp:' + r.l) ? 'grp:' + r.l : ((D.C.find(x => x.name === r.l) || {}).key || r.l))}">${r.gt ? '<b>' + esc(r.l) + '</b>' : esc(r.l)}</a></td><td class="num">${N(r.wins)} / ${N(r.bids)}</td><td class="num">${pct(r.wins, r.bids)}</td><td class="num">${M(r.money)}</td><td class="num">${pct(r.money, tot)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty-state">გამარჯვებული არ არის</td></tr>'}</tbody></table></div><div class="sentence">${N(R.length)} ტენდერი, ხელშეკრულებები ${M(tot)}. GT და თეგეტა ჯგუფებად ითვლება (ექსპორტის ჯგუფის ველით), დანარჩენი კომპანიებად. მოგება ითვლის გამარჯვებულ შეთავაზებებს, მათ შორის ჯერ ხელმოუწერელს.</div>`; };
  $('#bdy').onchange = e => { f.y = e.target.value; setParams('/companies', f); drawB(); }; $('#bdc').onchange = e => { f.c = e.target.value; setParams('/companies', f); drawB(); }; drawB();
  let tmo; $('#cs').oninput = e => { clearTimeout(tmo); tmo = setTimeout(() => { f.s = e.target.value; setParams('/companies', f); draw(); }, 200); }; draw();
};
PAGES.company = parts => {
  const c = D.cBy.get(parts[1]) || D.C.find(x => x.name === parts[1]);
  if (!c) { V().innerHTML = crumbs(['კომპანიები', '#/companies']) + `<div class="glass panel empty-state">კომპანია ვერ მოიძებნა.</div>`; return; }
  const ts = [...c.tenders].map(n => D.byNo.get(n)).filter(Boolean).sort((a, b) => String(b.ann).localeCompare(a.ann));
  const rivals = groupSum(ts.flatMap(t => (D.offBy.get(t.no) || []).filter(o => o.company !== c.name && !(c.isGroup && D.grpOf(o.code) === c.name))), o => entityOf(o.company, o.code)).filter(r => r.l !== c.name).slice(0, 8);
  const isW = t => c.wonT ? c.wonT.has(t.no) : ((c.code && t.winner_code === c.code) || t.winner === c.name);
  const byYear = D.years.map(y => ({ l: y, v: ts.filter(t => t.year === y && isW(t)).reduce((s, t) => s + (t.con || 0), 0) }));
  V().innerHTML = crumbs(['კომპანიები', '#/companies'], [c.name]) + `<h1 class="pg">${esc(c.name)}</h1><div class="muted">${c.isGroup ? `ჯგუფი: ${c.members.map(x => `<a href="#/company/${encodeURIComponent(x.key)}">${esc(x.name)}</a>`).join(', ')} (ექსპორტის ჯგუფის ველი)` : 'კოდი ' + esc(c.code || '—') + (c.group ? ` · <a href="#/company/${encodeURIComponent('grp:' + c.group)}">${esc(c.group)}</a>` : '')}</div>${sampleNote()}${c.code === '200119923' ? `<div class="banner real">ეს გვერდი მხოლოდ ამ იურიდიულ პირს აჩვენებს. GT ჯგუფის ყველა კომპანია ერთად: მოიგო ${N(D.T.filter(t => t.gt_won).length)}, მონაწილეობდა ${N(D.T.filter(t => t.gt_bid).length)} (მთავარი გვერდის რიცხვები).</div>` : ''}
  <div class="kpis"><div class="glass kpi"><div class="v">${N(c.bids)}</div><div class="l">მონაწილეობა</div></div><div class="glass kpi"><div class="v">${N(c.wins)}</div><div class="l">მოგება</div></div><div class="glass kpi"><div class="v">${pct(c.wins, c.bids || c.wins)}</div><div class="l">მოგების წილი</div><div class="s">${N(c.wins)} / ${N(c.bids || c.wins)}</div></div><div class="glass kpi"><div class="v">${M(c.money)}</div><div class="l">მოგებული თანხა</div></div><div class="glass kpi"><div class="v">${N(c.dq)}</div><div class="l">დისკვალიფიკაცია</div></div></div>
  <div class="grid2"><div class="glass panel"><h3>მოგებული თანხა წლების მიხედვით</h3>${colChart(byYear, { money: true })}</div><div class="glass panel"><h3>ჩვეული მეტოქეები</h3>${bars(rivals.map(r => ({ ...r, h: '#/company/' + encodeURIComponent((D.C.find(x => x.name === r.l) || {}).key || r.l) })))}</div>
  <div class="glass panel"><h3>ბრენდები, რომლებიც შესთავაზა</h3>${(() => { const bs = groupSum(D.O.filter(o => o.brand && (c.isGroup ? D.grpOf(o.code) === c.name : (o.code || o.company) && (o.code === c.code || o.company === c.name))), o => brandKey(o.brand)).slice(0, 12); return bs.length ? bars(bs.map(b => ({ ...b, x: 'შეთავ.', h: '#/brand/' + encodeURIComponent(b.l) }))) : '<div class="dim">—</div>'; })()}</div><div class="glass panel"><h3>ჯგუფი, ფინანსები, სიახლეები</h3>${placeholder('ჯგუფის ხე, Reportal-ის ანგარიშები, სიახლეები', 'სრული პროფილი ჯერ მხოლოდ GT-სა და თეგეტაზეა (Detective); მფლობელების სახელები საიტზე არ ჩანს, მხოლოდ კომპანიები')}</div></div>
  <div class="glass panel"><div class="phd"><h3>ტენდერები (${N(ts.length)})</h3>${c.isGroup ? '' : `<a class="more" href="${link('/tenders/library', { sup: c.code || c.name })}">ბიბლიოთეკაში →</a>`}</div>${ts.slice(0, 25).map(t => trow(t, `<span class="tn">${esc(t.no)}</span>`, `${t.buyer} · ${t.ann || ''}`, isW(t) ? '<span class="pill gt">მოიგო</span>' : '<span class="pill">მონაწ.</span>')).join('')}${ts.length > 25 ? `<div class="dim small" style="margin-top:8px">ნაჩვენებია 25 / ${N(ts.length)}. სრული სია ბიბლიოთეკაშია.</div>` : ''}</div>`;
};
PAGES.buyers = (parts, params = {}) => {
  const f = { ...params }; const yr = new Date().getFullYear(); const today = new Date().toISOString().slice(0, 10);
  const res = new Map(); D.plans.filter(r => /research/.test(r.kind || '') && +r.year === yr && r.buyer).forEach(r => { const k = bnorm(r.buyer); res.set(k, (res.get(k) || 0) + (r.count || 1)); });
  const m = new Map(); D.T.forEach(t => { if (!t.buyer) return; const r = m.get(t.buyer) || { b: t.buyer, n: 0, money: 0, gtb: 0, gtw: 0, gtm: 0, open: 0, last: '' }; r.n++; r.money += t.con || 0; if (t.gt_bid) r.gtb++; if (t.gt_won) { r.gtw++; r.gtm += t.con || 0; } if (t.dl && t.dl >= today) r.open++; if (String(t.ann) > r.last) r.last = String(t.ann); m.set(t.buyer, r); });
  const L0 = [...m.values()].map(r => ({ ...r, res: res.get(bnorm(r.b)) || 0 }));
  const SORTS = { money: 'ხელშეკრულებების თანხით', n: 'ტენდერების რაოდენობით', res: `ბაზრის კვლევით ${yr}`, gap: 'სადაც GT ნაკლებად მონაწილეობს' };
  V().innerHTML = crumbs(['კომპანიები', '#/companies'], ['შემსყიდველები']) + `<h1 class="pg">შემსყიდველები</h1><p class="lead">${N(L0.length)} შემსყიდველი ორშაბათის არეალში: რამდენს ყიდულობენ, როგორ გამოდის GT და ვინ ამზადებს ახალ შესყიდვას (ბაზრის კვლევა ${yr}).</p>
  <div class="glass filters"><div class="fgrid"><label>ძიება<input id="bq2" value="${esc(f.s || '')}" placeholder="შემსყიდველის სახელი"></label><label>დალაგება<select id="bs2">${Object.entries(SORTS).map(([k, l]) => `<option value="${k}"${(f.sort || 'money') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div></div><div id="blst"></div>`;
  const draw = () => { const q = (f.s || '').toLowerCase(); const sk = f.sort || 'money';
    const L = L0.filter(r => !q || r.b.toLowerCase().includes(q)).sort((a, b) => sk === 'gap' ? (b.money * (1 - b.gtb / b.n)) - (a.money * (1 - a.gtb / a.n)) : (b[sk] - a[sk]) || (b.money - a.money));
    $('#blst').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr><th>შემსყიდველი</th><th>ტენდერი</th><th>ხელშეკრულებები</th><th>GT მოიგო / მონაწ.</th><th>GT წილი თანხაში</th><th>ღია ახლა</th><th>კვლევა ${yr}</th></tr></thead><tbody>${L.slice(0, 150).map(r => `<tr><td><a href="#/buyer/${encodeURIComponent(r.b)}">${esc(r.b)}</a><div class="dim small">ბოლო ტენდერი ${esc(r.last)}</div></td><td class="num">${N(r.n)}</td><td class="num">${M(r.money)}</td><td class="num">${N(r.gtw)} / ${N(r.gtb)}</td><td class="num">${r.money ? pct(r.gtm, r.money) : '—'}</td><td class="num">${r.open ? `<b>${N(r.open)}</b>` : ''}</td><td class="num">${r.res ? `<span class="pill">${N(r.res)}</span>` : ''}</td></tr>`).join('')}</tbody></table></div><div class="sentence">„სადაც GT ნაკლებად მონაწილეობს“ ალაგებს თანხით, რომელიც GT-ის შეთავაზების გარეშე ტენდერებზე მოდის. ნაჩვენებია პირველი 150.</div>`; };
  let tmo; $('#bq2').oninput = e => { clearTimeout(tmo); tmo = setTimeout(() => { f.s = e.target.value; setParams('/buyers', f); draw(); }, 200); };
  $('#bs2').onchange = e => { f.sort = e.target.value; setParams('/buyers', f); draw(); }; draw();
};
PAGES.buyer = parts => {
  const b = parts[1]; const ts = D.T.filter(t => t.buyer === b).sort((x, y) => String(y.ann).localeCompare(x.ann));
  if (!ts.length) { V().innerHTML = crumbs(['კომპანიები', '#/companies']) + `<div class="glass panel empty-state">შემსყიდველი ვერ მოიძებნა.</div>`; return; }
  const nos = new Set(ts.map(t => t.no)); const offs = D.O.filter(o => nos.has(o.no));
  const con = ts.reduce((s, t) => s + (t.con || 0), 0), est = ts.reduce((s, t) => s + (t.est || 0), 0);
  const winners = groupSum(ts.filter(t => t.winner), t => t.winner, t => t.con || 0).slice(0, 8);
  const gtb = ts.filter(t => t.gt_bid).length, gtw = ts.filter(t => t.gt_won).length;
  V().innerHTML = crumbs(['კომპანიები', '#/companies'], ['შემსყიდველები', '#/buyers'], [b]) + `<h1 class="pg">${esc(b)}</h1><p class="lead">შემსყიდველის პროფილი: რას ყიდულობს, ვინ უწევს მომარაგებას და როგორ გამოდის GT.</p>
  <div class="kpis"><div class="glass kpi"><div class="v">${N(ts.length)}</div><div class="l">ტენდერი</div><div class="s">სავარაუდო ღირებულება ${M(est)}</div></div><div class="glass kpi"><div class="v">${con ? M(con) : "ჯერ არ არის"}</div><div class="l">ხელშეკრულებები</div></div><div class="glass kpi accent"><div class="v">${N(gtw)} / ${N(gtb)}</div><div class="l">GT-მ მოიგო / მონაწილეობდა</div></div><div class="glass kpi"><div class="v">${(ts.filter(t => t.bidders).reduce((s, t) => s + t.bidders, 0) / Math.max(1, ts.filter(t => t.bidders).length)).toFixed(1).replace('.', ',')}</div><div class="l">საშუალოდ მონაწილე</div></div></div>
  <div class="grid2"><div class="glass panel"><h3>რას ყიდულობს</h3>${bars(groupSum(ts, t => t.cat).map(r => ({ ...r, h: link('/tenders/library', { cat: r.l, buyer: b }) })))}</div>
  <div class="glass panel"><h3>${winners.length ? 'ჩვეული გამარჯვებულები (თანხით)' : 'ვინ სთავაზობს'}</h3>${winners.length ? bars(winners.map(r => ({ ...r, gt: isGTn(r.l) })), { money: true }) : (offs.length ? bars(groupSum(offs, o => o.company).slice(0, 8).map(r => ({ ...r, x: 'შეთავ.', gt: isGTn(r.l) }))) + '<div class="sentence">ამ შემსყიდველის ტენდერებში გამარჯვებული ჯერ არ არის ჩაწერილი, ამიტომ ნაჩვენებია მონაწილეები.</div>' : '<div class="dim">შეთავაზებები ჯერ არ არის წაკითხული</div>')}</div>
  <div class="glass panel"><h3>სტატუსები</h3>${bars(groupSum(ts, t => t.status || '—'))}</div>
  <div class="glass panel"><div class="phd"><h3>ბოლო ტენდერები</h3><a class="more" href="${link('/tenders/library', { buyer: b })}">ყველა →</a></div>${ts.slice(0, 8).map(t => trow(t, `<span class="tn">${esc(t.no)}</span>`, `${t.ann || ''} · ${t.status || ''}`, M(t.con || t.est))).join('')}</div></div>${(() => { const R = D.plans.filter(r => /research/.test(r.kind || '') && r.buyer && bnorm(r.buyer) === bnorm(b)); return R.length ? `<div class="glass panel"><h3>ბაზრის კვლევები (${N(R.reduce((s, r) => s + (r.count || 1), 0))})</h3>${bars(groupSum(R, r => `${r.year} · ${CPV_KA[r.category] || r.category}`, r => r.count || 1))}<div class="sentence">ბაზრის კვლევა ხშირად ტენდერს რამდენიმე კვირით ადრე უსწრებს.</div></div>` : ''; })()}${placeholder('მომავალი წლის გეგმა და ბიუჯეტის ნაშთი', 'გეგმები ჯერ ველებად არ არის წაკითხული')}`;
};

PAGES.h2h = (parts, params = {}) => {
  const picked = (params.c || '').split('|').filter(Boolean).slice(0, 5);
  const opts = [...(D.GRPS || []), ...D.C.slice().sort((a, b) => b.bids - a.bids).slice(0, 300)];
  V().innerHTML = crumbs(['კომპანიები', '#/companies'], ['პირისპირ შედარება']) + `<h1 class="pg">პირისპირ შედარება</h1><p class="lead">აირჩიეთ 5-მდე კომპანია.</p>${sampleNote()}
  <div class="glass filters">${[0, 1, 2, 3, 4].map(i => `<select data-i="${i}" aria-label="კომპანია ${i + 1}"><option value="">—</option>${opts.map(c => `<option value="${esc(c.key)}"${picked[i] === c.key ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>`).join('')}</div><div id="hh"></div>`;
  document.querySelectorAll('[data-i]').forEach(s => s.onchange = () => { const v = [...document.querySelectorAll('[data-i]')].map(x => x.value).filter(Boolean); setParams('/h2h', { c: v.join('|') }); PAGES.h2h({}, { c: v.join('|') }); });
  const cs = picked.map(k => D.cBy.get(k)).filter(Boolean); if (cs.length < 2) { $('#hh').innerHTML = '<div class="glass panel empty-state">აირჩიეთ მინიმუმ ორი კომპანია.</div>'; return; }
  const met = D.T.filter(t => cs.filter(c => c.tenders.has(t.no)).length >= 2);
  $('#hh').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr><th></th>${cs.map(c => `<th>${esc(c.name)}</th>`).join('')}</tr></thead><tbody>${[['მონაწილეობა', c => N(c.bids)], ['მოგება', c => N(c.wins)], ['მოგების წილი', c => pct(c.wins, c.bids || c.wins)], ['მოგებული თანხა', c => M(c.money)], ['დისკვალიფიკაცია', c => N(c.dq)], ['ერთად შეხვედრისას მოიგო', c => N(met.filter(t => c.wonT && c.wonT.has(t.no)).length)]].map(([l, fn]) => `<tr><td>${l}</td>${cs.map(c => `<td class="num">${fn(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="glass panel"><h3>ტენდერები, სადაც შეხვდნენ (${N(met.length)})</h3>${met.slice(0, 25).map(t => { const w = cs.find(c => c.wonT && c.wonT.has(t.no)); return trow(t, `<span class="tn">${esc(t.no)}</span>`, `${t.ann || ''} · მოიგო ${t.winner || '—'}`, w ? `<span class="pill ${isGTn(w.name) ? 'gt' : ''}">${esc(w.name)}</span>` : '<span class="pill">სხვამ / ჯერ არა</span>'); }).join('')}</div>`;
};

/* ---------- Imports ---------- */
const HS_KA = {"2710": "ნავთობი და ნავთობპროდუქტები", "3102": "აზოტოვანი სასუქები", "3403": "საპოხი საშუალებები", "3819": "სამუხრუჭე სითხეები", "3820": "ანტიფრიზი და ყინულსაწინააღმდეგო სითხეები", "3923": "პლასტმასის შესაფუთი ნაწარმი და სახურავები", "3924": "პლასტმასის საყოფაცხოვრებო ნაწარმი", "3925": "პლასტმასის სამშენებლო ნაწარმი", "3926": "სხვა პლასტმასის ნაწარმი", "4011": "ახალი რეზინის საბურავები", "4012": "აღდგენილი ან ნახმარი საბურავები", "7308": "ფოლადის კონსტრუქციები და მათი ნაწილები", "7309": "ფოლადის რეზერვუარები და ავზები (300 ლ+)", "7310": "ფოლადის ავზები და კონტეინერები (300 ლ-მდე)", "7326": "სხვა ფოლადის ნაწარმი", "8407": "ბენზინის ძრავები", "8408": "დიზელის ძრავები", "8409": "ძრავის ნაწილები", "8421": "ცენტრიფუგები და ფილტრები", "8422": "ჭურჭლის სარეცხი და შესაფუთი მანქანები", "8424": "შესხურების და გამფრქვევი მოწყობილობები", "8426": "ამწეები და ამწიანი მანქანები", "8427": "ჩანგლიანი დამტვირთველები", "8428": "ასაწევი და დამტვირთავი მოწყობილობები", "8429": "ბულდოზერები, გრეიდერები, ექსკავატორები", "8430": "სხვა მიწის სამუშაო და საბურღი ტექნიკა", "8431": "ამწე და მიწის ტექნიკის ნაწილები", "8432": "ნიადაგის დასამუშავებელი ტექნიკა", "8433": "სამკალი და სალეწი ტექნიკა", "8435": "ღვინის წნეხები", "8436": "სხვა სასოფლო-სამეურნეო ტექნიკა", "8479": "სპეციალური მანქანები და მოწყობილობები", "8507": "აკუმულატორები", "8537": "ელექტრო ფარები და პანელები", "8539": "ნათურები", "8541": "დიოდები, LED და მზის ელემენტები", "8609": "სატრანსპორტო კონტეინერები", "8701": "ტრაქტორები და საწევრები", "8704": "სატვირთო ავტომობილები", "8705": "სპეციალური დანიშნულების ავტომობილები", "8708": "ავტომობილის ნაწილები", "8716": "მისაბმელები", "8903": "იახტები და ნავები", "8906": "სხვა გემები", "8907": "ტივები და ცურვის სხვა საშუალებები", "9032": "ავტომატური რეგულატორები", "9405": "სანათები", "9506": "სპორტული ინვენტარი"};
const hsName = r => { const h = String(pick(r, 'hs', 'hs_heading') || ''); return HS_KA[h] ? `${h} ${HS_KA[h]}` : (pick(r, 'name', 'label') || h); };
PAGES.imports = (parts, params = {}) => {
  const G = FACTS.geo; const g = D.geoA;
  const years = [...new Set(g.map(r => +pick(r, 'year')).filter(Boolean))].sort();
  const ly = years[years.length - 1], py = years[years.length - 2], ppy = years[years.length - 3];
  const by = new Map(); g.forEach(r => { const k = String(pick(r, 'hs', 'hs_heading')); const o = by.get(k) || { k, name: hsName(r), y: {} }; const y = +pick(r, 'year'); o.y[y] = (o.y[y] || 0) + (num(pick(r, 'value_usd')) || 0); by.set(k, o); });
  const L = [...by.values()].sort((a, b) => (b.y[py] || 0) - (a.y[py] || 0));
  const U = v => v ? (v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + ' მლნ $' : N(Math.round(v / 1e3)) + ' ათ. $') : '—';
  const ch = (a, b) => (a && b) ? Math.round((a / b - 1) * 100) : null;
  const sel = params.hs && by.get(params.hs) ? by.get(params.hs) : L[0];
  V().innerHTML = crumbs(['მთავარი', '#/'], ['იმპორტი და ვაჭრობა']) + `<h1 class="pg">იმპორტი და ვაჭრობა</h1><p class="lead">საქსტატის ვაჭრობის მონაცემები: ${N(G.rows)} სტრიქონი, ${G.headings} სასაქონლო პოზიცია, 2017 – ოქტ. 2026, HS 4 და 6 ნიშნა, თვე და ქვეყანა, USD, კგ და ცალი. ერთადერთი წყარო ნომრის გარეშე ტექნიკისთვის.</p>
  ${g.length ? `<div class="grid2"><div class="glass panel"><h3>იმპორტი წლების მიხედვით ${mk('confirmed')}</h3><label class="dim small">პოზიცია <select id="hsSel" style="width:100%;margin:4px 0 10px">${L.map(o => `<option value="${esc(o.k)}"${o === sel ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>${colChart(years.map(y => ({ l: String(y), v: sel.y[y] || 0, hl: y === ly })), { fmt: U, unit: 'USD; ბოლო სვეტი ოქტომბრამდე' })}<div class="sentence">${esc(sel.name)}: ${py} წელს ${U(sel.y[py])}${ch(sel.y[py], sel.y[ppy]) != null ? `, ${ch(sel.y[py], sel.y[ppy]) > 0 ? '+' : ''}${ch(sel.y[py], sel.y[ppy])}% ${ppy}-თან შედარებით` : ''}. ${ly} მოიცავს ოქტომბრამდე.</div></div>
  <div class="glass panel"><h3>ყველაზე სწრაფად მზარდი (${py} / ${ppy})</h3>${bars(L.filter(o => (o.y[ppy] || 0) > 1e6).map(o => ({ l: o.name, v: ch(o.y[py], o.y[ppy]) || 0, h: link('/imports', { hs: o.k }) })).sort((a, b) => b.v - a.v).slice(0, 10).map(r => ({ ...r, x: '%' })))}<div class="sentence">პოზიციები, რომელთა იმპორტი ${ppy}-ში 1 მლნ $-ზე მეტი იყო.</div></div></div>
  <div class="glass tablewrap"><table class="data"><thead><tr><th>პოზიცია</th><th>${ppy}</th><th>${py}</th><th>ცვლილება</th><th>${ly} (ოქტ.-მდე)</th></tr></thead><tbody>${L.map(o => { const c = ch(o.y[py], o.y[ppy]); return `<tr><td><a href="${link('/imports', { hs: o.k })}">${esc(o.name)}</a></td><td class="num">${U(o.y[ppy])}</td><td class="num">${U(o.y[py])}</td><td class="num ${c > 0 ? 'up' : c < 0 ? 'down' : ''}">${c == null ? '—' : (c > 0 ? '+' : '') + c + '%'}</td><td class="num">${U(o.y[ly])}</td></tr>`; }).join('')}</tbody></table></div>` : placeholder('იმპორტის ცხრილი', 'საქსტატის შეჯამება ექსპორტით შემოვა')}
  <div class="tiles">${[['ტექნიკა ნომრის გარეშე', 'დამტვირთველები, ექსკავატორები (8429), ამწეები (8426), ჩანგლიანი (8427), 870590'], ['ზედა ზღვარი', 'განათება, კონტეინერები, ზეთები: „ზღვარი, არა ბაზრის ზომა“'], ['ქვეყნები და ფასი', 'ქვეყნის და ერთეულის ფასის ჭრილი შემდეგ ვერსიაში'], ['იმპორტიორები', 'ვინ შემოიტანა: საქსტატი კომპანიებს არ აქვეყნებს']].map(([t, d]) => `<div class="glass tile"><div class="t">${t}</div><div class="d">${d}</div></div>`).join('')}</div>
  <div class="banner ph">ეროვნული ბანკის კურსი (${N(FACTS.nbg.days)} დღე) ყველა თანხის უკან დგას: GEL / USD / EUR გადამრთველი შემდეგ ვერსიაში.</div>`;
  const hs = $('#hsSel'); if (hs) hs.onchange = () => { location.hash = link('/imports', { hs: hs.value }); };
};

/* ---------- News ---------- */
PAGES.news = (parts, params = {}) => {
  const n = D.newsA; const NF = FACTS.news;
  const srcs = [...new Set(n.map(x => pick(x, 'source')).filter(Boolean))].sort();
  V().innerHTML = crumbs(['მთავარი', '#/'], ['სიახლეები']) + `<h1 class="pg">სიახლეები</h1><p class="lead">Reporter-ის საათობრივი სათაურები (10 წყარო), სიახლეების ბიბლიოთეკა და ${N(NF.archive)} ძველი სათაურის არქივი, საიდანაც ${N(NF.matched)} დაკავშირებულია ჩვენს სახელებსა და სიტყვებთან.</p>
  <div class="kpis"><div class="glass kpi"><div class="v">${N(n.length)}</div><div class="l">ბოლო სათაური საიტზე</div></div><div class="glass kpi"><div class="v">${N(NF.read)}</div><div class="l">წაკითხული ამბავი (პილოტი)</div></div><div class="glass kpi"><div class="v">${N(NF.matched)}</div><div class="l">დაკავშირებული სათაური</div></div><div class="glass kpi"><div class="v">${N(NF.archive)}</div><div class="l">არქივში</div></div></div>
  ${n.length ? `<div class="glass filters"><div class="fgrid"><label>ძიება<input id="nq" placeholder="სიტყვა, ბრენდი, კომპანია…" value="${esc(params.q || '')}"></label><label>წყარო<select id="ns"><option value="">ყველა</option>${srcs.map(x => `<option ${x === params.src ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label></div></div><div class="glass panel" id="nlist"></div>` : placeholder('სიახლეების სია', 'სიახლეების ფაილი ექსპორტით შემოვა')}`;
  if (!n.length) return;
  let lim = 40;
  const draw = () => {
    const q = $('#nq').value.trim().toLowerCase(), src = $('#ns').value;
    const L = n.filter(x => (!src || pick(x, 'source') === src) && (!q || JSON.stringify(x).toLowerCase().includes(q)));
    $('#nlist').innerHTML = `<div class="phd"><h3>${N(L.length)} სათაური</h3></div>` + L.slice(0, lim).map(x => { const u = pick(x, 'url'); const t = esc(pick(x, 'title', 'headline')); return `<div class="nrow"><span class="date">${esc(String(pick(x, 'date') || '').slice(0, 10))}</span><div><div>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : t}</div><div class="dim small">${esc(pick(x, 'source') || '')} ${[].concat(pick(x, 'tags') || []).map(t => `<span class="pill">${esc(t)}</span>`).join('')}</div></div></div>`; }).join('') + (L.length > lim ? `<button class="btn" id="nmore" style="margin-top:10px">კიდევ ${N(Math.min(40, L.length - lim))}</button>` : '');
    const mb = $('#nmore'); if (mb) mb.onclick = () => { lim += 40; draw(); };
  };
  $('#nq').oninput = () => { lim = 40; draw(); }; $('#ns').onchange = () => { lim = 40; draw(); }; draw();
};

/* ---------- Watchlist ---------- */
PAGES.watch = () => {
  const L = WL.get().map(n => D.byNo.get(n)).filter(Boolean);
  const today = new Date().toISOString().slice(0, 10);
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ჩემი სია']) + `<h1 class="pg">ჩემი სია</h1><p class="lead">ტენდერები, რომლებსაც ★ დაუსვით. სია ინახება ამ ბრაუზერში.</p>
  ${L.length ? `<div class="glass panel">${L.map(t => { const d = t.dl && t.dl >= today ? Math.round((new Date(t.dl) - new Date(today)) / 864e5) : null; return `<div class="wrow">${starBtn(t.no)}${trow(t, `<span class="tn">${esc(t.no)}</span>`, `${t.buyer} · ${t.status || ''}${d != null ? ` · ${d === 0 ? 'ვადა დღეს' : d + ' დღე დარჩა'}` : ''}`, M(t.con || t.est))}</div>`; }).join('')}</div><button class="btn small" id="wlx">სია Excel-ში (CSV)</button>` : `<div class="glass panel empty-state">სია ცარიელია. ტენდერის ნომერთან ★ დააჭირეთ, რომ აქ გამოჩნდეს.</div>`}`;
  const x = $('#wlx'); if (x) x.onclick = () => download('gt-analyst-my-list.csv', toCSV(L, TCOLS));
};

/* ---------- Brand page ---------- */
const brandLink = b => { const k = brandKey(b); return k ? `<a href="#/brand/${encodeURIComponent(k)}">${esc(b)}</a>` : esc(b || '—'); };
PAGES.brands = () => {
  const m = new Map(); D.O.forEach(o => { const k = brandKey(o.brand); if (!k) return; const t = D.byNo.get(o.no); const r = m.get(k) || { k, n: 0, w: 0, money: 0, gt: 0, cats: new Set() }; r.n++; if (o.won) { r.w++; r.money += (t && t.con) || 0; } if (isGTo(o)) r.gt++; if (t) r.cats.add(t.cat); m.set(k, r); });
  const L = [...m.values()].sort((a, b) => b.n - a.n);
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ბრენდები']) + `<h1 class="pg">ბრენდები</h1><p class="lead">რომელი ბრენდი შესთავაზეს სახელმწიფო ტენდერებზე, რამდენჯერ მოიგო და ვინ სთავაზობს. ${N(L.length)} ბრენდი ${N(D.O.length)} შეთავაზებიდან.</p>
  <div class="glass filters"><div class="fgrid"><label>ძიება<input id="bq" placeholder="მაგ. IVECO, FORD, JCB"></label><label>მხოლოდ<select id="bgt"><option value="">ყველა ბრენდი</option><option value="gt">GT-ის შეთავაზებული</option><option value="nogt">GT-ს არ შეუთავაზებია</option></select></label></div></div><div id="blist"></div>`;
  const draw = () => { const q = $('#bq').value.trim().toUpperCase(), g = $('#bgt').value; const R = L.filter(r => (!q || r.k.includes(q)) && (!g || (g === 'gt' ? r.gt : !r.gt)));
    $('#blist').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr><th>ბრენდი</th><th>შეთავაზება</th><th>მოგება</th><th>მოგების წილი</th><th>მოგებული თანხა</th><th>GT-ით</th><th>კატეგორიები</th></tr></thead><tbody>${R.slice(0, 150).map(r => `<tr><td><a href="#/brand/${encodeURIComponent(r.k)}"><b>${esc(r.k)}</b></a></td><td class="num">${N(r.n)}</td><td class="num">${N(r.w)}</td><td class="num">${pct(r.w, r.n)}</td><td class="num">${M(r.money)}</td><td class="num">${r.gt ? N(r.gt) : ''}</td><td class="dim small">${esc([...r.cats].slice(0, 3).join(', '))}</td></tr>`).join('') || '<tr><td colspan="7" class="empty-state">ვერ მოიძებნა</td></tr>'}</tbody></table></div>`; };
  $('#bq').oninput = draw; $('#bgt').onchange = draw; draw();
};
PAGES.brand = parts => {
  const k = parts[1]; const offs = D.O.filter(o => brandKey(o.brand) === k);
  if (!offs.length) { V().innerHTML = crumbs(['ბრენდები', '#/brands'], [k]) + `<div class="glass panel empty-state">ბრენდი ${esc(k)} შეთავაზებებში ვერ მოიძებნა.</div>`; return; }
  const ts = [...new Set(offs.map(o => o.no))].map(n => D.byNo.get(n)).filter(Boolean).sort((a, b) => String(b.ann).localeCompare(a.ann));
  const wins = offs.filter(o => o.won);
  const money = wins.reduce((s, o) => s + (D.byNo.get(o.no).con || 0), 0);
  const prices = offs.map(o => o.price).filter(Boolean).sort((a, b) => a - b);
  const gtOffs = offs.filter(o => isGTo(o));
  const byYear = D.years.map(y => { const L = offs.filter(o => (D.byNo.get(o.no) || {}).year === y); return { l: y, v: L.length, part: L.filter(o => o.won).length }; });
  const famM = m => { const w = modelKey(m.model, m.brand).split(' ').filter(Boolean); if (!w.length) return ''; return (w[0].length <= 2 || /^\d/.test(w[0])) && w[1] ? w[0] + ' ' + w[1] : w[0]; };
  const models = groupSum(offs.filter(o => famM(o)), o => famM(o)).slice(0, 10);
  const ps = D.police_summary && D.police_summary.top30_brands_by_year || {}; const reg = Object.keys(ps).sort().map(y => ({ l: y, v: ((ps[y] || []).find(b => brandKey(b.brand) === k) || {}).vehicles || 0 })).filter(r => r.v);
  V().innerHTML = crumbs(['ბრენდები', '#/brands'], [k]) + `<h1 class="pg">${esc(k)}</h1><p class="lead">ბრენდის ისტორია სახელმწიფო ტენდერებში: ვინ სთავაზობს, რა მოდელებს, რა ფასით და რამდენად იგებს.</p>
  <div class="kpis"><div class="glass kpi"><div class="v">${N(offs.length)}</div><div class="l">შეთავაზება</div><div class="s">${N(ts.length)} ტენდერში</div></div><div class="glass kpi"><div class="v">${N(wins.length)}</div><div class="l">მოგება</div><div class="s">${pct(wins.length, offs.length)} შეთავაზებებიდან</div></div><div class="glass kpi"><div class="v">${M(money)}</div><div class="l">მოგებული ხელშეკრულებები</div></div><div class="glass kpi ${gtOffs.length ? 'accent' : ''}"><div class="v">${N(gtOffs.length)}</div><div class="l">GT-ის შეთავაზება ამ ბრენდით</div><div class="s">${prices.length ? `ფასი ${M(prices[0])} – ${M(prices[prices.length - 1])}` : ''}</div></div></div>
  <div class="grid2"><div class="glass panel"><h3>ვინ სთავაზობს</h3>${bars(groupSum(offs, o => o.company).slice(0, 10).map(r => ({ ...r, x: 'შეთავ.', gt: isGTn(r.l), h: '#/company/' + encodeURIComponent((D.C.find(c => c.name === r.l) || {}).key || r.l) })))}</div>
  <div class="glass panel"><h3>შეთავაზებები წლების მიხედვით</h3>${colChart(byYear, { unit: 'შეთავაზება', partLabel: 'მოგება' })}</div>
  <div class="glass panel"><h3>კატეგორიები</h3>${bars(groupSum(ts, t => t.cat).map(r => ({ ...r, h: link('/tenders/library', { cat: r.l, brand: k }) })))}</div>
  <div class="glass panel"><h3>სად წააგო და ვის</h3>${(() => { const lost = offs.filter(o => !o.won && D.byNo.get(o.no) && D.byNo.get(o.no).winner); if (!lost.length) return '<div class="dim">წაგებული შეთავაზება არ არის, სადაც გამარჯვებული ცნობილია.</div>'; const wb = groupSum(lost, o => { const w = (D.offBy.get(o.no) || []).find(x => x.won); return w && brandKey(w.brand) ? brandKey(w.brand) : 'ბრენდი უცნობია'; }); return `<div class="dim small">${N(lost.length)} წაგებული შეთავაზება · მოგების ბრენდი</div>${bars(wb.slice(0, 6).map(r => ({ ...r, x: 'ჯერ', h: r.l !== 'ბრენდი უცნობია' ? '#/brand/' + encodeURIComponent(r.l) : '' })))}<div class="dim small" style="margin-top:8px">მოგების კომპანია</div>${bars(groupSum(lost, o => entityOf(D.byNo.get(o.no).winner, D.byNo.get(o.no).winner_code)).slice(0, 6).map(r => ({ ...r, x: 'ჯერ', gt: r.l === 'GT ჯგუფი' })))}`; })()}</div>
  ${reg.length ? `<div class="glass panel"><h3>ბაზარი: პირველადი რეგისტრაციები ${mk('confirmed')}</h3>${colChart(reg.map(r => ({ ...r, hl: r.l === '2026' })), { unit: 'ათასი ავტომობილი (police.ge, ტოპ-30 ბრენდებში); 2026 Q1–Q3', fmt: v => D1(v / 1e3).replace(',0', '') })}<div class="sentence">${reg.length > 1 ? `${esc(reg[reg.length - 2].l)}: ${N(reg[reg.length - 2].v)} · ${esc(reg[reg.length - 1].l)}: ${N(reg[reg.length - 1].v)}.` : ''} ტენდერები: ${N(offs.length)} შეთავაზება, ${N(wins.length)} მოგება.</div></div>` : ''}
  <div class="glass panel"><h3>მოდელების ოჯახები</h3>${models.length ? bars(models.map(r => ({ ...r, x: 'შეთავ.' }))) : '<div class="dim">მოდელი არ არის მითითებული</div>'}</div></div>
  <div class="glass panel"><div class="phd"><h3>ტენდერები (${N(ts.length)})</h3><a class="more" href="${link('/tenders/library', { brand: k })}">ბიბლიოთეკაში →</a></div>${ts.slice(0, 20).map(t => { const o = offs.find(x => x.no === t.no); const w = o && o.won; return trow(t, `<span class="tn">${esc(t.no)}</span>`, `${o ? o.company : ''} · ${o && o.price ? M(o.price) : ''} · ${t.ann || ''}`, w ? '<span class="pill gt">მოიგო</span>' : (o && o.ok === false ? '<span class="pill bad">დისკვ.</span>' : '<span class="pill">მონაწ.</span>')); }).join('')}</div>`;
};

/* ---------- Category page ---------- */
PAGES.category = parts => {
  const c = parts[1]; const ts = D.T.filter(t => t.cat === c); const won = ts.filter(t => t.winner);
  if (!ts.length) { V().innerHTML = crumbs(['მთავარი', '#/']) + `<div class="glass panel empty-state">კატეგორია ვერ მოიძებნა.</div>`; return; }
  const tot = won.reduce((s, t) => s + (t.con || 0), 0); const gtm = won.filter(t => t.gt_won).reduce((s, t) => s + (t.con || 0), 0);
  const bid = ts.filter(t => t.gt_bid).length, gw = ts.filter(t => t.gt_won).length;
  const today = new Date().toISOString().slice(0, 10);
  const open = ts.filter(t => t.dl && t.dl >= today).sort((a, b) => a.dl.localeCompare(b.dl));
  const nos = new Set(ts.map(t => t.no)); const offs = D.O.filter(o => nos.has(o.no));
  const yr = D.years.map(y => { const R = won.filter(t => t.year === y); const m = R.reduce((s, t) => s + (t.con || 0), 0); const g = R.filter(t => t.gt_won).reduce((s, t) => s + (t.con || 0), 0); return { l: y, v: m, g }; });
  V().innerHTML = crumbs(['ტენდერები', '#/tenders'], [c]) + `<h1 class="pg">${esc(c)}</h1><p class="lead">კატეგორიის სრული სურათი: ბაზრის ზომა, ვინ იგებს, ვინ ყიდულობს, სად დგას GT და რა მოდის.</p>
  <div class="kpis"><div class="glass kpi"><div class="v">${N(ts.length)}</div><div class="l">ტენდერი, ${esc(D.years[0])}–${esc(D.years[D.years.length - 1])}</div></div><div class="glass kpi"><div class="v">${M(tot)}</div><div class="l">ხელშეკრულებების თანხა</div></div><div class="glass kpi accent"><div class="v">${N(gw)} / ${N(bid)}</div><div class="l">GT-მ მოიგო / მონაწილეობდა</div><div class="s">${pct(bid, ts.length)} ტენდერებში მონაწილეობა</div></div><div class="glass kpi accent"><div class="v">${pct(gtm, tot)}</div><div class="l">GT-ის წილი თანხაში</div><div class="s">${M(gtm)}</div></div></div>
  <div class="grid2"><div class="glass panel"><h3>ბაზარი წლების მიხედვით</h3>${colChart(yr.map(y => ({ ...y, part: y.g })), { money: true, unit: 'ხელშეკრულებების თანხა', partLabel: 'GT ჯგუფი' })}<div class="sentence">${yr.map(y => `${esc(y.l)}: GT ${pct(y.g, y.v)}`).join(' · ')}</div></div>
  <div class="glass panel"><h3>ვინ იგებს (თანხით)</h3>${bars(groupSum(won, t => t.winner, t => t.con || 0).slice(0, 8).map(r => ({ ...r, gt: isGTn(r.l), h: '#/company/' + encodeURIComponent((D.C.find(x => x.name === r.l) || {}).key || r.l) })), { money: true })}</div>
  <div class="glass panel"><h3>ვინ ყიდულობს</h3>${bars(groupSum(ts, t => t.buyer).slice(0, 8).map(r => ({ ...r, h: '#/buyer/' + encodeURIComponent(r.l) })))}</div>
  <div class="glass panel"><h3>ბრენდები ამ კატეგორიაში</h3>${(() => { const B = groupSum(offs.filter(o => brandKey(o.brand)), o => brandKey(o.brand)).slice(0, 8); return B.length ? bars(B.map(r => ({ ...r, x: 'შეთავ.', h: '#/brand/' + encodeURIComponent(r.l) }))) : '<div class="dim">ბრენდი არ არის მითითებული</div>'; })()}</div>
  <div class="glass panel"><div class="phd"><h3>GT-ის გარეშე (${N(ts.length - bid)})</h3><a class="more" href="${link('/tenders/library', { cat: c, gtbid: 'false' })}">სია →</a></div>${bars(groupSum(ts.filter(t => !t.gt_bid && t.winner), t => t.type || 'ტიპი უცნობია', t => t.con || 0).slice(0, 6), { money: true })}<div class="sentence">დასრულებული ტენდერები ტიპის მიხედვით, სადაც GT-ს შეთავაზება არ ჰქონდა.</div></div>
  <div class="glass panel"><div class="phd"><h3>ღია ტენდერები (${N(open.length)})</h3><a class="more" href="#/tenders/upcoming">კალენდარი →</a></div>${open.slice(0, 6).map(t => trow(t, `<span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span>`, t.buyer, M(t.est))).join('') || '<div class="dim">ამ კატეგორიაში ღია ტენდერი არ არის</div>'}</div></div>`;
};


/* ---------- Sources, glossary, search ---------- */
PAGES.sources = () => {
  const rows = [['სახელმწიფო შესყიდვების პორტალი', 'გამოიყენება', 'ტენდერები, ბაზრის კვლევა (2025-დან), წლიური გეგმები, CON ბარათები'], ['police.ge, 7 ნაკრები', 'გამოიყენება', `${N(FACTS.police.files)} ფაილი, ${N(FACTS.police.rows)} სტრიქონი`], ['საქსტატი, ვაჭრობა', 'გამოიყენება', `${N(FACTS.geo.rows)} სტრიქონი`], ['ეროვნული ბანკი', 'გამოიყენება', `${N(FACTS.nbg.days)} დღე`], ['სიახლეების სათაურები', 'საათობრივად', `${N(FACTS.news.read)} წაკითხული`], ['კონსოლიდირებული ტენდერები, №237', 'ნიმუში აღებულია', 'წესების წიგნად'], ['ADB', 'მცირედ', 'დონორის შესყიდვები'], ['etenders.ge', 'ელოდება იურისტს', 'კერძო ტენდერები'], ['myauto.ge, TNET', 'პირობებით აკრძალულია წერილობითი თანხმობის გარეშე', 'ფასები'], ['World Bank, EBRD', 'ხელით', 'დონორის შესყიდვები'], ['საქსტატის ფასიანი 8-ნიშნა, საბაჟოს მონაცემები', 'ფასიანი', 'ელოდება მენეჯმენტს'], ['GT-ის საკუთარი მონაცემი (Zoho, Orisi)', 'საიტზე არ არის', 'რჩება ლეპტოპზე']];
  V().innerHTML = crumbs(['მთავარი', '#/'], ['წყაროები და ხარისხი']) + `<h1 class="pg">წყაროები და ხარისხი</h1><p class="lead">საიდან მოდის თითოეული რიცხვი და რატომ არის ზოგი „შემოთავაზებული“.</p>
  <div class="glass tablewrap"><table class="data"><thead><tr><th>წყარო</th><th>მდგომარეობა</th><th>რას კვებავს</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td class="dim">${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>
  <div class="glass panel"><h3>ხარვეზები</h3><ul class="muted"><li>ძრავის ზეთი უფასო ვაჭრობის მონაცემში არ ჩანს.</li><li>„ნარჩენების კონტეინერის“ საბაჟო კოდი არ არსებობს: მხოლოდ ზედა ზღვარი.</li><li>2025 Q4 პირველადი რეგისტრაციები გამომცემელთან დაზიანებულია, ამიტომ გამოთვლილია.</li><li>ექსპორტი, რე-ექსპორტი და რეგისტრაციიდან მოხსნა მხოლოდ 2019-დან.</li></ul></div>
  <div class="glass panel"><h3>ამ საიტის მონაცემები</h3>${FILES.map(f => `<span class="pill">${f}: ${D.has[f] ? 'ატვირთულია' : 'ჯერ არა'}</span>`).join(' ')}</div>`;
};
PAGES.glossary = () => {
  const G = [["დადასტურებული", "ოფიციალური წყაროდან, შემოწმებული."], ["შემოთავაზებული", "Claude-ის შეფასება 85+ ქულით; საიტზე ჩანს, მაგრამ შეიძლება შეიცვალოს."], ["სუსტი", "დაბალი სანდოობა, გადასამოწმებელია."], ["სრულად / ნაწილობრივ წაკითხული", "ტენდერის საბუთები სრულად წაიკითხა Claude-მა, ან მხოლოდ ნაწილი (ხშირად სკანირებული PDF)."], ["ახალი", "ტენდერი, რომელიც 19 დეკემბრის ჩამოტვირთვით დაემატა."], ["NAT, CON, SPA, GEO, DEP", "პროცედურის კოდი ტენდერის ნომრის დასაწყისში: NAT ელექტრონული ტენდერი, CON კონსოლიდირებული (ცენტრალური შემსყიდველი), SPA გამარტივებული, GEO/DEP სხვა სახეები."], ["კონსოლიდირებული ტენდერი", "ცენტრალური შემსყიდველი ორგანო ყიდულობს რამდენიმე შემსყიდველისთვის ერთად; გამარჯვებული ხშირად გვიან ჩნდება."], ["ბაზრის კვლევა", "შემსყიდველი ფასებს აგროვებს ტენდერამდე. ადრეული სიგნალია: ტენდერი ხშირად რამდენიმე კვირაში მოჰყვება."], ["ორშაბათის არეალი", "GT-ის 14 კატეგორია და ნარჩენების კონტეინერები, 2024–2026."], ["CPV", "ევროპული შესყიდვების კოდი (მაგ. 34100000 ავტომობილები); ტენდერის კატეგორია მისით განისაზღვრება."], ["HS", "სასაქონლო კოდი იმპორტისთვის (მაგ. 8701 ტრაქტორები); საქსტატი ამით აქვეყნებს."], ["ტიპი", "GT Analyst-ის ტექნიკის ტიპი (მაგ. LCV-01 მსუბუქი კომერციული), ტენდერს და პოლიციის რეესტრს ერთ ენაზე ალაგებს."], ["GT-ის მონაწილეობა (ფერი რუკაზე)", "ღია მწვანე: GT-მ მოიგო; ლურჯი-ნაცრისფერი: მონაწილეობდა და არ მოიგო; მუქი: არ მონაწილეობდა."], ["მოგების წილი", "მოგებების რაოდენობა გაყოფილი მონაწილეობაზე; ყოველთვის რაოდენობასთან ერთად ჩანს."], ["ფიზიკური პირი", "შეთავაზება ფიზიკური პირისგან (სახელი საიტზე არ ჩანს)."], ["★ ჩემი სია", "თქვენი მონიშნული ტენდერები; ინახება ამ ბრაუზერში."], ["ფასი", "ლარში, ერთი შეთავაზების ჯამი, არა ერთეულის ფასი."]];
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ლექსიკონი']) + `<h1 class="pg">ლექსიკონი</h1><p class="lead">ტერმინები და ნიშნები, რომლებიც საიტზე გვხვდება.</p><div class="glass panel"><input id="gq" placeholder="ძიება ლექსიკონში…" style="width:100%;margin-bottom:10px"><dl class="gloss" id="gl"></dl></div>`;
  const draw = () => { const q = $('#gq').value.trim().toLowerCase(); $('#gl').innerHTML = G.filter(([t, d]) => !q || (t + ' ' + d).toLowerCase().includes(q)).map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('') || '<div class="dim">ვერ მოიძებნა</div>'; };
  $('#gq').oninput = draw; draw();
};

PAGES.search = (parts, params) => {
  const q = (params.q || '').toLowerCase().trim();
  // Georgian words also look for their English equivalents, since tender titles are summarised in English
  const terms = searchTerms(q);
  const hit = t => { const h = (t.no + ' ' + t.title + ' ' + t.buyer + ' ' + (t.winner || '') + ' ' + (t.type || '') + ' ' + (t.cat || '')).toLowerCase(); return terms.some(w => h.includes(w)); };
  const brandHit = new Set(D.O.filter(o => (o.brand + ' ' + o.model).toLowerCase().includes(q)).map(o => o.no));
  const tsAll = q ? D.T.filter(t => hit(t) || brandHit.has(t.no)).sort((a, b) => String(b.ann).localeCompare(a.ann)) : [];
  const cs = q ? D.C.filter(c => (c.name + ' ' + c.code).toLowerCase().includes(q)).slice(0, 20) : [];
  const bs = q ? [...new Map(D.O.filter(o => (o.brand + ' ' + o.model).toLowerCase().includes(q) && brandKey(o.brand)).map(o => [brandKey(o.brand), o.brand])).keys()].slice(0, 20) : [];
  const ns = q ? D.newsA.filter(x => JSON.stringify(x).toLowerCase().includes(q)).slice(0, 8) : [];
  V().innerHTML = `<h1 class="pg">ძიება: ${esc(params.q || '')}</h1><p class="lead">${N(tsAll.length)} ტენდერი, ${N(cs.length)} კომპანია, ${N(bs.length)} ბრენდი, ${N(ns.length)} სიახლე.${terms.length > 1 ? ` ეძებს ასევე: ${esc(terms.slice(1).join(', '))}.` : ''}${tsAll.length > 30 ? ` <a href="${link('/tenders/library', { s: params.q })}">ყველა ტენდერი ბიბლიოთეკაში →</a>` : ''} <a href="${link('/tenders/similar', { q: params.q })}">მსგავსი ტენდერების ძიება →</a></p>
  <div class="grid2"><div class="glass panel"><h3>ტენდერები (${N(tsAll.length)})</h3>${tsAll.slice(0, 30).map(t => trow(t, `<span class="tn">${esc(t.no)}</span>`, `${t.buyer} · ${t.ann || ''}`, M(t.con || t.est))).join('') || '<div class="dim">—</div>'}</div>
  <div class="glass panel"><h3>კომპანიები (${cs.length})</h3>${cs.map(c => `<a class="lrow" href="#/company/${encodeURIComponent(c.key)}"><span class="tn">${esc(c.code)}</span><span class="lt clamp1">${esc(c.name)}</span><span class="lm"></span></a>`).join('') || '<div class="dim">—</div>'}<h3 style="margin-top:14px">ბრენდები</h3><div class="chips">${bs.map(b => `<a class="chip" href="#/brand/${encodeURIComponent(b)}">${esc(b)}</a>`).join('') || '<div class="dim">—</div>'}</div>${ns.length ? `<h3 style="margin-top:14px">სიახლეები</h3>${ns.map(x => `<div class="nrow"><span class="date">${esc(String(pick(x, 'date') || '').slice(0, 10))}</span><div>${esc(pick(x, 'title', 'headline'))}</div></div>`).join('')}` : ''}</div></div>`;
};

/* ---------- Boot ---------- */
async function start() {
  $('#app').hidden = false;
  $('#view').innerHTML = '<div class="loader"><div class="ring"></div><div>მონაცემები იტვირთება…</div></div>';
  await loadAll(); dataBar(); render(); $('#wlcount').textContent = WL.get().length || '';
  window.addEventListener('hashchange', render);
  document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $('#topsearch input').focus(); } });
  $('#topsearch').onsubmit = e => { e.preventDefault(); const q = e.target.querySelector('input').value.trim(); if (!q) return; const t = D.byNo.get(q.toUpperCase()) || D.byNo.get(q); e.target.querySelector('input').value = t ? '' : q; e.target.querySelector('input').blur(); location.hash = t ? '#/tender/' + encodeURIComponent(t.no) : link('/search', { q }); };
}
start();
})();
