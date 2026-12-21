/* GT Analyst — test site. Plain JS, no build step. */
(() => {
'use strict';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N = v => (v == null || v === '' || isNaN(v)) ? '—' : String(Math.round(+v)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const D1 = v => (v == null || isNaN(v)) ? '—' : (+v).toFixed(1).replace('.', ',');
const M = v => (v == null || v === '' || isNaN(v)) ? '—' : (Math.abs(v) >= 1e6 ? (v/1e6).toFixed(1).replace('.', ',') + ' მლნ ₾' : Math.abs(v) >= 1e3 ? N(v/1e3) + ' ათ. ₾' : N(v) + ' ₾');
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
const MKL = { confirmed: 'დადასტურებული', proposed: 'შემოთავაზებული', weak: 'სუსტი', sample: 'ნიმუში', ph: 'მალე', derived: 'გამოთვლილი', reading: 'ჩვენი წაკითხვა', ceiling: 'ზედა ზღვარი' };
const MKT = { confirmed: 'ოფიციალური წყაროდან, როგორც გამოქვეყნდა', proposed: 'Claude-ის წაკითხვა 85+ ქულით; შეიძლება შეიცვალოს', weak: 'დაბალი სანდოობა, გადასამოწმებელია', derived: 'პირდაპირ არ გამოქვეყნებულა, გამოთვლილია სხვა რიცხვებიდან', reading: 'ჩვენი დასკვნა წყაროზე, არა ფაქტი', ceiling: 'რეალური რიცხვი ამაზე ნაკლები ან ტოლია' };
const mk = m => m ? `<span class="mk ${esc(m)}" title="${esc(MKT[m] || '')}">${MKL[m] || esc(m)}</span>` : '';
// a share never stands alone: "7 / 12 (58%)"; under 10 cases the percent is left out
const share = (a, b) => !b ? '—' : b < 10 ? `${N(a)} / ${N(b)}` : `${N(a)} / ${N(b)} <span class="pc">(${pct(a, b)})</span>`;
const pctc = (a, b) => b >= 10 ? pct(a, b) : `<span class="dim" title="10-ზე ნაკლებ შემთხვევაზე პროცენტს არ ვაჩვენებთ">—</span>`;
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
const FILES = ['manifest','tenders','offers','stage_sheet','contracts','plans_research','companies','police_summary','geostat_summary','news','cross_check','news_gt','detective'];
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
    no: String(no || ''), title: pick(t, 'title', 'name', 'subject') || '', ka: pick(t, 'title_ka') || '', buyer: pick(t, 'buyer', 'buyer_name') || '', buyer_code: String(pick(t, 'buyer_code', 'buyer_id') || ''),
    cat: pick(t, 'category', 'cat') || 'სხვა', type: pick(t, 'type', 'product_type') || '', proc: pick(t, 'procedure', 'proc') || '', status: pick(t, 'status') || '',
    ann: pick(t, 'announced_date', 'announced', 'date') || '', dl: pick(t, 'deadline', 'deadline_date') || '',
    est: num(pick(t, 'estimated_gel', 'estimated', 'est_value')), con: num(pick(t, 'contract_gel', 'contract_value', 'contract')),
    winner: KA_NAME(pick(t, 'winner', 'winner_name') || ''), winner_code: String(pick(t, 'winner_code') || ''), bidders: num(pick(t, 'bidders', 'n_bidders', 'offers')),
    gt_bid: bool(pick(t, 'gt_bid')), gt_won: bool(pick(t, 'gt_won')), read: readNorm(pick(t, 'read_status', 'read')), region: pick(t, 'region') || '',
    url: pick(t, 'portal_url', 'url') || '', mark: pick(t, 'mark', 'confidence') || (D.sample ? 'sample' : 'proposed'),
    year: yearOf(pick(t, 'announced_date', 'announced', 'date')) || String(pick(t, 'year') || ''), q: qOf(pick(t, 'announced_date', 'announced', 'date')) || (pick(t, 'quarter') ? 'Q' + String(pick(t, 'quarter')).replace(/\D/g, '') : '')
  };
}
const LANG = { get: () => localStorage.getItem('gta-lang') === 'en' ? 'en' : 'ka', set: v => localStorage.setItem('gta-lang', v) };
const TT = t => !t ? '' : (LANG.get() === 'en' ? t.title : (t.ka || t.title));
const TT2 = t => !t ? '' : (LANG.get() === 'en' ? (t.ka || '') : (t.ka ? t.title : ''));
const SUM = p => !p ? '' : (LANG.get() === 'en' ? (p.summary || '') : (p.summary_ka || p.summary || ''));
const STX = s => LANG.get() === 'en' ? s.text : (s.text_ka || s.text);
const DQ = o => LANG.get() === 'en' ? (o.dq || '') : (o.dqk || o.dq || '');
const KA_NAME = n => /^private person$/i.test(String(n).trim()) ? 'ფიზიკური პირი' : n;
const modelKey = (m, b) => { let k = String(m || '').toUpperCase().replace(/[-/_,.]+/g, ' ').replace(/\s+/g, ' ').trim(); const bk = brandKey(b); if (bk && k.startsWith(bk + ' ')) k = k.slice(bk.length + 1); return k; };
function normOffer(o) {
  return { no: String(pick(o, 'tender_no', 'tender', 'no') || ''), company: KA_NAME(pick(o, 'company', 'bidder', 'supplier') || ''), code: String(pick(o, 'company_code', 'code') || ''),
    price: num(pick(o, 'price_gel', 'price', 'amount')), brand: pick(o, 'brand') || '', model: pick(o, 'model') || '',
    ok: pick(o, 'qualified') == null ? null : bool(pick(o, 'qualified')), dq: pick(o, 'disqualification_reason', 'dq_reason', 'reason') || '', dqk: pick(o, 'dq_ka') || '',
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
  D.T.forEach(t => { t.hay = (t.no + ' ' + t.title + ' ' + t.ka + ' ' + t.buyer + ' ' + (t.winner || '') + ' ' + (t.type || '') + ' ' + (D.offBy.get(t.no) || []).map(o => o.brand + ' ' + o.model + ' ' + o.company).join(' ')).toLowerCase(); });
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
  const sec = ({ report: 'companies', reports: 'companies', profile: 'companies', tender: 'tenders', company: 'companies', buyer: 'companies', buyers: 'companies', h2h: 'companies', brand: 'companies', brands: 'companies', category: 'tenders', watch: 'tenders' }[k] || k);
  document.querySelectorAll('#nav a').forEach(a => { const on = a.dataset.sec === sec; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.body.classList.toggle('cafe', k === '');
  if (render.prev === '' && k !== '' && render.prev !== undefined && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const b = document.createElement('div'); b.className = 'blind'; b.setAttribute('aria-hidden', 'true'); document.body.appendChild(b); setTimeout(() => b.remove(), 900); }
  render.prev = k;
  window.scrollTo(0, 0);
  if (!PAGES[k]) { V().innerHTML = `<div class="glass panel empty-state">ეს გვერდი არ არსებობს. <a href="#/">მთავარზე დაბრუნება</a></div>`; document.title = 'GT Analyst'; return; }
  try { PAGES[k](parts, params); } catch (e) { console.error(e); V().innerHTML = `<div class="glass panel">შეცდომა: ${esc(e.message)}</div>`; }
  V().querySelectorAll('.tablewrap,.sheetwrap').forEach(e => { if (e.scrollWidth > e.clientWidth || e.scrollHeight > e.clientHeight) { e.tabIndex = 0; e.setAttribute('aria-label', 'ცხრილი, გადახვევა ისრებით'); } });
  if (params.at) { const el = document.getElementById(params.at); if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 50); }
  const h1 = V().querySelector('h1'); document.title = (k && h1 ? h1.textContent.trim().slice(0, 60) + ' · ' : '') + 'GT Analyst';
}
function dataBar() {
  const b = $('#databar');
  if (D.sample) b.innerHTML = `<span class="mk sample">ნიმუში</span> ტენდერების ცხრილები ჯერ ნიმუშის მონაცემებზეა: რეალური ექსპორტი ლეპტოპიდან ჯერ არ ჩამოსულა. სათაური რიცხვები (მაგ. 1 676 ტენდერი) რეალურია.`;
  else { const sd = (D.manifest || {}).source_dates || {}; b.innerHTML = `<span class="dim">მონაცემები ახალია:</span><span class="dbl"><a class="keep" href="#/tenders">ტენდერები ${esc(fdate(sd.reader_export || '2026-12-19'))}</a><a href="#/vehicles">რეესტრი 2026 Q3-მდე</a><a href="#/imports">იმპორტი ოქტ. 2026-მდე</a><a href="#/news">სიახლეები ${esc(fdate(sd.news || '2026-12-19'))}</a><a href="#/reports">პროფილები 14.11.2026</a><a class="keep" href="#/limits">რისი ცოდნა არ შეგვიძლია</a></span>`; }
}
const crumbs = (...xs) => `<div class="crumbs">${xs.map(([t, h]) => h ? `<a href="${h}">${esc(t)}</a>` : esc(t)).join(' › ')}</div>`;
const sampleNote = () => D.sample ? `<div class="banner sample"><span class="mk sample">ნიმუში</span> ამ გვერდის ცხრილი ნიმუშის მონაცემებით მუშაობს, რომ ფუნქციები გამოსცადოთ. რეალური ტენდერები გამოჩნდება, როცა ლეპტოპიდან ექსპორტი ჩამოვა.</div>` : '';
const placeholder = (what, why) => `<div class="banner ph"><span class="mk ph">მალე</span> ${esc(what)}${why ? ': ' + esc(why) : ''}</div>`;

/* ---------- Filters ---------- */
const FKEYS = ['cat', 'type', 'year', 'q', 'buyer', 'proc', 'status', 'gtbid', 'gtwon', 'read', 'sup', 'brand', 'vmin', 'vmax', 's', 'my', 'nw'];
function applyFilters(rows, f) {
  const s = (f.s || '').toLowerCase(); const sT = searchTerms(s);
  let offerTenders = null;
  if (f.sup || f.brand) {
    offerTenders = new Set(D.O.filter(o => (!f.sup || (o.company + ' ' + o.code).toLowerCase().includes(f.sup.toLowerCase())) && (!f.brand || brandKey(o.brand) === f.brand)).map(o => o.no));
  }
  return rows.filter(t => (!f.cat || t.cat === f.cat) && (!f.type || t.type === f.type) && (!f.year || t.year === f.year) && (!f.q || t.q === f.q) && (!f.buyer || t.buyer === f.buyer)
    && (!f.proc || t.proc === f.proc) && (!f.status || t.status === f.status) && (!f.my || inMy(t)) && (!f.nw || isNew(t)) && (!f.gtbid || String(t.gt_bid) === f.gtbid) && (!f.gtwon || String(t.gt_won) === f.gtwon)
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
  const chips = act.length ? `<div class="fchips">${act.map(k => `<button class="fchip" data-unf="${k}" title="მოხსნა">${FLABEL[k] || k}: ${esc((k === 'my' || k === 'nw') ? 'კი' : (k === 'read' ? READ_L[f[k]] : (k === 'gtbid' || k === 'gtwon') ? yn2[f[k]] : f[k]) || f[k])} ✕</button>`).join('')}</div>` : '';
  const phone = window.innerWidth < 700;
  let h = `<div class="glass filters" id="fbar" data-extra="${extra ? 1 : 0}">${phone ? `<details class="fwrap"${act.length ? '' : ''}><summary>ფილტრები${act.length ? ` (${act.length})` : ''}</summary>` : ''}<div class="fgrid">` +
    sel('cat', 'კატეგორია', D.cats, f.cat) + sel('type', 'ტიპი', types, f.type) + sel('year', 'წელი', D.years, f.year) + sel('q', 'კვარტალი', ['Q1', 'Q2', 'Q3', 'Q4'], f.q) +
    sel('gtbid', 'GT-ის შეთავაზება', ['true', 'false'], f.gtbid, yn) + sel('gtwon', 'GT-მ მოიგო', ['true', 'false'], f.gtwon, yn) +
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
const FLABEL = { my: 'ჩემი მიმართულება', nw: 'ახალი ბოლო ვიზიტის შემდეგ', cat: 'კატეგორია', type: 'ტიპი', year: 'წელი', q: 'კვარტალი', gtbid: 'GT შეთავ.', gtwon: 'GT მოიგო', read: 'წაკითხვა', buyer: 'შემსყიდველი', proc: 'პროცედურა', status: 'სტატუსი', sup: 'მომწოდებელი', brand: 'ბრენდი', vmin: 'დან', vmax: 'მდე' };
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
/* ---------- Where a block comes from: source, date, period rule, mark, coverage ---------- */
const fdate = d => { const m = String(d || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : String(d || ''); };
function SRC(k) { const sd = (D.manifest || {}).source_dates || {}; return ({
  tenders: ['სახელმწიფო შესყიდვების პორტალი', 'წაკითხულია ' + fdate(sd.reader_export || '2026-12-19'), 'წელი = გამოცხადების თარიღი'],
  contracts: ['პორტალის ხელშეკრულებები', 'წაკითხულია ' + fdate(sd.reader_export || '2026-12-19'), 'თანხა = ხელშეკრულება, როგორც ახლა დგას'],
  police: ['police.ge', 'ფაილები 17–19.11.2026, 2026 Q3-მდე', 'პირველადი რეგისტრაციის კვარტალი'],
  fleet: ['police.ge, აქტიური პარკი', 'ფაილები 17–19.11.2026', 'სურათი წლის ბოლოს'],
  geostat: ['საქსტატი, საგარეო ვაჭრობა', 'ცხრილები 25.11 და 07.12.2026, ოქტ. 2026-მდე', 'კალენდარული წელი; „შემოვიდა ქვეყანაში“, არა „გაიყიდა“'],
  news: ['10 საინფორმაციო საიტი', 'ჩამოტვირთულია ' + fdate(sd.news || '2026-12-19'), 'გამოქვეყნების თარიღი'],
  detective: ['Detective, მხოლოდ საჯარო წყაროები', 'წაკითხულია 13–14.11.2026', ''],
  mix: ['რამდენიმე წყარო', '', 'წყაროები არ იკრიბება']
})[k] || [k, '', '']; }
const bsrc = (k, opt = {}) => { const [l, d, p] = SRC(k); const per = opt.period != null ? opt.period : p; return `<div class="bsrc">${mk(opt.mark || 'confirmed')}<span>${esc(l)}${d ? ' · ' + esc(d) : ''}${per ? ' · ' + esc(per) : ''}${opt.cov ? ' · ' + opt.cov : ''}</span>${opt.lim ? ` <a href="${link('/limits', { at: opt.lim })}">რა არ ჩანს</a>` : ''}</div>`; };
// every chart can turn into a table
const vizWrap = (chart, rows, head) => `<div class="viz"><button type="button" class="tt" aria-pressed="false">ცხრილი</button><div class="vchart">${chart}</div><div class="vtab" hidden><div class="tablewrap"><table class="data"><thead><tr>${head.map((h, k) => `<th${k ? ' class="num"' : ''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, k) => `<td${k ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div></div>`;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.viz > .tt'); if (!b) return; const v = b.parentElement; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.textContent = on ? 'გრაფიკი' : 'ცხრილი'; v.querySelector('.vchart').hidden = on; v.querySelector('.vtab').hidden = !on; });
function bars(items, opt = {}) {
  const max = Math.max(1, ...items.map(i => i.v));
  return `<div class="bars">${items.map(i => `<div class="row"><div title="${esc(i.l)}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${i.h ? `<a href="${i.h}">${esc(i.l)}</a>` : esc(i.l)}</div><div class="track"><div class="fill${i.gt ? ' gt' : ''}" style="width:${(i.v / max * 100).toFixed(1)}%"></div></div><div class="v">${opt.money ? M(i.v) : N(i.v)}${i.x ? ' ' + i.x : ''}</div></div>`).join('')}</div>`;
}
// column chart in HTML so labels stay readable at any width; s.hl marks a highlighted bar (e.g. a partial year), s.part a second stacked value
function colChart(series, opt = {}) {
  const max = Math.max(1, ...series.map(s => s.v)); const f = v => opt.fmt ? opt.fmt(v) : opt.money ? M(v) : N(v); const fx = v => opt.money ? M(v) : N(v);
  const chart = `<div class="cchart" role="img" aria-label="${esc(series.map(s => s.l + ': ' + f(s.v)).join('; '))}">${series.map(s => `<div class="cc${s.tag ? ' tagged' : ''}">${s.tag ? `<div class="cct" title="${esc(s.tagT || s.tag)}">${esc(s.tag)}</div>` : ''}<div class="ccv">${f(s.v)}</div><div class="ccbar${s.hl ? ' hl' : ''}${s.dv ? ' dv' : ''}" style="height:${Math.max(2, s.v / max * 100).toFixed(1)}%">${s.part ? `<i style="height:${Math.min(100, s.part / Math.max(1, s.v) * 100).toFixed(1)}%" title="${esc(opt.partLabel || '')}: ${f(s.part)}"></i>` : ''}</div><div class="ccl">${esc(s.l)}</div></div>`).join('')}</div>${opt.unit || opt.partLabel ? `<div class="ccu">${opt.unit ? esc(opt.unit) : ''}${opt.partLabel ? ` <span class="sw"></span> ${esc(opt.partLabel)}` : ''}</div>` : ''}`;
  if (opt.noTable) return chart;
  const head = [opt.lHead || 'პერიოდი', opt.vHead || 'მნიშვნელობა', ...(series.some(s => s.part != null) ? [opt.partLabel || 'მათ შორის'] : []), ...(series.some(s => s.tag) ? ['შენიშვნა'] : [])];
  return vizWrap(chart, series.map(s => [esc(s.l), fx(s.v), ...(series.some(x => x.part != null) ? [s.part != null ? fx(s.part) + (s.v ? ` <span class="dim small">${pct(s.part, s.v)}</span>` : '') : '—'] : []), ...(series.some(x => x.tag) ? [esc(s.tagT || s.tag || '')] : [])]), head);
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
/* ---------- My line: a person's own business scope, kept on this device (Dreamer's finish test: find a live or coming purchase in your scope within 2 minutes) ---------- */
const VEH = 'ავტოსატრანსპორტო საშუალებები';
const famT = t => String(t.type || '').split('-')[0];
const SCOPES = [
  { k: 'cars', l: 'მსუბუქი ავტომობილები', b: 'BMW, MINI, Ford, Land Rover, Jaguar, Suzuki, BYD', veh: ['CAR'], imp: '', m: t => t.cat === VEH && (famT(t) === 'CAR' || (!/^[A-Z]{3}$/.test(famT(t)) && /sedan|passenger car|\bcars?\b|suv|hatchback|crossover|jeep|4x4 vehicle/i.test(t.title) && !/truck|bus|van\b|pick-?up/i.test(t.title))) },
  { k: 'trucks', l: 'სატვირთო, ავტობუსი, სპეციალური', b: 'IVECO, Shacman, Ford Trucks', veh: ['HCV', 'LCV', 'BUS'], imp: 'trucks', m: t => t.cat === 'ძარები და მისაბმელები' || (t.cat === VEH && (['HCV', 'LCV', 'BUS', 'PSV'].includes(famT(t)) || (!/^[A-Z]{3}$/.test(famT(t)) && /truck|tipper|\bvan|lorry|chassis|\bbus|minibus|pick-?up|aerial|crane|tanker|trailer/i.test(t.title)))) },
  { k: 'muni', l: 'ნარჩენები, კომუნალური, სახანძრო', b: 'Sotkon, Dulevo, Magirus, Volkan', veh: ['MUN', 'EMR'], imp: 'waste', m: t => t.cat === 'ნარჩენების კონტეინერები' || (t.cat === VEH && (['MUN', 'EMR'].includes(famT(t)) || /garbage|waste|refuse|sweeper|compactor|fire|rescue|ambulance/i.test(t.title))) },
  { k: 'agri', l: 'სასოფლო ტექნიკა', b: 'New Holland, Case, Kuhn', veh: ['AGR'], imp: 'agri', m: t => ['ტრაქტორები', 'სამკალი ტექნიკა', 'ნიადაგის დამამუშავებელი ტექნიკა', 'სპეციალური სასოფლო ტექნიკა', 'შემასხურებლები'].includes(t.cat) },
  { k: 'con', l: 'სამშენებლო ტექნიკა', b: 'Case, Manitou, Sunward, Lonking', veh: ['CON'], imp: 'con', m: t => ['მიწის სამუშაო ტექნიკა', 'სამშენებლო ტექნიკა', 'სამთო მოწყობილობა', 'მინერალების გადამამუშავებელი ტექნიკა'].includes(t.cat) },
  { k: 'parts', l: 'ნაწილები და სერვისი', b: 'ნაწილები', veh: [], imp: 'parts', m: t => ['სასოფლო ტექნიკის ნაწილები', 'სამშენებლო ტექნიკის ნაწილები'].includes(t.cat) },
  { k: 'marine', l: 'გემები და ნავები', b: 'საზღვაო მიმართულება', veh: ['MAR'], imp: 'marine', m: t => t.cat === 'გემები და ნავები' }
];
const MY = { get: () => { try { return JSON.parse(localStorage.getItem('gta-scope') || '[]').filter(k => SCOPES.some(s => s.k === k)); } catch (e) { return []; } }, set: a => localStorage.setItem('gta-scope', JSON.stringify(a)) };
const inMy = (t, keys = MY.get()) => keys.some(k => SCOPES.find(s => s.k === k).m(t));
// new since the last day you opened the site (pale dot); kept per device
const VISIT = (() => { const today = new Date().toISOString().slice(0, 10); let seen = localStorage.getItem('gta-seen'), prev = localStorage.getItem('gta-prev'); if (seen && seen !== today) { prev = seen; localStorage.setItem('gta-prev', prev); } localStorage.setItem('gta-seen', today); return { prev }; })();
const isNew = t => !!(VISIT.prev && t.ann && t.ann > VISIT.prev);
const ndot = t => isNew(t) ? '<span class="nd" title="ახალია შენი ბოლო ვიზიტის შემდეგ" aria-label="ახალი"></span>' : '';

/* ---------- Channels: shared summaries used by home and by linked pages ---------- */
const FAMKA = { CAR: 'მსუბუქი ავტომობილები', LCV: 'მსუბუქი კომერციული', HCV: 'მძიმე სატვირთო', BUS: 'ავტობუსები', PSV: 'სპეციალური', MUN: 'მუნიციპალური', AGR: 'სასოფლო ტექნიკა', CON: 'სამშენებლო ტექნიკა', MAR: 'საზღვაო', EMR: 'სასწრაფო და სახანძრო', MOT: 'მოტოციკლები', TRL: 'მისაბმელები', OTH: 'სხვა', ND: 'ლექსიკონის გარეშე' };
const famName = f => FAMKA[f] || f;
const GT_BRANDS = /^(BMW|MINI|FORD|LAND ROVER|JAGUAR|SUZUKI|BYD|IVECO|SHACMAN|NEW HOLLAND|CASE|MANITOU|KUHN)$/i;
const TODAY = () => new Date().toISOString().slice(0, 10);
function vehStats() {
  if (D._veh) return D._veh; const ps = D.police_summary || {}; const fr = Array.isArray(ps.first_registrations) ? ps.first_registrations : [];
  const years = [...new Set(fr.map(r => r.year))].sort(); const ly = years[years.length - 1], py = years[years.length - 2];
  const qs = [...new Set(fr.filter(r => r.year === ly).map(r => r.quarter))].sort();
  const sumY = (y, f = () => true) => fr.filter(r => r.year === y && f(r)).reduce((s, r) => s + (r.vehicles || 0), 0);
  const sameQ = (y, f = () => true) => fr.filter(r => r.year === y && qs.includes(r.quarter) && f(r)).reduce((s, r) => s + (r.vehicles || 0), 0);
  const top = ps.top30_brands_by_year || {};
  const brandRows = Object.keys(top).sort().map(y => ({ y: +y, total: sumY(+y), list: (top[y] || []).map((b, i) => ({ ...b, rank: i + 1, gt: GT_BRANDS.test(b.brand) })) }));
  const gtShare = r => { const g = r.list.filter(b => b.gt).reduce((s, b) => s + b.vehicles, 0); return { g, share: r.total ? g / r.total : 0 }; };
  const fam = t => /dictionary/.test(t) ? 'ND' : String(t).split('-')[0];
  const famChange = [...new Set(fr.map(r => fam(r.type)))].map(f => ({ f, a: sameQ(py, r => fam(r.type) === f), b: sameQ(ly, r => fam(r.type) === f) })).filter(x => x.a > 300);
  return (D._veh = { fr, years, ly, py, qs, sumY, sameQ, brandRows, gtShare, fam, famChange });
}
// what GT sells, grouped as the business sees it, mapped to customs headings, tender categories and vehicle types
const LINES = [
  { k: 'trucks', l: 'სატვირთო და სპეციალური ავტომობილები', hs: ['8704', '8705', '8716'], cat: 'ავტოსატრანსპორტო საშუალებები', veh: ['HCV', 'LCV'], brands: 'IVECO, Shacman, Ford Trucks' },
  { k: 'agri', l: 'სასოფლო ტექნიკა', hs: ['8701', '8432', '8433', '8436'], cat: 'ტრაქტორები', veh: ['AGR'], brands: 'New Holland, Case, Kuhn' },
  { k: 'con', l: 'სამშენებლო და ამწე ტექნიკა', hs: ['8429', '8430', '8426', '8427', '8428'], cat: 'მიწის სამუშაო ტექნიკა', veh: ['CON'], brands: 'Case, Manitou' },
  { k: 'parts', l: 'ნაწილები, საბურავები და ძრავები', hs: ['8708', '8431', '4011', '4012', '8407', '8408', '8409'], cat: 'სამშენებლო ტექნიკის ნაწილები', veh: [], brands: 'სერვისი და ნაწილები' },
  { k: 'oil', l: 'ზეთები და ტექნიკური სითხეები', hs: ['3403', '3819', '3820'], cat: '', veh: [], brands: 'საპოხი ზეთები' },
  { k: 'waste', l: 'ნარჩენები და კომუნალური ტექნიკა', hs: ['7309', '7310', '8609', '8424', '3923'], cat: 'ნარჩენების კონტეინერები', veh: ['MUN'], brands: 'Sotkon, Dulevo' },
  { k: 'marine', l: 'გემები და ნავები', hs: ['8903', '8906', '8907'], cat: 'გემები და ნავები', veh: ['MAR'], brands: 'საზღვაო მიმართულება' },
  { k: 'wine', l: 'ღვინის და კვების ტექნიკა', hs: ['8435', '8421', '8422', '8479'], cat: '', veh: [], brands: 'Vinea' },
  { k: 'elec', l: 'განათება და ელექტრო', hs: ['9405', '8539', '8541', '8537', '8507', '9032'], cat: '', veh: [], brands: 'განათება' },
];
function impStats() {
  if (D._imp) return D._imp; const g = D.geoA || [];
  const years = [...new Set(g.map(r => +r.year).filter(Boolean))].sort(); const ly = years[years.length - 1], py = years[years.length - 2], ppy = years[years.length - 3];
  const H = new Map(); g.forEach(r => { const k = String(r.hs || r.hs_heading); const o = H.get(k) || { k, name: hsName(r), y: {}, pc: {}, kg: {} }; o.y[r.year] = (o.y[r.year] || 0) + (num(r.value_usd) || 0); if (r.pieces != null) o.pc[r.year] = (o.pc[r.year] || 0) + num(r.pieces); o.kg[r.year] = (o.kg[r.year] || 0) + (num(r.kg) || 0); H.set(k, o); });
  const used = new Set(LINES.flatMap(l => l.hs));
  const lines = LINES.map(l => { const hs = l.hs.filter(h => H.has(h)).map(h => H.get(h)); const y = {}; years.forEach(yy => { y[yy] = hs.reduce((s, o) => s + (o.y[yy] || 0), 0); }); return { ...l, heads: hs, y }; });
  const other = [...H.values()].filter(o => !used.has(o.k));
  return (D._imp = { H, years, ly, py, ppy, lines, other });
}
const USD = v => v ? (v >= 1e9 ? D1(v / 1e9) + ' მლრდ $' : v >= 1e6 ? D1(v / 1e6) + ' მლნ $' : N(Math.round(v / 1e3)) + ' ათ. $') : '—';
const chg = (a, b) => (a && b) ? Math.round((a / b - 1) * 100) : null;
const chgS = c => c == null ? '—' : `<span class="${c > 0 ? 'up' : c < 0 ? 'down' : ''}">${c > 0 ? '+' : ''}${c}%</span>`;
// news: the curated reading of the feed (which headlines touch GT, and why), falling back to name matching for headlines not yet read
const NB = { rival: 'კონკურენტები', buyer: 'შემსყიდველები', demand: 'მოთხოვნა და სახელმწიფო პროგრამები', money: 'სესხი, განაკვეთი, კურსი', rules: 'წესები', fuel: 'საწვავი და ენერგია', gt: 'GT Group' };
function newsGT() {
  if (D._ngt) return D._ngt; const cur = D.news_gt && Array.isArray(D.news_gt.items) ? D.news_gt : { items: [], reviewed_urls: [] };
  const byUrl = new Map(cur.items.map(x => [x.url, x])); const seen = new Set(cur.reviewed_urls || []);
  const auto = [[/ჯი-თი|GT Group|GT Motors/i, 'gt'], [/თეგეტა|Tegeta/i, 'rival'], [/ტენდერ|სახელმწიფო შესყიდვ/, 'buyer'], [/ტრაქტორ|სასოფლო-სამეურნეო ტექნიკ|ავტომობილების იმპორტ|ელექტრომობილ/, 'demand'], [/საპროცენტო განაკვეთ|რეფინანსირ/, 'money']];
  const all = (D.newsA || []).map(x => { const c = byUrl.get(x.url); if (c) return { ...x, ...c, how: 'read' }; if (seen.has(x.url)) return { ...x, bucket: null }; const t = x.title + ' ' + (x.tags || []).join(' '); const m = auto.find(([re]) => re.test(t)); return { ...x, bucket: m ? m[1] : null, how: m ? 'auto' : null, why: m ? 'სახელით ან სიტყვით დაემთხვა; ჯერ არ წაკითხულა' : '' }; });
  const dedup = new Map(); all.forEach(x => { const k = x.title.trim(); if (!dedup.has(k)) dedup.set(k, x); });
  const L = [...dedup.values()]; const rel = L.filter(x => x.bucket).sort((a, b) => String(b.date).localeCompare(a.date));
  return (D._ngt = { all: L, rel, rest: L.filter(x => !x.bucket), srcs: [...new Set(L.map(x => x.source))] });
}
const newsLinks = x => (x.links || []).map(l => { const [k, ...r] = l.split(':'); const v = r.join(':'); if (k === 'cat') return `<a class="chip" href="#/category/${encodeURIComponent(v)}">${esc(v)}</a>`; if (k === 'brand') return `<a class="chip" href="#/brand/${encodeURIComponent(v)}">${esc(v)}</a>`; if (k === 'buyer') return `<a class="chip" href="#/buyer/${encodeURIComponent(v)}">${esc(v.replace(/^შპს /, ''))}</a>`; if (k === 'company') return `<a class="chip" href="#/company/${encodeURIComponent(v)}">${esc(v.replace(/^grp:/, ''))}</a>`; if (k === 'vehicles') return `<a class="chip" href="#/vehicles">ავტობაზარი</a>`; if (k === 'imports') return `<a class="chip" href="${link('/imports', { hs: v })}">იმპორტი ${esc(v)}</a>`; return ''; }).join('');
const newsRow = (x, opt = {}) => `<div class="nrow"><span class="date">${esc(String(x.date || '').slice(5).replace('-', '.'))}</span><div><div>${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>` : esc(x.title)}</div>${x.why ? `<div class="small${x.how === 'auto' ? ' dim' : ''}">${esc(x.why)}</div>` : ''}${opt.chips !== false ? `<div class="chips tight">${x.bucket ? `<span class="pill">${esc(NB[x.bucket] || '')}</span>` : ''}${newsLinks(x)}<span class="dim small">${esc(x.source || '')}</span></div>` : ''}</div></div>`;
// news that mention a company or group (by name words)
function newsAbout(names) { const words = names.map(n => String(n).replace(/^(შპს|სს)\s+/, '').replace(/[„“"'()]/g, '').trim()).filter(w => w.length > 3); const seen = new Set(); return (D.newsA || []).filter(x => words.some(w => x.title.includes(w) || (x.tags || []).some(t => t.includes(w)))).filter(x => { const k = x.title.trim(); if (seen.has(k)) return false; seen.add(k); return true; }); }
// the Detective's profiles and reports (exported from the notebook)
const DET = () => (D.detective && typeof D.detective === 'object') ? D.detective : { profiles: [], reports: [] };
const DET_GRP = { 'grp:GT ჯგუფი': 'group:gt', 'grp:თეგეტა ჯგუფი': 'group:tegeta' };
const detFor = (name, code, key) => { const P = DET().profiles || []; if (key && DET_GRP[key]) return P.find(p => p.id === DET_GRP[key]); return P.find(p => p.kind === 'company' && code && String(p.code || '') === String(code)); };
const detText = t => md(String(t || '').replace(/\n(?![-*|#]|\d+\.)/g, '\n\n'));

/* =================== HOME: a door to every data area =================== */
/* ---------- Café: the main menu after the doorman (painting placeholder, no numbers) ---------- */
const PH = (key, label, note, cls = '') => `<div class="ph-media ${cls}" role="img" aria-label="${esc(label)}"><span class="phk">PLACEHOLDER</span><b>${esc(label)}</b>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
PAGES[''] = () => {
  V().innerHTML = `<h1 class="sr-only">GT Analyst: კაფე</h1><section class="cafe-wrap">${PH('cafe', 'ღამის კაფე: ნახატი', 'აქ ჩაჯდება ფიროსმანის სტილის კაფის ნახატი, ყოველთვის ღამე, ძალიან მცირე მოძრაობით. ნახატში არაფერი იჭერს დაწკაპუნებას, რიცხვები არ არის. სამუშაო სივრცეები ქვემოთ, ხუთ ღილაკშია.', 'cafe-art')}</section>`;
};
/* ---------- Entry: front door, building, doorman with a visual PIN (no real security) ---------- */
const ENTRY_TX = { ka: { start: 'შესვლა', pin: 'შეიყვანეთ ოთხნიშნა კოდი', wrong: 'კოდი არ ემთხვევა. სცადეთ თავიდან.', ok: 'კარი იღება…', digit: 'ციფრი', sign: 'ანალიტიკოსების კანცელარია' }, en: { start: 'Start', pin: 'Enter the 4-digit code', wrong: 'The code does not match. Try again.', ok: 'The door opens…', digit: 'digit', sign: 'ანალიტიკოსების კანცელარია' } };
// one test code opens everything for now; later each code carries its own level (CEO, manager, sales)
const PINS = [{ h: '008adaec0768c55fd451604567b93151a46fc7340fec2e6eb4b378258e1f5119', level: 'all' }];
const sha = async t => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); };
const ENTRY = {
  el: () => $('#entry'),
  tx: () => ENTRY_TX[LANG.get()],
  wait: ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(ms, 300) : ms)),
  show(html, intro) { const e = ENTRY.el(); const old = e.querySelector('.stage'); const put = () => { e.classList.toggle('intro', !!intro); e.classList.remove('intro-done'); e.innerHTML = `<div class="bg canvas${intro ? ' paint' : ''}" aria-hidden="true"></div>${intro ? '<div class="intro-glow" aria-hidden="true"></div>' : ''}<div class="stage">${html}</div>`; if (intro) { const skip = ev => { if (e.classList.contains('intro-done')) return; e.classList.add('intro-done'); if (ev && ev.type === 'pointerdown' && !ev.target.closest('button')) ev.preventDefault(); }; e.addEventListener('pointerdown', skip, { once: true }); e.addEventListener('keydown', skip, { once: true }); clearTimeout(ENTRY._it); ENTRY._it = setTimeout(() => e.classList.add('intro-done'), 3200); } }; if (old) { old.classList.add('out'); return new Promise(r => setTimeout(() => { put(); r(); }, 420)); } put(); return Promise.resolve(); },
  open() { const e = ENTRY.el(); e.hidden = false; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', 'GT Analyst: შესასვლელი'); $('#app').setAttribute('aria-hidden', 'true'); ENTRY.door(); },
  door() {
    const t = ENTRY.tx(); const L = LANG.get();
    ENTRY.show(`<div class="ph-media badge-ph" role="img" aria-label="GT Analyst"><svg class="lampico" viewBox="0 0 32 32" aria-hidden="true"><path d="M12 5h8M14 5v3h4V5M11 8h10l-1.5 3h-7zM13 11c-4 3-5 7-3 11h12c2-4 1-8-3-11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 14c-1.6 2-1.6 3.6 0 5 1.6-1.4 1.6-3 0-5z" fill="currentColor"/><path d="M9 22h14v3H9z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><b>GT Analyst</b><span class="phk">PLACEHOLDER</span><small>ლამპის ანთების ვიდეო, 5 წმ</small></div>
      <div class="entry-pill" role="group" aria-label="ენა და შესვლა"><button type="button" class="lg" data-el="ka" aria-pressed="${L === 'ka'}" lang="ka">GEO</button><span class="dv" aria-hidden="true"></span><button type="button" class="lg" data-el="en" aria-pressed="${L === 'en'}" lang="en">ENG</button><button type="button" class="go" id="egoBtn">${t.start}</button></div>`, true).then(() => {
      ENTRY.el().querySelectorAll('[data-el]').forEach(b => b.onclick = () => { LANG.set(b.dataset.el); document.querySelectorAll('[data-ui-lang]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.uiLang === LANG.get()))); ENTRY.el().querySelectorAll('[data-el]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.el === LANG.get()))); $('#egoBtn').textContent = ENTRY.tx().start; });
      $('#egoBtn').onclick = () => { ENTRY.el().classList.add('intro-done'); ENTRY.walk(); }; $('#egoBtn').focus({ preventScroll: true });
    });
  },
  async walk() {
    const t = ENTRY.tx();
    await ENTRY.show(`<div class="ph-media scene-ph" role="img" aria-label="${esc(t.sign)}"><span class="sign">${esc(t.sign)}</span><span class="phk">PLACEHOLDER</span><b>ნახატი: შენობა</b><small>ფიროსმანის სტილის შენობა, კარზე წარწერით</small></div>`);
    await ENTRY.wait(1700);
    await ENTRY.show(`<div class="ph-media scene-ph" role="img" aria-label="კარისკაცთან მიახლოება"><span class="phk">PLACEHOLDER</span><b>ვიდეო: მიახლოება კარისკაცთან</b><small>კამერა შენობიდან კარისკაცამდე მიდის</small></div>`);
    await ENTRY.wait(1600);
    ENTRY.doorman();
  },
  doorman(state = 'calm') {
    const t = ENTRY.tx();
    const face = state === 'frown' ? ['ნახატი: კარისკაცი წარბშეკრული', 'არასწორი კოდი: წარბშეკრული სახე, თავის გაქნევა, ხელი მაღლა'] : ['ნახატი: მშვიდი კარისკაცი', 'კარისკაცი კოდს ელოდება'];
    const box = ENTRY.el().querySelector('.facebox');
    if (box) { box.innerHTML = `<span class="phk">PLACEHOLDER</span><b>${esc(face[0])}</b><small>${esc(face[1])}</small>`; return; }
    ENTRY.show(`<div class="ph-media scene-ph facebox" role="img" aria-label="კარისკაცი"><span class="phk">PLACEHOLDER</span><b>${esc(face[0])}</b><small>${esc(face[1])}</small></div>
      <div><div class="pinrow" role="group" aria-label="${esc(t.pin)}">${[1, 2, 3, 4].map(i => `<input type="password" inputmode="numeric" autocomplete="off" maxlength="1" pattern="[0-9]*" aria-label="${esc(t.digit)} ${i}">`).join('')}</div><p class="pinmsg" id="pinmsg" aria-live="polite">${esc(t.pin)}</p></div>`).then(() => {
      const ins = [...ENTRY.el().querySelectorAll('.pinrow input')]; ins[0].focus();
      ins.forEach((inp, i) => {
        inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(-1); if (inp.value && i < 3) ins[i + 1].focus(); if (ins.every(x => x.value)) ENTRY.check(ins); };
        inp.onkeydown = e => { if (e.key === 'Backspace' && !inp.value && i > 0) { ins[i - 1].focus(); ins[i - 1].value = ''; } };
        inp.onpaste = e => { const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 4); if (d.length === 4) { e.preventDefault(); d.split('').forEach((c, j) => ins[j].value = c); ENTRY.check(ins); } };
      });
    });
  },
  async check(ins) {
    const t = ENTRY.tx(); const code = ins.map(x => x.value).join('');
    let hit = null; try { const h = await sha('gta:' + code); hit = PINS.find(p => p.h === h); } catch (e) { hit = null; }
    if (!hit) {
      ENTRY.doorman('frown'); const row = ENTRY.el().querySelector('.pinrow'); row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake');
      const m = $('#pinmsg'); m.textContent = t.wrong; m.classList.add('bad');
      ins.forEach(x => x.value = ''); ins[0].focus();
      clearTimeout(ENTRY._t); ENTRY._t = setTimeout(() => { ENTRY.doorman('calm'); m.classList.remove('bad'); m.textContent = t.pin; }, 1600);
      return;
    }
    $('#pinmsg').textContent = t.ok; sessionStorage.setItem('gta-level', hit.level);
    await ENTRY.show(`<div class="ph-media scene-ph" role="img" aria-label="კარი იღება"><span class="phk">PLACEHOLDER</span><b>ვიდეო: კარი იღება</b><small>კარისკაცი იღიმება, თავს უკრავს და კარისკენ მიუთითებს</small></div>`);
    await ENTRY.wait(1500);
    ENTRY.close();
  },
  close() { sessionStorage.setItem('gta-in', '1'); const e = ENTRY.el(); e.style.transition = 'opacity .5s'; e.style.opacity = '0'; $('#app').removeAttribute('aria-hidden'); setTimeout(() => { e.hidden = true; e.innerHTML = ''; e.style.opacity = ''; if (location.hash && location.hash !== '#/') location.hash = '#/'; else render(); }, 500); }
};
PAGES.overview = () => {
  const T = D.T; const today = TODAY(); const wk = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const yL = D.years[D.years.length - 1];
  const TY = T.filter(t => t.year === yL); const gtB = TY.filter(t => t.gt_bid).length, gtW = TY.filter(t => t.gt_won).length, gtM = TY.filter(t => t.gt_won).reduce((s, t) => s + (t.con || 0), 0);
  const open = T.filter(t => t.dl && t.dl >= today).length, d7 = T.filter(t => t.dl && t.dl >= today && t.dl <= wk).length;
  const V0 = vehStats(); const reg = V0.sameQ(V0.ly), regP = V0.sameQ(V0.py); const br = V0.brandRows.find(r => r.y === V0.ly); const gs = br ? V0.gtShare(br) : { share: 0 };
  const gtTop = br ? br.list.filter(b => b.gt).slice(0, 3) : [];
  const fFast = V0.famChange.map(x => ({ ...x, c: chg(x.b, x.a) })).sort((a, b) => b.c - a.c);
  const B = board(TY); const g = B.find(r => r.l === 'GT ჯგუფი') || {}, tg = B.find(r => r.l === 'თეგეტა ჯგუფი') || {};
  const I = impStats(); const linesC = I.lines.map(l => ({ ...l, c: chg(l.y[I.py], l.y[I.ppy]) })).filter(l => l.y[I.ppy] > 5e6);
  const iUp = linesC.slice().sort((a, b) => b.c - a.c)[0], iDown = linesC.slice().sort((a, b) => a.c - b.c)[0];
  const NG = newsGT(); const det = DET();
  const fq = `${V0.qs[0] || ''}–${V0.qs[V0.qs.length - 1] || ''}`;
  const door = (h, t, nums, line, links, src) => `<div class="glass door"><a class="dh" href="${h}"><span class="dt">${t}</span><span class="arrow">→</span></a><div class="dn">${nums.map(([v, l, cls]) => `<div><div class="v${cls ? ' ' + cls : ''}">${v}</div><div class="l">${l}</div></div>`).join('')}</div><p class="dline">${line}</p><div class="dlinks">${links.map(([a, b]) => `<a href="${b}">${a}</a>`).join('')}</div>${src ? `<div class="dsrc">${mk(src[1])} ${esc(src[0])}</div>` : ''}</div>`;
  V().innerHTML = `<section class="hero home">
    <div class="hero-badge">GT Group · ბაზრის ანალიტიკა</div>
    <h1>GT Analyst</h1>
    <p class="muted">ხუთი წყარო ერთ ადგილას. თითოეული ცალკე იკითხება და ერთმანეთთან დაკავშირებულია. რომლით დავიწყოთ?</p>
    <div class="eq" aria-label="მთელი ბაზარი შედგება სახელმწიფო შესყიდვებისა და კერძო ბაზრისგან"><a href="#/tenders"><b>სახელმწიფო</b><span>ტენდერები</span></a><i>+</i><a href="#/vehicles"><b>კერძო</b><span>რეგისტრაცია და იმპორტი</span></a><i>=</i><a href="#/companies"><b>მთელი ბაზარი</b><span>ვინ ყიდის და სად დგას GT</span></a></div>
    <p class="dim small">ორი მხარე ერთად იკითხება, მაგრამ არ იკრიბება: სახელმწიფოს ნაყიდი მანქანაც რეგისტრაციაში ხვდება.</p>
  </section>
  <div class="weekstrip"><a href="#/tenders/upcoming"><b>${N(d7)}</b> ტენდერის ვადა 7 დღეში</a><a href="${link('/tenders/library', { read: 'new' })}"><b>${N(T.filter(t => t.read === 'new').length)}</b> ახალი ტენდერი</a><a href="#/vehicles"><b>${chgS(chg(reg, regP))}</b> პირველადი რეგისტრაცია, ${esc(V0.ly)} ${esc(fq)}</a><a href="#/news"><b>${N(NG.rel.length)}</b> სიახლე, რომელიც GT-ს ეხება</a><a href="#/watch"><b>${N(WL.get().length)}</b> ჩემს სიაში</a><a href="#/today"><b>☀</b> დღის მიმოხილვა</a></div>
  <div id="mybox"></div>
  <div class="doors">
    ${door('#/tenders', 'ტენდერები', [[share(gtW, gtB), `GT მოიგო / მონაწილეობდა, ${esc(yL)}`, 'gt'], [M(gtM), `GT-ის მოგებული თანხა, ${esc(yL)}`], [N(open), 'ღია ტენდერი ახლა']], `${N(T.length)} ტენდერი GT-ის 14 კატეგორიაში და კონტეინერებში, 2024–2026, ვინ მოიგო, რა ფასით და რა მოხდა მერე.`, [['მსგავსი ტენდერები', '#/tenders/similar'], ['ახალი და ვადები', '#/tenders/upcoming'], ['ფასები', '#/tenders/prices'], ['გეგმიდან ხელშეკრულებამდე', '#/tenders/pipeline']], ['პორტალი, წაკითხულია 19.12.2026', 'proposed'])}
    ${door('#/vehicles', 'ავტომობილების ბაზარი', [[N(reg), `პირველადი რეგისტრაცია, ${esc(V0.ly)} ${esc(fq)}`], [chgS(chg(reg, regP)), `წინა წლის იგივე კვარტლებთან`], [Math.round(gs.share * 100) + '%', `GT-ის ბრენდების წილი: ${N(gs.g)} / ${N(reg)}`, 'gt']], `${gtTop.map(b => `${esc(b.brand)} #${b.rank}`).join(', ')} ${esc(V0.ly)}-ის ბრენდებში. ${fFast[0] ? `ყველაზე მეტად ${esc(famName(fFast[0].f))} იზრდება (${chgS(fFast[0].c)}), ყველაზე მეტად ${esc(famName(fFast[fFast.length - 1].f))} იკლებს (${chgS(fFast[fFast.length - 1].c)}).` : ''}`, [['GT-ის ბრენდები ბაზარზე', link('/vehicles', { at: 'gtbrands' })], ['ტიპი × წელი', '#/vehicles'], ['ბრენდები', '#/brands']], ['police.ge, 2026 Q3-მდე', 'confirmed'])}
    ${door('#/companies', 'კომპანიები და კონკურენცია', [[M(g.money || 0), `GT ჯგუფი, ${esc(yL)}`, 'gt'], [M(tg.money || 0), `თეგეტა ჯგუფი, ${esc(yL)}`], [N(D.C.length), 'კომპანია ტენდერებში']], `${(g.money || 0) >= (tg.money || 0) ? 'GT ჯგუფი წინ არის' : 'თეგეტა ჯგუფი წინ არის'} ${esc(yL)}-ის მოგებულ თანხაში. ${(det.profiles || []).length ? `Detective-ის ${N(det.profiles.length)} პროფილი და ${N((det.reports || []).length)} ანგარიში.` : 'Detective-ის პროფილები ლეპტოპიდან მოდის.'}`, [['ვინ იგებს', '#/companies'], ['GT ჯგუფი', '#/company/' + encodeURIComponent('grp:GT ჯგუფი')], ['თეგეტა ჯგუფი', '#/company/' + encodeURIComponent('grp:თეგეტა ჯგუფი')], ['პირისპირ', '#/h2h'], ['შემსყიდველები', '#/buyers']], ['პორტალი და Detective', 'proposed'])}
    ${door('#/imports', 'იმპორტი და ვაჭრობა', [[USD(I.lines.reduce((s, l) => s + (l.y[I.py] || 0), 0)), `GT-ის მიმართულებები, ${esc(I.py)}`], [iUp ? chgS(iUp.c) : '—', iUp ? esc(iUp.l) : ''], [iDown ? chgS(iDown.c) : '—', iDown ? esc(iDown.l) : '']], `საქსტატის იმპორტი GT-ის ბიზნეს მიმართულებებად დალაგებული. ერთადერთი წყარო ტექნიკისთვის, რომელიც ნომერს არ იღებს.`, [['მიმართულებები', '#/imports'], ['ტრაქტორები: იმპორტი და რეგისტრაცია', link('/imports', { line: 'agri' })]], ['საქსტატი, ოქტ. 2026-მდე', 'confirmed'])}
    ${door('#/news', 'სიახლეები', [[N(NG.rel.length), 'ეხება GT-ს'], [N(NG.all.length), 'სათაური გადახედილი']], NG.rel.slice(0, 2).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title.slice(0, 80))}${x.title.length > 80 ? '…' : ''}</a>`).join('<br>') || 'ახალი ამბავი, რომელიც GT-ის ბრენდებს, კონკურენტებს ან შემსყიდველებს ეხება, ჯერ არ არის.', [['რა ეხება GT-ს', '#/news'], ['კონკურენტები', link('/news', { b: 'rival' })], ['შემსყიდველები', link('/news', { b: 'buyer' })]], ['10 საიტი, 19.12.2026; „GT-სთვის“ ჩვენი წაკითხვაა', 'reading'])}
    ${door('#/reports', 'ანგარიშები', [[N((det.reports || []).length), 'Detective-ის ანგარიში'], [N((det.profiles || []).length), 'კომპანიის პროფილი']], 'კომპანიების ანგარიშები (GT, თეგეტა), ტენდერების გრაფიკები და Excel, AI-სთვის ექსპორტი.', [['კომპანიების ანგარიშები', '#/reports'], ['ტენდერების ანგარიშები', '#/tenders/reports'], ['წყაროები', '#/sources']], ['Detective, საჯარო წყაროები', 'proposed'])}
  </div>
  <h2>სად ხვდება წყაროები ერთმანეთს</h2>
  <div class="grid3">${(() => { const a = I.H.get('8701'); const agr = y => V0.sumY(y, r => r.type.startsWith('AGR')); const y = I.py; return a && a.pc[y] ? `<a class="glass panel linkp" href="${link('/imports', { line: 'agri' })}"><h3>ტრაქტორები: შემოვიდა და დარეგისტრირდა</h3><p class="sentence">${esc(y)}: იმპორტი ${N(a.pc[y])} ცალი, პირველადი რეგისტრაცია ${N(agr(y))}. ${a.pc[y] > agr(y) ? 'შემოსული ტრაქტორების უმეტესობა ნომერს არ იღებს, ამიტომ ბაზრის ზომას იმპორტი უფრო კარგად აჩვენებს.' : ''}</p><p class="dim small">საშუალო ფასი ცალზე: ${esc(I.ppy)} ${USD(a.y[I.ppy] / a.pc[I.ppy])}, ${esc(y)} ${USD(a.y[y] / a.pc[y])}. ${mk('proposed')}</p></a>` : ''; })()}
  ${(() => { const b = br && br.list.find(x => x.brand === 'FORD'); const fw = D.GRPS ? null : null; void fw; const ft = (D.O || []).filter(o => brandKey(o.brand) === 'FORD' || brandKey(o.brand) === 'FORD TRUCKS'); const fwon = ft.filter(o => o.won).length; return b ? `<a class="glass panel linkp" href="#/brand/FORD"><h3>Ford და Ford Trucks: ბაზარი და ტენდერები</h3><p class="sentence">${esc(V0.ly)} ${esc(fq)}: ${N(b.vehicles)} პირველადი რეგისტრაცია (#${b.rank}). ტენდერებში ${N(ft.length)} შეთავაზება, ${N(fwon)} მოგება.</p><p class="dim small">რეგისტრაციაში შედის სხვა იმპორტიორების მანქანებიც, არა მხოლოდ GT-ის.</p></a>` : ''; })()}
  ${(() => { const nb = NG.rel.find(x => x.bucket === 'buyer'); const bl = nb && (nb.links || []).find(l => l.startsWith('buyer:')); const bn = bl && bl.slice(6); const ts = bn ? T.filter(t => t.buyer === bn) : []; return nb && ts.length ? `<a class="glass panel linkp" href="#/buyer/${encodeURIComponent(bn)}"><h3>სიახლე და შემსყიდველი</h3><p class="sentence">${esc(nb.title.slice(0, 90))}</p><p class="dim small">${esc(bn)}: ${N(ts.length)} ტენდერი, ${M(ts.reduce((s, t) => s + (t.con || 0), 0))} ხელშეკრულებებში, GT-მ მოიგო ${N(ts.filter(t => t.gt_won).length)}.</p></a>` : ''; })()}</div>`;
  drawMy();
};

function drawMy() {
  const box = $('#mybox'); if (!box) return; const my = MY.get(); const today = TODAY();
  const chips = `<div class="chips tight" role="group" aria-label="ჩემი მიმართულება">${SCOPES.map(s => `<button type="button" class="chip" data-my="${s.k}" aria-pressed="${my.includes(s.k)}">${esc(s.l)}</button>`).join('')}</div>`;
  if (!my.length) { box.innerHTML = `<div class="glass panel mypick"><h3>რომელ მიმართულებაზე მუშაობ?</h3><p class="dim small">აირჩიე ერთი ან რამდენიმე, და მთავარი გვერდი ზემოთ შენს ღია ტენდერებს, კვლევებს და ბაზარს აჩვენებს. არჩევანი ამ მოწყობილობაზე რჩება.</p>${chips}</div>`; }
  else {
    const S = SCOPES.filter(s => my.includes(s.k)); const mine = D.T.filter(t => inMy(t, my));
    const open = mine.filter(t => t.dl && t.dl >= today).sort((a, b) => a.dl.localeCompare(b.dl));
    const yN = new Date().getFullYear(); const leadT = r => S.some(s => s.m({ cat: r.cat, title: '', type: '' }) || (r.cat === VEH && ['cars', 'trucks'].includes(s.k)));
    const leads = [...researchLeads(yN), ...researchLeads(yN - 1)].filter(r => !r.done && leadT(r)).sort((a, b) => (b.money || 0) - (a.money || 0));
    const nw = mine.filter(isNew).length; const V0 = vehStats(); const I = impStats();
    const fams = [...new Set(S.flatMap(s => s.veh))]; const rA = V0.sameQ(V0.py, r => fams.some(f => String(r.type).startsWith(f + '-'))), rB = V0.sameQ(V0.ly, r => fams.some(f => String(r.type).startsWith(f + '-')));
    const il = [...new Set(S.map(s => s.imp).filter(Boolean))].map(k => I.lines.find(l => l.k === k)).filter(Boolean);
    const yL = D.years[D.years.length - 1]; const myY = mine.filter(t => t.year === yL); const gB = myY.filter(t => t.gt_bid).length, gW = myY.filter(t => t.gt_won).length;
    box.innerHTML = `<section class="glass panel my"><div class="phd"><h3>ჩემი მიმართულება: ${S.map(s => esc(s.l)).join(', ')}</h3><button type="button" class="btn small" id="myedit" aria-expanded="false">შეცვლა</button></div><div id="mychips" hidden>${chips}</div>
      <p class="finding">${N(open.length)} ღია ტენდერი, ${N(leads.length)} ბაზრის კვლევა ტენდერის გარეშე${VISIT.prev ? `, ${N(nw)} ახალი ტენდერი ბოლო ვიზიტის შემდეგ (${esc(fdate(VISIT.prev))})` : ''}. ${esc(yL)}-ში GT-მ აქ მოიგო ${share(gW, gB)}.</p>
      <div class="grid3"><div><h4>ღია ტენდერები</h4>${open.slice(0, 5).map(t => trow(t, `<span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span>`, t.buyer, M(t.est))).join('') || '<div class="dim small">ახლა ღია არ არის</div>'}${open.length > 5 ? `<a class="more small" href="${link('/tenders/library', { my: '1', status: undefined })}">ყველა →</a>` : ''}</div>
      <div><h4>მოდის: კვლევა, ტენდერი ჯერ არ არის</h4>${leads.slice(0, 5).map(r => `<a class="lrow two" href="#/buyer/${encodeURIComponent(r.buyer)}"><span class="tn">კვლევა</span><span class="lt"><span class="clamp1">${esc(r.buyer)}</span><span class="clamp1 dim small">${esc(r.cat)}${r.money ? ' · ' + M(r.money) : ''}</span></span></a>`).join('') || '<div class="dim small">არ არის</div>'}${leads.some(r => r.cat === VEH) ? '<p class="dim small">კვლევა კატეგორიის დონეზეა: ავტომობილების კვლევაში ტიპი არ ჩანს.</p>' : ''}</div>
      <div><h4>ბაზარი</h4>${fams.length && rA ? `<p class="small">პირველადი რეგისტრაცია (${esc(fams.map(famName).join(', '))}), ${esc(V0.ly)} ${esc(V0.qs[0] + '–' + V0.qs[V0.qs.length - 1])}: <b>${N(rB)}</b>${rA >= 100 && rB >= 100 ? ', ' + chgS(chg(rB, rA)) : ' <span class="dim">(ცოტაა: ამ ტიპების უმეტესობა პოლიციის ლექსიკონში სხვა ტიპად წერია)</span>'}</p>` : ''}${il.map(l => `<p class="small">იმპორტი, ${esc(l.l)}, ${esc(I.py)}: <b>${USD(l.y[I.py])}</b>, ${chgS(chg(l.y[I.py], l.y[I.ppy]))}</p>`).join('')}<p class="small"><a href="${link('/tenders/library', { my: '1' })}">ყველა ტენდერი ჩემს მიმართულებაში (${N(mine.length)}) →</a></p>${nw ? `<p class="small"><a href="${link('/tenders/library', { my: '1', nw: '1' })}">ახალი ბოლო ვიზიტის შემდეგ (${N(nw)}) →</a></p>` : ''}<p class="small"><a href="#/today">დღის მიმოხილვა →</a></p></div></div></section>`;
    $('#myedit').onclick = e => { const c = $('#mychips'); c.hidden = !c.hidden; e.target.setAttribute('aria-expanded', !c.hidden); };
  }
  box.querySelectorAll('[data-my]').forEach(b => b.onclick = () => { const cur = new Set(MY.get()); cur.has(b.dataset.my) ? cur.delete(b.dataset.my) : cur.add(b.dataset.my); MY.set([...cur]); drawMy(); if (MY.get().length) { const c = $('#mychips'); if (c) { c.hidden = false; $('#myedit').setAttribute('aria-expanded', 'true'); } } });
}

function tenderOverview() {
  const F = FACTS; const T = D.T; const today = new Date().toISOString().slice(0, 10);
  const newest = T.slice().sort((a, b) => String(b.ann).localeCompare(a.ann)).slice(0, 6);
  const due = T.filter(t => t.dl && t.dl >= today).sort((a, b) => a.dl.localeCompare(b.dl)).slice(0, 6);
  const gtW = T.filter(t => t.gt_won).sort((a, b) => String(b.ann).localeCompare(a.ann)).slice(0, 6);
  const gtBid = T.filter(t => t.gt_bid).length, gtWon = T.filter(t => t.gt_won).length;
  const money = T.reduce((s, t) => s + (t.con || 0), 0), gtMoney = T.filter(t => t.gt_won).reduce((s, t) => s + (t.con || 0), 0);
  const row = t => `<a class="lrow" href="#/tender/${encodeURIComponent(t.no)}"><span class="tn">${esc(t.no)}</span><span class="lt clamp1" title="${esc(TT2(t))}">${esc(TT(t))}</span><span class="lm">${M(t.est || t.con)}</span></a>`;
  const cats = groupSum(T, t => t.cat);
  return `
  ${(() => { const wk = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10); const d7 = T.filter(t => t.dl && t.dl >= today && t.dl <= wk).length; const nw = T.filter(t => t.read === 'new').length; const sig = researchLeads(new Date().getFullYear()).filter(r => !r.done).length; const wl = WL.get().length; return `<div class="weekstrip"><a href="#/tenders/upcoming"><b>${N(d7)}</b> ვადა 7 დღეში</a><a href="${link('/tenders/library', { read: 'new' })}"><b>${N(nw)}</b> ახალი ტენდერი</a><a href="#/tenders/upcoming"><b>${N(sig)}</b> ადრეული სიგნალი</a><a href="#/watch"><b>${N(wl)}</b> ჩემს სიაში</a></div>`; })()}
  <div class="kpis">
    <div class="glass kpi"><div class="v">${N(T.length)}</div><div class="l">ტენდერი, 2024–2026</div><div class="s">14 კატეგორია და კონტეინერები</div></div>
    <div class="glass kpi"><div class="v">${M(money)}</div><div class="l">ხელშეკრულებების თანხა</div><div class="s">${mk('proposed')}</div></div>
    <div class="glass kpi accent"><div class="v">${share(gtWon, gtBid)}</div><div class="l">GT-მ მოიგო / მონაწილეობდა</div><div class="s">ყველა წელი ერთად</div></div>
    <div class="glass kpi accent"><div class="v">${M(gtMoney)}</div><div class="l">GT-ის მოგებული თანხა</div><div class="s">${pct(gtMoney, money)}: ${M(gtMoney)} / ${M(money)}</div></div>
  </div>${bsrc('contracts', { mark: 'proposed', lim: 'lim-tend' })}
  <div class="grid3">
    <div class="glass panel"><div class="phd"><h3>უახლესი ტენდერები</h3><a class="more" href="#/tenders/library?sort=ann">ყველა →</a></div>${newest.map(row).join('')}</div>
    <div class="glass panel"><div class="phd"><h3>უახლოესი ვადები</h3><a class="more" href="#/tenders/upcoming">კალენდარი →</a></div>${due.map(t => `<a class="lrow" href="#/tender/${encodeURIComponent(t.no)}"><span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span><span class="lt clamp1" title="${esc(TT2(t))}">${esc(TT(t))}</span><span class="lm">${M(t.est)}</span></a>`).join('') || '<div class="dim">ბოლო ჩამოტვირთვაში ღია ვადა აღარ არის</div>'}</div>
    <div class="glass panel"><div class="phd"><h3>GT-ის ბოლო მოგებები</h3><a class="more" href="#/tenders/library?gtwon=true">ყველა →</a></div>${gtW.map(t => `<a class="lrow" href="#/tender/${encodeURIComponent(t.no)}"><span class="tn">${esc(t.no)}</span><span class="lt clamp1" title="${esc(TT2(t))}">${esc(TT(t))}</span><span class="lm gt">${M(t.con || t.est)}</span></a>`).join('')}</div>
  </div>
  <div class="grid2">
    <div class="glass panel"><div class="phd"><h3>GT წლების მიხედვით</h3><a class="more" href="#/tenders/reports">ანგარიშები →</a></div><div class="tablewrap"><table class="data"><thead><tr><th>წელი</th><th>ტენდერი</th><th>GT მონაწ.</th><th>GT მოიგო</th><th>GT თანხა</th><th>წილი თანხაში</th></tr></thead><tbody>${D.years.map(y => { const R = T.filter(t => t.year === y); const m = R.reduce((s, t) => s + (t.con || 0), 0); const gm = R.filter(t => t.gt_won).reduce((s, t) => s + (t.con || 0), 0); return `<tr><td><a href="${link('/tenders/library', { year: y })}">${esc(y)}</a></td><td class="num">${N(R.length)}</td><td class="num">${N(R.filter(t => t.gt_bid).length)}</td><td class="num">${N(R.filter(t => t.gt_won).length)}</td><td class="num">${M(gm)}</td><td class="num"><b>${pct(gm, m)}</b></td></tr>`; }).join('')}</tbody></table></div></div>
    <div class="glass panel"><div class="phd"><h3>ტენდერები GT-ის შეთავაზების გარეშე (თანხით)</h3><a class="more" href="${link('/tenders/library', { gtbid: 'false' })}">სია →</a></div>${bars(groupSum(T.filter(t => !t.gt_bid && t.winner), t => t.cat, t => t.con || 0).slice(0, 7).map(r => ({ ...r, h: link('/tenders/library', { cat: r.l, gtbid: 'false' }) })), { money: true })}<div class="sentence">დასრულებული ტენდერები, სადაც GT-ს შეთავაზება არ ჰქონდა.</div></div>
  </div>
  <h2>კატეგორიები: ხუთი პასუხი თითოეულზე</h2>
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
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ტენდერები']) + `<h1 class="pg">ტენდერები</h1>
    <p class="lead">სახელმწიფო შესყიდვები GT-ის კატეგორიებში: რა ცხადდება, ვინ იგებს, რა ფასად და რამდენი გვაქვს წაკითხული. ორშაბათის არეალი: GT-ის 14 კატეგორია და ნარჩენების კონტეინერები, 2024–2026.</p>
    ${tenderOverview()}
    <h2>ტენდერების რუკა და წაკითხვა</h2>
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
    if (window.innerWidth < 700) { $('#lib').innerHTML = `<div class="glass panel">${pr.map(t => `<div class="lcard"><div class="lc1"><a class="tn" href="#/tender/${encodeURIComponent(t.no)}">${esc(t.no)}</a>${starBtn(t.no)}</div><a class="lct clamp2" href="#/tender/${encodeURIComponent(t.no)}">${ndot(t)}${esc(TT(t))}</a><div class="dim small clamp1">${esc(t.buyer)}</div><div class="lc2"><span>${M(t.con || t.est)}</span><span>${esc(t.dl || t.ann || '')}</span>${t.gt_won ? '<span class="pill gt">GT მოიგო</span>' : t.gt_bid ? '<span class="pill">GT მონაწ.</span>' : ''}</div></div>`).join('') || '<div class="empty-state">ვერ მოიძებნა</div>'}</div><div class="pager">${N(total)} ტენდერი · გვერდი ${page + 1} / ${Math.max(1, Math.ceil(total / PS))} <button class="btn small" id="pp">‹</button><button class="btn small" id="pn">›</button></div>`;
      $('#pp').onclick = () => { if (page > 0) { page--; draw(); scrollTo(0, 0); } }; $('#pn').onclick = () => { if ((page + 1) * PS < total) { page++; draw(); scrollTo(0, 0); } };
      $('#xcsv').onclick = () => download('gt-analyst-tenders.csv', toCSV(rows, TCOLS)); $('#xai').onclick = () => aiExport(rows); return; }
    $('#lib').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr>${th('no', '№')}${th('title', 'დასახელება')}${th('buyer', 'შემსყიდველი')}${th('cat', 'კატეგორია')}${th('est', 'სავარ. ღირ.')}${th('ann', 'გამოცხ.')}${th('dl', 'ვადა')}${th('status', 'სტატუსი')}${th('bidders', 'მონ.')}${th('winner', 'გამარჯვებული')}${th('con', 'ხელშ.')}<th>GT</th>${th('read', 'წაკ.')}</tr></thead><tbody>
      ${pr.map(t => `<tr><td class="nowrap">${starBtn(t.no)}<a class="tn" href="#/tender/${encodeURIComponent(t.no)}">${esc(t.no)}</a></td><td class="tcell"><div class="clamp2" title="${esc(TT2(t))}">${ndot(t)}${esc(TT(t))}</div><div class="dim small">${t.works ? '<span class="pill warn">სამუშაოები</span> ' : ''}${esc(t.type)}</div></td><td>${esc(t.buyer)}</td><td>${esc(t.cat)}</td><td class="num">${M(t.est)}</td><td class="num">${esc(t.ann)}</td><td class="num">${esc(t.dl)}</td><td>${esc(t.status)}</td><td class="num">${N(t.bidders)}</td><td>${t.winner ? `<a href="#/company/${encodeURIComponent(t.winner_code || t.winner)}">${esc(t.winner)}</a>` : '—'}</td><td class="num">${M(t.con)}</td><td>${t.gt_won ? '<span class="pill gt">მოიგო</span>' : t.gt_bid ? '<span class="pill">მონაწ.</span>' : ''}</td><td>${readPill(t.read)}</td></tr>`).join('') || `<tr><td colspan="13" class="empty-state">ვერ მოიძებნა</td></tr>`}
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
  ${(() => { reannounced(); const r = D._reBy.get(t.no); return r ? `<div class="banner real">${r.from.no === t.no ? `ეს ტენდერი შეწყდა და ხელახლა გამოცხადდა: <a href="#/tender/${encodeURIComponent(r.to.no)}">${esc(r.to.no)}</a> (${esc(r.to.ann)})` : `ეს ხელახლა გამოცხადებული ტენდერია; წინა, შეწყვეტილი: <a href="#/tender/${encodeURIComponent(r.from.no)}">${esc(r.from.no)}</a> (${esc(r.from.ann)})`}. ${mk('proposed')}</div>` : ''; })()}${t.works ? `<div class="banner ph">ეს სამშენებლო სამუშაოა, არა ტექნიკის შესყიდვა. პორტალმა „${esc(t.cat)}“ კატეგორიაში ჩასვა, ამიტომ არეალშია, მაგრამ ფასებისა და მსგავსი ტენდერების სტატისტიკაში არ ითვლება.</div>` : ''}<div class="glass panel"><div class="card-head"><div><h1 class="pg tt" style="margin-top:0">${esc(TT(t))}</h1>${TT2(t) ? `<div class="tt-en" lang="${LANG.get() === 'en' ? 'ka' : 'en'}">${LANG.get() === 'en' ? 'ქართულად: ' : 'ორიგინალი: '}${esc(TT2(t))}</div>` : ''}<div class="muted">${starBtn(t.no)} ${esc(t.no)} <button class="btn tiny" onclick="navigator.clipboard&&navigator.clipboard.writeText('${esc(t.no)}');this.textContent='დაკოპირდა'">კოპირება</button> · ${t.buyer ? `<a href="#/buyer/${encodeURIComponent(t.buyer)}">${esc(t.buyer)}</a>` : ''}</div></div>
   <div>${mk(t.mark)} ${readPill(t.read)} ${t.url ? `<a class="btn small" href="${esc(t.url)}" target="_blank" rel="noopener">პორტალზე ნახვა ↗</a>` : `<a class="btn small" href="https://tenders.procurement.gov.ge/" target="_blank" rel="noopener">პორტალი ↗</a>`} <button type="button" class="btn small" onclick="print()" title="ერთი გვერდი, შეხვედრისთვის">ბეჭდვა</button></div></div>
   <div class="facts">${[['კატეგორია', `<a href="#/category/${encodeURIComponent(t.cat)}">${esc(t.cat)}</a>`], ['ტიპი', esc(t.type)], ['პროცედურა', esc(t.proc)], ['სტატუსი', esc(t.status)], ['გამოცხადდა', esc(t.ann)], ['ვადა', esc(t.dl) + (t.dl ? (() => { const d = Math.round((new Date(t.dl) - new Date(new Date().toISOString().slice(0, 10))) / 864e5); return d >= 0 ? ` <span class="pill warn">${d === 0 ? 'დღეს' : d + ' დღე'}</span>` : ''; })() : '')], ['სავარაუდო ღირებულება', M(t.est)], ['ხელშეკრულება', M(t.con)], ['მონაწილე', N(t.bidders)], ['გამარჯვებული', t.winner ? `<a href="#/company/${encodeURIComponent(t.winner_code || t.winner)}">${esc(t.winner)}</a>` : '—']].map(([l, v]) => `<div class="fact"><div class="l">${l}</div><div class="v">${v || '—'}</div></div>`).join('')}</div></div>
  <div class="glass panel"><h3>რა მოითხოვეს</h3>${placeholder('სპეციფიკაციის მოკლე შინაარსი, გამოცდილება, სერტიფიკატები, წარმოშობა, გარანტია, მიწოდების ვადა', 'შეივსება ტენდერის დოკუმენტების წაკითხვის ჩანაწერებიდან')}</div>
  <div class="glass panel"><h3>ვინ მონაწილეობდა</h3>${offs.length ? `<div class="tablewrap"><table class="data"><thead><tr><th>კომპანია</th><th>ფასი</th><th>ბრენდი / მოდელი</th><th>შედეგი</th><th>სერტიფიკატები</th></tr></thead><tbody>${offs.map(o => `<tr><td><a href="#/company/${encodeURIComponent(o.code || o.company)}">${esc(o.company)}</a>${isGTo(o) ? ' <span class="pill gt">GT</span>' : ''}</td><td class="num">${M(o.price)}</td><td>${brandLink(o.brand)} <span class="dim">${esc(o.model)}</span></td><td>${o.ok === false ? `<span class="pill bad">დისკვალიფიცირებული</span><div class="dim">${esc(DQ(o))}</div>` : o.company === t.winner ? '<span class="pill gt">გამარჯვებული</span>' : o.st ? esc(o.st) : o.ok ? 'კვალიფიცირებული' : '—'}</td><td class="dim">${esc(o.had)}${o.miss ? `<div style="color:#ffb3b3">აკლდა: ${esc(o.miss)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="dim">შეთავაზებები არ არის ჩაწერილი.</div>'}</div>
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
function idf() { if (D._idf) return D._idf; const df = new Map(); D.T.forEach(x => { new Set((x.title + ' ' + (x.ka || '') + ' ' + x.type).toLowerCase().split(/[^a-z0-9ა-ჰ]+/)).forEach(w => { if (w.length > 2) df.set(w, (df.get(w) || 0) + 1); }); }); const n = D.T.length; D._df = w => { let d = df.get(w); if (d == null) { d = 0; for (const [k, v] of df) if (k.startsWith(w)) d += v; } return d; }; D._idf = w => Math.log((n + 1) / (D._df(w) + 1)); return D._idf; }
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
  const textScore = x => { if (!words.length) return 0; const hay = (x.title + ' ' + (x.ka || '') + ' ' + x.type + ' ' + x.cat).toLowerCase(); return words.filter(q => hay.includes(q.w)).reduce((s, q) => s + q.k, 0) / wsum; };
  // learn the likely type from the best text matches
  let qtype = t && !undet(t) ? t.type : '';
  if (!qtype && words.length) { const top = D.T.filter(x => x.no !== (t && t.no) && !undet(x)).map(x => [x, textScore(x)]).filter(e => e[1] > .35).sort((a, b) => b[1] - a[1]).slice(0, 12); const tc = groupSum(top, e => e[0].type, e => e[1]); if (tc[0] && tc[0].v > .8) qtype = tc[0].l; }
  return D.T.filter(x => x.no !== (t && t.no) && (!x.works || (t && t.works))).map(x => {
    let s = 0; const why = [];
    if (qtype && x.type === qtype) { s += 35; why.push('იგივე პროდუქტის ტიპი'); } else if (t && x.cat === t.cat) s += 8;
    const ts = textScore(x); s += ts * 45; if (ts >= .45) why.push('სათაურში საერთო სიტყვები');
    if (qsize) { const xs = sizeOf(x.title); if (xs && xs.unit === qsize.unit) { const r = Math.abs(Math.log(xs.v / qsize.v)); const add = 20 * Math.max(0, 1 - r / .7); s += add; if (add > 12) why.push('მსგავსი ზომა: ' + D1(xs.v).replace(',0', '') + ' ' + qsize.unit.replace('m3', 'მ³').replace('t', 'ტ')); else s -= 6; } }
    if (t && t.est && x.est) s += 8 * (1 - Math.min(1, Math.abs(Math.log(x.est / t.est)) / 1.5));
    if (t && x.buyer === t.buyer) s += 4;
    if (x.winner) s += 4;
    return { x, s, why };
  }).filter(r => r.s > 32).sort((a, b) => b.s - a.s).map(r => ({ ...r.x, _s: Math.round(Math.min(99, r.s)), _why: r.why }));
}


const simCard = x => { const w = (D.offBy.get(x.no) || []).find(o => o.won); const res = x.gt_won ? '<span class="pill gt">GT მოიგო</span>' : x.gt_bid && x.winner ? '<span class="pill lost">GT წააგო</span>' : x.gt_bid ? '<span class="pill">GT მონაწილეობს</span>' : ''; return `<a class="glass simcard" href="#/tender/${encodeURIComponent(x.no)}"><div class="sc1"><b class="clamp2" title="${esc(TT2(x))}">${esc(TT(x))}</b><span class="score">${x._s}%</span></div><div class="sc2"><span class="tn">${esc(x.no)}</span><span>${esc(x.ann)}</span><span class="clamp1">${esc(x.buyer)}</span></div><div class="sc3"><span>გამარჯვებული: <b>${esc(x.winner || '—')}</b>${w && w.brand ? ` <span class="dim">(${esc(brandKey(w.brand))})</span>` : ''}</span><span>${x.con ? 'ხელშეკრულება ' + M(x.con) : w && w.price ? 'შეთავაზება ' + M(w.price) : ''}</span>${res}</div>${x._why && x._why.length ? `<div class="dim small">რატომ ჰგავს: ${x._why.map(esc).join(', ')}</div>` : ''}</a>`; };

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
     <div class="grid2"><div class="glass panel"><h3>GT-ის შედეგი მსგავს ტენდერებში ${mk(D.sample ? 'sample' : 'proposed')}</h3><div class="kpi"><div class="v">${gtb ? share(won, gtb) : '—'}</div><div class="l">GT-მ მოიგო ${won} / ${gtb} მსგავსი, სადაც მონაწილეობდა</div></div><div class="sentence">${rivals.length ? `ხშირი გამარჯვებული: ${esc(rivals[0].l)} (${rivals[0].v}-ჯერ).` : ''} ${prices.length ? `ხელშეკრულებების დიაპაზონი: ${M(prices[0])} – ${M(prices[prices.length - 1])}.` : ''} ეს შეფასებაა, არა დაპირება.</div></div>
     <div class="glass panel"><h3>ვინ იგებს მსგავსებში</h3>${bars(rivals.map(r => ({ l: r.l, v: r.v, x: "მოგება", gt: isGTn(r.l) })))}</div>
     <div class="glass panel"><h3>შეთავაზების ნაკრები: სერტიფიკატები</h3>${certs.length ? `<div class="chk">${certs.map(c => `<label><input type="checkbox"> ${esc(c.l)} <span class="dim">(${c.v})</span></label>`).join('')}</div>` : placeholder('სერტიფიკატების სია', 'იქ, სადაც შეთავაზების პაკეტი სრულად წაიკითხება')}</div></div>`;
  };
  $('#sgo').onclick = go; $('#stext').onkeydown = e => { if (e.key === 'Enter') go(); };
  if (params.no || params.q) go();
  else { const today = new Date().toISOString().slice(0, 10); const pickL = D.T.filter(t => t.dl && t.dl >= today).sort((a, b) => a.dl.localeCompare(b.dl)).slice(0, 8); $('#sres').innerHTML = `<div class="glass panel"><h3>დაიწყეთ ღია ტენდერით</h3><p class="dim small">აირჩიეთ ტენდერი, რომელზეც შეთავაზებას ამზადებთ. გვერდი აჩვენებს მსგავსებს, მოგების შანსს და მეტოქეებს.</p>${pickL.map(t => `<a class="lrow two" href="#/tenders/similar?no=${encodeURIComponent(t.no)}"><span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span><span class="lt"><span class="clamp1">${esc(TT(t))}</span><span class="clamp1 dim small">${esc(t.no)} · ${esc(t.buyer)}</span></span><span class="lm">${M(t.est)}</span></a>`).join('') || '<div class="dim">ღია ტენდერი არ არის</div>'}</div>`; }
};

// two-line tender row: left badge, title (1 line) + sub line, right value
const trow = (t, left, sub, right) => `<a class="lrow two" href="#/tender/${encodeURIComponent(t.no)}">${left}<span class="lt"><span class="clamp1" title="${esc(TT2(t))}">${ndot(t)}${esc(TT(t))}</span><span class="clamp1 dim small">${esc(sub || '')}</span></span><span class="lm">${right || ''}</span></a>`;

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
   <div class="glass panel"><h3>ვადების კალენდარი · ${MONTHS[now.getMonth()]} ${now.getFullYear()}</h3><div class="cal">${['ორ', 'სა', 'ოთ', 'ხუ', 'პა', 'შა', 'კვ'].map(d => `<div class="h">${d}</div>`).join('')}${'<div></div>'.repeat(off)}${Array.from({ length: days }, (_, i) => { const ds = `${ym}-${String(i + 1).padStart(2, '0')}`; const L = D.T.filter(t => t.dl === ds); return `<div class="d"><b>${i + 1}</b>${L.slice(0, 2).map(t => `<a class="ev" href="#/tender/${encodeURIComponent(t.no)}" title="${esc(TT(t))}">${esc(t.cat)}</a>`).join('')}${L.length > 2 ? `<span class="dim">+${L.length - 2}</span>` : ''}</div>`; }).join('')}</div></div>
   <div class="glass panel"><h3>ღია ტენდერები, უახლოესი ვადით</h3>${open.slice(0, 12).map(t => { const dd = Math.round((new Date(t.dl) - new Date(now.toISOString().slice(0, 10))) / 864e5); const sw = groupSum(similarTo(t).slice(0, 8).filter(x => x.winner), x => entityOf(x.winner, x.winner_code))[0]; return trow(t, `<span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span>`, `${dd <= 0 ? 'დღეს' : dd + ' დღე დარჩა'} · ${t.buyer}${sw ? ` · მსგავსებს ხშირად იგებს: ${sw.l} (${sw.v})` : ''}`, (t.gt_bid ? '<span class="pill gt">GT მონაწ.</span> ' : '') + M(t.est)); }).join('') || '<div class="dim">ღია ტენდერი არ არის ბოლო ჩამოტვირთვაში</div>'}</div>
   <div class="glass panel"><h3>შეწყვეტილი და ხელახლა გამოცხადებული (${N(cancelled.length)})</h3>${cancelled.slice(0, 12).map(t => trow(t, `<span class="tn">${esc(t.no)}</span>`, t.buyer, esc(t.status))).join('') || '<div class="dim">არ არის</div>'}${(() => { const R = reannounced(); return `<h3 style="margin-top:14px">ხელახლა გამოცხადდა (${N(R.length)}) ${mk('proposed')}</h3><p class="dim small">შეწყვეტილი ტენდერი და მოგვიანებით იმავე შემსყიდველის, იმავე კატეგორიის, ახლო სათაურის ტენდერი.</p>${R.slice(0, 8).map(r => `<div class="repair"><a class="tn" href="#/tender/${encodeURIComponent(r.from.no)}">${esc(r.from.no)}</a> <span class="dim">${esc(r.from.ann)}</span> → <a class="tn" href="#/tender/${encodeURIComponent(r.to.no)}">${esc(r.to.no)}</a> <span class="dim">${esc(r.to.ann)}</span>${r.to.winner ? ` · მოიგო ${esc(r.to.winner)}` : ''}<div class="clamp1 small">${esc(TT(r.to))}</div></div>`).join('')}`; })()}</div></div>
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
    let R = K.map(k => ({ k, t: tBy.get(pick(k, 'tender_no')) })).filter(({ k, t }) => (!y || String(pick(k, 'signed_date') || '').startsWith(y)) && (!q || [pick(k, 'supplier'), pick(k, 'tender_no'), pick(k, 'contract_no'), t && t.buyer, t && t.title, t && t.ka].join(' ').toLowerCase().includes(q)));
    if (so === 'value') R.sort((a, b) => (num(pick(b.k, 'value_gel')) || 0) - (num(pick(a.k, 'value_gel')) || 0));
    else if (so === 'due') R = R.filter(r => (pick(r.k, 'delivery_date') || '') >= today).sort((a, b) => String(pick(a.k, 'delivery_date')).localeCompare(String(pick(b.k, 'delivery_date'))));
    else R.sort((a, b) => String(pick(b.k, 'signed_date') || '').localeCompare(String(pick(a.k, 'signed_date') || '')));
    const sum = R.reduce((s, r) => s + (num(pick(r.k, 'value_gel')) || 0), 0);
    $('#kbody').innerHTML = `<p class="sentence">${N(R.length)} ხელშეკრულება, ჯამი ${M(sum)}${so === 'due' ? ' (მიწოდების ვადა დღეს ან მოგვიანებით)' : ''}.</p><div class="tablewrap" tabindex="0"><table class="data"><thead><tr><th>${so === 'due' ? 'მიწოდების ვადა' : 'ხელმოწერა'}</th><th>ტენდერი</th><th>შემსყიდველი</th><th>მომწოდებელი</th><th class="num">ღირებულება</th><th>${so === 'due' ? 'ხელმოწერა' : 'მიწოდება'}</th></tr></thead><tbody>${R.slice(0, 200).map(({ k, t }) => { const dd = pick(k, 'delivery_date'); const gt = isGTn(pick(k, 'supplier')); const sg = esc(pick(k, 'signed_date') || '—'); const dl = dd ? `${esc(dd)}${dd < today ? ' <span class="dim small">გავიდა</span>' : ''}` : '<span class="dim">—</span>'; return `<tr${gt ? ' class="gtrow"' : ''}><td>${so === 'due' ? `<b>${dl}</b>` : sg}</td><td class="tcell"><a class="tn" href="#/tender/${encodeURIComponent(pick(k, 'tender_no'))}">${esc(pick(k, 'tender_no'))}</a>${t ? `<div class="clamp1 small dim" title="${esc(TT2(t))}">${esc(TT(t))}</div>` : ''}</td><td class="small">${t ? `<a href="#/buyer/${encodeURIComponent(t.buyer)}">${esc(t.buyer)}</a>` : '—'}</td><td>${esc(pick(k, 'supplier'))}${gt ? ' <span class="pill gt">GT</span>' : ''}</td><td class="num">${M(num(pick(k, 'value_gel')))}</td><td>${so === 'due' ? sg : dl}</td></tr>`; }).join('')}</tbody></table></div>${R.length > 200 ? `<p class="dim small">ნაჩვენებია პირველი 200. დააზუსტეთ ძიება.</p>` : ''}`;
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
    $('#pbody').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr><th>ტიპი</th><th>შეთავაზება</th><th>მინ.</th><th>მედიანა</th><th>მაქს.</th><th>გამარჯვებულის მედიანა</th><th>GT-ის მედიანა</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.k)}</td><td class="num">${N(r.n)}</td><td class="num">${M(r.min)}</td><td class="num">${M(r.med)}</td><td class="num">${M(r.max)}</td><td class="num">${M(r.win)}</td><td class="num">${M(r.gt)}</td></tr>`).join('')}</tbody></table></div><div class="grid2" style="margin-top:14px"><div class="glass panel"><h3>ბრენდები: შეთავაზება და მოგება</h3>${(() => { const bw = new Map(); offs.forEach(o => { const k = brandKey(o.brand); if (!k) return; const r = bw.get(k) || { l: k, n: 0, w: 0 }; r.n++; if (o.won) r.w++; bw.set(k, r); }); const L = [...bw.values()].sort((a, b) => b.w - a.w || b.n - a.n).slice(0, 15); return L.length ? `<div class="tablewrap"><table class="data"><thead><tr><th>ბრენდი</th><th>შეთავაზება</th><th>მოგება</th><th>მოგების წილი</th></tr></thead><tbody>${L.map(r => `<tr><td><a href="#/brand/${encodeURIComponent(r.l)}">${esc(r.l)}</a></td><td class="num">${N(r.n)}</td><td class="num">${N(r.w)}</td><td class="num">${pctc(r.w, r.n)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="dim">ბრენდი არ არის მითითებული</div>'; })()}</div>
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
  ${(() => { const V2 = D.T.filter(t => t.cat === 'ავტოსატრანსპორტო საშუალებები' && (t.year === '2025' || t.year === '2026')); const vn = new Set(V2.map(t => t.no)); const gdq = D.O.filter(o => vn.has(o.no) && o.ok === false && D.grpOf(o.code) === 'GT ჯგუფი').length; const nog = V2.filter(t => !t.gt_bid); const wb = V2.filter(t => t.bidders); return `<div class="kpis"><div class="glass kpi"><div class="v">${N(gdq)}</div><div class="l">GT-ის დისკვალიფიკაცია, ავტომობილები 2025–26</div><div class="s">ექსპორტიდან, ${N(D.O.filter(o => vn.has(o.no) && D.grpOf(o.code) === 'GT ჯგუფი').length)} შეთავაზებიდან</div></div><div class="glass kpi"><div class="v">${N(nog.length)}</div><div class="l">ავტომობილის ტენდერი 2025–26 GT-ის შეთავაზების გარეშე</div><div class="s">${M(nog.reduce((s, t) => s + (t.con || 0), 0))} ხელშეკრულებებით</div></div><div class="glass kpi"><div class="v">${share(wb.filter(t => t.bidders === 1).length, wb.length)}</div><div class="l">ერთი მონაწილით (ავტომობილები 2025–26)</div><div class="s">${N(wb.filter(t => t.bidders === 1).length)} / ${N(wb.length)} ტენდერი</div></div></div>`; })()}
  ${sampleNote()}
  <div class="grid2"><div class="glass panel"><h3>დისკვალიფიკაციის მიზეზები (ყველა)</h3>${bars(groupSum(dq, reason))}<h3 style="margin-top:14px">GT</h3>${gtdq.length ? bars(groupSum(gtdq, reason), {}) : '<div class="dim">არ არის</div>'}</div>
  <div class="glass panel"><h3>დისკვალიფიკაციები</h3><p class="dim small">მიზეზი ოქმიდანაა, ქართულად თარგმნილი. ორიგინალი ტექსტი მიზეზზე მაუსის მიტანით ჩანს.</p>${dq.slice(0, 14).map(o => `<div style="margin:6px 0"><a class="tn" href="#/tender/${encodeURIComponent(o.no)}">${esc(o.no)}</a> · ${esc(o.company)} · <span class="dim clamp2" title="${esc(LANG.get() === 'en' ? (o.dqk || '') : o.dq)}">${esc(DQ(o))}</span></div>`).join('') || '<div class="dim">არ არის</div>'}</div>
  <div class="glass panel"><h3>ტენდერები GT-ის შეთავაზების გარეშე (${N(noGt.length)})</h3>${bars(groupSum(noGt, t => t.cat, t => t.con || t.est || 0).slice(0, 10).map(r => ({ ...r, h: link('/tenders/library', { cat: r.l, gtbid: 'false' }) })), { money: true })}</div>
  <div class="glass panel"><h3>წაგებული შეთავაზებები (${N(lost.length)})</h3>${(() => { const G = lost.map(t => { const o = D.offBy.get(t.no) || []; const g = o.filter(isGTo).map(x => x.price).filter(Boolean); const w = o.find(x => x.won) || o.find(x => x.company === t.winner); return g.length && w && w.price ? Math.min(...g) / w.price - 1 : null; }).filter(x => x != null && x > -0.5 && x < 2); return G.length >= 5 ? `<p class="finding">ფასი ცნობილია ${N(G.length)} წაგებულ ტენდერში. GT-ის შეთავაზება გამარჯვებულზე მედიანით +${pc1(med(G))} ძვირი იყო, ხოლო ${share(G.filter(x => x <= 0.03).length, G.length)} 3%-ის ფარგლებში იყო. ${G.filter(x => x < 0).length ? `${N(G.filter(x => x < 0).length)} შემთხვევაში GT უფრო იაფი იყო, მაგრამ მაინც წააგო: მიზეზი ოქმშია.` : ""}</p>` : ""; })()}${lost.slice(0, 12).map(t => { const offs = D.offBy.get(t.no) || []; const g = offs.find(o => isGTo(o)); const w = offs.find(o => o.company === t.winner); const gap = g && w && w.price ? Math.round((g.price / w.price - 1) * 100) : null; return `<div style="margin:6px 0"><a class="tn" href="#/tender/${encodeURIComponent(t.no)}">${esc(t.no)}</a> · მოიგო ${esc(t.winner)}${gap != null ? ` · ფასის სხვაობა ${gap > 0 ? '+' : ''}${gap}%` : ''}${g && g.ok === false ? ' · <span class="pill bad">GT დისკვალიფიცირებული</span>' : ''}</div>`; }).join('') || '<div class="dim">არ არის</div>'}</div></div>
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
  const xc = D.xc || []; const V0v = vehStats();
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ავტომობილების ბაზარი']) + `<h1 class="pg">ავტომობილების ბაზარი</h1><p class="lead">შსს-ის 7 ნაკრები (პირველადი რეგისტრაცია, აქტიური პარკი, იმპორტი, რე-ექსპორტი, ექსპორტი, მფლობელის შეცვლა, რეგისტრაციიდან მოხსნა), 2017 – 2026 Q3. პოლიციის მონაცემი, როგორც გამოქვეყნდა, დათვლილი GT Analyst-ის ტიპებით.</p>
  <div class="kpis"><div class="glass kpi"><div class="v">${N(P.register)}</div><div class="l">რეესტრში</div><div class="s">${esc(P.src)} ${mk('confirmed')}</div></div><div class="glass kpi"><div class="v">${P.live}</div><div class="l">რეალურად მოძრავი პარკი (შეფასება, დიაპაზონი)</div><div class="s">${mk('proposed')} <a href="${link('/limits', { at: 'lim-fleet' })}">რატომ დიაპაზონი</a></div></div>${byYear.length ? `<div class="glass kpi"><div class="v">${N(byYear[byYear.length - 1].v)}</div><div class="l">პირველადი რეგისტრაცია, ${lastY} (${lastQs.join(', ')})</div><div class="s">police.ge ${mk('confirmed')}</div></div>` : ''}<div class="glass kpi"><div class="v">${N(P.rows)}</div><div class="l">სტრიქონი, ${N(P.files)} ფაილი</div></div></div>
  ${fr.length ? `<div class="glass panel"><div class="phd"><h3>ბაზრის რუკა: ტიპი × წელი ${mk('confirmed')}</h3><div class="seg"><button data-vm="fr" class="${params.vm !== 'fleet' ? 'on' : ''}">პირველადი რეგისტრაცია</button><button data-vm="fleet" class="${params.vm === 'fleet' ? 'on' : ''}">აქტიური პარკი</button></div></div><div id="vsheet"></div></div>` : ''}
  ${(() => { const V0 = vehStats(); const R = V0.brandRows.filter(r => r.y >= 2021); const gtNames = [...new Set(R.flatMap(r => r.list.filter(b => b.gt).map(b => b.brand)))]; const rivals = (R[R.length - 1] || { list: [] }).list.filter(b => !b.gt).slice(0, 4).map(b => b.brand); const cell = (r, n) => { const b = r.list.find(x => x.brand === n); return b ? `${N(b.vehicles)} <span class="dim small">#${b.rank}</span>` : '<span class="dim small">ტოპ 30-ს გარეთ</span>'; }; return `<div class="glass panel" id="gtbrands"><h3>GT-ის ბრენდები ბაზარზე ${mk('confirmed')}</h3><div class="tablewrap" tabindex="0"><table class="data"><thead><tr><th>ბრენდი</th>${R.map(r => `<th class="num">${r.y}${r.y === V0.ly ? ' ' + esc(V0.qs[0] + '–' + V0.qs[V0.qs.length - 1]) : ''}</th>`).join('')}</tr></thead><tbody>${gtNames.map(n => `<tr class="gtrow"><td><a href="#/brand/${encodeURIComponent(brandKey(n))}">${esc(n)}</a></td>${R.map(r => `<td class="num">${cell(r, n)}</td>`).join('')}</tr>`).join('')}<tr><td><b>GT-ის ბრენდები ერთად</b></td>${R.map(r => { const g = V0.gtShare(r); return `<td class="num"><b>${N(g.g)}</b> <span class="dim small">${Math.round(g.share * 100)}%</span></td>`; }).join('')}</tr>${rivals.map(n => `<tr><td class="dim">${esc(n)}</td>${R.map(r => `<td class="num dim">${cell(r, n)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="dim small">პირველადი რეგისტრაციები, police.ge, ბრენდის ყველა იმპორტიორი ერთად (ოფიციალური დილერი და სხვა). პროცენტი = წილი წლის ყველა პირველად რეგისტრაციაში. IVECO, Shacman, New Holland, Case, Manitou ტოპ 30-ში არ ხვდება; მათი სურათი ტენდერებში და იმპორტშია.</p>${bsrc('police', { period: 'რეგისტრაციის წელი; ბოლო წელი Q1–Q3' })}</div>`; })()}
  ${fr.length ? (() => { const qa = []; years.filter(y => y >= lastY - 2).forEach(y => ['Q1', 'Q2', 'Q3', 'Q4'].forEach(q => { const v = fr.filter(r => r.year === y && r.quarter === q).reduce((a, r) => a + (r.vehicles || 0), 0); if (v) qa.push({ l: `${String(y).slice(2)} ${q}`, v, y, q, dv: y === 2025 && q === 'Q4', tag: y === 2025 && q === 'Q4' ? 'გამოთვ.' : y === 2026 && q === 'Q2' ? 'აქციზი' : '', tagT: y === 2025 && q === 'Q4' ? 'გამოთვლილია: წლიური მინუს Q1–Q3' : y === 2026 && q === 'Q2' ? '2026 წლის აპრილის აქციზი; მონაცემში ერთი კვარტლის დაგვიანებით ჩანს' : '' }); }));
    const b25 = byYear.find(b => +b.l === lastY - 1), b23 = byYear.find(b => +b.l === lastY - 3), b17 = byYear[0];
    const sq = V0v.sameQ(V0v.ly), sqp = V0v.sameQ(V0v.py);
    return `<div class="glass panel"><h3>პირველადი რეგისტრაციები კვარტლების მიხედვით</h3><p class="finding">${esc(lastY)} ${esc(lastQs[0])}–${esc(lastQs[lastQs.length - 1])}: ${N(sq)} ავტომობილი, ${chgS(chg(sq, sqp))} წინა წლის იგივე კვარტლებთან. ბაზარი ${b23 && b25 ? (Math.abs(chg(b25.v, b23.v)) <= 5 ? `${esc(String(lastY - 3))}-დან თითქმის არ იცვლება (${N(b23.v)} → ${N(b25.v)} წელიწადში)` : `${esc(String(lastY - 3))}-დან ${chgS(chg(b25.v, b23.v))} შეიცვალა`) : ''}.</p>${colChart(qa, { fmt: v => D1(v / 1000).replace(',0', ''), unit: 'ათასი ავტომობილი; ზოლიანი სვეტი გამოთვლილია', lHead: 'კვარტალი', vHead: 'ავტომობილი' })}${bsrc('police', { lim: 'lim-q4', cov: '2025 Q4 ' + MKL.derived.toLowerCase() })}</div>
  <div class="grid2"><div class="glass panel"><h3>პირველადი რეგისტრაციები წლების მიხედვით</h3><p class="finding">${b17 && b25 ? `${esc(b17.l)}-დან ${esc(b25.l)}-მდე ${N(b17.v)} → ${N(b25.v)} წელიწადში.` : ''} ბოლო სვეტი ნაწილობრივი წელია (${esc(lastQs.join(', '))}).</p>${colChart(byYear.map(b => ({ ...b, hl: String(b.l) === String(lastY) })), { unit: 'ათასი ავტომობილი', fmt: v => N(v / 1000), lHead: 'წელი', vHead: 'ავტომობილი' })}${bsrc('police', { lim: 'lim-new', period: 'რეგისტრაციის წელი' })}</div>`; })() + `
  <div class="glass panel"><h3>${lastY}: ტიპების მიხედვით</h3><p class="finding">${byType[0] ? `${esc(byType[0].l)}: ${share(byType[0].v, byYear[byYear.length - 1].v)} ${esc(lastY)}-ის რეგისტრაციებიდან.` : ''}</p>${bars(byType)}${bsrc('police')}</div>
  ${ty ? `<div class="glass panel"><h3>ტოპ ბრენდები, ${ty}</h3><p class="finding">${(top[ty] || [])[0] ? `${esc(top[ty][0].brand)} პირველია ${N(top[ty][0].vehicles)} რეგისტრაციით.` : ''} მწვანე ზოლი: GT-ის ბრენდი.</p>${bars((top[ty] || []).slice(0, 15).map(b => ({ l: b.brand, v: b.vehicles, gt: gtBrands.test(b.brand), h: TB.has(brandKey(b.brand)) ? '#/brand/' + encodeURIComponent(brandKey(b.brand)) : '' })))}<div class="sentence">ბმული ბრენდზე: მისი ისტორია სახელმწიფო ტენდერებში. რეგისტრაციაში სხვა იმპორტიორების მანქანებიც შედის.</div>${bsrc('police', { period: 'რეგისტრაციის წელი' })}</div>` : ''}
  ${fleetT.length ? `<div class="glass panel"><h3>აქტიური პარკი ტიპების მიხედვით, ${esc(fd)}</h3><p class="finding">რეესტრი აჩვენებს ყველა აღრიცხულს, მათ შორის დიდი ხნის გაჩერებულს. რეალური პარკი ნაკლებია.</p>${bars(fleetT)}${bsrc('fleet', { lim: 'lim-fleet' })}</div>` : ''}</div>` : placeholder('პოლიციის შეჯამება', 'ექსპორტში არ არის')}
  <div class="glass panel"><h3>სახელმწიფო და ბაზარი: შეუსაბამობები (${N(xc.length || FACTS.cross.total)}) ${mk('proposed')}</h3>${xc.length ? bars(groupSum(xc, x => XK(x.kind))) + `<div class="tablewrap" style="max-height:320px;margin-top:10px"><table class="data"><thead><tr><th>ტიპი</th><th>კვარტალი</th><th>რაოდენობა</th><th>დეტალი</th></tr></thead><tbody>${xc.slice(0, 60).map(x => `<tr><td>${esc(x.type_or_group)}</td><td>${esc(x.quarter)}</td><td class="num">${N(x.size)}</td><td class="dim">${esc(XD(x.detail))}</td></tr>`).join('')}</tbody></table></div>` : ''}<div class="sentence">ძირითადად ნაგავმზიდები და ავტობუსები: მოდელების სიის ხარვეზი.</div>${bsrc('mix', { mark: 'proposed', period: 'ტენდერის მიწოდების კვარტალი და რეგისტრაციის კვარტალი' })}</div>
`;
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
  V().innerHTML = crumbs(['მთავარი', '#/'], ['კომპანიები და კონკურენცია']) + `<h1 class="pg">კომპანიები და კონკურენცია</h1><p class="lead">ყველა მონაწილე, გამარჯვებული და შემსყიდველი ერთ გვერდზე. ბიბლიოთეკაში ${N(FACTS.library.companies)} კომპანიაა (${N(FACTS.library.multi)} რამდენიმე წერილობით).</p>${(() => { const det = DET(); const R = det.reports || []; const P = det.profiles || []; return `<div class="glass panel"><div class="phd"><h3>ანგარიშები და პროფილები</h3><a class="more" href="#/reports">ყველა ანგარიში და პროფილი →</a></div><div class="tiles">${R.map(r => `<a class="glass tile" href="#/report/${encodeURIComponent(r.id)}"><div class="t">${esc(r.title)}</div><div class="d">${esc(r.company || '')}${r.date ? ' · ' + esc(r.date) : ''}</div></a>`).join('')}<a class="glass tile" href="#/reports"><div class="t">Detective-ის პროფილები</div><div class="d">${N(P.length)} პროფილი: ჯგუფები, ბრენდები, კომპანიები</div></a><a class="glass tile" href="#/brands"><div class="t">ბრენდები</div><div class="d">ვინ რა ბრენდით მონაწილეობს და რეგისტრაციები</div></a></div></div>`; })()}
  <div class="glass panel"><div class="phd"><h3>ვინ იგებს</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><select id="bdy" aria-label="წელი"><option value="">ყველა წელი</option>${D.years.map(y => `<option${y === f.y ? ' selected' : ''}>${esc(y)}</option>`).join('')}</select><select id="bdc" aria-label="კატეგორია"><option value="">ყველა კატეგორია</option>${D.cats.map(c => `<option${c === f.c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div></div><div id="bdout"></div></div>
  ${sampleNote()}
  <div style="display:flex;gap:10px;margin:10px 0;flex-wrap:wrap"><input id="cs" placeholder="კომპანიის ძიება (სახელი ან კოდი)" value="${esc(f.s || '')}" style="flex:1;min-width:240px"><a class="btn" href="#/h2h">პირისპირ შედარება</a><a class="btn" href="#/buyers">შემსყიდველები</a></div><div id="cl"></div>
  <div class="tiles">${[['მომწოდებლების რუკა', 'რომელი კომპანია რომელ ბრენდს ყიდის'], ['კონკურენციის მიმოხილვა', 'ყოველკვირეული გვერდი თითო მეტოქეზე']].map(([t, d]) => `<div class="glass tile soon"><div class="t">${t}</div><div class="d">${d}</div><div style="margin-top:8px">${mk('ph')}</div></div>`).join('')}</div>`;
  const draw = () => {
    const s = (f.s || '').toLowerCase(); const L = D.C.filter(c => !s || (c.name + ' ' + c.code).toLowerCase().includes(s)).slice(0, 200);
    $('#cl').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr><th>კომპანია</th><th>კოდი</th><th>მონაწილეობა</th><th>მოგება</th><th>მოგებული თანხა</th><th>დისკვ.</th><th>კატეგორიები</th></tr></thead><tbody>${L.map(c => `<tr><td><a href="#/company/${encodeURIComponent(c.key)}">${esc(c.name)}</a></td><td class="dim">${esc(c.code)}</td><td class="num">${N(c.bids)}</td><td class="num">${N(c.wins)}</td><td class="num">${M(c.money)}</td><td class="num">${N(c.dq)}</td><td class="dim">${[...c.cats].slice(0, 3).map(esc).join(', ')}</td></tr>`).join('')}</tbody></table></div>`;
  };
  const drawB = () => { const R = D.T.filter(t => (!f.y || t.year === f.y) && (!f.c || t.cat === f.c)); const B = board(R).filter(r => r.wins).slice(0, 10); const tot = R.reduce((s, t) => s + (t.con || 0), 0);
    $('#bdout').innerHTML = `<div class="tablewrap"><table class="data"><thead><tr><th>კომპანია ან ჯგუფი</th><th>მოგება / მონაწილეობა</th><th>მოგების წილი</th><th>ხელშეკრულებების თანხა</th><th>წილი თანხაში</th></tr></thead><tbody>${B.map(r => `<tr class="${r.gt ? 'gtrow' : ''}"><td><a href="#/company/${encodeURIComponent(D.cBy.has('grp:' + r.l) ? 'grp:' + r.l : ((D.C.find(x => x.name === r.l) || {}).key || r.l))}">${r.gt ? '<b>' + esc(r.l) + '</b>' : esc(r.l)}</a></td><td class="num">${N(r.wins)} / ${N(r.bids)}</td><td class="num">${pctc(r.wins, r.bids)}</td><td class="num">${M(r.money)}</td><td class="num">${pct(r.money, tot)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty-state">გამარჯვებული არ არის</td></tr>'}</tbody></table></div><div class="sentence">${N(R.length)} ტენდერი, ხელშეკრულებები ${M(tot)}. GT და თეგეტა ჯგუფებად ითვლება (ექსპორტის ჯგუფის ველით), დანარჩენი კომპანიებად. მოგება ითვლის გამარჯვებულ შეთავაზებებს, მათ შორის ჯერ ხელმოუწერელს.</div>`; };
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
  V().innerHTML = crumbs(['მთავარი', '#/'], ['კომპანიები', '#/companies'], [c.name]) + `<h1 class="pg">${esc(c.name)}</h1><div class="muted">${c.isGroup ? `ჯგუფი: ${c.members.map(x => `<a href="#/company/${encodeURIComponent(x.key)}">${esc(x.name)}</a>`).join(', ')} (ექსპორტის ჯგუფის ველი)` : 'კოდი ' + esc(c.code || '—') + (c.group ? ` · <a href="#/company/${encodeURIComponent('grp:' + c.group)}">${esc(c.group)}</a>` : '')}</div>${sampleNote()}${c.code === '200119923' ? `<div class="banner real">ეს გვერდი მხოლოდ ამ იურიდიულ პირს აჩვენებს. GT ჯგუფის ყველა კომპანია ერთად: მოიგო ${N(D.T.filter(t => t.gt_won).length)}, მონაწილეობდა ${N(D.T.filter(t => t.gt_bid).length)} (მთავარი გვერდის რიცხვები).</div>` : ''}
  <div class="kpis"><div class="glass kpi"><div class="v">${N(c.bids)}</div><div class="l">მონაწილეობა</div></div><div class="glass kpi"><div class="v">${N(c.wins)}</div><div class="l">მოგება</div></div><div class="glass kpi"><div class="v">${share(c.wins, c.bids || c.wins)}</div><div class="l">მოგება / მონაწილეობა</div></div><div class="glass kpi"><div class="v">${M(c.money)}</div><div class="l">მოგებული თანხა</div></div><div class="glass kpi"><div class="v">${N(c.dq)}</div><div class="l">დისკვალიფიკაცია</div></div></div>
  <div class="grid2"><div class="glass panel"><h3>მოგებული თანხა წლების მიხედვით</h3><p class="finding">${byYear.filter(y => y.v).map(y => `${esc(y.l)}: ${M(y.v)}`).join(' · ') || 'მოგებული ხელშეკრულება ჯერ არ არის.'}</p>${colChart(byYear, { money: true, lHead: 'წელი', vHead: 'მოგებული თანხა' })}${bsrc('contracts', { mark: 'proposed', period: 'ტენდერის გამოცხადების წელი' })}</div><div class="glass panel"><h3>ჩვეული მეტოქეები</h3>${bars(rivals.map(r => ({ ...r, h: '#/company/' + encodeURIComponent((D.C.find(x => x.name === r.l) || {}).key || r.l) })))}</div>
  <div class="glass panel"><h3>ბრენდები, რომლებიც შესთავაზა</h3>${(() => { const bs = groupSum(D.O.filter(o => o.brand && (c.isGroup ? D.grpOf(o.code) === c.name : (o.code || o.company) && (o.code === c.code || o.company === c.name))), o => brandKey(o.brand)).slice(0, 12); return bs.length ? bars(bs.map(b => ({ ...b, x: 'შეთავ.', h: '#/brand/' + encodeURIComponent(b.l) }))) : '<div class="dim">—</div>'; })()}</div><div class="glass panel"><h3>ჯგუფი, ფინანსები, სიახლეები</h3>${placeholder('ჯგუფის ხე, Reportal-ის ანგარიშები, სიახლეები', 'სრული პროფილი ჯერ მხოლოდ GT-სა და თეგეტაზეა (Detective); მფლობელების სახელები საიტზე არ ჩანს, მხოლოდ კომპანიები')}</div></div>
  <div class="glass panel"><div class="phd"><h3>ტენდერები (${N(ts.length)})</h3>${c.isGroup ? '' : `<a class="more" href="${link('/tenders/library', { sup: c.code || c.name })}">ბიბლიოთეკაში →</a>`}</div>${ts.slice(0, 25).map(t => trow(t, `<span class="tn">${esc(t.no)}</span>`, `${t.buyer} · ${t.ann || ''}`, isW(t) ? '<span class="pill gt">მოიგო</span>' : '<span class="pill">მონაწ.</span>')).join('')}${ts.length > 25 ? `<div class="dim small" style="margin-top:8px">ნაჩვენებია 25 / ${N(ts.length)}. სრული სია ბიბლიოთეკაშია.</div>` : ''}</div>` + companyChannels(c, D.O.filter(o => c.isGroup ? D.grpOf(o.code) === c.name : (o.code === c.code || o.company === c.name)));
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
  $('#hh').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr><th></th>${cs.map(c => `<th>${esc(c.name)}</th>`).join('')}</tr></thead><tbody>${[['მონაწილეობა', c => N(c.bids)], ['მოგება', c => N(c.wins)], ['მოგების წილი', c => pctc(c.wins, c.bids || c.wins)], ['მოგებული თანხა', c => M(c.money)], ['დისკვალიფიკაცია', c => N(c.dq)], ['ერთად შეხვედრისას მოიგო', c => N(met.filter(t => c.wonT && c.wonT.has(t.no)).length)]].map(([l, fn]) => `<tr><td>${l}</td>${cs.map(c => `<td class="num">${fn(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  ${(() => { const pOf = (c, no) => { const L = (D.offBy.get(no) || []).filter(o => c.isGroup ? D.grpOf(o.code) === c.name : (o.code && o.code === c.code) || o.company === c.name).map(o => o.price).filter(Boolean); return L.length ? Math.min(...L) : null; };
    const R = met.map(t => ({ t, p: cs.map(c => pOf(c, t.no)), w: cs.find(c => c.wonT && c.wonT.has(t.no)) }));
    const both = cs.length === 2 ? R.filter(r => r.p[0] && r.p[1]) : []; const cheaper = both.filter(r => r.p[1] < r.p[0]).length;
    return `<div class="glass panel"><h3>ტენდერები, სადაც შეხვდნენ (${N(met.length)})</h3>${cs.length === 2 && both.length ? `<p class="finding">${esc(cs[1].name)} უფრო იაფი იყო ${share(cheaper, both.length)} შეხვედრაში, სადაც ორივე ფასი ცნობილია. ${esc(cs[0].name)} მოიგო ${N(R.filter(r => r.w === cs[0]).length)}, ${esc(cs[1].name)} ${N(R.filter(r => r.w === cs[1]).length)}.</p>` : ''}<div class="tablewrap" tabindex="0"><table class="data"><thead><tr><th>ტენდერი</th>${cs.map(c => `<th class="num">${esc(c.name)}</th>`).join('')}${cs.length === 2 ? '<th class="num">სხვაობა</th>' : ''}<th>მოიგო</th></tr></thead><tbody>${R.slice(0, 60).map(r => `<tr><td style="max-width:360px"><a class="tn" href="#/tender/${encodeURIComponent(r.t.no)}">${esc(r.t.no)}</a><div class="dim small clamp1">${esc(r.t.buyer)} · ${esc(r.t.ann || '')}</div></td>${r.p.map((p, k) => `<td class="num${r.w === cs[k] ? ' gtc' : ''}">${p ? M(p) : '—'}</td>`).join('')}${cs.length === 2 ? `<td class="num">${r.p[0] && r.p[1] ? (r.p[1] >= r.p[0] ? '+' : '') + pc1(r.p[1] / r.p[0] - 1) : '—'}</td>` : ''}<td class="small">${r.w ? esc(r.w.name) : esc(r.t.winner || '—')}</td></tr>`).join('')}</tbody></table></div><p class="dim small">ფასი: კომპანიის ყველაზე დაბალი შეთავაზება ამ ტენდერში. სხვაობა: მეორე კომპანიის ფასი პირველთან.</p>${bsrc('tenders', { mark: 'proposed' })}</div>`; })()}`;
};

/* ---------- Imports ---------- */
const HS_KA = {"2710": "ნავთობი და ნავთობპროდუქტები", "3102": "აზოტოვანი სასუქები", "3403": "საპოხი საშუალებები", "3819": "სამუხრუჭე სითხეები", "3820": "ანტიფრიზი და ყინულსაწინააღმდეგო სითხეები", "3923": "პლასტმასის შესაფუთი ნაწარმი და სახურავები", "3924": "პლასტმასის საყოფაცხოვრებო ნაწარმი", "3925": "პლასტმასის სამშენებლო ნაწარმი", "3926": "სხვა პლასტმასის ნაწარმი", "4011": "ახალი რეზინის საბურავები", "4012": "აღდგენილი ან ნახმარი საბურავები", "7308": "ფოლადის კონსტრუქციები და მათი ნაწილები", "7309": "ფოლადის რეზერვუარები და ავზები (300 ლ+)", "7310": "ფოლადის ავზები და კონტეინერები (300 ლ-მდე)", "7326": "სხვა ფოლადის ნაწარმი", "8407": "ბენზინის ძრავები", "8408": "დიზელის ძრავები", "8409": "ძრავის ნაწილები", "8421": "ცენტრიფუგები და ფილტრები", "8422": "ჭურჭლის სარეცხი და შესაფუთი მანქანები", "8424": "შესხურების და გამფრქვევი მოწყობილობები", "8426": "ამწეები და ამწიანი მანქანები", "8427": "ჩანგლიანი დამტვირთველები", "8428": "ასაწევი და დამტვირთავი მოწყობილობები", "8429": "ბულდოზერები, გრეიდერები, ექსკავატორები", "8430": "სხვა მიწის სამუშაო და საბურღი ტექნიკა", "8431": "ამწე და მიწის ტექნიკის ნაწილები", "8432": "ნიადაგის დასამუშავებელი ტექნიკა", "8433": "სამკალი და სალეწი ტექნიკა", "8435": "ღვინის წნეხები", "8436": "სხვა სასოფლო-სამეურნეო ტექნიკა", "8479": "სპეციალური მანქანები და მოწყობილობები", "8507": "აკუმულატორები", "8537": "ელექტრო ფარები და პანელები", "8539": "ნათურები", "8541": "დიოდები, LED და მზის ელემენტები", "8609": "სატრანსპორტო კონტეინერები", "8701": "ტრაქტორები და საწევრები", "8704": "სატვირთო ავტომობილები", "8705": "სპეციალური დანიშნულების ავტომობილები", "8708": "ავტომობილის ნაწილები", "8716": "მისაბმელები", "8903": "იახტები და ნავები", "8906": "სხვა გემები", "8907": "ტივები და ცურვის სხვა საშუალებები", "9032": "ავტომატური რეგულატორები", "9405": "სანათები", "9506": "სპორტული ინვენტარი"};
const hsName = r => { const h = String(pick(r, 'hs', 'hs_heading') || ''); return HS_KA[h] ? `${h} ${HS_KA[h]}` : (pick(r, 'name', 'label') || h); };
PAGES.imports = (parts, params = {}) => {
  const I = impStats(); const V0 = vehStats();
  if (!I.years.length) { V().innerHTML = crumbs(['მთავარი', '#/'], ['იმპორტი']) + placeholder('იმპორტის ცხრილი', 'საქსტატის შეჯამება ექსპორტით შემოვა'); return; }
  const { ly, py, ppy, years } = I; const sel = I.lines.find(l => l.k === params.line) || I.lines[0];
  const lastM = 'ოქტომბრამდე';
  const tenderBy = y => D.T.filter(t => t.cat === sel.cat && t.year === String(y)).reduce((s, t) => s + (t.con || 0), 0);
  const regBy = y => V0.sumY(y, r => sel.veh.some(f => r.type.startsWith(f + '-')));
  const hasPc = sel.heads.filter(h => Object.keys(h.pc).length);
  V().innerHTML = crumbs(['მთავარი', '#/'], ['იმპორტი და ვაჭრობა']) + `<h1 class="pg">იმპორტი და ვაჭრობა</h1><p class="lead">საქსტატის იმპორტი (${esc(years[0])} – ${esc(ly)} ${lastM}), დალაგებული GT-ის ბიზნეს მიმართულებებად. ტექნიკა, რომელიც ნომერს არ იღებს, მხოლოდ აქ ჩანს.</p>
  <div class="glass panel"><h3>მიმართულებები ${mk('confirmed')}</h3><div class="tablewrap" tabindex="0"><table class="data"><thead><tr><th>მიმართულება</th><th>GT-ის ბრენდები</th><th class="num">${ppy}</th><th class="num">${py}</th><th class="num">ცვლ.</th><th class="num">${ly} (${lastM})</th></tr></thead><tbody>${I.lines.map(l => `<tr${l === sel ? ' class="gtrow"' : ''}><td><a href="${link('/imports', { line: l.k })}">${esc(l.l)}</a></td><td class="small dim">${esc(l.brands)}</td><td class="num">${USD(l.y[ppy])}</td><td class="num">${USD(l.y[py])}</td><td class="num">${chgS(chg(l.y[py], l.y[ppy]))}</td><td class="num">${USD(l.y[ly])}</td></tr>`).join('')}</tbody></table></div><p class="dim small">აშშ დოლარში, საბაჟო ღირებულება. ნავთობპროდუქტები (2710) და სხვა პოზიციები, რომლებიც GT-ის მიმართულებას არ ეკუთვნის, ქვემოთაა.</p></div>
  <h2>${esc(sel.l)}</h2>
  <div class="grid2"><div class="glass panel"><h3>იმპორტი წლების მიხედვით</h3><p class="finding">${esc(py)}: ${USD(sel.y[py])}, ${chgS(chg(sel.y[py], sel.y[ppy]))} ${esc(ppy)}-თან. ${sel.y[years[0]] ? `${esc(years[0])}-ში იყო ${USD(sel.y[years[0]])}.` : ''}</p>${colChart(years.map(y => ({ l: String(y), v: sel.y[y] || 0, hl: y === ly })), { fmt: v => D1(v / 1e6).replace(',0', ''), unit: `მლნ $; ${ly} ${lastM}`, lHead: 'წელი', vHead: 'იმპორტი, $' })}${bsrc('geostat', { mark: sel.k === 'waste' ? 'ceiling' : 'confirmed', lim: sel.k === 'waste' ? 'lim-waste' : 'lim-imp' })}</div>
  <div class="glass panel"><h3>სასაქონლო პოზიციები</h3><div class="tablewrap" tabindex="0"><table class="data"><thead><tr><th>პოზიცია</th><th class="num">${py}</th><th class="num">ცვლ.</th>${hasPc.length ? `<th class="num">ცალი ${py}</th><th class="num">$ ცალზე</th>` : ''}</tr></thead><tbody>${sel.heads.map(h => `<tr><td>${esc(h.name)}</td><td class="num">${USD(h.y[py])}</td><td class="num">${chgS(chg(h.y[py], h.y[ppy]))}</td>${hasPc.length ? `<td class="num">${h.pc[py] ? N(h.pc[py]) : '—'}</td><td class="num">${h.pc[py] ? USD(h.y[py] / h.pc[py]).replace(' ათ.', ' ათ.') : '—'}</td>` : ''}</tr>`).join('')}</tbody></table></div>${bsrc('geostat', { mark: sel.k === 'waste' ? 'ceiling' : 'confirmed', period: 'კალენდარული წელი, საბაჟო ღირებულება' })}</div></div>
  ${(sel.cat || sel.veh.length) ? `<div class="glass panel"><h3>იგივე მიმართულება სხვა წყაროებში</h3><div class="tablewrap" tabindex="0"><table class="data"><thead><tr><th>წელი</th><th class="num">იმპორტი, $</th>${hasPc.length ? '<th class="num">იმპორტი, ცალი</th>' : ''}${sel.veh.length ? `<th class="num">პირველადი რეგისტრაცია (${esc(sel.veh.map(famName).join(', '))})</th>` : ''}${sel.cat ? `<th class="num">ტენდერის ხელშეკრულებები (${esc(sel.cat)})</th>` : ''}</tr></thead><tbody>${years.filter(y => y >= 2024).map(y => `<tr><td>${y}${y === ly ? ' <span class="dim small">ნაწილობრივ</span>' : ''}</td><td class="num">${USD(sel.y[y])}</td>${hasPc.length ? `<td class="num">${N(hasPc.reduce((s, h) => s + (h.pc[y] || 0), 0))}</td>` : ''}${sel.veh.length ? `<td class="num">${N(regBy(y))}</td>` : ''}${sel.cat ? `<td class="num"><a href="${link('/tenders/library', { cat: sel.cat, year: y })}">${M(tenderBy(y))}</a></td>` : ''}</tr>`).join('')}</tbody></table></div>${sel.k === 'agri' && I.H.get('8701') ? `<p class="sentence">${esc(py)}: ტრაქტორი შემოვიდა ${N(I.H.get('8701').pc[py])}, სასოფლო ტექნიკა დარეგისტრირდა ${N(regBy(py))}. დიდი ნაწილი ნომერს არ იღებს (ან რეესტრში სხვა ტიპად წერია), ამიტომ ტრაქტორების ბაზარს იმპორტი უფრო ზუსტად აჩვენებს. საშუალო ფასი ცალზე ${esc(ppy)}-ში ${USD(I.H.get('8701').y[ppy] / I.H.get('8701').pc[ppy])} იყო, ${esc(py)}-ში ${USD(I.H.get('8701').y[py] / I.H.get('8701').pc[py])}. ${mk('proposed')}</p>` : ''}${sel.k === 'trucks' && I.H.get('8704') ? `<p class="sentence">${esc(py)}: სატვირთო (8704) შემოვიდა ${N(I.H.get('8704').pc[py])} ცალი, წინა წელს ${N(I.H.get('8704').pc[ppy])} (${chgS(chg(I.H.get('8704').pc[py], I.H.get('8704').pc[ppy]))}).</p>` : ''}<p class="dim small">ტენდერის თანხა: ხელმოწერილი ხელშეკრულებები ამ კატეგორიაში. რეგისტრაცია: police.ge, პირველადი.</p></div>` : ''}
  <details class="glass panel"><summary>სხვა პოზიციები, რომლებიც მიმართულებას არ ეკუთვნის (${N(I.other.length)})</summary><div class="tablewrap" tabindex="0"><table class="data"><tbody>${I.other.map(o => `<tr><td>${esc(o.name)}</td><td class="num">${USD(o.y[py])}</td><td class="num">${chgS(chg(o.y[py], o.y[ppy]))}</td></tr>`).join('')}</tbody></table></div></details>
  <div class="banner ph"><span class="mk ph">შემდეგ</span> ქვეყნების ჭრილი და თვეები: სრული ნაკრები (${N(FACTS.geo.rows)} სტრიქონი) ლეპტოპზეა, საიტზე ჯერ წლის შეჯამებაა.</div>`;
};

/* ---------- News ---------- */
PAGES.news = (parts, params = {}) => {
  const NG = newsGT(); const B = Object.keys(NB).filter(k => NG.rel.some(x => x.bucket === k));
  const srcCount = groupSum(NG.all, x => x.source); const relBySrc = groupSum(NG.rel, x => x.source);
  V().innerHTML = crumbs(['მთავარი', '#/'], ['სიახლეები']) + `<h1 class="pg">სიახლეები</h1><p class="lead">ბოლო ${N(NG.all.length)} სათაურიდან მხოლოდ ის, რაც GT-ის ბრენდებს, კონკურენტებს, შემსყიდველებს ან ბაზარს ეხება, და რატომ.</p>
  <div class="kpis"><div class="glass kpi accent"><div class="v">${N(NG.rel.length)}</div><div class="l">ეხება GT-ს</div><div class="s">${share(NG.rel.length, NG.all.length)} ყველა სათაურიდან</div></div><div class="glass kpi"><div class="v">${N(NG.all.length)}</div><div class="l">სათაური გადახედილი</div><div class="s">${esc(String((NG.all[NG.all.length - 1] || {}).date || ''))} – ${esc(String((NG.all[0] || {}).date || ''))}</div></div><div class="glass kpi"><div class="v">${N(NG.srcs.length)}</div><div class="l">წყარო</div><div class="s">${srcCount.map(x => esc(x.l)).join(', ')}</div></div></div>
  <div class="glass filters"><div class="fgrid"><label>თემა<select id="nb"><option value="">ყველა, რაც GT-ს ეხება</option>${B.map(k => `<option value="${k}"${params.b === k ? ' selected' : ''}>${esc(NB[k])} (${N(NG.rel.filter(x => x.bucket === k).length)})</option>`).join('')}</select></label><label>ძიება<input id="nq" placeholder="სიტყვა, ბრენდი, კომპანია…" value="${esc(params.q || '')}"></label></div></div>
  <div class="glass panel" id="nlist"></div>
  <div class="glass panel"><h3>რატომ არის აქ ასე ცოტა</h3><p class="sentence">ახლანდელი წყაროები ზოგადი ამბებია (${srcCount.map(x => `${esc(x.l)} ${N(x.v)}, GT-ს ეხება ${N((relBySrc.find(r => r.l === x.l) || {}).v || 0)}`).join('; ')}). ავტო, სასოფლო ტექნიკის, მშენებლობის და ბიზნესის წყაროები უფრო მეტს მოიტანდა.</p><p class="dim small">თითოეული სათაური წაიკითხა Claude-მა (${esc((D.news_gt || {}).note ? '20 დეკ.' : '')}) ${mk('proposed')}; ახალი სათაურები, რომლებიც ჯერ არ წაკითხულა, სახელებით და სიტყვებით ერთვება და ასე არის მონიშნული.</p><details><summary>დანარჩენი ${N(NG.rest.length)} სათაური (არ ეხება GT-ს)</summary><div id="nrest"></div></details></div>`;
  let lim = 30;
  const draw = () => {
    const q = $('#nq').value.trim().toLowerCase(), b = $('#nb').value;
    const L = (q ? NG.all : NG.rel).filter(x => (!b || x.bucket === b) && (!q || (x.title + ' ' + (x.tags || []).join(' ') + ' ' + (x.why || '')).toLowerCase().includes(q)));
    $('#nlist').innerHTML = `<div class="phd"><h3>${q ? `${N(L.length)} სათაური ძიებით` : b ? esc(NB[b]) + ` (${N(L.length)})` : `რა ეხება GT-ს (${N(L.length)})`}</h3></div>` + (L.slice(0, lim).map(x => newsRow(x)).join('') || '<div class="dim">არ არის</div>') + (L.length > lim ? `<button class="btn" id="nmore">მეტი</button>` : '') + bsrc('news', { mark: 'reading', lim: 'lim-news' });
    const mb = $('#nmore'); if (mb) mb.onclick = () => { lim += 30; draw(); };
    setParams('/news', { b: b || undefined, q: $('#nq').value.trim() || undefined });
  };
  $('#nq').oninput = () => { lim = 30; draw(); }; $('#nb').onchange = () => { lim = 30; draw(); }; draw();
  const det = V().querySelector('details'); det.ontoggle = () => { if (det.open && !$('#nrest').innerHTML) $('#nrest').innerHTML = NG.rest.map(x => newsRow(x, { chips: false })).join(''); };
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
  const V0 = vehStats(); const brY = V0.brandRows.find(r => r.y === V0.ly) || { list: [] }, brP = V0.brandRows.find(r => r.y === V0.py) || { list: [] };
  const gtB = ['FORD', 'FORD TRUCKS', 'BMW', 'MINI', 'LAND ROVER', 'JAGUAR', 'SUZUKI', 'BYD', 'IVECO', 'SHACMAN', 'NEW HOLLAND', 'CASE', 'MANITOU', 'KUHN'];
  const gtPanel = `<div class="glass panel"><h3>GT-ის ბრენდები: ბაზარი და ტენდერები</h3><div class="tablewrap" tabindex="0"><table class="data"><thead><tr><th>ბრენდი</th><th class="num">რეგისტრაცია ${V0.py}</th><th class="num">${V0.ly} ${esc(V0.qs[0] + '–' + V0.qs[V0.qs.length - 1])}</th><th class="num">ტენდერის შეთავაზება</th><th class="num">მოგება</th><th>სხვა გამყიდველები ტენდერებში</th></tr></thead><tbody>${gtB.map(b => { const r = m.get(b) || { n: 0, w: 0 }; const a = brP.list.find(x => brandKey(x.brand) === b), c = brY.list.find(x => brandKey(x.brand) === b); const others = groupSum(D.O.filter(o => brandKey(o.brand) === b && !isGTo(o)), o => o.company).slice(0, 3); if (!r.n && !a && !c) return ''; return `<tr class="gtrow"><td><a href="#/brand/${encodeURIComponent(b)}"><b>${esc(b)}</b></a></td><td class="num">${a ? N(a.vehicles) + ` <span class="dim small">#${a.rank}</span>` : '<span class="dim">—</span>'}</td><td class="num">${c ? N(c.vehicles) + ` <span class="dim small">#${c.rank}</span>` : '<span class="dim">—</span>'}</td><td class="num">${N(r.n)}</td><td class="num">${N(r.w)}${r.n >= 10 ? ` <span class="dim small">${pct(r.w, r.n)}</span>` : ''}</td><td class="small">${others.map(o => `${esc(o.l)} (${N(o.v)})`).join(', ') || '<span class="dim">—</span>'}</td></tr>`; }).join('')}</tbody></table></div><p class="dim small">რეგისტრაცია: police.ge, პირველადი, ტოპ 30 ბრენდი („—“ = ტოპ 30-ს გარეთ). „სხვა გამყიდველები“: კომპანიები, რომლებმაც იგივე ბრენდი შესთავაზეს ტენდერზე GT-ის გარდა (შეთავაზებების რაოდენობა).</p>${bsrc('mix', { mark: 'proposed', period: 'რეგისტრაცია: police.ge, კალენდარული წელი; შეთავაზებები: პორტალი, 2024–2026' })}</div>`;
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ბრენდები']) + `<h1 class="pg">ბრენდები</h1><p class="lead">GT-ის ბრენდები ბაზარზე და ტენდერებში, ქვემოთ კი ყველა ბრენდი, რომელიც სახელმწიფო ტენდერებზე შესთავაზეს. ${N(L.length)} ბრენდი ${N(D.O.length)} შეთავაზებიდან.</p>
  ${gtPanel}<h2>ყველა ბრენდი ტენდერებში</h2>
  <div class="glass filters"><div class="fgrid"><label>ძიება<input id="bq" placeholder="მაგ. IVECO, FORD, JCB"></label><label>მხოლოდ<select id="bgt"><option value="">ყველა ბრენდი</option><option value="gt">GT-ის შეთავაზებული</option><option value="nogt">GT-ს არ შეუთავაზებია</option></select></label></div></div><div id="blist"></div>`;
  const draw = () => { const q = $('#bq').value.trim().toUpperCase(), g = $('#bgt').value; const R = L.filter(r => (!q || r.k.includes(q)) && (!g || (g === 'gt' ? r.gt : !r.gt)));
    $('#blist').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr><th>ბრენდი</th><th>შეთავაზება</th><th>მოგება</th><th>მოგების წილი</th><th>მოგებული თანხა</th><th>GT-ით</th><th>კატეგორიები</th></tr></thead><tbody>${R.slice(0, 150).map(r => `<tr><td><a href="#/brand/${encodeURIComponent(r.k)}"><b>${esc(r.k)}</b></a></td><td class="num">${N(r.n)}</td><td class="num">${N(r.w)}</td><td class="num">${pctc(r.w, r.n)}</td><td class="num">${M(r.money)}</td><td class="num">${r.gt ? N(r.gt) : ''}</td><td class="dim small">${esc([...r.cats].slice(0, 3).join(', '))}</td></tr>`).join('') || '<tr><td colspan="7" class="empty-state">ვერ მოიძებნა</td></tr>'}</tbody></table></div>`; };
  $('#bq').oninput = draw; $('#bgt').onchange = draw; draw();
};
PAGES.brand = parts => {
  const k = parts[1]; const offs = D.O.filter(o => brandKey(o.brand) === k);
  if (!offs.length) { const V0 = vehStats(); const reg0 = V0.brandRows.map(r => ({ l: String(r.y), v: (r.list.find(b => brandKey(b.brand) === k) || {}).vehicles || 0, rank: (r.list.find(b => brandKey(b.brand) === k) || {}).rank })).filter(r => r.v); const nw = newsAbout([k]);
    V().innerHTML = crumbs(['მთავარი', '#/'], ['ბრენდები', '#/brands'], [k]) + `<h1 class="pg">${esc(k)}</h1><p class="lead">სახელმწიფო ტენდერებზე ეს ბრენდი არ შეუთავაზებიათ. ბაზარზე ის ასე გამოიყურება.</p>${reg0.length ? `<div class="glass panel"><h3>პირველადი რეგისტრაციები ${mk('confirmed')}</h3>${colChart(reg0.map(r => ({ ...r, hl: r.l === String(V0.ly) })), { unit: `ათასი ავტომობილი; ${V0.ly} ${V0.qs.join(', ')}`, fmt: v => D1(v / 1e3).replace(',0', '') })}<div class="sentence">${esc(reg0[reg0.length - 1].l)}: #${reg0[reg0.length - 1].rank} ბრენდებში.</div></div>` : '<div class="glass panel empty-state">ბრენდი არც ტენდერებში და არც ტოპ 30 რეგისტრაციაში არ ჩანს.</div>'}${nw.length ? `<div class="glass panel"><h3>სიახლეები</h3>${nw.slice(0, 6).map(x => newsRow(x, { chips: false })).join('')}</div>` : ''}`; return; }
  const ts = [...new Set(offs.map(o => o.no))].map(n => D.byNo.get(n)).filter(Boolean).sort((a, b) => String(b.ann).localeCompare(a.ann));
  const wins = offs.filter(o => o.won);
  const money = wins.reduce((s, o) => s + (D.byNo.get(o.no).con || 0), 0);
  const prices = offs.map(o => o.price).filter(Boolean).sort((a, b) => a - b);
  const gtOffs = offs.filter(o => isGTo(o));
  const byYear = D.years.map(y => { const L = offs.filter(o => (D.byNo.get(o.no) || {}).year === y); return { l: y, v: L.length, part: L.filter(o => o.won).length }; });
  const famM = m => { const w = modelKey(m.model, m.brand).split(' ').filter(Boolean); if (!w.length) return ''; return (w[0].length <= 2 || /^\d/.test(w[0])) && w[1] ? w[0] + ' ' + w[1] : w[0]; };
  const models = groupSum(offs.filter(o => famM(o)), o => famM(o)).slice(0, 10); const W2 = r => r.mn === r.mx ? M(r.mn) : `${M(r.mn)} – ${M(r.mx)}`;
  const ps = D.police_summary && D.police_summary.top30_brands_by_year || {}; const reg = Object.keys(ps).sort().map(y => ({ l: y, v: ((ps[y] || []).find(b => brandKey(b.brand) === k) || {}).vehicles || 0 })).filter(r => r.v);
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ბრენდები', '#/brands'], [k]) + `<h1 class="pg">${esc(k)}</h1><p class="lead">ბრენდის ისტორია სახელმწიფო ტენდერებში: ვინ სთავაზობს, რა მოდელებს, რა ფასით და რამდენად იგებს.</p>
  <div class="kpis"><div class="glass kpi"><div class="v">${N(offs.length)}</div><div class="l">შეთავაზება</div><div class="s">${N(ts.length)} ტენდერში</div></div><div class="glass kpi"><div class="v">${N(wins.length)}</div><div class="l">მოგება</div><div class="s">${share(wins.length, offs.length)} შეთავაზებიდან</div></div><div class="glass kpi"><div class="v">${M(money)}</div><div class="l">მოგებული ხელშეკრულებები</div></div><div class="glass kpi ${gtOffs.length ? 'accent' : ''}"><div class="v">${N(gtOffs.length)}</div><div class="l">GT-ის შეთავაზება ამ ბრენდით</div><div class="s">${prices.length ? `ფასი ${M(prices[0])} – ${M(prices[prices.length - 1])}` : ''}</div></div></div>
  <div class="grid2"><div class="glass panel"><h3>ვინ სთავაზობს</h3>${bars(groupSum(offs, o => o.company).slice(0, 10).map(r => ({ ...r, x: 'შეთავ.', gt: isGTn(r.l), h: '#/company/' + encodeURIComponent((D.C.find(c => c.name === r.l) || {}).key || r.l) })))}</div>
  <div class="glass panel"><h3>შეთავაზებები წლების მიხედვით</h3>${colChart(byYear, { unit: 'შეთავაზება', partLabel: 'მოგება' })}</div>
  <div class="glass panel"><h3>კატეგორიები</h3>${bars(groupSum(ts, t => t.cat).map(r => ({ ...r, h: link('/tenders/library', { cat: r.l, brand: k }) })))}</div>
  <div class="glass panel"><h3>სად წააგო და ვის</h3>${(() => { const lost = offs.filter(o => !o.won && D.byNo.get(o.no) && D.byNo.get(o.no).winner); if (!lost.length) return '<div class="dim">წაგებული შეთავაზება არ არის, სადაც გამარჯვებული ცნობილია.</div>'; const wb = groupSum(lost, o => { const w = (D.offBy.get(o.no) || []).find(x => x.won); return w && brandKey(w.brand) ? brandKey(w.brand) : 'ბრენდი უცნობია'; }); return `<div class="dim small">${N(lost.length)} წაგებული შეთავაზება · მოგების ბრენდი</div>${bars(wb.slice(0, 6).map(r => ({ ...r, x: 'ჯერ', h: r.l !== 'ბრენდი უცნობია' ? '#/brand/' + encodeURIComponent(r.l) : '' })))}<div class="dim small" style="margin-top:8px">მოგების კომპანია</div>${bars(groupSum(lost, o => entityOf(D.byNo.get(o.no).winner, D.byNo.get(o.no).winner_code)).slice(0, 6).map(r => ({ ...r, x: 'ჯერ', gt: r.l === 'GT ჯგუფი' })))}`; })()}</div>
  ${reg.length ? `<div class="glass panel"><h3>ბაზარი: პირველადი რეგისტრაციები ${mk('confirmed')}</h3>${colChart(reg.map(r => ({ ...r, hl: r.l === '2026' })), { unit: 'ათასი ავტომობილი (police.ge, ტოპ-30 ბრენდებში); 2026 Q1–Q3', fmt: v => D1(v / 1e3).replace(',0', '') })}<div class="sentence">${reg.length > 1 ? `${esc(reg[reg.length - 2].l)}: ${N(reg[reg.length - 2].v)} · ${esc(reg[reg.length - 1].l)}: ${N(reg[reg.length - 1].v)}.` : ''} ტენდერები: ${N(offs.length)} შეთავაზება, ${N(wins.length)} მოგება.</div></div>` : ''}
  <div class="glass panel" style="grid-column:1/-1"><h3>მოდელები: რა შესთავაზეს და რა მოიგო</h3>${models.length ? (() => { const R = models.map(m => { const L = offs.filter(o => famM(o) === m.l); const W = L.filter(o => o.won); const wp = W.map(o => o.price).filter(Boolean); return { m: m.l, n: L.length, w: W.length, by: new Set(L.map(o => entityOf(o.company, o.code))).size, gt: L.some(isGTo), mn: wp.length ? Math.min(...wp) : null, md: med(wp), mx: wp.length ? Math.max(...wp) : null }; }); return `<p class="finding">${R[0] ? `${esc(R[0].m)} ყველაზე ხშირია: ${N(R[0].n)} შეთავაზება, ${N(R[0].w)} მოგება.` : ''}</p><div class="tablewrap" tabindex="0"><table class="data wrapth"><thead><tr><th>მოდელი</th><th class="num" title="შეთავაზება">შეთავ.</th><th class="num">მოგება</th><th class="num hph">გამყიდველი</th><th class="num" title="მომგებიანი შეთავაზების ფასი, ტენდერის მთლიანი თანხა">მოგებული ფასი <span class="dim small">მინ. · მედ. · მაქს.</span></th></tr></thead><tbody>${R.map(r => `<tr${r.gt ? ' class="gtrow"' : ''}><td>${esc(r.m)}${r.gt ? ' <span class="pill gt">GT-ით</span>' : ''}</td><td class="num">${N(r.n)}</td><td class="num">${N(r.w)}</td><td class="num hph">${N(r.by)}</td><td class="num small pr3">${r.w ? (r.w >= 5 ? `<span>${M(r.mn)}</span><span>${M(r.md)}</span><span>${M(r.mx)}</span>` : W2(r)) : '—'}</td></tr>`).join('')}</tbody></table></div><p class="dim small">ფასი არის მთელი შეთავაზების თანხა და არა ერთეულის, რადგან რაოდენობა ექსპორტში ცალკე არ არის. 5-ზე ნაკლებ მოგებაზე მედიანას არ ვაჩვენებთ.</p>`; })() : '<div class="dim">მოდელი არ არის მითითებული</div>'}${bsrc('tenders', { mark: 'proposed' })}</div></div>
  <div class="glass panel"><div class="phd"><h3>ტენდერები (${N(ts.length)})</h3><a class="more" href="${link('/tenders/library', { brand: k })}">ბიბლიოთეკაში →</a></div>${ts.slice(0, 20).map(t => { const o = offs.find(x => x.no === t.no); const w = o && o.won; return trow(t, `<span class="tn">${esc(t.no)}</span>`, `${o ? o.company : ''} · ${o && o.price ? M(o.price) : ''} · ${t.ann || ''}`, w ? '<span class="pill gt">მოიგო</span>' : (o && o.ok === false ? '<span class="pill bad">დისკვ.</span>' : '<span class="pill">მონაწ.</span>')); }).join('')}</div>` + (() => { const cats = groupSum(ts, t => t.cat).map(r => r.l); const lines = impStats().lines.filter(l => cats.includes(l.cat)); const nw = newsAbout([k]); const det = (DET().profiles || []).find(p => p.kind === 'brand' && brandKey(p.name) === k); return (lines.length || nw.length || det) ? `<h2>იგივე ბრენდი სხვა წყაროებში</h2><div class="grid2 two">${det ? `<div class="glass panel"><h3>Detective-ის პროფილი</h3><p class="sentence">${esc(SUM(det))}</p><a class="more" href="#/profile/${encodeURIComponent(det.id)}">სრული პროფილი →</a></div>` : ''}${lines.length ? `<div class="glass panel"><h3>იმპორტი მის მიმართულებაში</h3>${lines.map(l => `<a class="lrow two" href="${link('/imports', { line: l.k })}"><span class="lt"><span class="clamp1">${esc(l.l)}</span><span class="dim small">${USD(l.y[impStats().py])} · ${chgS(chg(l.y[impStats().py], l.y[impStats().ppy]))}</span></span><span class="lm"></span></a>`).join('')}<p class="dim small">საქსტატი ბრენდს არ აჩვენებს, მხოლოდ საქონლის ჯგუფს.</p></div>` : ''}${nw.length ? `<div class="glass panel"><h3>სიახლეები (${N(nw.length)})</h3>${nw.slice(0, 6).map(x => newsRow(x, { chips: false })).join('')}</div>` : ''}</div>` : ''; })();
};

/* ---------- Category page ---------- */
// the Economist's five answers per category: market size, who sells, who buys, tenders without a GT bid, what is coming
const med = a => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return b[Math.floor((b.length - 1) / 2)]; };
const disc = rows => { const r = rows.filter(x => x.p && x.m && x.p / x.m > 0.2 && x.p / x.m <= 1.05); const sp = r.reduce((s, x) => s + x.p, 0), sm = r.reduce((s, x) => s + x.m, 0); return { n: r.length, d: sm ? 1 - sp / sm : null }; };
const pc1 = v => v == null ? '—' : (v * 100).toFixed(1).replace('.', ',') + '%';
const entLink = n => { const g = D.cBy.get('grp:' + n); if (g) return '#/company/' + encodeURIComponent(g.key); const c = D.C.find(x => x.name === n); return c ? '#/company/' + encodeURIComponent(c.key) : ''; };
function fiveAnswers(ts) {
  const nos = new Set(ts.map(t => t.no)); const offs = D.O.filter(o => nos.has(o.no));
  const E = new Map(); const get = n => { if (!E.has(n)) E.set(n, { n, bidT: new Set(), wonT: new Set(), money: 0, big: 0, types: new Set(), ratios: [], dr: [], at99: 0, dq: 0 }); return E.get(n); };
  offs.forEach(o => { const t = D.byNo.get(o.no); const e = get(entityOf(o.company, o.code)); e.bidT.add(o.no); if (t.type) e.types.add(t.type); if (o.ok === false) e.dq++; if (o.price && t.est) { const r = o.price / t.est; if (r > 0.2 && r <= 1.05) { e.ratios.push(r); e.dr.push({ p: o.price, m: t.est }); if (o.won && r >= 0.99) e.at99++; } } });
  ts.filter(t => t.winner).forEach(t => { const e = get(entityOf(t.winner, t.winner_code)); e.bidT.add(t.no); e.wonT.add(t.no); e.money += t.con || 0; e.big = Math.max(e.big, t.con || 0); if (t.type) e.types.add(t.type); });
  const total = ts.reduce((s, t) => s + (t.winner ? (t.con || 0) : 0), 0);
  const sellers = [...E.values()].map(e => ({ ...e, ann: ts.filter(t => e.types.has(t.type)).length, bids: e.bidT.size, wins: e.wonT.size, medR: med(e.ratios), dc: disc(e.dr), gt: e.n === 'GT ჯგუფი' })).sort((a, b) => b.money - a.money || b.wins - a.wins);
  return { offs, sellers, total };
}
PAGES.category = (parts, params = {}) => {
  const c = parts[1]; const all = D.T.filter(t => t.cat === c);
  if (!all.length) { V().innerHTML = crumbs(['მთავარი', '#/']) + `<div class="glass panel empty-state">კატეგორია ვერ მოიძებნა.</div>`; return; }
  const yrs = [...new Set(all.map(t => t.year))].filter(Boolean).sort(); const y = yrs.includes(params.y) ? params.y : '';
  const ts = y ? all.filter(t => t.year === y) : all; const per = y || `${yrs[0]}–${yrs[yrs.length - 1]}`;
  const today = TODAY(); const done = ts.filter(t => t.winner);
  const { sellers, total } = fiveAnswers(ts); const G = sellers.find(s => s.gt);
  const line = LINES.find(l => l.cat === c); const V0 = vehStats(); const I = impStats();
  const polF = new Set(V0.fr.map(r => String(r.type).split('-')[0])); const fams = [...new Set(all.map(t => String(t.type).split('-')[0]))].filter(f => polF.has(f) && f !== 'OTH');
  // 1. market size
  const yrRows = yrs.filter(x => !y || x === y).map(x => { const R = all.filter(t => t.year === x); const won = R.filter(t => t.winner); return { y: x, n: R.length, money: won.reduce((s, t) => s + (t.con || 0), 0), gt: won.filter(t => t.gt_won).reduce((s, t) => s + (t.con || 0), 0), reg: fams.length ? V0.sumY(+x, r => fams.some(f => String(r.type).startsWith(f + '-'))) : null, imp: null }; });
  const lineI = line ? I.lines.find(l => l.k === line.k) : null; if (lineI) yrRows.forEach(r => { r.imp = lineI.y[+r.y] || null; });
  // 2. GT's record
  const lost = ts.filter(t => t.gt_bid && !t.gt_won && t.winner).map(t => { const o = D.offBy.get(t.no) || []; const g = o.filter(isGTo).map(x => x.price).filter(Boolean); const w = o.find(x => x.won) || o.find(x => x.company === t.winner); return { t, g: g.length ? Math.min(...g) : null, w: w && w.price, to: entityOf(t.winner, t.winner_code), dq: o.some(x => isGTo(x) && x.ok === false) }; });
  const gaps = lost.filter(l => l.g && l.w && l.w > 0).map(l => l.g / l.w - 1).filter(x => x > -0.5 && x < 2);
  const lostTo = groupSum(lost, l => l.to).slice(0, 4);
  const gdq = D.O.filter(o => ts.some(t => t.no === o.no) && isGTo(o) && o.ok === false);
  // 3. buyers
  const BY = new Map(); ts.forEach(t => { if (!t.buyer) return; const b = BY.get(t.buyer) || { b: t.buyer, n: 0, money: 0, bid: [], dr: [], gtb: 0, gtw: 0, recent: 0 }; b.n++; if (t.winner) b.money += t.con || 0; if (t.bidders) b.bid.push(t.bidders); if (t.con && t.est) b.dr.push({ p: t.con, m: t.est }); if (t.gt_bid) b.gtb++; if (t.gt_won) b.gtw++; if (+t.year >= 2025) b.recent++; BY.set(t.buyer, b); });
  const buyers = [...BY.values()].sort((a, b) => b.money - a.money || b.n - a.n);
  const noGtBuyers = [...BY.values()].filter(b => b.recent && !b.gtw && b.money > 0).sort((a, b) => b.money - a.money);
  // 4. without a GT bid, single bidder
  const gtTypes = new Set(all.filter(t => t.gt_bid && t.type).map(t => t.type));
  const nog = done.filter(t => !t.gt_bid); const nogT = nog.filter(t => gtTypes.has(t.type));
  const wb = done.filter(t => t.bidders && t.con && t.est); const one = wb.filter(t => t.bidders === 1), many = wb.filter(t => t.bidders > 1);
  const d1 = disc(one.map(t => ({ p: t.con, m: t.est }))), dm = disc(many.map(t => ({ p: t.con, m: t.est })));
  // 5. what is coming
  const open = all.filter(t => t.dl && t.dl >= today).sort((a, b) => a.dl.localeCompare(b.dl));
  const yNow = new Date().getFullYear(); const leads = [...researchLeads(yNow), ...researchLeads(yNow - 1)].filter(r => r.cat === c && !r.done);
  const fresh = all.filter(t => t.ann && t.ann >= new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10) && !(t.dl && t.dl >= today));
  const nav = [['a1', '1. ბაზრის ზომა'], ['a2', '2. ვინ ყიდის'], ['a3', '3. ვინ ყიდულობს'], ['a4', '4. GT-ის შეთავაზების გარეშე'], ['a5', '5. რა მოდის']];
  const st = s => `<tr${s.gt ? ' class="gtrow"' : ''}><td>${entLink(s.n) ? `<a href="${entLink(s.n)}">${esc(s.n)}</a>` : esc(s.n)}${s.gt ? '' : (G ? ` <a class="dim small" href="${link('/h2h', { c: ['grp:GT ჯგუფი', D.cBy.get('grp:' + s.n) ? 'grp:' + s.n : ((D.C.find(x => x.name === s.n) || {}).key || '')].filter(Boolean).join('|') })}" title="GT-თან შედარება">GT-თან</a>` : '')}</td><td class="num hph">${N(s.ann)}</td><td class="num">${N(s.bids)}</td><td class="num">${share(s.wins, s.bids)}</td><td class="num">${M(s.money)} <span class="dim small">${total ? pct(s.money, total) : ''}</span></td><td class="num hph">${total && s.money && s.money !== s.big ? pct(s.money - s.big, total - s.big) : '—'}</td><td class="num">${s.medR != null && s.ratios.length >= 5 ? Math.round(s.medR * 100) + '%' : '—'}</td><td class="num">${s.dc.n >= 5 ? pc1(s.dc.d) : '—'}</td><td class="num hph">${s.at99 ? N(s.at99) : ''}</td></tr>`;
  V().innerHTML = crumbs(['ტენდერები', '#/tenders'], [c]) + `<h1 class="pg">${esc(c)}</h1><p class="lead">ხუთი პასუხი ამ კატეგორიაზე, ${esc(per)}: რამხელაა ბაზარი, ვინ ყიდის, ვინ ყიდულობს, რომელი ტენდერები წავიდა GT-ის შეთავაზების გარეშე და რა მოდის.</p>
  <div class="seg" role="group" aria-label="პერიოდი"><button type="button" data-y="" aria-pressed="${!y}">${esc(yrs[0])}–${esc(yrs[yrs.length - 1])}</button>${yrs.map(x => `<button type="button" data-y="${esc(x)}" aria-pressed="${x === y}">${esc(x)}</button>`).join('')}</div>
  <nav class="chips tight anchors" aria-label="კატეგორიის ნაწილები">${nav.map(([id, l]) => `<a class="chip" href="${link('/category/' + encodeURIComponent(c), { y: y || undefined, at: id })}">${l}</a>`).join('')}</nav>
  <section class="glass panel" id="a1"><h3>1. რამხელაა ბაზარი</h3><p class="finding">${esc(per)}: ${N(ts.length)} ტენდერი, ${M(total)} ხელშეკრულებებით. GT-ის წილი თანხაში ${total ? pct(G ? G.money : 0, total) : '—'} (${M(G ? G.money : 0)} / ${M(total)}).${fams.length ? ` კერძო ბაზრის საზომად ქვემოთ იგივე ტიპების პირველადი რეგისტრაციაა (${esc(fams.map(famName).join(', '))}).` : ''}</p>
    <div class="tablewrap" tabindex="0"><table class="data wrapth"><thead><tr><th>წელი</th><th class="num">ტენდერი</th><th class="num">სახელმწიფოს ხელშეკრულებები</th><th class="num">მათ შორის GT</th>${fams.length ? `<th class="num">პირველადი რეგისტრაცია</th>` : ''}${lineI ? `<th class="num">იმპორტი, $ (${esc(line.l)})${line.k === 'waste' ? ' ' + mk('ceiling') : ''}</th>` : ''}</tr></thead><tbody>${yrRows.map(r => `<tr><td>${esc(r.y)}${+r.y === V0.ly ? ' <span class="dim small">ნაწილობრივ</span>' : ''}</td><td class="num">${N(r.n)}</td><td class="num">${M(r.money)}</td><td class="num">${M(r.gt)} <span class="dim small">${r.money ? pct(r.gt, r.money) : ''}</span></td>${fams.length ? `<td class="num">${N(r.reg)}</td>` : ''}${lineI ? `<td class="num">${USD(r.imp)}</td>` : ''}</tr>`).join('')}</tbody></table></div>
    <p class="dim small">სახელმწიფოს ნაყიდი ტექნიკაც რეგისტრაციაში და იმპორტში ხვდება, ამიტომ სვეტები ერთად იკითხება, მაგრამ არ იკრიბება.</p>${bsrc('mix', { mark: 'proposed', period: 'ტენდერი: გამოცხადების წელი; რეგისტრაცია: კვარტალი; იმპორტი: კალენდარული წელი', lim: 'lim-imp' })}</section>
  <section class="glass panel" id="a2"><h3>2. ვინ ყიდის</h3><p class="finding">${sellers[0] ? `ყველაზე მეტი მოიგო: ${esc(sellers[0].n)}, ${M(sellers[0].money)} (${total ? pct(sellers[0].money, total) : '—'}).` : ''} ${G ? `GT ჯგუფმა მონაწილეობა მიიღო ${share(G.bids, ts.length)} ტენდერში და მოიგო ${share(G.wins, G.bids)}.` : 'GT ჯგუფს ამ პერიოდში შეთავაზება არ ჰქონია.'}</p>
    <div class="tablewrap" tabindex="0"><table class="data wrapth"><thead><tr><th>გამყიდველი (ჯგუფი ერთად)</th><th class="num hph" title="ტენდერები ამ კატეგორიაში იმ ტიპებში, რომლებშიც ეს გამყიდველი ოდესმე მონაწილეობდა">მის ტიპებში</th><th class="num">მონაწილეობა</th><th class="num">მოიგო</th><th class="num">მოგებული თანხა</th><th class="num hph" title="წილი უდიდესი ხელშეკრულების გარეშე">უდიდესის გარეშე</th><th class="num" title="შეთავაზება მაქსიმალურ ფასთან, მედიანა; 5 შეთავაზებიდან">მაქსიმუმთან</th><th class="num" title="1 − შეთავაზებების ჯამი ÷ მაქსიმალური ფასების ჯამი">ფასდაკლება</th><th class="num hph" title="მოგება მაქსიმალური ფასის 99%-ით ან მეტით">≥99%-ით</th></tr></thead><tbody>${sellers.slice(0, 10).map(st).join('')}${G && sellers.indexOf(G) >= 10 ? st(G) : ''}</tbody></table></div>
    <p class="dim small">ჯგუფები (GT, თეგეტა) ერთ გამყიდველად ითვლება. „მაქსიმუმთან“ და „ფასდაკლება“ ჩანს მხოლოდ 5 შეთავაზებიდან; მაქსიმალური ფასი ზოგ ტენდერში ერთეულზეა, ასეთები გამოვრიცხეთ. აუქციონზე ფასის დაკლება ექსპორტში არ არის.</p>
    ${G ? `<h3 style="margin-top:16px">GT-ის შედეგი</h3><div class="kpis three"><div class="glass kpi"><div class="v">${N(lost.length)}</div><div class="l">წაგებული ტენდერი, სადაც GT-ს შეთავაზება ჰქონდა</div><div class="s">${lostTo.map(r => `${esc(r.l)} ${N(r.v)}`).join(', ')}</div></div><div class="glass kpi"><div class="v">${gaps.length >= 5 ? '+' + pc1(med(gaps)) : gaps.length ? N(gaps.length) + ' შემთხვევა' : '—'}</div><div class="l">${gaps.length >= 5 ? 'GT-ის შეთავაზება გამარჯვებულზე ძვირი, მედიანა' : 'ფასის სხვაობა გამარჯვებულთან'}</div><div class="s">${gaps.length ? `3%-ის ფარგლებში: ${share(gaps.filter(g => g <= 0.03).length, gaps.length)}` : 'ფასები არ არის'}</div></div><div class="glass kpi"><div class="v">${N(gdq.length)}</div><div class="l">GT-ის დისკვალიფიკაცია</div><div class="s">${gdq.length ? 'მიზეზი ოქმიდან: ' + esc(DQ(gdq[0]).slice(0, 70)) + (DQ(gdq[0]).length > 70 ? '…' : '') : 'არ არის'}</div></div></div>${lost.length ? `<details><summary>წაგებული ტენდერები (${N(lost.length)})</summary>${lost.slice(0, 40).map(l => trow(l.t, `<span class="tn">${esc(l.t.no)}</span>`, `მოიგო ${esc(l.to)} · ${esc(l.t.ann || '')}`, l.g && l.w ? `<span class="pill${l.g / l.w - 1 <= 0.03 ? ' gt' : ''}">${l.g >= l.w ? '+' : ''}${pc1(l.g / l.w - 1)}</span>` : l.dq ? '<span class="pill bad">დისკვ.</span>' : '')).join('')}</details>` : ''}` : ''}
    ${bsrc('tenders', { mark: 'proposed', lim: 'lim-small' })}</section>
  <section class="glass panel" id="a3"><h3>3. ვინ ყიდულობს</h3><p class="finding">${buyers[0] ? `უდიდესი შემსყიდველია ${esc(buyers[0].b)}: ${M(buyers[0].money)}, ${N(buyers[0].n)} ტენდერი.` : ''} ${noGtBuyers.length ? `${N(noGtBuyers.length)} შემსყიდველმა 2025–26-ში იყიდა, მაგრამ GT-მ მათთან ჯერ არ მოიგო.` : ''}</p>
    <div class="tablewrap" tabindex="0"><table class="data wrapth"><thead><tr><th>შემსყიდველი</th><th class="num">ტენდერი</th><th class="num">ხელშეკრულებები</th><th class="num hph">მონაწილე, საშუალოდ</th><th class="num" title="1 − ხელშეკრულებების ჯამი ÷ მაქსიმალური ფასების ჯამი">ფასდაკლება</th><th class="num">GT მოიგო / მონაწ.</th></tr></thead><tbody>${buyers.slice(0, 12).map(b => { const dd = disc(b.dr); return `<tr><td><a href="#/buyer/${encodeURIComponent(b.b)}">${esc(b.b)}</a>${b.recent && !b.gtw && b.money ? ' <span class="pill">GT-ს ჯერ არ მოუგია</span>' : ''}</td><td class="num">${N(b.n)}</td><td class="num">${M(b.money)}</td><td class="num hph">${b.bid.length ? D1(b.bid.reduce((s, x) => s + x, 0) / b.bid.length) : '—'}</td><td class="num">${dd.n >= 5 ? pc1(dd.d) : '—'}</td><td class="num">${b.gtb ? `${N(b.gtw)} / ${N(b.gtb)}` : '—'}</td></tr>`; }).join('')}</tbody></table></div>
    ${noGtBuyers.length ? `<details><summary>შემსყიდველები, რომლებმაც 2025–26-ში იყიდეს, GT-ის მოგების გარეშე (${N(noGtBuyers.length)})</summary><div class="tablewrap"><table class="data"><tbody>${noGtBuyers.slice(0, 40).map(b => `<tr><td><a href="#/buyer/${encodeURIComponent(b.b)}">${esc(b.b)}</a></td><td class="num">${N(b.n)} ტენდერი</td><td class="num">${M(b.money)}</td><td class="num">${b.gtb ? `GT-მ მონაწ. ${N(b.gtb)}` : 'GT-ს შეთავაზება არ ჰქონია'}</td></tr>`).join('')}</tbody></table></div></details>` : ''}
    ${bsrc('tenders', { mark: 'proposed' })}</section>
  <section class="glass panel" id="a4"><h3>4. ტენდერები GT-ის შეთავაზების გარეშე</h3><p class="finding">${share(nog.length, done.length)} დასრულებული ტენდერი წავიდა GT-ის შეთავაზების გარეშე, ${M(nog.reduce((s, t) => s + (t.con || 0), 0))}. მათგან ${N(nogT.length)} არის ტიპში, რომელშიც GT სხვა დროს მონაწილეობდა.</p>
    <div class="grid2"><div>${bars(groupSum(nogT, t => t.type || 'ტიპი უცნობია', t => t.con || 0).slice(0, 6).map(r => ({ ...r, h: link('/tenders/library', { cat: c, type: r.l, gtbid: 'false' }) })), { money: true }) || '<div class="dim">არ არის</div>'}<p class="dim small">მხოლოდ ტიპები, რომლებშიც GT-ს შეთავაზება ოდესმე ჰქონდა. ეს არ ნიშნავს, რომ GT-ს ამ ტენდერში მონაწილეობა შეეძლო.</p></div>
    <div><h3>ერთი მონაწილე</h3><p class="finding">${share(done.filter(t => t.bidders === 1).length, done.filter(t => t.bidders).length)} დასრულებულ ტენდერს ერთი მონაწილე ჰყავდა.${one.length >= 5 && many.length >= 5 ? ` ერთ მონაწილიან ტენდერში ფასმა მაქსიმუმიდან ${pc1(d1.d)} დაიკლო, კონკურენციისას ${pc1(dm.d)}.` : ''}</p>${one.length >= 5 && many.length >= 5 ? `<div class="tablewrap"><table class="data"><thead><tr><th></th><th class="num">ტენდერი</th><th class="num">ფასდაკლება მაქსიმუმიდან</th></tr></thead><tbody><tr><td>ერთი მონაწილე</td><td class="num">${N(d1.n)}</td><td class="num">${pc1(d1.d)}</td></tr><tr><td>ორი და მეტი</td><td class="num">${N(dm.n)}</td><td class="num">${pc1(dm.d)}</td></tr></tbody></table></div><p class="dim small">ფასდაკლება = 1 − ხელშეკრულებების ჯამი ÷ მაქსიმალური ფასების ჯამი.</p>` : '<p class="dim small">შედარებისთვის 5-ზე ნაკლები ტენდერია.</p>'}</div></div>
    ${bsrc('tenders', { mark: 'proposed', lim: 'lim-nogt' })}</section>
  <section class="glass panel" id="a5"><h3>5. რა მოდის</h3><p class="finding">${N(open.length)} ღია ტენდერი, ${N(leads.length)} ბაზრის კვლევა ${esc(String(yNow - 1))}–${esc(String(yNow))}-ში, რომელსაც ჯერ ტენდერი არ მოჰყოლია, და ${N(fresh.length)} ტენდერი გამოცხადდა ბოლო 30 დღეში.</p>
    <div class="grid3"><div><h3>ღია ტენდერები</h3>${open.slice(0, 8).map(t => trow(t, `<span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span>`, t.buyer, M(t.est))).join('') || '<div class="dim">არ არის</div>'}</div>
    <div><h3>კვლევა ტენდერის გარეშე</h3>${leads.slice(0, 8).map(r => `<a class="lrow two" href="#/buyer/${encodeURIComponent(r.buyer)}"><span class="tn">კვლევა</span><span class="lt"><span class="clamp1">${esc(r.buyer)}</span><span class="clamp1 dim small">${N(r.n)} კვლევა${r.money ? ', ' + M(r.money) : ''}</span></span></a>`).join('') || '<div class="dim">არ არის</div>'}</div>
    <div><h3>ბოლო 30 დღე</h3>${fresh.slice(0, 8).map(t => trow(t, `<span class="date">${esc(String(t.ann).slice(5).replace('-', '.'))}</span>`, t.buyer, t.winner ? esc(t.winner).slice(0, 20) : '')).join('') || '<div class="dim">არ არის</div>'}</div></div>
    <p class="dim small">თითოეული შესყიდვა ერთხელ ითვლება, ყველაზე შორეულ ნაბიჯზე: კვლევა → ტენდერი → ხელშეკრულება. სრული გზა: <a href="#/tenders/pipeline">გეგმიდან ხელშეკრულებამდე</a>.</p>${bsrc('tenders', { mark: 'proposed' })}</section>`;
  V().querySelectorAll('[data-y]').forEach(b => b.onclick = () => { setParams('/category/' + encodeURIComponent(c), { y: b.dataset.y || undefined }); PAGES.category(parts, { y: b.dataset.y }); });
};

/* ---------- Sources, glossary, search ---------- */
PAGES.sources = () => {
  const rows = [['სახელმწიფო შესყიდვების პორტალი', 'გამოიყენება', 'ტენდერები, ბაზრის კვლევა (2025-დან), წლიური გეგმები, CON ბარათები'], ['police.ge, 7 ნაკრები', 'გამოიყენება', `${N(FACTS.police.files)} ფაილი, ${N(FACTS.police.rows)} სტრიქონი`], ['საქსტატი, ვაჭრობა', 'გამოიყენება', `${N(FACTS.geo.rows)} სტრიქონი`], ['ეროვნული ბანკი', 'გამოიყენება', `${N(FACTS.nbg.days)} დღე`], ['სიახლეების სათაურები', 'საათობრივად', `${N(FACTS.news.read)} წაკითხული`], ['კონსოლიდირებული ტენდერები, №237', 'ნიმუში აღებულია', 'წესების წიგნად'], ['ADB', 'მცირედ', 'დონორის შესყიდვები'], ['etenders.ge', 'ელოდება იურისტს', 'კერძო ტენდერები'], ['myauto.ge, TNET', 'პირობებით აკრძალულია წერილობითი თანხმობის გარეშე', 'ფასები'], ['World Bank, EBRD', 'ხელით', 'დონორის შესყიდვები'], ['საქსტატის ფასიანი 8-ნიშნა, საბაჟოს მონაცემები', 'ფასიანი', 'ელოდება მენეჯმენტს'], ['GT-ის საკუთარი მონაცემი (Zoho, Orisi)', 'საიტზე არ არის', 'რჩება ლეპტოპზე']];
  V().innerHTML = crumbs(['მთავარი', '#/'], ['წყაროები და ხარისხი']) + `<h1 class="pg">წყაროები და ხარისხი</h1><p class="lead">საიდან მოდის თითოეული რიცხვი და რატომ არის ზოგი „შემოთავაზებული“.</p>
  <div class="glass tablewrap"><table class="data"><thead><tr><th>წყარო</th><th>მდგომარეობა</th><th>რას კვებავს</th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td class="dim">${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>
  <div class="glass panel"><h3>ხარვეზები</h3><ul class="muted"><li>ძრავის ზეთი უფასო ვაჭრობის მონაცემში არ ჩანს.</li><li>„ნარჩენების კონტეინერის“ საბაჟო კოდი არ არსებობს: მხოლოდ ზედა ზღვარი.</li><li>2025 Q4 პირველადი რეგისტრაციები გამომცემელთან დაზიანებულია, ამიტომ გამოთვლილია.</li><li>ექსპორტი, რე-ექსპორტი და რეგისტრაციიდან მოხსნა მხოლოდ 2019-დან.</li></ul></div>
  <div class="glass panel"><h3>ამ საიტის მონაცემები</h3>${FILES.map(f => `<span class="pill">${({ manifest: 'ჩამოტვირთვის აღწერა', tenders: 'ტენდერები', offers: 'შეთავაზებები', stage_sheet: 'ეტაპების ცხრილი', contracts: 'ხელშეკრულებები', plans_research: 'გეგმები და კვლევები', companies: 'კომპანიები', police_summary: 'რეგისტრაციები (შსს)', geostat_summary: 'იმპორტი (საქსტატი)', news: 'სიახლეები', cross_check: 'გადამოწმება', news_gt: 'GT-ის სიახლეები', detective: 'Detective' })[f] || f}: ${D.has[f] ? 'ატვირთულია' : 'ჯერ არა'}</span>`).join(' ')}</div>`;
};
PAGES.glossary = () => {
  const G = [["დადასტურებული", "ოფიციალური წყაროდან, შემოწმებული."], ["შემოთავაზებული", "Claude-ის შეფასება 85+ ქულით; საიტზე ჩანს, მაგრამ შეიძლება შეიცვალოს."], ["სუსტი", "დაბალი სანდოობა, გადასამოწმებელია."], ["სრულად / ნაწილობრივ წაკითხული", "ტენდერის საბუთები სრულად წაიკითხა Claude-მა, ან მხოლოდ ნაწილი (ხშირად სკანირებული PDF)."], ["ახალი", "ტენდერი, რომელიც 19 დეკემბრის ჩამოტვირთვით დაემატა."], ["NAT, CON, SPA, GEO, DEP", "პროცედურის კოდი ტენდერის ნომრის დასაწყისში: NAT ელექტრონული ტენდერი, CON კონსოლიდირებული (ცენტრალური შემსყიდველი), SPA გამარტივებული, GEO/DEP სხვა სახეები."], ["კონსოლიდირებული ტენდერი", "ცენტრალური შემსყიდველი ორგანო ყიდულობს რამდენიმე შემსყიდველისთვის ერთად; გამარჯვებული ხშირად გვიან ჩნდება."], ["ბაზრის კვლევა", "შემსყიდველი ფასებს აგროვებს ტენდერამდე. ადრეული სიგნალია: ტენდერი ხშირად რამდენიმე კვირაში მოჰყვება."], ["ორშაბათის არეალი", "GT-ის 14 კატეგორია და ნარჩენების კონტეინერები, 2024–2026."], ["CPV", "ევროპული შესყიდვების კოდი (მაგ. 34100000 ავტომობილები); ტენდერის კატეგორია მისით განისაზღვრება."], ["HS", "სასაქონლო კოდი იმპორტისთვის (მაგ. 8701 ტრაქტორები); საქსტატი ამით აქვეყნებს."], ["ტიპი", "GT Analyst-ის ტექნიკის ტიპი (მაგ. LCV-01 მსუბუქი კომერციული), ტენდერს და პოლიციის რეესტრს ერთ ენაზე ალაგებს."], ["GT-ის მონაწილეობა (ფერი რუკაზე)", "ღია მწვანე: GT-მ მოიგო; ლურჯი-ნაცრისფერი: მონაწილეობდა და არ მოიგო; მუქი: არ მონაწილეობდა."], ["მოგების წილი", "მოგებების რაოდენობა გაყოფილი მონაწილეობაზე; ყოველთვის რაოდენობასთან ერთად ჩანს."], ["ფიზიკური პირი", "შეთავაზება ფიზიკური პირისგან (სახელი საიტზე არ ჩანს)."], ["★ ჩემი სია", "თქვენი მონიშნული ტენდერები; ინახება ამ ბრაუზერში."], ["ფასი", "ლარში, ერთი შეთავაზების ჯამი, არა ერთეულის ფასი."]];
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ლექსიკონი']) + `<h1 class="pg">ლექსიკონი</h1><p class="lead">ტერმინები და ნიშნები, რომლებიც საიტზე გვხვდება.</p><div class="glass panel"><input id="gq" placeholder="ძიება ლექსიკონში…" style="width:100%;margin-bottom:10px"><dl class="gloss" id="gl"></dl></div>`;
  const draw = () => { const q = $('#gq').value.trim().toLowerCase(); $('#gl').innerHTML = G.filter(([t, d]) => !q || (t + ' ' + d).toLowerCase().includes(q)).map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d)}</dd>`).join('') || '<div class="dim">ვერ მოიძებნა</div>'; };
  $('#gq').oninput = draw; draw();
};

// the morning page: what the 10:00 e-mail would bring, on one screen (decision 82: daily use beside the morning mail)
PAGES.today = (parts, params = {}) => {
  const my = MY.get(); const only = my.length && params.all !== '1'; const T = only ? D.T.filter(t => inMy(t, my)) : D.T;
  const today = TODAY(); const wk = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const due = T.filter(t => t.dl && t.dl >= today && t.dl <= wk).sort((a, b) => a.dl.localeCompare(b.dl));
  const since = VISIT.prev || new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  const fresh = T.filter(t => t.ann && t.ann > since).sort((a, b) => String(b.ann).localeCompare(a.ann));
  const res = T.filter(t => t.gt_bid && t.winner).sort((a, b) => String(b.ann).localeCompare(a.ann)).slice(0, 6);
  const NG = newsGT(); const news = NG.rel.slice(0, 5);
  const V0 = vehStats(); const reg = V0.sameQ(V0.ly), regP = V0.sameQ(V0.py);
  const dn = new Date(); const dstr = `${['კვირა', 'ორშაბათი', 'სამშაბათი', 'ოთხშაბათი', 'ხუთშაბათი', 'პარასკევი', 'შაბათი'][dn.getDay()]}, ${dn.getDate()} ${['იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი', 'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'][dn.getMonth()]}`;
  V().innerHTML = crumbs(['მთავარი', '#/'], ['დღის მიმოხილვა']) + `<h1 class="pg">დღის მიმოხილვა</h1><p class="lead">${esc(dstr)}. ის, რასაც დილის წერილი მოიტანს, ერთ გვერდზე.${my.length ? ` ${only ? `მხოლოდ შენი მიმართულება: ${SCOPES.filter(s => my.includes(s.k)).map(s => esc(s.l)).join(', ')}. <a href="${link('/today', { all: '1' })}">ყველაფრის ჩვენება</a>` : `<a href="#/today">მხოლოდ ჩემი მიმართულება</a>`}` : ' <a href="#/">აირჩიე შენი მიმართულება მთავარ გვერდზე</a>, რომ მიმოხილვა შენზე მოერგოს.'}</p>
  <div class="actions"><button class="btn small" id="tcopy">ტექსტად კოპირება</button><button class="btn small" onclick="print()">ბეჭდვა</button></div>
  <div class="grid2 two">
  <section class="glass panel"><h3>ვადები 7 დღეში (${N(due.length)})</h3>${due.slice(0, 8).map(t => trow(t, `<span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span>`, t.buyer, M(t.est))).join('') || (() => { const nx = T.filter(t => t.dl && t.dl > wk).sort((a, b) => a.dl.localeCompare(b.dl)).slice(0, 3); return `<div class="dim">ამ კვირაში ვადა არ არის.${nx.length ? ' შემდეგი ვადები:' : ''}</div>${nx.map(t => trow(t, `<span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span>`, t.buyer, M(t.est))).join('')}`; })()}</section>
  <section class="glass panel"><h3>ახალი ${VISIT.prev ? `შენი ბოლო ვიზიტის შემდეგ (${esc(fdate(VISIT.prev))})` : 'ბოლო 7 დღეში'} (${N(fresh.length)})</h3>${fresh.slice(0, 8).map(t => trow(t, `<span class="date">${esc(String(t.ann).slice(5).replace('-', '.'))}</span>`, t.buyer, M(t.est))).join('') || '<div class="dim">ახალი ტენდერი არ არის</div>'}${fresh.length > 8 ? `<a class="more small" href="${link('/tenders/library', { nw: VISIT.prev ? '1' : undefined, my: only ? '1' : undefined })}">ყველა →</a>` : ''}</section>
  <section class="glass panel"><h3>GT-ის ბოლო შედეგები</h3>${res.map(t => trow(t, `<span class="tn">${esc(t.no)}</span>`, `${t.buyer} · მოიგო ${t.winner}`, t.gt_won ? '<span class="pill gt">მოიგო</span>' : '<span class="pill">წააგო</span>')).join('') || '<div class="dim">—</div>'}</section>
  <section class="glass panel"><h3>სიახლეები, რომლებიც GT-ს ეხება</h3>${news.map(x => newsRow(x)).join('') || '<div class="dim">—</div>'}</section></div>
  <section class="glass panel"><h3>ბაზრის ციფრები</h3><p class="finding">პირველადი რეგისტრაცია ${esc(V0.ly)} ${esc(V0.qs[0] + '–' + V0.qs[V0.qs.length - 1])}: ${N(reg)}, ${chgS(chg(reg, regP))} წინა წლის იგივე კვარტლებთან.</p>${bsrc('mix', { mark: 'proposed', period: 'ტენდერი: გამოცხადების და ვადის თარიღი; რეგისტრაცია: კვარტალი' })}</section>`;
  $('#tcopy').onclick = () => { const L = [`GT Analyst · ${dstr}`, '', `ვადები 7 დღეში (${due.length}):`, ...due.slice(0, 8).map(t => `- ${t.dl} · ${t.no} · ${t.buyer} · ${TT(t).slice(0, 90)}`), '', `ახალი (${fresh.length}):`, ...fresh.slice(0, 8).map(t => `- ${t.ann} · ${t.no} · ${t.buyer}`), '', 'GT-ის ბოლო შედეგები:', ...res.map(t => `- ${t.no} · ${t.gt_won ? 'მოიგო' : 'წააგო, მოიგო ' + t.winner}`), '', 'სიახლეები:', ...news.map(x => `- ${x.title}`), '', location.origin + '/#/today'];
    const txt = L.join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { $('#tcopy').textContent = 'დაკოპირდა'; }).catch(() => { download('gt-analyst-' + today + '.txt', txt, 'text/plain;charset=utf-8'); }); };
};
// what the data cannot tell (Dreamer and Philosopher: accepted as its own page)
PAGES.limits = (parts, params = {}) => {
  const wb = D.T.filter(t => t.bidders); const one = wb.filter(t => t.bidders === 1).length;
  const L = [
    ['lim-marks', 'ნიშნები', 'ყოველ ბლოკს ბოლოში აქვს წყარო, თარიღი, პერიოდის წესი და ერთი ნიშანი. ბლოკი იღებს ყველაზე სუსტ ნიშანს, რაც მასშია.', `${mk('confirmed')} ოფიციალური წყარო, როგორც გამოქვეყნდა. ${mk('proposed')} Claude-მა წაიკითხა, 85+ ქულით; ჩანს, მაგრამ შეიძლება შეიცვალოს. „დადასტურებულს“ ორი სხვადასხვა ავტორი სჭირდება; კომპანიის საკუთარი განცხადება „შემოთავაზებულია“. ${mk('weak')} გადასამოწმებელია. ${mk('derived')} პირდაპირ არ გამოქვეყნებულა, სხვა რიცხვებიდან გამოვთვალეთ. ${mk('ceiling')} რეალური რიცხვი ამაზე ნაკლებია ან ტოლი. ${mk('reading')} ჩვენი დასკვნაა წყაროზე, არა ფაქტი.`],
    ['lim-small', 'მცირე რიცხვები', 'პროცენტი მარტო არასოდეს ჩანს: ყოველთვის „7 / 12 (58%)“.', '10-ზე ნაკლებ შემთხვევაზე პროცენტს საერთოდ არ ვწერთ, მხოლოდ რაოდენობას. 5-ზე ნაკლებ ჩანაწერზე გრაფიკის ნაცვლად სიაა.'],
    ['lim-tend', 'ტენდერები', `ფარგლებში ${N(FACTS.scope.tenders)} ტენდერია: ${N(FACTS.scope.whole)} სრულად წაკითხული, ${N(FACTS.scope.part)} ნაწილობრივ, ${N(FACTS.scope.not)} წაუკითხავი.`, 'ხელშეკრულების თანხა ისეა, როგორც ახლა დგას (ცვლილებების შემდეგ). 2024 წლის შეთავაზებებს პორტალზე საიდენტიფიკაციო კოდი არ აქვს, ამიტომ კომპანია სახელით ემთხვევა. კონსოლიდირებული ტენდერის გამარჯვებული ჩანს მხოლოდ CON ბარათიდან. საიდუმლო შესყიდვებზე ვითვლით მხოლოდ რაოდენობას და შემსყიდველს, თანხას არა. დაახლოებით 79 ათასი ბაზრის კვლევა ჯერ წაუკითხავია.'],
    ['lim-nogt', 'ტენდერები GT-ის შეთავაზების გარეშე', 'ეს არის ტენდერი GT-ის კატეგორიაში, სადაც GT-ს შეთავაზება არ ჰქონდა. ეს არ ნიშნავს, რომ GT-ს შეეძლო ან უნდა მიეღო მონაწილეობა.', 'აქ არასოდეს ვაჩვენებთ „დაკარგულ“ ან „მოსალოდნელ“ შემოსავალს. ტიპის და მოთხოვნის შესაბამისობას მომდევნო ეტაპზე ვამოწმებთ.'],
    ['lim-single', 'ერთი მონაწილე', `ტენდერებიდან, სადაც მონაწილეთა რიცხვი ცნობილია, ერთ მონაწილეს ჰქონდა ${share(one, wb.length)}.`, 'ერთ მონაწილიან ტენდერში ფასი ხშირად მაქსიმუმთან ახლოსაა. ეს ბაზრის თვისებაა, არა ვინმეს ბრალი.'],
    ['lim-q4', '2025 Q4 პირველადი რეგისტრაციები', 'police.ge-ზე ამ კვარტლის ბმული დაზიანებულია.', `კვარტალი გამოვთვალეთ: 2025 წლის ფაილს გამოვაკელით Q1–Q3 (44 499 ავტომობილი). სხვა გზით შემოწმებამ 44 746 მისცა, სხვაობა 0,6%. ${mk('derived')}`],
    ['lim-region', 'რეგიონები', '2024 Q2-დან პოლიციის მონაცემში თბილისი პირველადი რეგისტრაციების 96–98%-ია.', 'ეს რეგიონის სვეტის ცვლილებაა, არა ბაზრის. ამიტომ რეგიონულ რუკას 2023 წლის შემდეგ არ ვაჩვენებთ.'],
    ['lim-fleet', 'პარკი: რეესტრი და რეალობა', `რეესტრში ${N(FACTS.police.register)} ავტომობილია, მაგრამ ნახევარი 20 წელზე ძველია და წელიწადში მხოლოდ ~2% იხსნება აღრიცხვიდან.`, `რეალურად მოძრავი პარკი შეფასებაა და ყოველთვის დიაპაზონად ჩანს: ${FACTS.police.live}. ${mk('proposed')}`],
    ['lim-new', 'ახალი და მეორადი', '„ახალი“ შეფასებაა: დამზადებიდან პირველ რეგისტრაციამდე 2 წელზე ნაკლები.', '2026 წლის აპრილის აქციზი მონაცემში ერთი კვარტლის დაგვიანებით ჩანს. 2021 წლის მფლობელის შეცვლის ტალღა ძველი ნომრების ვადაა, 2022 წლის მოტოციკლების ნახტომი კი მოპედების სავალდებულო რეგისტრაცია. ორივე წესია, არა ბაზარი.'],
    ['lim-imp', 'იმპორტი და რეგისტრაცია', 'იმპორტი და პირველადი რეგისტრაცია ძირითადად ერთი და იგივე მანქანებია (დაახლოებით 79%).', 'ამიტომ მათ არასოდეს ვკრებთ. იმპორტი ნიშნავს „შემოვიდა ქვეყანაში“, არა „გაიყიდა“. ტექნიკისთვის, რომელიც ნომერს არ იღებს (ბევრი ტრაქტორი, ამწე), იმპორტი ერთადერთი წყაროა.'],
    ['lim-waste', 'კოდი, რომელიც არ არსებობს', 'ნარჩენების კონტეინერს საკუთარი საბაჟო კოდი არ აქვს.', `ვაჩვენებთ მხოლოდ ზედა ზღვარს (კოდები 392510, 730900, 731010, 871680). ქუჩის განათებაც (9405) ზედა ზღვარია, მასში პროჟექტორებიც შედის. ძრავის ზეთი დიზელის კოდშია და უფასო ვაჭრობის მონაცემში საერთოდ არ ჩანს. ${mk('ceiling')}`],
    ['lim-news', 'სიახლეები', `წაკითხულია ${N((D.news || []).length || 300)} სათაური 10 საიტიდან. 175 927 ძველი სათაურის არქივი ჯერ წაუკითხავია.`, `„რატომ ეხება GT-ს“ ჩვენი წაკითხვაა, არა ფაქტი. ერთი პრეს-რელიზი ორ საიტზე ერთ ამბად ითვლება. ${mk('reading')}`],
    ['lim-det', 'კომპანიების პროფილები', 'Detective-ის პროფილები მხოლოდ საჯარო წყაროებიდანაა, წაკითხული 13–14 ნოემბერს.', 'მფლობელების, ხელმძღვანელების, თანამშრომლების და კერძო პირების სახელები ამოღებულია. ფინანსები კომპანიის საკუთარი ანგარიშგებიდანაა, ამიტომ „შემოთავაზებულია“.'],
    ['lim-gt', 'რაც საიტზე არასოდეს იქნება', 'GT-ის საკუთარი სისტემების (Zoho, Orisi) რიცხვები, მარჟები და თანამშრომლების სახელები.', 'GT ამ საიტზე ჩანს მხოლოდ ისე, როგორც მას გარეშე თვალი ხედავს: საჯარო ტენდერებით, რეესტრით და ანგარიშგებით.']
  ];
  V().innerHTML = crumbs(['მთავარი', '#/'], ['რისი ცოდნა არ შეგვიძლია']) + `<h1 class="pg">რისი ცოდნა არ შეგვიძლია</h1><p class="lead">თითოეული წყაროს საზღვრები ერთ ადგილას: რა არ ჩანს, რა არის გამოთვლილი და რატომ ზოგი რიცხვი ზედა ზღვარია.</p>
  <div class="limits">${L.map(([id, t, a, b]) => `<section class="glass panel" id="${id}"><h3>${esc(t)}</h3><p class="finding">${a}</p><p class="muted">${b}</p></section>`).join('')}</div>
  <p class="dim small">იხილეთ ასევე: <a href="#/sources">წყაროები და ხარისხი</a> · <a href="#/glossary">ლექსიკონი</a></p>`;
};
PAGES.search = (parts, params) => {
  const q = (params.q || '').toLowerCase().trim();
  // Georgian words also look for their English equivalents, since tender titles are summarised in English
  const terms = searchTerms(q);
  const hit = t => { const h = (t.no + ' ' + t.title + ' ' + (t.ka || '') + ' ' + t.buyer + ' ' + (t.winner || '') + ' ' + (t.type || '') + ' ' + (t.cat || '')).toLowerCase(); return terms.some(w => h.includes(w)); };
  const brandHit = new Set(D.O.filter(o => (o.brand + ' ' + o.model).toLowerCase().includes(q)).map(o => o.no));
  const tsAll = q ? D.T.filter(t => hit(t) || brandHit.has(t.no)).sort((a, b) => String(b.ann).localeCompare(a.ann)) : [];
  const cs = q ? D.C.filter(c => (c.name + ' ' + c.code).toLowerCase().includes(q)).slice(0, 20) : [];
  const bs = q ? [...new Map(D.O.filter(o => (o.brand + ' ' + o.model).toLowerCase().includes(q) && brandKey(o.brand)).map(o => [brandKey(o.brand), o.brand])).keys()].slice(0, 20) : [];
  const ns = q ? D.newsA.filter(x => JSON.stringify(x).toLowerCase().includes(q)).slice(0, 8) : [];
  const buys = q ? [...new Set(D.T.map(t => t.buyer))].filter(b => b && b.toLowerCase().includes(q)).slice(0, 12) : [];
  const profs = q ? (DET().profiles || []).filter(p => (p.name + ' ' + (p.name_en || '') + ' ' + (p.code || '') + ' ' + (p.brands || []).join(' ')).toLowerCase().includes(q)).slice(0, 12) : [];
  const imps = q ? impStats().lines.flatMap(l => [l, ...l.heads.map(h => ({ ...h, line: l }))]).filter(x => ((x.l || x.name || '') + ' ' + (x.brands || '') + ' ' + (x.hs || '')).toLowerCase().includes(q)).slice(0, 8) : [];
  const PG = [['ავტომობილების ბაზარი', '#/vehicles', 'რეგისტრაცია პარკი ბრენდი police'], ['იმპორტი და ვაჭრობა', '#/imports', 'საქსტატი import customs'], ['სიახლეები', '#/news', 'news'], ['ანგარიშები', '#/reports', 'detective report profile'], ['რისი ცოდნა არ შეგვიძლია', '#/limits', 'limits ხარვეზი შეზღუდვა'], ['წყაროები', '#/sources', 'sources'], ['ლექსიკონი', '#/glossary', 'glossary ტერმინი'], ['დღის მიმოხილვა', '#/today', 'today morning დილა'], ['შემსყიდველები', '#/buyers', 'buyers'], ['პირისპირ შედარება', '#/h2h', 'head to head']];
  D.cats.forEach(c => PG.push([c, '#/category/' + encodeURIComponent(c), 'კატეგორია ხუთი პასუხი']));
  const pgs = q ? PG.filter(([l, h, k]) => terms.some(w => (l + ' ' + k).toLowerCase().includes(w))) : [];
  V().innerHTML = `<h1 class="pg">ძიება: ${esc(params.q || '')}</h1><p class="lead">${N(tsAll.length)} ტენდერი, ${N(cs.length)} კომპანია, ${N(buys.length)} შემსყიდველი, ${N(profs.length)} პროფილი, ${N(bs.length)} ბრენდი, ${N(imps.length)} იმპორტის პოზიცია, ${N(ns.length)} სიახლე.${terms.length > 1 ? ` ეძებს ასევე: ${esc(terms.slice(1).join(', '))}.` : ''}${tsAll.length > 30 ? ` <a href="${link('/tenders/library', { s: params.q })}">ყველა ტენდერი ბიბლიოთეკაში →</a>` : ''} <a href="${link('/tenders/similar', { q: params.q })}">მსგავსი ტენდერების ძიება →</a></p>
  <div class="grid2"><div class="glass panel"><h3>ტენდერები (${N(tsAll.length)})</h3>${tsAll.slice(0, 30).map(t => trow(t, `<span class="tn">${esc(t.no)}</span>`, `${t.buyer} · ${t.ann || ''}`, M(t.con || t.est))).join('') || '<div class="dim">—</div>'}</div>
  <div class="glass panel"><h3>კომპანიები (${cs.length})</h3>${cs.map(c => `<a class="lrow" href="#/company/${encodeURIComponent(c.key)}"><span class="tn">${esc(c.code)}</span><span class="lt clamp1">${esc(c.name)}</span><span class="lm"></span></a>`).join('') || '<div class="dim">—</div>'}<h3 style="margin-top:14px">ბრენდები</h3><div class="chips">${bs.map(b => `<a class="chip" href="#/brand/${encodeURIComponent(b)}">${esc(b)}</a>`).join('') || '<div class="dim">—</div>'}</div>${ns.length ? `<h3 style="margin-top:14px">სიახლეები</h3>${ns.map(x => `<div class="nrow"><span class="date">${esc(String(pick(x, 'date') || '').slice(0, 10))}</span><div>${esc(pick(x, 'title', 'headline'))}</div></div>`).join('')}` : ''}</div></div>
  ${(pgs.length || buys.length || profs.length || imps.length) ? `<div class="grid2">${pgs.length ? `<div class="glass panel"><h3>გვერდები</h3><div class="chips">${pgs.map(([l, h]) => `<a class="chip" href="${h}">${esc(l)}</a>`).join('')}</div></div>` : ''}${buys.length ? `<div class="glass panel"><h3>შემსყიდველები (${N(buys.length)})</h3>${buys.map(b => `<a class="lrow" href="#/buyer/${encodeURIComponent(b)}"><span class="tn">შემსყ.</span><span class="lt clamp1">${esc(b)}</span><span class="lm">${N(D.T.filter(t => t.buyer === b).length)}</span></a>`).join('')}</div>` : ''}${profs.length ? `<div class="glass panel"><h3>Detective-ის პროფილები (${N(profs.length)})</h3>${profs.map(p => `<a class="lrow two" href="#/profile/${encodeURIComponent(p.id)}"><span class="tn">${esc(p.kind === 'brand' ? 'ბრენდი' : p.kind === 'group' ? 'ჯგუფი' : p.code || '')}</span><span class="lt"><span class="clamp1">${esc(p.name)}</span><span class="clamp1 dim small">${esc(SUM(p))}</span></span></a>`).join('')}</div>` : ''}${imps.length ? `<div class="glass panel"><h3>იმპორტი</h3>${imps.map(x => x.line ? `<a class="lrow" href="${link('/imports', { line: x.line.k })}"><span class="tn">${esc(x.k || '')}</span><span class="lt clamp1">${esc(x.name)}</span><span class="lm">${esc(x.line.l)}</span></a>` : `<a class="lrow" href="${link('/imports', { line: x.k })}"><span class="tn">მიმართ.</span><span class="lt clamp1">${esc(x.l)}</span><span class="lm">${esc(x.brands)}</span></a>`).join('')}</div>` : ''}</div>` : ''}`;
};

/* ---------- tiny markdown for the Detective's reports (headings, lists, tables, bold, links kept as text) ---------- */
function md(src) {
  const inl = s => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  const L = String(src || '').replace(/\r/g, '').split('\n'); let out = '', i = 0;
  while (i < L.length) {
    const l = L[i];
    if (/^\s*$/.test(l)) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { const lv = Math.min(4, m[1].length + 1); out += `<h${lv} id="s-${i}">${inl(m[2])}</h${lv}>`; i++; continue; }
    if (/^\|/.test(l)) { const rows = []; while (i < L.length && /^\|/.test(L[i])) { rows.push(L[i]); i++; } const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim()); const body = rows.filter(r => !/^\|[\s:|-]+\|?$/.test(r)); const NUMC = c => !/^\d{1,2}\.\d{1,2}\.\d{4}$|^\d{4}-\d{2}-\d{2}$/.test(c) && /^[-+]?[\d\s.,]+(%|\s?(m|bn|k|GEL|USD|EUR|₾|\$|€|მლნ|ათ\.)(\s?(GEL|₾|ლარი|USD))?|\s?მლნ ლარი|\s?მლრდ ლარი)?$/.test(c); const B = body.slice(1).map(cells); const nc = cells(body[0]).map((_, k) => { const v = B.map(r => r[k] || '').filter(Boolean); return v.length && v.filter(NUMC).length / v.length >= 0.6; }); out += `<div class="tablewrap" tabindex="0"><table class="data"><thead><tr>${cells(body[0]).map((c, k) => `<th${nc[k] ? ' class="num"' : ''}>${inl(c)}</th>`).join('')}</tr></thead><tbody>${B.map(r => `<tr>${r.map((c, k) => `<td${nc[k] ? ' class="num"' : ''}>${inl(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; continue; }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) { const ord = /^\s*\d+\./.test(l); const it = []; while (i < L.length && /^\s*([-*]|\d+\.)\s+/.test(L[i])) { it.push(L[i].replace(/^\s*([-*]|\d+\.)\s+/, '')); i++; } out += `<${ord ? 'ol' : 'ul'}>${it.map(x => `<li>${inl(x)}</li>`).join('')}</${ord ? 'ol' : 'ul'}>`; continue; }
    if (/^>\s?/.test(l)) { const q = []; while (i < L.length && /^>\s?/.test(L[i])) { q.push(L[i].replace(/^>\s?/, '')); i++; } out += `<blockquote>${inl(q.join(' '))}</blockquote>`; continue; }
    const p = []; while (i < L.length && !/^\s*$/.test(L[i]) && !/^(#{1,4}\s|\||\s*([-*]|\d+\.)\s|>)/.test(L[i])) { p.push(L[i]); i++; } out += `<p>${inl(p.join(' '))}</p>`;
  }
  return out;
}

/* ---------- Reports: the Detective's company reports and the tender reports ---------- */
PAGES.reports = () => {
  const det = DET(); const R = det.reports || []; const P = det.profiles || [];
  V().innerHTML = crumbs(['კომპანიები', '#/companies'], ['ანგარიშები']) + `<h1 class="pg">ანგარიშები</h1><p class="lead">მზა ანგარიშები ერთ ადგილას: Detective-ის კომპანიების ანგარიშები და პროფილები, ტენდერების ანგარიშები და ექსპორტი.</p>
  <h2>კომპანიების ანგარიშები</h2>
  ${R.length ? `<div class="tiles">${R.map(r => `<a class="glass tile" href="#/report/${encodeURIComponent(r.id)}"><div class="t">${esc(r.title)}</div><div class="d">${esc(r.company || '')}${r.date ? ' · ' + esc(r.date) : ''}</div><div class="d">${esc(r.summary || '')}</div></a>`).join('')}</div>` : `<div class="banner ph"><span class="mk ph">მალე</span> Detective-ის ორი ანგარიში (GT Group, თეგეტა) ლეპტოპის სესიიდან მოდის. როგორც კი გადმოვა, აქ და კომპანიის გვერდზე გამოჩნდება.</div>`}
  ${P.length ? `<h2>Detective-ის პროფილები (${N(P.length)})</h2><div class="glass panel"><h3>ჯგუფები</h3><div class="chips">${P.filter(p => p.kind === 'group').map(p => `<a class="chip" href="#/profile/${encodeURIComponent(p.id)}">${esc(p.name)}</a>`).join('')}</div><h3>ბრენდები (${N(P.filter(p => p.kind === 'brand').length)})</h3><div class="chips">${P.filter(p => p.kind === 'brand').map(p => `<a class="chip" href="#/profile/${encodeURIComponent(p.id)}">${esc(p.name)}</a>`).join('')}</div><h3>კომპანიები (${N(P.filter(p => p.kind === 'company').length)})</h3><input id="pq" type="search" placeholder="კომპანიის სახელი ან კოდი" aria-label="კომპანიის ძიება" style="width:100%;max-width:420px;margin:4px 0 10px"><div id="plist"></div><p class="dim small">ყველა კომპანია, რომელიც 2025–2026 წლის არეალის ტენდერებში მონაწილეობდა, Detective-ის რიგით. ფიზიკური პირები და ადამიანების სახელები ამოღებულია.</p></div>` : ''}
  <h2>ტენდერების ანგარიშები</h2>
  <div class="tiles"><a class="glass tile" href="#/tenders/reports"><div class="t">გრაფიკები და Excel</div><div class="d">კატეგორია, წელი, GT-ის შედეგი; ჩამოტვირთვა და AI-სთვის ექსპორტი</div></a><a class="glass tile" href="#/tenders/results"><div class="t">შედეგები და გაკვეთილები</div><div class="d">დისკვალიფიკაციები და მიზეზები</div></a><a class="glass tile" href="#/tenders/pipeline"><div class="t">გეგმიდან ხელშეკრულებამდე</div><div class="d">კვლევა → ტენდერი → ხელშეკრულება → მიწოდება</div></a></div>`;
  const pq = $('#pq'); if (pq) { const C = P.filter(p => p.kind === 'company').sort((a, b) => ((a.ts || {}).rank || 9999) - ((b.ts || {}).rank || 9999)); const dr = () => { const q = pq.value.trim().toLowerCase(); const L = C.filter(p => !q || (p.name + ' ' + (p.name_en || '') + ' ' + p.code).toLowerCase().includes(q)); $('#plist').innerHTML = L.slice(0, 30).map(p => `<a class="lrow two" href="#/profile/${encodeURIComponent(p.id)}"><span class="tn">${esc(p.code)}</span><span class="lt"><span class="clamp1">${esc(p.name)}</span><span class="clamp1 dim small">${esc(SUM(p))}</span></span><span class="lm">${p.ts ? `${N(p.ts.wins)} / ${N(p.ts.bids)}` : ''}</span></a>`).join('') + (L.length > 30 ? `<div class="dim small">ნაჩვენებია 30 / ${N(L.length)}</div>` : ''); }; pq.oninput = dr; dr(); }
};
PAGES.report = parts => {
  const id = decodeURIComponent(parts[1] || ''); const r = (DET().reports || []).find(x => x.id === id);
  if (!r) { V().innerHTML = crumbs(['კომპანიები', '#/companies'], ['ანგარიშები', '#/reports'], ['ვერ მოიძებნა']) + '<h1 class="pg">ანგარიში ვერ მოიძებნა</h1>'; return; }
  const langs = Object.keys(r.files || {}); let lang = localStorage.getItem('gta-rlang') || 'ka'; if (!langs.includes(lang)) lang = langs[0];
  const ent = r.entity ? D.cBy.get(r.entity) : null;
  V().innerHTML = crumbs(['კომპანიები', '#/companies'], ['ანგარიშები', '#/reports'], [r.title]) + `<h1 class="pg">${esc(r.title)}</h1><p class="lead">${esc(r.company || '')}${r.date ? ' · ' + esc(r.date) : ''} · Detective ${mk('proposed')}${ent ? ` · <a href="#/company/${encodeURIComponent(ent.key)}">ტენდერები და ბაზარი ამ კომპანიაზე →</a>` : ''}</p>
  ${langs.length > 1 ? `<div class="seg" role="group" aria-label="ენა">${langs.map(l => `<button type="button" data-lang="${l}" aria-pressed="${l === lang}">${l === 'ka' ? 'ქართული' : 'English'}</button>`).join('')}</div>` : ''}
  <div class="split report"><div class="glass panel toc"><h3>შინაარსი</h3><div id="rtoc" class="dim small">იტვირთება…</div></div><article class="glass panel md" id="rbody"><div class="dim">იტვირთება…</div></article></div>
  <p class="dim small">ანგარიში შედგენილია მხოლოდ საჯარო წყაროებით. პირების სახელები და პირადი კონტაქტები ამოღებულია. ფრჩხილებში წყაროს ნომრებია, ისინი ანგარიშის ბოლოს ცხრილშია.</p>`;
  const load = async l => {
    const txt = await fetch('/data/' + r.files[l], { cache: 'no-cache' }).then(x => x.ok ? x.text() : '').catch(() => '');
    if (!txt) { $('#rbody').innerHTML = '<div class="dim">ანგარიში ვერ ჩაიტვირთა.</div>'; return; }
    const heads = [...txt.matchAll(/^(#{2})\s+(.*)$/gm)].map(m => m[2]);
    $('#rbody').innerHTML = md(txt); $('#rbody').lang = l;
    $('#rtoc').innerHTML = heads.map((h, k) => `<div><a href="javascript:void 0" data-h="${k}">${esc(h)}</a></div>`).join('');
    const hs = [...V().querySelectorAll('article.md h3')]; V().querySelectorAll('[data-h]').forEach(a => a.onclick = () => { const t = hs[+a.dataset.h]; if (t) t.scrollIntoView({ behavior: 'smooth' }); });
  };
  V().querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { lang = b.dataset.lang; localStorage.setItem('gta-rlang', lang); V().querySelectorAll('[data-lang]').forEach(x => x.setAttribute('aria-pressed', x.dataset.lang === lang)); load(lang); });
  load(lang);
};
PAGES.profile = parts => {
  const id = decodeURIComponent(parts[1] || ''); const p = (DET().profiles || []).find(x => x.id === id);
  if (!p) { V().innerHTML = crumbs(['კომპანიები', '#/companies'], ['ანგარიშები', '#/reports'], ['ვერ მოიძებნა']) + '<h1 class="pg">პროფილი ვერ მოიძებნა</h1>'; return; }
  const draw = x => {
    const ent = p.kind === 'group' ? D.cBy.get(Object.keys(DET_GRP).find(k => DET_GRP[k] === p.id)) : p.code ? [...D.cBy.values()].find(c => c.code === String(p.code)) : null;
    const rep = (DET().reports || []).find(r => r.profile === p.id);
    const ts = x.tender_stats; const ci = x.company_info;
    V().innerHTML = crumbs(['კომპანიები', '#/companies'], ['ანგარიშები', '#/reports'], [p.name]) + `<h1 class="pg">${esc(p.name)}</h1><p class="lead">${esc(({ group: 'ჯგუფი', company: 'კომპანია', brand: 'ბრენდი' })[p.kind] || '')}${p.name_en ? ' · ' + esc(p.name_en) : ''}${p.code ? ' · კოდი ' + esc(p.code) : ''}${p.group ? ' · ' + esc(p.group) : ''} · Detective, ${esc(p.date || '')} ${mk('proposed')}</p>
    <div class="chips">${ent ? `<a class="chip" href="#/company/${encodeURIComponent(ent.key)}">ტენდერები და ბაზარი საიტზე →</a>` : ''}${rep ? `<a class="chip" href="#/report/${encodeURIComponent(rep.id)}">სრული ანგარიში →</a>` : ''}${p.kind === 'brand' ? `<a class="chip" href="#/brand/${encodeURIComponent(brandKey(p.name))}">ბრენდის გვერდი →</a>` : ''}</div>
    ${p.summary ? `<div class="glass panel"><p class="sentence">${esc(SUM(p))}</p>${(p.brands || []).length > 1 ? `<div class="chips tight">${p.brands.map(b => `<a class="chip" href="#/brand/${encodeURIComponent(brandKey(b))}">${esc(b)}</a>`).join('')}</div>` : ''}</div>` : ''}
    ${ts ? `<div class="kpis"><div class="glass kpi"><div class="v">${N(ts.bids)}</div><div class="l">მონაწილეობა</div><div class="s">2025–2026, Detective-ის არეალი</div></div><div class="glass kpi"><div class="v">${N(ts.wins)}</div><div class="l">მოგება</div></div><div class="glass kpi"><div class="v">${M(ts.contract_sum_gel)}</div><div class="l">ხელშეკრულებები</div></div>${ts.vs_gt && ts.vs_gt.tenders ? `<div class="glass kpi accent"><div class="v">${N(ts.vs_gt.tenders)}</div><div class="l">შეხვდა GT-ს</div><div class="s">მან მოიგო ${N(ts.vs_gt.it_won)}, GT-მ ${N(ts.vs_gt.gt_won)} · GT-ზე იაფი ${N(ts.vs_gt.offered_lower)}-ჯერ</div></div>` : ''}</div>` : ''}
    ${LANG.get() === 'ka' && (x.sections || []).some(s => s.text && !s.text_ka) ? `<div class="banner ph">ამ კომპანიის დეტალური ტექსტი ჯერ ქართულად თარგმნილი არ არის, ამიტომ ქვემოთ ინგლისურ ორიგინალს ხედავთ. ქართულად თარგმნილია 120 კომპანია, რომლებიც GT-ს ტენდერებში ყველაზე ხშირად ხვდება.</div>` : ''}<article class="glass panel md"${LANG.get() === 'ka' && (x.sections || []).some(s => s.text && !s.text_ka) ? ' lang="en"' : ''}>${(x.sections || []).map(s => `<h2>${esc(s.title)}</h2>${detText(STX(s))}`).join('') || '<div class="dim">ტექსტი არ არის.</div>'}</article>
    ${(x.companies || []).length ? `<div class="glass panel"><h3>კომპანიების ხე</h3><div class="tablewrap" tabindex="0"><table class="data"><thead><tr><th>კომპანია</th><th class="num">კოდი</th><th>წილი</th><th>სტატუსი</th><th>ქვეყანა</th></tr></thead><tbody>${x.companies.map(c => { const cn = String(c.country || ''); const cb = cn.replace(/\s*\(from the name\)/, ''); const ck = ({ Georgia: 'საქართველო', Armenia: 'სომხეთი', Azerbaijan: 'აზერბაიჯანი', Uzbekistan: 'უზბეკეთი', Kyrgyzstan: 'ყირგიზეთი', Kazakhstan: 'ყაზახეთი', 'United States': 'აშშ', Ukraine: 'უკრაინა', Tajikistan: 'ტაჯიკეთი' })[cb] || cb; return `<tr><td>${esc(c.name_ka || c.name || '')}${c.name_ka && c.name ? `<div class="dim small">${esc(c.name)}</div>` : ''}</td><td class="num">${esc(c.code || '')}</td><td>${c.share ? esc(c.share) + '%' : ''}</td><td>${esc(({ parent: 'მშობელი კომპანია', owner: 'მფლობელი', active: 'მოქმედი', inactive: 'არამოქმედი', left: 'ჯგუფიდან გასული', abroad: 'საზღვარგარეთ', 'abroad-inactive': 'საზღვარგარეთ, არამოქმედი', related: 'დაკავშირებული', joint: 'ერთობლივი', unclear: 'გაურკვეველი' })[c.status] || c.status || '')}</td><td>${esc(ck)}${cn !== cb ? ' <span class="dim small">(სახელიდან)</span>' : ''}</td></tr>`; }).join('')}</tbody></table></div></div>` : ''}
    ${(x.tenders || []).length ? `<div class="glass panel"><h3>ტენდერები Detective-ის არეალში (${N(x.tenders.length)})</h3><div class="tablewrap" tabindex="0"><table class="data"><thead><tr><th>ტენდერი</th><th>შემსყიდველი</th><th class="num">შეთავაზება</th><th class="num">ხელშეკრულება</th><th>გამარჯვებული</th><th class="num">GT-თან</th></tr></thead><tbody>${x.tenders.map(t => `<tr${t.status === 'won' ? ' class="gtrow"' : ''}><td>${D.byNo.get(t.tender) ? `<a class="tn" href="#/tender/${encodeURIComponent(t.tender)}">${esc(t.tender)}</a>` : esc(t.tender)}<div class="dim small">${esc(t.what || '')}${t.brand ? ' · ' + esc(t.brand) : ''}</div></td><td class="small">${esc(t.buyer || '')}</td><td class="num">${M(t.last_offer_gel)}</td><td class="num">${M(t.contract_gel)}</td><td class="small">${esc(t.winner || '—')}</td><td class="num">${t.vs_gt_pct == null ? '—' : (t.vs_gt_pct > 0 ? '+' : '') + D1(t.vs_gt_pct * 100) + '%'}</td></tr>`).join('')}</tbody></table></div><p class="dim small">„GT-თან“: რამდენით იყო მისი შეთავაზება GT-ზე მეტი ან ნაკლები იმავე ტენდერში. მონაცემი 24 ნოემბრისაა.</p></div>` : ''}
    ${ci ? `<div class="glass panel"><h3>რეკვიზიტები</h3><dl class="kv">${[['ფორმა', ci.legal_form], ['ქალაქი', ci.city], ['მისამართი', ci.legal_address], ['ვებგვერდი', ci.website]].filter(r => r[1]).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div>` : ''}`;
  };
  if (p.kind === 'company' && p.file && !p._x) { V().innerHTML = `<div class="glass panel">იტვირთება…</div>`; getJSON('det/' + p.file).then(x => { p._x = x || {}; draw(p._x); }); return; }
  draw(p._x || p);
};

/* ---------- Company page: the other channels for the same company ---------- */
function companyChannels(c, offs) {
  const V0 = vehStats(); const br = V0.brandRows.find(r => r.y === V0.ly); const prev = V0.brandRows.find(r => r.y === V0.py);
  const brands = groupSum(offs.filter(o => o.brand), o => brandKey(o.brand)).slice(0, 8);
  const reg = brands.map(b => { const x = br && br.list.find(z => brandKey(z.brand) === b.l); const y = prev && prev.list.find(z => brandKey(z.brand) === b.l); return { l: b.l, n: b.v, reg: x ? x.vehicles : null, rank: x ? x.rank : null, regP: y ? y.vehicles : null }; });
  const names = c.isGroup ? (c.members || []).map(m => m.name).concat([c.name.replace(' ჯგუფი', '')]) : [c.name];
  const news = newsAbout(names.concat(c.name === 'თეგეტა ჯგუფი' ? ['თეგეტა'] : c.name === 'GT ჯგუფი' ? ['ჯი-თი'] : []));
  const p = detFor(c.name, c.code, c.key);
  const rep = (DET().reports || []).filter(r => r.entity === c.key || (p && r.profile === p.id));
  const cats = [...new Set(D.T.filter(t => (D.offBy.get(t.no) || []).some(o => offs.includes(o))).map(t => t.cat))];
  const lines = impStats().lines.filter(l => cats.includes(l.cat));
  return `<h2>იგივე კომპანია სხვა წყაროებში</h2><div class="grid2 two">
  <div class="glass panel"><h3>Detective-ის პროფილი და ანგარიშები</h3>${p ? `<p class="sentence">${esc(SUM(p))}</p><a class="more" href="#/profile/${encodeURIComponent(p.id)}">სრული პროფილი →</a>` : '<div class="dim small">პროფილი ჯერ არ არის გადმოტანილი.</div>'}${rep.map(r => `<div><a href="#/report/${encodeURIComponent(r.id)}">${esc(r.title)} →</a></div>`).join('')}</div>
  <div class="glass panel"><h3>მისი ბრენდები ბაზარზე, ${esc(V0.ly)}</h3>${reg.length ? `<div class="tablewrap"><table class="data"><thead><tr><th>ბრენდი</th><th class="num">შეთავაზება</th><th class="num">რეგისტრაცია</th></tr></thead><tbody>${reg.map(r => `<tr><td><a href="#/brand/${encodeURIComponent(r.l)}">${esc(r.l)}</a></td><td class="num">${N(r.n)}</td><td class="num">${r.reg == null ? '<span class="dim">—</span>' : `${N(r.reg)} <span class="dim small">#${r.rank}</span>`}</td></tr>`).join('')}</tbody></table></div><p class="dim small">რეგისტრაცია police.ge-დან, ${esc(V0.ly)} ${esc(V0.qs.join(', '))}; ბრენდის ყველა იმპორტიორი ერთად. „—“: ტოპ 30-ს გარეთ.</p>` : '<div class="dim small">შეთავაზებებში ბრენდი არ წერია.</div>'}</div>
  <div class="glass panel"><h3>იმპორტი მის მიმართულებებში</h3>${lines.length ? lines.map(l => `<a class="lrow two" href="${link('/imports', { line: l.k })}"><span class="lt"><span class="clamp1">${esc(l.l)}</span><span class="dim small">${USD(l.y[impStats().py])} · ${chgS(chg(l.y[impStats().py], l.y[impStats().ppy]))}</span></span><span class="lm"></span></a>`).join('') + `<p class="dim small">${esc(impStats().py)} წინა წელთან, საქსტატი. კომპანიის საკუთარი იმპორტი საქსტატში არ ჩანს.</p>` : '<div class="dim small">კატეგორიებს იმპორტის მიმართულება არ ემთხვევა.</div>'}</div>
  <div class="glass panel"><h3>სიახლეები (${N(news.length)})</h3>${news.slice(0, 6).map(x => newsRow(x, { chips: false })).join('') || '<div class="dim small">ბოლო სათაურებში არ ჩანს.</div>'}</div></div>`;
}

/* ---------- Boot ---------- */
async function start() {
  $('#app').hidden = false;
  $('#view').innerHTML = '<div class="loader"><div class="ring"></div><div>მონაცემები იტვირთება…</div></div>';
  const syncLang = () => document.querySelectorAll('[data-ui-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.uiLang === LANG.get())));
  syncLang(); document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ui-lang]'); if (!b) return; LANG.set(b.dataset.uiLang); syncLang(); const y = window.scrollY; render(); setTimeout(() => window.scrollTo(0, y), 80); });
  if (localStorage.getItem('gta-present') === '1') { document.body.classList.add('present'); const pb = document.getElementById('presentBtn'); if (pb) pb.setAttribute('aria-pressed', 'true'); }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#presentBtn'); if (!b) return; const on = document.body.classList.toggle('present'); localStorage.setItem('gta-present', on ? '1' : '0'); b.setAttribute('aria-pressed', on); });
  const atDoor = !sessionStorage.getItem('gta-in') && /^#?\/?$/.test(location.hash);
  if (atDoor) ENTRY.open();
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#soundBtn'); if (!b) return; b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#replayEntry'); if (!b) return; sessionStorage.removeItem('gta-in'); window.scrollTo(0, 0); ENTRY.open(); });
  await loadAll(); dataBar(); render(); $('#wlcount').textContent = WL.get().length || '';
  window.addEventListener('hashchange', render);
  document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $('#topsearch input').focus(); } });
  $('#topsearch').onsubmit = e => { e.preventDefault(); const q = e.target.querySelector('input').value.trim(); if (!q) return; const t = D.byNo.get(q.toUpperCase()) || D.byNo.get(q); e.target.querySelector('input').value = t ? '' : q; e.target.querySelector('input').blur(); location.hash = t ? '#/tender/' + encodeURIComponent(t.no) : link('/search', { q }); };
}
start();
})();
