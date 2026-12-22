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
const FILES = ['manifest','tenders','offers','stage_sheet','contracts','plans_research','companies','police_summary','geostat_summary','news','cross_check','news_gt','detective','product_map','gt_catalogue','disc_fix','web_catalogue'];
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
const KA_NAME = n => /^private person$/i.test(String(n).trim()) ? 'ფიზიკური პირი' : String(n || '').replace(/^(შპს|სს) '([^']+?)~?$/, '$1 $2').replace(/~+$/, '');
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
  buildCompanies(); if (D.has.product_map) PM();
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
  const chips = act.length ? `<div class="fchips">${act.map(k => `<button class="fchip" data-unf="${k}" title="მოხსნა">${FLABEL[k] || k}: ${esc((k === 'my' || k === 'nw') ? 'კი' : (k === 'pn' ? pmName(f[k]) : k === 'psz' ? sizeLbl(f[k]) : k === 'read' ? READ_L[f[k]] : (k === 'gtbid' || k === 'gtwon') ? yn2[f[k]] : f[k]) || f[k])} ✕</button>`).join('')}</div>` : '';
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
const NEW_SINCE = VISIT.prev || new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
const isNew = t => !!(t.ann && t.ann > NEW_SINCE);
const ndot = t => isNew(t) ? '<span class="nd" role="img" title="ახალია შენი ბოლო ვიზიტის შემდეგ" aria-label="ახალი"></span>' : '';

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

function hubMap(params) {
  const f = { ...params }; const base = '/tenders/map';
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
    $('#hubbody').querySelectorAll('[data-cols]').forEach(b => b.onclick = () => { f.cols = b.dataset.cols === 'q' ? 'q' : ''; setParams(base, f); hubMap(f); });
    $('#hubbody').querySelectorAll('[data-val]').forEach(b => b.onclick = () => { f.val = b.dataset.val === 'money' ? 'money' : ''; setParams(base, f); hubMap(f); });
    $('#hubbody').querySelectorAll('[data-color]').forEach(b => b.onclick = () => { f.color = b.dataset.color === 'gt' ? 'gt' : ''; setParams(base, f); hubMap(f); });
  };
  const T = D.T;
  const tiles = [
    ['library', 'ტენდერების ბიბლიოთეკა', N(T.length), 'ყველა ტენდერი ერთ ცხრილში'], ['similar', 'მსგავსი ტენდერები', '', 'შეთავაზებამდე: რა მოხდა მსგავსში'],
    ['upcoming', 'ახალი და მომავალი', N(T.filter(t => t.read === 'new').length), 'ახალი, ვადები, ხელახლა გამოცხადებული'], ['pipeline', 'გეგმიდან ხელშეკრულებამდე', N(D.contracts.length), 'კვლევა → ტენდერი → ხელშეკრულება'],
    ['prices', 'ფასები', N(D.O.filter(o => o.price).length), 'შეთავაზება ფასით'], ['results', 'შედეგები და გაკვეთილები', N(D.O.filter(o => o.ok === false).length), 'დისკვალიფიკაცია'],
    ['reports', 'ანგარიშები', '', 'გრაფიკები, Excel, AI-სთვის ექსპორტი']];
  V().innerHTML = crumbs(['ტენდერები', '#/tenders'], ['მიმოხილვები და რეპორტები', '#/tenders/reports'], ['ტენდერების რუკა']) + `<h1 class="pg">ტენდერების რუკა</h1>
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
const LIBCOLS = [['buyer', 'შემსყიდველი', 4], ['cat', 'კატეგორია', 5], ['est', 'სავარაუდო', 6], ['winner', 'გამარჯვებული', 7], ['win', 'მოგებული ფასი', 8], ['gt', 'GT', 9], ['bidders', 'მონაწილე', 10], ['disc', 'ფასდაკლება', 11], ['link', 'პორტალის ბმული', 12]];
const LC = { get: () => { try { const v = JSON.parse(localStorage.getItem('gta-libcols')); return Array.isArray(v) ? v : ['cat']; } catch (e) { return ['cat']; } }, set: a => localStorage.setItem('gta-libcols', JSON.stringify(a)),
  apply: () => { let st = document.getElementById('libcolstyle'); if (!st) { st = document.createElement('style'); st.id = 'libcolstyle'; document.head.appendChild(st); } st.textContent = LC.get().map(k => { const c = LIBCOLS.find(x => x[0] === k); return c ? `table.lib2 th:nth-child(${c[2]}),table.lib2 td:nth-child(${c[2]}){display:none}` : ''; }).join(''); } };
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
  ${(() => { reannounced(); const r = D._reBy.get(t.no); return r ? `<div class="banner real">${r.from.no === t.no ? `ეს ტენდერი შეწყდა და ხელახლა გამოცხადდა: <a href="#/tender/${encodeURIComponent(r.to.no)}">${esc(r.to.no)}</a> (${esc(r.to.ann)})` : `ეს ხელახლა გამოცხადებული ტენდერია; წინა, შეწყვეტილი: <a href="#/tender/${encodeURIComponent(r.from.no)}">${esc(r.from.no)}</a> (${esc(r.from.ann)})`}. ${mk('proposed')}</div>` : ''; })()}${t.off && !t.works ? `<div class="banner ph">ეს ტენდერი ჩვენს პროდუქტს არ ეხება (${esc(pmName(t.pn))}). პორტალმა „${esc(t.cat)}“ კატეგორიაში ჩასვა, ამიტომ სიაშია, მაგრამ ბაზრის ზომასა და მსგავს ტენდერებში არ ითვლება. ${mk('proposed')}</div>` : ''}${t.works ? `<div class="banner ph">ეს სამშენებლო სამუშაოა, არა ტექნიკის შესყიდვა. პორტალმა „${esc(t.cat)}“ კატეგორიაში ჩასვა, ამიტომ არეალშია, მაგრამ ფასებისა და მსგავსი ტენდერების სტატისტიკაში არ ითვლება.</div>` : ''}<div class="glass panel">${qh('ტენდერის ბარათი პორტალიდან: შემსყიდველი, ვადა, თანხები და გამარჯვებული. ნიშანი გვიჩვენებს, რამდენად სანდოა ჩანაწერი, ზოლი კი რამდენად წავიკითხეთ დოკუმენტები.')}<div class="card-head"><div><h1 class="pg tt" style="margin-top:0">${esc(TT(t))}</h1>${TT2(t) ? `<div class="tt-en" lang="${LANG.get() === 'en' ? 'ka' : 'en'}">${LANG.get() === 'en' ? 'ქართულად: ' : 'ორიგინალი: '}${esc(TT2(t))}</div>` : ''}<div class="muted">${starBtn(t.no)} ${esc(t.no)} <button class="btn tiny" onclick="navigator.clipboard&&navigator.clipboard.writeText('${esc(t.no)}');this.textContent='დაკოპირდა'">კოპირება</button> · ${t.buyer ? `<a href="#/buyer/${encodeURIComponent(t.buyer)}">${esc(t.buyer)}</a>` : ''}</div></div>
   <div>${mk(t.mark)} ${readPill(t.read)} ${t.url ? `<a class="btn small" href="${esc(t.url)}" target="_blank" rel="noopener">პორტალზე ნახვა ↗</a>` : `<a class="btn small" href="https://tenders.procurement.gov.ge/" target="_blank" rel="noopener">პორტალი ↗</a>`} <button type="button" class="btn small" onclick="print()" title="ერთი გვერდი, შეხვედრისთვის">ბეჭდვა</button></div></div>
   <div class="facts">${[[tipk('cpv', 'კატეგორია'), `<a href="#/category/${encodeURIComponent(t.cat)}">${esc(t.cat)}</a> <span class="dim small">CPV ${esc(CPV_OF[t.cat] || '—')}</span>`], ['ტიპი', esc(t.type)], ['პროცედურა', esc(t.proc)], ['სტატუსი', esc(t.status)], ['გამოცხადდა', esc(t.ann)], ['ვადა', esc(t.dl) + (t.dl ? (() => { const d = Math.round((new Date(t.dl) - new Date(new Date().toISOString().slice(0, 10))) / 864e5); return d >= 0 ? ` <span class="pill warn">${d === 0 ? 'დღეს' : d + ' დღე'}</span>` : ''; })() : '')], [tipk('est', 'სავარაუდო ღირებულება'), M(t.est)], [tipk('con', 'ხელშეკრულება'), M(t.con) + (discOf(t) != null ? ` <span class="dim small">${tipk('disc', 'ფასდაკლება ' + Math.round(discOf(t) * 100) + '%')}</span>` : '')], [tipk('bidders', 'მონაწილე'), N(t.bidders)], ['გამარჯვებული', t.winner ? tipx(TIP.company(t.winner_code || t.winner), `<a href="#/company/${encodeURIComponent(t.winner_code || t.winner)}">${esc(t.winner)}</a>`) : '—']].map(([l, v]) => `<div class="fact"><div class="l">${l}</div><div class="v">${v || '—'}</div></div>`).join('')}</div></div>
  ${(() => { PM(); const rs = researchFor(t); const pl = t.pn ? `<div class="pmline">${pmFit(t)} <span class="dim small">პროდუქტი:</span> ${pmPath(t.pn).map(id => `<a href="${link('/tenders/products', { cat: t.cat, node: id })}">${esc(pmName(id))}</a>`).join(' › ')}${sizeKey(t) ? ' · ' + esc(sizeLbl(sizeKey(t))) : ''}${t.phi ? '' : ' ' + mk('weak')}</div>` : ''; return `<div class="glass panel tline">${qh('ამ ტენდერის ადგილი პროდუქტების რუკაზე. მწვანე წერტილი: GT-ს ამ პროდუქტზე შეთავაზება ადრე ჰქონია.')}${pl}${rs ? `<div class="small">ბაზრის კვლევიდან მოვიდა: ამ შემსყიდველმა კვლევა ${esc(rs)} წელს გახსნა ${mk('reading')}</div>` : ''}<a class="btn small" href="${link('/tenders/similar', { no: t.no })}">მსგავსი ტენდერების პოვნა</a></div>`; })()}<div class="glass panel">${qh('რას ითხოვდა შემსყიდველი: სპეციფიკაცია, გამოცდილება, სერტიფიკატები, გარანტია. წყარო: ტენდერის დოკუმენტები პორტალზე.')}<h3>რა მოითხოვეს</h3>${placeholder('სპეციფიკაციის მოკლე შინაარსი, გამოცდილება, სერტიფიკატები, წარმოშობა, გარანტია, მიწოდების ვადა', 'შეივსება ტენდერის დოკუმენტების წაკითხვის ჩანაწერებიდან')}</div>
  <div class="glass panel">${qh('ყველა შეთავაზება ამ ტენდერში, იაფიდან ძვირისკენ. წყარო: პორტალის შეთავაზებების გვერდი და დისკვალიფიკაციის ოქმი.')}<h3>ვინ მონაწილეობდა</h3>${offs.length ? `<div class="tablewrap"><table class="data"><thead><tr><th>კომპანია</th><th>ფასი</th><th>ბრენდი / მოდელი</th><th>შედეგი</th><th>სერტიფიკატები</th></tr></thead><tbody>${offs.map(o => `<tr><td>${tipx(TIP.company(o.code || o.company), `<a href="#/company/${encodeURIComponent(o.code || o.company)}">${esc(o.company)}</a>`)}${isGTo(o) ? '' : ' ' + rivalDot(entityOf(o.company, o.code))}${isGTo(o) ? ' <span class="pill gt">GT</span>' : ''}</td><td class="num">${M(o.price)}</td><td>${brandLink(o.brand)} <span class="dim">${esc(o.model)}</span></td><td>${o.ok === false ? `<span class="pill bad">დისკვალიფიცირებული</span><div class="dim">${esc(DQ(o))}</div>` : o.company === t.winner ? '<span class="pill gt">გამარჯვებული</span>' : o.st ? esc(o.st) : o.ok ? 'კვალიფიცირებული' : '—'}</td><td class="dim">${esc(o.had)}${o.miss ? `<div style="color:#ffb3b3">აკლდა: ${esc(o.miss)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="dim">შეთავაზებები არ არის ჩაწერილი.</div>'}</div>
  <div class="glass panel">${qh('ხელმოწერილი ხელშეკრულება: მომწოდებელი, თანხა და მიწოდების ვადა. წყარო: პორტალის CON ბარათი.')}<h3>ხელშეკრულება</h3>${ks.length ? ks.map(k => { const dd = pick(k, 'delivery_date'); const td = new Date().toISOString().slice(0, 10); const fx = [['მომწოდებელი', esc(pick(k, 'supplier')) + (isGTn(pick(k, 'supplier')) ? ' <span class="pill gt">GT</span>' : '')], ['ღირებულება', M(num(pick(k, 'value_gel'))) + (t.est && num(pick(k, 'value_gel')) ? ` <span class="dim small">· სავარაუდოს ${Math.round(100 * num(pick(k, 'value_gel')) / t.est)}%</span>` : '')], ['ხელმოწერა', esc(pick(k, 'signed_date') || '—')], ['მიწოდების ვადა', dd ? esc(dd) + (dd < td ? ' <span class="dim small">გავიდა</span>' : ` <span class="dim small">${Math.round((new Date(dd) - new Date(td)) / 864e5)} დღე დარჩა</span>`) : '—']]; return `<div class="kcard"><div class="dim small">№ ${esc(pick(k, 'contract_no'))}</div><dl class="kv">${fx.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>`; }).join('') : `<div class="dim">ხელშეკრულების ბარათი ${D.has.contracts ? 'ჯერ არ ჩანს' : 'ექსპორტით შემოვა'}.</div>`}${placeholder('საჩივრები', 'დავების საბჭოს დაფა ჯერ არ გროვდება')}</div>
  <div class="glass panel">${qh('ხუთი ყველაზე მსგავსი ტენდერი პროდუქტის ტიპით, სათაურით, ზომით, თანხით და შემსყიდველით.')}<h3>მსგავსი ტენდერები</h3>${sim.map(simCard).join('') || '<div class="dim">ვერ მოიძებნა</div>'}<a class="btn small" href="#/tenders/similar?no=${encodeURIComponent(t.no)}">სრული შედარება ›</a></div>`;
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
  let qnode = t && t.pn && !t.off ? t.pn : '';
  if (!qnode && words.length) { const topN = D.T.filter(x => x.no !== (t && t.no) && x.pn && !x.off).map(x => [x, textScore(x)]).filter(e => e[1] > .35).sort((a, b) => b[1] - a[1]).slice(0, 12); const nc = groupSum(topN, e => e[0].pn, e => e[1]); if (nc[0] && nc[0].v > .8) qnode = nc[0].l; }
  if (!qtype && words.length) { const top = D.T.filter(x => x.no !== (t && t.no) && !undet(x)).map(x => [x, textScore(x)]).filter(e => e[1] > .35).sort((a, b) => b[1] - a[1]).slice(0, 12); const tc = groupSum(top, e => e[0].type, e => e[1]); if (tc[0] && tc[0].v > .8) qtype = tc[0].l; }
  return D.T.filter(x => x.no !== (t && t.no) && (!x.works || (t && t.works)) && (!x.off || (t && t.off))).map(x => {
    let s = 0; const why = [];
    const par = id => id && id.includes('.') ? id.slice(0, id.lastIndexOf('.')) : '';
    if (qnode && x.pn === qnode) { s += 38; why.push('იგივე პროდუქტი: ' + pmFull(qnode)); } else if (qnode && x.pn && (par(x.pn) === par(qnode) || par(x.pn) === qnode || x.pn === par(qnode))) { s += 22; why.push('მონათესავე პროდუქტი: ' + pmFull(x.pn)); } else if (qtype && x.type === qtype) { s += 35; why.push('იგივე პროდუქტის ტიპი'); } else if (t && x.cat === t.cat) s += 8;
    if (qnode && x.psv != null && t && t.psv != null && x.psu === t.psu && x.pn === qnode && !qsize) { const r = Math.abs(Math.log(x.psv / t.psv)); if (r < .25) { s += 12; why.push('მსგავსი ზომა: ' + sizeLbl(sizeKey(x))); } }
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
const _bnC = new Map(); const bnorm = b => { const k = String(b || ''); let v = _bnC.get(k); if (v === undefined) { v = _bnorm0(k); _bnC.set(k, v); } return v; };
const _bnorm0 = b => String(b || '').toLowerCase().replace(/[„“"'«»,.()\-]/g, ' ').replace(/^(შპს|სსიპ|ააიპ|სს|ა\(ა\)იპ)\s+/, '').replace(/\s+/g, ' ').trim();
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
    const offs = D.O.filter(o => o.price && D.byNo.get(o.no) && !D.byNo.get(o.no).works && !D.byNo.get(o.no).off && (!f.cat || D.byNo.get(o.no).cat === f.cat) && (!f.year || D.byNo.get(o.no).year === f.year));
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
    $('#blst').innerHTML = `<div class="glass tablewrap"><table class="data"><thead><tr><th>შემსყიდველი</th><th>ტენდერი</th><th>ხელშეკრულებები</th><th>GT მოიგო / მონაწ.</th><th>GT წილი თანხაში</th><th>ღია ახლა</th><th>კვლევა ${yr}</th></tr></thead><tbody>${L.map(r => `<tr><td><a href="#/buyer/${encodeURIComponent(r.b)}">${esc(r.b)}</a><div class="dim small">ბოლო ტენდერი ${esc(r.last)}</div></td><td class="num">${N(r.n)}</td><td class="num">${M(r.money)}</td><td class="num">${N(r.gtw)} / ${N(r.gtb)}</td><td class="num">${r.money ? pct(r.gtm, r.money) : '—'}</td><td class="num">${r.open ? `<b>${N(r.open)}</b>` : ''}</td><td class="num">${r.res ? `<span class="pill">${N(r.res)}</span>` : ''}</td></tr>`).join('')}</tbody></table></div><div class="sentence">„სადაც GT ნაკლებად მონაწილეობს“ ალაგებს თანხით, რომელიც GT-ის შეთავაზების გარეშე ტენდერებზე მოდის.</div>`; };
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
  const R = signals().filter(r => RW.has(r));
  V().insertAdjacentHTML('beforeend', `<h2>ბაზრის კვლევები, რომლებსაც ვადევნებ თვალს (${N(R.length)})</h2>${R.length ? `<div class="glass panel">${R.map(r => `<div class="wrow sigrow"><button class="star on" data-rw="${esc(RW.key(r))}" aria-label="სიიდან ამოღება">★</button><div><b>${esc(r.buyer)}</b> <span class="dim small">· ${esc(r.cat)} · კვლევა ${esc(r.year)} წელს</span>${r.tender ? `<div class="small">ტენდერი გამოჩნდა: <a href="#/tender/${encodeURIComponent(r.tender.no)}">${esc(r.tender.no)}</a> · ${esc(fdate(r.tender.ann))}</div>` : '<div class="dim small">ტენდერი ჯერ არ ჩანს</div>'}</div></div>`).join('')}</div>` : `<div class="glass panel empty-state">კვლევა ჯერ არ მოგინიშნავს. <a href="#/tenders/research">ბაზრის კვლევები →</a></div>`}`);
  V().querySelectorAll('[data-rw]').forEach(b => b.onclick = () => { const r = R.find(x => RW.key(x) === b.dataset.rw); if (r) { RW.toggle(r); render(); } });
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
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ბრენდები', '#/brands'], [k]) + `<h1 class="pg">${esc(k)}</h1><p class="lead">ბრენდის ისტორია სახელმწიფო ტენდერებში: ვინ სთავაზობს, რა მოდელებს, რა ფასით და რამდენად იგებს.</p>${(() => { const n = brandNode(k); return n ? `<p><a class="btn small" href="${link('/tenders/products', { node: n })}">პროდუქტების რუკაზე: ${esc(pmName(n))} →</a></p>` : ''; })()}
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
/* =========================================================================
   Tenders tab, rebuilt (21 Dec 2026): my day, six squares, quiet face,
   tooltips that lock after a 1 s line, ? help on every block.
   ========================================================================= */
/* ---- tooltips: hover a marked term, a thin line fills in ~1 s, then the tip locks; nested; phone = press and hold ---- */
const TIPS = {
  cpv: 'CPV: ევროპული შესყიდვების ლექსიკონის კოდი. პორტალი ყოველ ტენდერს ერთ ან რამდენიმე CPV კოდს ანიჭებს, ჩვენი 14 კატეგორია ამ კოდებით არის შერჩეული.',
  est: 'სავარაუდო ღირებულება: თანხა, რომელიც შემსყიდველმა ტენდერის გამოცხადებისას მიუთითა. შეთავაზება მასზე მეტი ვერ იქნება.',
  con: 'ხელშეკრულების ღირებულება: რაც ხელშეკრულებაში ჩაიწერა, როგორც ახლა დგას პორტალზე.',
  disc: 'ფასდაკლება: რამდენით ნაკლებია მოგებული ფასი სავარაუდო ღირებულებაზე. (სავარაუდო − ხელშეკრულება) ÷ სავარაუდო. როცა ტენდერი მანქანას და მომსახურებას ერთად ყიდულობს, ვადარებთ სრულ შეთავაზებას (მანქანა + მომსახურება) სავარაუდოსთან; თუ ორს ერთმანეთს ვერ ვადარებთ, ფასდაკლებას არ ვაჩვენებთ.',
  bidders: 'მონაწილეები: რამდენმა კომპანიამ წარადგინა შეთავაზება.',
  read: 'წაკითხვა: სრულად = ყველა მთავარი დოკუმენტი წაკითხულია; ნაწილობრივ = რომელიმე დოკუმენტი მოჭრილია ან სკანირებულია; წაუკითხავი = ჯერ არ წაგვიკითხავს.',
  research: 'ბაზრის კვლევა: შემსყიდველი ფასებს აგროვებს, სანამ ტენდერს გამოაცხადებს. ხშირად ეს მომავალი ტენდერის პირველი ნიშანია.',
  myline: 'ჩემი მიმართულება: მიმართულებები, რომლებიც „მიმოხილვის“ გვერდზე აირჩიე. თუ არცერთი არ არის არჩეული, ითვლება ყველა ტენდერი.',
  newsince: 'ახალი: ტენდერი, რომელიც შენი ბოლო ვიზიტის შემდეგ გამოცხადდა. ვიზიტი ამ ბრაუზერში ინახება.',
  mark: 'ნიშანი: დადასტურებული = წყაროთი შემოწმდა; შემოთავაზებული = Claude-ის წაკითხვა, 85+ ქულა; სუსტი = 60-ზე ნაკლები.',
  gtres: 'GT-ის შედეგი: მოიგო; წააგო (შეთავაზება ჰქონდა, სხვამ მოიგო); შეთავაზების გარეშე.'
};
const tipk = (k, label) => `<span class="tipt" tabindex="0" data-tipk="${k}">${label}</span>`;
const tipx = (html, label, cls = '') => `<span class="tipt ${cls}" tabindex="0" data-tip="${esc(html)}">${label}</span>`;
const qh = html => `<button type="button" class="qh" data-help="${esc(html)}" aria-label="დახმარება">?</button>`;
const TIP = {
  stack: [], timer: null, hold: null, suppressClick: false,
  content(el) { if (el.dataset.help) return el.dataset.help; if (el.dataset.tipk) return esc(TIPS[el.dataset.tipk] || ''); if (el.dataset.tipc) return TIP.company(el.dataset.tipc); return el.dataset.tip || ''; },
  company(k) { const c = D.cBy && (D.cBy.get(k) || [...D.cBy.values()].find(x => x.code === k || x.name === k)); if (!c) return esc(k); return `<b>${esc(c.name)}</b><div>${N(c.bids)} შეთავაზება · ${N(c.wins)} მოგება · ${M(c.money)}</div><div class="dim">${tipk('mark', 'წყარო')}: პორტალი, ჩვენი არეალი 2024–2026</div><a href="#/company/${encodeURIComponent(c.key)}">კომპანიის გვერდი →</a>`; },
  open(el, immediate) {
    const level = el.closest('.tippop') ? +el.closest('.tippop').dataset.lvl + 1 : 0;
    TIP.closeFrom(level);
    const html = TIP.content(el); if (!html) return;
    const p = document.createElement('div'); p.className = 'tippop glass'; p.dataset.lvl = level; p.setAttribute('role', 'tooltip'); p.innerHTML = html;
    document.body.appendChild(p); const r = el.getBoundingClientRect(); const w = Math.min(340, innerWidth - 16); p.style.maxWidth = w + 'px';
    const pr = p.getBoundingClientRect(); let x = Math.min(Math.max(8, r.left), innerWidth - pr.width - 8); let y = r.bottom + 8; if (y + pr.height > innerHeight - 90) y = Math.max(8, r.top - pr.height - 8);
    p.style.left = x + 'px'; p.style.top = y + 'px'; p._owner = el; el.classList.add('tiplock'); TIP.stack[level] = p;
  },
  closeFrom(level) { while (TIP.stack.length > level) { const p = TIP.stack.pop(); if (p) { if (p._owner) p._owner.classList.remove('tiplock', 'tipfill'); p.remove(); } } },
  init() {
    document.addEventListener('pointerover', e => {
      if (e.pointerType === 'touch') return; const el = e.target.closest && e.target.closest('[data-tip],[data-tipk],[data-tipc]'); if (!el || el.classList.contains('tiplock')) return;
      clearTimeout(TIP.timer); el.classList.add('tipfill'); TIP.timer = setTimeout(() => { if (el.matches(':hover')) TIP.open(el); else el.classList.remove('tipfill'); }, 1000);
      el.addEventListener('pointerleave', () => { if (!el.classList.contains('tiplock')) { el.classList.remove('tipfill'); clearTimeout(TIP.timer); } }, { once: true });
    });
    document.addEventListener('pointerdown', e => {
      const inPop = e.target.closest && e.target.closest('.tippop'); const el = e.target.closest && e.target.closest('[data-tip],[data-tipk],[data-tipc]');
      if (!inPop && !el && !(e.target.closest && e.target.closest('.qh'))) TIP.closeFrom(0);
      else if (inPop && !el) TIP.closeFrom(+inPop.dataset.lvl + 1);
      if (e.pointerType === 'touch' && el) { clearTimeout(TIP.hold); el.classList.add('tipfill'); TIP.hold = setTimeout(() => { TIP.open(el); TIP.suppressClick = true; }, 500); el.addEventListener('pointerup', () => { clearTimeout(TIP.hold); if (!el.classList.contains('tiplock')) el.classList.remove('tipfill'); }, { once: true }); }
    });
    document.addEventListener('click', e => {
      if (TIP.suppressClick) { TIP.suppressClick = false; e.preventDefault(); e.stopPropagation(); return; }
      const q = e.target.closest && e.target.closest('.qh'); if (q) { e.preventDefault(); e.stopPropagation(); if (q.classList.contains('tiplock')) { const lvl = q.closest('.tippop') ? +q.closest('.tippop').dataset.lvl + 1 : 0; TIP.closeFrom(lvl); } else TIP.open(q, true); }
    }, true);
    document.addEventListener('pointerout', e => {
      if (e.pointerType === 'touch') return; const pop = e.target.closest && e.target.closest('.tippop');
      setTimeout(() => { const top = TIP.stack[TIP.stack.length - 1]; if (!top) return; const hov = document.querySelectorAll('.tippop:hover, .tiplock:hover'); if (!hov.length && !top._owner.classList.contains('qh')) TIP.closeFrom(0); }, 350);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') TIP.closeFrom(0); const el = document.activeElement; if (e.key === 'Enter' && el && el.matches && el.matches('.tipt')) { e.preventDefault(); TIP.open(el, true); } });
    window.addEventListener('hashchange', () => TIP.closeFrom(0));
  }
};

/* ---- extra filters used by saved views and my-day links ---- */
FKEYS.push('gtres', 'mon', 'due', 'canc', 'day', 'cmd');
Object.assign(FLABEL, { gtres: 'GT-ის შედეგი', mon: 'თვე', due: 'ვადა დღეებში', canc: 'შეწყვეტილი / ხელახლა', day: 'დღე' });
const _applyBase = applyFilters;
const isCanc = t => /შეწყვ|ჩაშლ|cancel/i.test(t.status || '');
const gtRes = t => t.gt_won ? 'won' : t.gt_bid ? (t.winner ? 'lost' : 'bid') : 'no';
let discOf = t => (t.est && t.con && t.con <= t.est * 1.05) ? (t.est - t.con) / t.est : null;
applyFilters = (rows, f) => {
  let L = _applyBase(rows, f); const today = TODAY();
  if (f.gtres) L = L.filter(t => f.gtres === 'lost' ? gtRes(t) === 'lost' : f.gtres === 'no' ? !t.gt_bid : gtRes(t) === f.gtres);
  if (f.mon) L = L.filter(t => String(t.ann).startsWith(f.mon));
  if (f.day) L = L.filter(t => String(t.ann).slice(0, 10) === f.day);
  if (f.due) { const end = new Date(Date.now() + (+f.due) * 864e5).toISOString().slice(0, 10); L = L.filter(t => t.dl && t.dl >= today && t.dl <= end); }
  if (f.canc) { reannounced(); L = L.filter(t => isCanc(t) || (D._reBy && D._reBy.has(t.no))); }
  return L;
};

/* ---- research watch list (browser only) ---- */
const RW = { get: () => { try { return JSON.parse(localStorage.getItem('gta-rwatch') || '[]'); } catch (e) { return []; } }, key: r => bnorm(r.buyer) + '|' + r.cat + '|' + r.year, has: r => RW.get().includes(RW.key(r)), toggle: r => { const L = RW.get(); const k = RW.key(r); const i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else L.unshift(k); localStorage.setItem('gta-rwatch', JSON.stringify(L)); return i < 0; } };
function signals() {
  if (D._sig) return D._sig; const yN = new Date().getFullYear(); const out = [];
  [yN, yN - 1].forEach(y => researchLeads(y).forEach(r => out.push({ ...r, year: y })));
  const idx = new Map(); D.T.forEach(t => { const k = bnorm(t.buyer) + '|' + t.cat; if (!idx.has(k)) idx.set(k, []); idx.get(k).push(t); });
  out.forEach(r => { r.past = idx.get(bnorm(r.buyer) + '|' + r.cat) || []; r.tender = r.done ? r.past.filter(t => +t.year >= r.year).sort((a, b) => String(b.ann).localeCompare(String(a.ann)))[0] || null : null; });
  out.sort((a, b) => (a.done - b.done) || b.year - a.year || (b.money || 0) - (a.money || 0)); D._sig = out; return out;
}
const researchFor = t => { const r = D.plans.find(p => /research/.test(p.kind || '') && p.buyer && bnorm(p.buyer) === bnorm(t.buyer) && CPV_KA[p.category] === t.cat && +p.year <= +t.year); return r ? +r.year : null; };

/* ---- square tiles ---- */
const SQUARES = [
  ['similar', 'მსგავსი ტენდერები', 'შეთავაზებამდე: ვინ მოიგო მსგავსში და რა ფასით', '<path d="M4 6h9v12H4z M11 4h9v12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'],
  ['products', 'ტენდერის პროდუქტები', 'პროდუქტების რუკა: ოჯახი, ტიპი, ზომა, ბრენდი', '<path d="M12 3v5 M12 8l-6 5 M12 8l6 5 M6 13v4 M18 13v4 M10 13v4" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="3.5" r="1.5" fill="currentColor"/>'],
  ['library', 'სრული ბიბლიოთეკა', 'ყველა ტენდერი ერთ ცხრილში, შენახული ხედებით', '<path d="M4 5h16v14H4z M4 9h16 M4 13h16 M10 9v10" fill="none" stroke="currentColor" stroke-width="1.5"/>'],
  ['reports', 'მიმოხილვები და რეპორტები', 'გრაფიკები, ექსპორტი PNG და Excel', '<path d="M4 20V10 M10 20V4 M16 20v-7 M3 20h18" fill="none" stroke="currentColor" stroke-width="1.5"/>'],
  ['research', 'ბაზრის კვლევები', 'ადრეული ნიშნები: კვლევა, ტენდერი ჯერ არ არის', '<circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="1.5"/>'],
  ['database', 'ინფორმაცია ბაზაზე', 'რამდენი წავიკითხეთ: კატეგორია, კვარტალი, 2017–2026', '<ellipse cx="12" cy="6" rx="7" ry="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6 M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" fill="none" stroke="currentColor" stroke-width="1.5"/>']
];
const sqIco = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const tcrumbs = (...x) => crumbs(['ტენდერები', '#/tenders'], ...x);
const backbar = () => `<div class="sqnav" role="navigation" aria-label="ტენდერების სივრცეები">${SQUARES.map(([k, l, , p]) => `<a href="#/tenders/${k}" data-sq="${k}" title="${esc(l)}">${sqIco(p)}<span>${esc(l)}</span></a>`).join('')}</div>`;
const markSq = k => document.querySelectorAll('.sqnav a').forEach(a => { const on = a.dataset.sq === k; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); });

/* ---- the tenders tab front: my day + six squares ---- */
function hub() {
  const T = D.T; const today = TODAY(); const my = MY.get();
  const newMine = T.filter(t => isNew(t) && (!my.length || inMy(t)));
  const due = T.filter(t => t.dl && t.dl >= today && t.dl <= new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10));
  const wl = WL.get().length + RW.get().length;
  const sig = signals().filter(r => !r.done); const sigW = signals().filter(r => RW.has(r) && r.done).length;
  const blk = (href, n, l, sub, help) => `<a class="glass dayblk" href="${href}">${qh(help)}<div class="v">${N(n)}</div><div class="l">${l}</div>${sub ? `<div class="s">${sub}</div>` : ''}</a>`;
  V().innerHTML = crumbs(['მთავარი', '#/'], ['ტენდერები']) + `<h1 class="pg">ტენდერები</h1>
  <section class="myday" aria-label="ჩემი დღე"><div class="phd"><h2>ჩემი დღე</h2>${qh('ოთხი რიცხვი შენი დღისთვის. დააჭირე ბლოკს და სწორი სივრცე უკვე გაფილტრული გაიხსნება. „ჩემი მიმართულება“ „მიმოხილვის“ გვერდზე აირჩიე.')}</div>
   <div class="dayblks">
    ${blk(link('/tenders/library', { view: 'new' }), newMine.length, `ახალი ${my.length ? 'ჩემს მიმართულებაში' : 'ტენდერი'}`, VISIT.prev ? `ბოლო ვიზიტის შემდეგ (${esc(fdate(VISIT.prev))})` : 'პირველი ვიზიტი: ბოლო 7 დღე', 'ახალი ტენდერები შენი ბოლო ვიზიტის შემდეგ' + (my.length ? ', მხოლოდ შენს მიმართულებაში.' : '. მიმართულება არ გაქვს არჩეული, ამიტომ ითვლება ყველა.'))}
    ${blk(link('/tenders/library', { view: 'week' }), due.length, 'ვადა ამ კვირაში', 'შეთავაზების ბოლო დღე 7 დღეში', 'ტენდერები, რომელთა შეთავაზების ვადა დღეიდან 7 დღეში მთავრდება.')}
    ${blk('#/watch', wl, '★ ჩემი სია', `${N(WL.get().length)} ტენდერი, ${N(RW.get().length)} კვლევა${sigW ? ` · ${N(sigW)}-ს ტენდერი გამოუჩნდა` : ''}`, 'ტენდერები და ბაზრის კვლევები, რომლებსაც ვარსკვლავით მონიშნავ. ინახება ამ ბრაუზერში.')}
    ${blk('#/tenders/research', sig.length, 'ბაზრის კვლევის ნიშანი', 'კვლევა ჩატარდა, ტენდერი ჯერ არ ჩანს', 'შემსყიდველმა ბაზრის კვლევა ჩაატარა ჩვენს კატეგორიაში, მაგრამ ტენდერი ჯერ არ გამოუცხადებია.')}
   </div></section>
  <section aria-label="სივრცეები"><div class="squares">${SQUARES.map(([k, l, d, p], i) => `<a class="glass square" href="#/tenders/${k}"><span class="sqn">${i + 1}</span>${sqIco(p)}<b>${esc(l)}</b><span class="d">${esc(d)}</span></a>`).join('')}</div></section>`;
}

/* ---- 1. similar tenders: work area left, stack or compare right ---- */
const resPill = x => x.gt_won ? '<span class="pill gt">GT მოიგო</span>' : x.gt_bid && x.winner ? '<span class="pill lost">GT წააგო</span>' : x.gt_bid ? '<span class="pill">GT მონაწილეობს</span>' : '<span class="pill dim">GT არ მონაწილეობდა</span>';
const gtOffer = x => { const g = (D.offBy.get(x.no) || []).filter(isGTo).map(o => o.price).filter(Boolean); return g.length ? Math.min(...g) : null; };
const winPrice = x => { const w = (D.offBy.get(x.no) || []).find(o => o.won); return x.con || (w && w.price) || null; };
function beatGT(ent) { if (!D._beat) { D._beat = new Map(); D.T.forEach(t => { if (!t.gt_bid || !t.winner) return; const offs = D.offBy.get(t.no) || []; const win = entityOf(t.winner, t.winner_code); offs.forEach(o => { const e = entityOf(o.company, o.code); if (isGTo(o)) return; const r = D._beat.get(e) || { beat: 0, lost: 0 }; if (e === win) r.beat++; else if (t.gt_won) r.lost++; D._beat.set(e, r); }); }); } return D._beat.get(ent) || { beat: 0, lost: 0 }; }
const rivalDot = ent => { const b = beatGT(ent); const c = b.beat > b.lost ? 'red' : b.lost > b.beat ? 'green' : 'grey'; return `<span class="rdot ${c}" role="img" data-tip="${esc(`${esc(ent)}: GT-ს აჯობა ${b.beat}-ჯერ, GT-მ აჯობა ${b.lost}-ჯერ, ჩვენს არეალში.`)}" tabindex="0" aria-label="GT-თან ისტორია"></span>`; };
function opponents(x) {
  const offs = (D.offBy.get(x.no) || []).slice().sort((a, b) => (a.price || 9e15) - (b.price || 9e15));
  if (!offs.length) return '<div class="dim small">შეთავაზებები ჯერ არ არის წაკითხული.</div>';
  return `<table class="data mini"><thead><tr><th>მონაწილე</th><th class="num">ფასი</th><th class="num">${tipk('disc', 'ფასდაკლება')}</th><th>შედეგი</th><th class="num">GT-ს აჯობა</th></tr></thead><tbody>${offs.map(o => { const e = entityOf(o.company, o.code); const d = o.price && x.est ? (x.est - o.price) / x.est : null; return `<tr${isGTo(o) ? ' class="gtrow"' : ''}><td>${isGTo(o) ? '' : rivalDot(e)} ${tipx(TIP.company(o.code || e), esc(o.company))}</td><td class="num">${M(o.price)}</td><td class="num">${d == null ? '—' : Math.round(d * 100) + '%'}</td><td>${o.won ? '<span class="pill gt">მოიგო</span>' : o.ok === false ? `<span class="pill bad">დისკვ.</span> <span class="dim small">${esc(DQ(o).slice(0, 90))}</span>` : ''}</td><td class="num">${isGTo(o) ? '' : N(beatGT(e).beat)}</td></tr>`; }).join('')}</tbody></table>`;
}
function simCard2(x, opp) {
  const wp = winPrice(x), gp = gtOffer(x);
  return `<article class="glass simcard2"><div class="sc1"><a class="clamp2" href="#/tender/${encodeURIComponent(x.no)}" title="${esc(TT2(x))}">${esc(TT(x))}</a><span class="score" data-tip="${esc('მსგავსების ქულა: პროდუქტის ტიპი, სათაურის სიტყვები, ზომა, თანხა და შემსყიდველი.')}" tabindex="0">${x._s}%</span></div>
  <div class="sc2"><span>${esc(x.buyer)}</span><span>${esc(fdate(x.ann))}</span><span>${tipk('est', 'სავარაუდო')}: ${M(x.est)}</span></div>
  <div class="sc3"><span>გამარჯვებული: <b>${x.winner ? tipx(TIP.company(x.winner_code || x.winner), esc(x.winner)) : '—'}</b>${wp ? ' · ' + M(wp) : ''}</span><span>${resPill(x)}${gp ? ' · GT: ' + M(gp) : ''}</span></div>
  ${x._why && x._why.length ? `<div class="dim small">რატომ ჰგავს: ${x._why.map(esc).join(', ')}</div>` : ''}
  ${opp ? `<div class="opp">${opponents(x)}</div>` : ''}<div class="sc4">${window.pmFit ? pmFit(x) : ''}<a class="tn" href="#/tender/${encodeURIComponent(x.no)}">${esc(x.no)}</a>${starBtn(x.no)}<a class="btn tiny" href="${link('/tenders/similar', { no: x.no })}">მსგავსი</a></div></article>`;
}
TSUB.similar = params => {
  const f = { view: 'stack', ...params }; let shown = 10;
  V().innerHTML = tcrumbs(['მსგავსი ტენდერები']) + backbar() + `<h1 class="pg">მსგავსი ტენდერები</h1>
  <div class="simgrid"><aside class="glass panel simwork">${qh('ჩაწერე ტენდერის ნომერი, ან მოძებნე სიტყვებით, შემსყიდველით ან კატეგორიით. „რას ვყიდით“ ველში აღწერე ჩვენი პროდუქტი: მაგ. 6 მ³ მექანიკური საწმენდი.')}<h3>შეყვანა</h3>
   <label class="dim small" for="sno">ტენდერის ნომერი</label><input id="sno" list="snos" value="${esc(f.no || '')}" placeholder="მაგ. NAT250015141"><datalist id="snos">${D.T.map(t => `<option value="${esc(t.no)}">`).join('')}</datalist>
   <label class="dim small" for="sw">სიტყვები, შემსყიდველი ან კატეგორია</label><input id="sw" value="${esc(f.w || '')}" placeholder="მაგ. ნაგავმზიდი, თბილისის მერია">
   <label class="dim small" for="stext">რას ვყიდით</label><textarea id="stext" rows="3" placeholder="მაგ. 10 მ³ ნაგავმზიდი, IVECO შასი">${esc(f.q || '')}</textarea>
   <button class="btn primary" id="sgo">ძიება</button><div id="sside"></div></aside>
   <div><div class="simbar glass"><div class="seg" role="group" aria-label="ხედი"><button data-v="stack" aria-pressed="${f.view !== 'compare'}">ბარათები</button><button data-v="compare" aria-pressed="${f.view === 'compare'}">შედარება</button></div><button class="btn small" id="sopp" aria-pressed="${!!f.opp}">მეტოქეების ჩვენება</button><span class="sp"></span><button class="btn small" id="sxl">Excel</button><button class="btn small" id="spr">ერთგვერდიანი</button></div><div id="sres"></div></div></div>`;
  markSq('similar');
  let sim = [], target = null;
  const draw = () => {
    if (!sim.length) { $('#sres').innerHTML = target || f.q || f.w ? `<div class="glass panel empty-state">მსგავსი ტენდერი ვერ მოიძებნა.</div>` : startList(); return; }
    const L = sim.slice(0, shown);
    if (f.view === 'compare') {
      $('#sres').innerHTML = `<div class="glass tablewrap"><table class="data cmp"><thead><tr><th>ტენდერი</th><th>შემსყიდველი</th><th>თარიღი</th><th class="num">${tipk('est', 'სავარაუდო')}</th><th>გამარჯვებული</th><th class="num">ფასი</th><th class="num">${tipk('disc', 'ფასდაკლ.')}</th><th>${tipk('gtres', 'GT')}</th><th class="num">GT ფასი</th><th>რატომ ჰგავს</th></tr></thead><tbody>${L.map(x => { const d = discOf(x); return `<tr${x.gt_won ? ' class="gtrow"' : ''}><td class="tcell"><a href="#/tender/${encodeURIComponent(x.no)}" class="clamp2">${esc(TT(x))}</a><div class="dim small">${esc(x.no)} · ${x._s}%</div></td><td class="small">${esc(x.buyer)}</td><td class="num">${esc(fdate(x.ann))}</td><td class="num">${M(x.est)}</td><td class="small">${esc(x.winner || '—')}</td><td class="num">${M(winPrice(x))}</td><td class="num">${d == null ? '—' : Math.round(d * 100) + '%'}</td><td>${resPill(x)}</td><td class="num">${M(gtOffer(x))}</td><td class="small dim">${esc((x._why || []).join(', '))}</td></tr>${f.opp ? `<tr class="opprow"><td colspan="10">${opponents(x)}</td></tr>` : ''}`; }).join('')}</tbody></table></div>`;
    } else $('#sres').innerHTML = L.map(x => simCard2(x, !!f.opp)).join('');
    if (sim.length > shown) $('#sres').insertAdjacentHTML('beforeend', `<div class="more-wrap"><button class="btn" id="smore">კიდევ ${N(Math.min(10, sim.length - shown))} (სულ ${N(sim.length)})</button></div>`);
    const mb = $('#smore'); if (mb) mb.onclick = () => { shown += 10; draw(); };
  };
  const side = () => {
    const won = sim.filter(x => x.gt_won).length, gtb = sim.filter(x => x.gt_bid && x.winner).length;
    const rat = sim.map(x => { const w = winPrice(x); return w && x.est ? w / x.est : null; }).filter(r => r && r > .3 && r <= 1.05).sort((a, b) => a - b);
    const q = p => rat[Math.min(rat.length - 1, Math.floor(p * (rat.length - 1)))];
    const est = target && target.est;
    $('#sside').innerHTML = sim.length ? `<div class="sidekpi"><div class="v">${gtb ? share(won, gtb) : '—'}</div><div class="l">GT-მ მოიგო მსგავსებში, სადაც მონაწილეობდა</div></div>
     <details class="quiet"><summary>მოსალოდნელი მომგებიანი ფასი</summary>${rat.length >= 3 ? `<p class="small">მსგავსებში მოგებული ფასი სავარაუდოს ${Math.round(q(.25) * 100)}–${Math.round(q(.75) * 100)}% იყო (${N(rat.length)} ტენდერი).${est ? ` ამ ტენდერზე ეს არის <b>${M(est * q(.25))} – ${M(est * q(.75))}</b>.` : ''}</p><p class="dim small">შეფასებაა, არა დაპირება. ${mk('proposed')}</p>` : '<p class="dim small">ფასიანი მსგავსი ტენდერი ცოტაა, დიაპაზონს არ ვაჩვენებთ.</p>'}</details>` : '';
  };
  const go = () => {
    f.no = $('#sno').value.trim(); f.w = $('#sw').value.trim(); f.q = $('#stext').value.trim(); setParams('/tenders/similar', f);
    target = D.byNo.get(f.no) || D.byNo.get(f.no.toUpperCase()) || null; shown = 10;
    sim = (target || f.q || f.w) ? similarTo(target, [f.q, f.w].filter(Boolean).join(' ')) : [];
    if (f.w && !target) { const w = f.w.toLowerCase(); const hit = sim.filter(x => (x.hay || '').includes(w) || String(x.buyer).toLowerCase().includes(w) || String(x.cat).toLowerCase().includes(w)); if (hit.length) sim = hit; }
    side(); draw();
  };
  const startList = () => { const today = TODAY(); const pickL = D.T.filter(t => t.dl && t.dl >= today).sort((a, b) => a.dl.localeCompare(b.dl)).slice(0, 8); return `<div class="glass panel"><h3>დაიწყე ღია ტენდერით</h3>${pickL.map(t => `<a class="lrow two" href="${link('/tenders/similar', { no: t.no })}"><span class="date">${esc(t.dl.slice(5).replace('-', '.'))}</span><span class="lt"><span class="clamp1">${esc(TT(t))}</span><span class="clamp1 dim small">${esc(t.no)} · ${esc(t.buyer)}</span></span><span class="lm">${M(t.est)}</span></a>`).join('') || '<div class="dim">ღია ტენდერი არ არის</div>'}</div>`; };
  V().querySelectorAll('.simbar [data-v]').forEach(b => b.onclick = () => { f.view = b.dataset.v; V().querySelectorAll('.simbar [data-v]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); setParams('/tenders/similar', f); draw(); });
  $('#sopp').onclick = () => { f.opp = f.opp ? '' : '1'; $('#sopp').setAttribute('aria-pressed', String(!!f.opp)); setParams('/tenders/similar', f); draw(); };
  $('#sxl').onclick = () => download('similar-tenders.csv', toCSV(sim.slice(0, shown), [['no', 'ტენდერი'], [x => TT(x), 'დასახელება'], ['buyer', 'შემსყიდველი'], ['ann', 'თარიღი'], ['est', 'სავარაუდო ₾'], ['winner', 'გამარჯვებული'], [x => winPrice(x) || '', 'მოგებული ფასი ₾'], [x => { const d = discOf(x); return d == null ? '' : Math.round(d * 100) + '%'; }, 'ფასდაკლება'], [x => ({ won: 'მოიგო', lost: 'წააგო', bid: 'მონაწილეობს', no: 'არ მონაწილეობდა' })[gtRes(x)], 'GT'], [x => gtOffer(x) || '', 'GT ფასი ₾'], [x => x._s + '%', 'მსგავსება'], [x => (x._why || []).join(', '), 'რატომ']]));
  $('#spr').onclick = () => { f.view = 'compare'; draw(); document.body.classList.add('print-cmp'); setTimeout(() => { print(); document.body.classList.remove('print-cmp'); }, 100); };
  $('#sgo').onclick = go; ['sno', 'sw'].forEach(id => $('#' + id).onkeydown = e => { if (e.key === 'Enter') go(); });
  if (f.no || f.q || f.w) go(); else draw();
};

/* ---- 3. full library: floating filter pill, command search, saved views ---- */
const VIEWS = [['all', 'ყველა', {}], ['mine', 'ჩემი მიმართულება', { my: '1' }], ['lost', 'GT წააგო', { gtres: 'lost' }], ['nobid', 'GT არ მონაწილეობდა', { gtres: 'no' }], ['month', 'ეს თვე', () => ({ mon: TODAY().slice(0, 7) })], ['big', '1 მლნ ₾-ზე მეტი', { vmin: '1000000' }], ['canc', 'შეწყვეტილი და ხელახლა', { canc: '1' }], ['new', 'ახალი', () => (MY.get().length ? { nw: '1', my: '1' } : { nw: '1' })], ['week', 'ვადა 7 დღეში', { due: '7' }]];
const UV = { get: () => { try { return JSON.parse(localStorage.getItem('gta-views') || '[]'); } catch (e) { return []; } }, set: a => localStorage.setItem('gta-views', JSON.stringify(a)) };
function parseCmd(s, f) { // command-style search: წელი:2025 კატ:ტრაქტ GT:წააგო >1მლნ შემსყ:მერია
  const rest = [];
  String(s || '').split(/\s+/).filter(Boolean).forEach(w => {
    let m;
    if ((m = w.match(/^(?:წელი|year|y):(\d{4})$/i))) f.year = m[1];
    else if ((m = w.match(/^(?:კატ|cat):(.+)$/i))) { const c = D.cats.find(c => c.toLowerCase().includes(m[1].toLowerCase())); if (c) f.cat = c; }
    else if ((m = w.match(/^(?:შემსყ|buyer):(.+)$/i))) { const b = uniq(D.T, 'buyer').find(b => b.toLowerCase().includes(m[1].toLowerCase())); if (b) f.buyer = b; }
    else if ((m = w.match(/^gt:(.+)$/i))) { const v = m[1].toLowerCase(); f.gtres = /მოიგ|won/.test(v) ? 'won' : /წააგ|lost/.test(v) ? 'lost' : /არა|no/.test(v) ? 'no' : ''; }
    else if ((m = w.match(/^>(\d+(?:[.,]\d+)?)(მლნ|m|ათ|k)?$/i))) { let v = +m[1].replace(',', '.'); if (/მლნ|m/i.test(m[2] || '')) v *= 1e6; else if (/ათ|k/i.test(m[2] || '')) v *= 1e3; f.vmin = String(Math.round(v)); }
    else rest.push(w);
  });
  return rest.join(' ');
}
TSUB.library = params => {
  const f = { ...params }; const base = '/tenders/library'; let sortK = f.sort || 'ann', dir = f.dir === 'asc' ? 1 : -1, page = 0; const PS = 100;
  if (f.view) { const v = VIEWS.find(x => x[0] === f.view); if (v) { const o = typeof v[2] === 'function' ? v[2]() : v[2]; Object.assign(f, o); } }
  V().innerHTML = tcrumbs(['სრული ბიბლიოთეკა']) + backbar() + `<h1 class="pg">სრული ბიბლიოთეკა</h1>
  <div class="views" role="group" aria-label="შენახული ხედები">${VIEWS.map(([k, l]) => `<button data-view="${k}" aria-pressed="${(f.view || 'all') === k}">${esc(l)}</button>`).join('')}${UV.get().map((u, i) => `<button data-uview="${i}" class="uview">${esc(u.n)}<span class="x" data-del="${i}" aria-label="წაშლა" title="წაშლა">✕</span></button>`).join('')}<button class="vsave" id="vsave" title="მიმდინარე ფილტრების შენახვა ამ ბრაუზერში">+ ხედის შენახვა</button></div>
  <div class="fpill glass" id="fpill"><input id="lsearch" type="search" placeholder="ძიება ან ბრძანება: წელი:2025 კატ:ტრაქტ GT:წააგო >1მლნ" value="${esc(f.s || '')}" aria-label="ძიება ბიბლიოთეკაში">${qh('ჩაწერე სიტყვა, ნომერი ან კომპანია. ბრძანებები: წელი:2025 · კატ:ნარჩენ · შემსყ:მერია · GT:მოიგო / წააგო / არა · >1მლნ. Enter ბრძანებას ფილტრად აქცევს.')}<select id="pcat" aria-label="კატეგორია"><option value="">ყველა კატეგორია</option>${D.cats.map(c => `<option${c === f.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select><select id="pyear" aria-label="წელი"><option value="">ყველა წელი</option>${D.years.map(y => `<option${y === f.year ? ' selected' : ''}>${esc(y)}</option>`).join('')}</select><button class="btn small" id="pmore" aria-expanded="false">მეტი ფილტრი</button><span class="lcolw"><button class="btn small" id="lcols" aria-expanded="false" aria-controls="lcolbox">სვეტები</button><div id="lcolbox" class="glass lcolbox" hidden>${LIBCOLS.map(([k, l]) => `<label><input type="checkbox" data-lc="${k}"${LC.get().includes(k) ? '' : ' checked'}> ${esc(l)}</label>`).join('')}</div></span><button class="btn small" id="xcsv">Excel</button></div>
  <div id="pmorebox" hidden>${filterBar(f, true)}</div>
  ${(() => { const ks = FKEYS.filter(k => !['cat', 'year', 's', 'cmd'].includes(k) && params[k]); return ks.length ? `<div class="fchips lchips">${ks.map(k => `<a class="fchip" href="${link(base, Object.fromEntries(Object.entries(params).filter(([a]) => a !== k && !(k === 'pn' && a === 'psz'))))}" title="მოხსნა">${esc(FLABEL[k] || k)}: ${esc(k === 'pn' ? pmName(f[k]) : k === 'psz' ? sizeLbl(f[k]) : (k === 'my' || k === 'nw' || k === 'canc') ? 'კი' : k === 'read' ? (READ_L[f[k]] || f[k]) : (k === 'gtbid' || k === 'gtwon') ? (f[k] === 'false' ? 'არა' : 'კი') : f[k])} ✕</a>`).join('')}<a class="fchip clr" href="${link(base, params.view ? { view: params.view } : {})}">ყველას მოხსნა</a></div>` : ''; })()}
  <div id="lib"></div>`;
  markSq('library'); LC.apply();
  $('#lcols').onclick = e => { const bx = $('#lcolbox'); bx.hidden = !bx.hidden; e.currentTarget.setAttribute('aria-expanded', String(!bx.hidden)); };
  V().querySelectorAll('[data-lc]').forEach(c => c.onchange = () => { const h = LIBCOLS.map(x => x[0]).filter(k => !V().querySelector(`[data-lc="${k}"]`).checked); LC.set(h); LC.apply(); });
  if (!LC.doc) { LC.doc = 1; document.addEventListener('click', e => { const bx = $('#lcolbox'); if (bx && !bx.hidden && !(e.target.closest && e.target.closest('.lcolw'))) { bx.hidden = true; const b = $('#lcols'); if (b) b.setAttribute('aria-expanded', 'false'); } }); }
  const syncPill = () => { $('#pcat').value = f.cat || ''; $('#pyear').value = f.year || ''; };
  const draw = () => {
    let rows = applyFilters(D.T, f);
    const val = { disc: t => discOf(t), win: t => winPrice(t), gt: t => ({ won: 3, lost: 2, bid: 1, no: 0 })[gtRes(t)] };
    rows.sort((a, b) => { const x = val[sortK] ? val[sortK](a) : a[sortK], y = val[sortK] ? val[sortK](b) : b[sortK]; return (x == null) - (y == null) || (typeof x === 'number' ? (x - y) : String(x).localeCompare(String(y), 'ka')) * dir; });
    const total = rows.length; const pr = rows.slice(page * PS, page * PS + PS);
    const th = (k, l, cls = '') => `<th data-k="${k}" class="${cls}">${l}${sortK === k ? (dir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
    const pager = `<div class="pager">${N(total)} ტენდერი · გვერდი ${page + 1} / ${Math.max(1, Math.ceil(total / PS))} <button class="btn small" id="pp" aria-label="წინა გვერდი">‹</button><button class="btn small" id="pn" aria-label="შემდეგი გვერდი">›</button></div>`;
    const rcls = t => 'r-' + gtRes(t);
    if (window.innerWidth < 700) {
      $('#lib').innerHTML = `<div class="glass panel">${pr.map(t => { const d = discOf(t); return `<div class="lcard ${rcls(t)}"><div class="lc1"><a class="tn" href="#/tender/${encodeURIComponent(t.no)}">${esc(t.no)}</a><span class="rdot read-${t.read}" role="img" title="${esc(READ_L[t.read] || '')}"></span>${starBtn(t.no)}</div><a class="lct clamp2" href="#/tender/${encodeURIComponent(t.no)}">${ndot(t)}${esc(TT(t))}</a><div class="dim small clamp1">${esc(t.buyer)} · ${esc(fdate(t.ann))}</div><div class="lc2"><span>${M(t.est)}</span><span>${t.winner ? esc(t.winner) + ' · ' + M(winPrice(t)) : ''}</span>${d != null ? `<span>−${Math.round(d * 100)}%</span>` : ''}${resPill(t)}</div></div>`; }).join('') || '<div class="empty-state">ვერ მოიძებნა</div>'}</div>${pager}`;
    } else {
      $('#lib').innerHTML = `<div class="glass tablewrap"><table class="data lib2"><thead><tr>${th('ann', 'თარიღი')}${th('no', '№')}${th('title', 'დასახელება')}${th('buyer', 'შემსყიდველი')}${th('cat', 'კატეგორია')}${th('est', tipk('est', 'სავარაუდო'), 'num')}${th('winner', 'გამარჯვებული')}${th('win', 'მოგებული ფასი', 'num')}${th('gt', tipk('gtres', 'GT'))}${th('bidders', tipk('bidders', 'მონ.'), 'num')}${th('disc', tipk('disc', 'ფასდაკლ.'), 'num')}<th aria-label="პორტალი"></th></tr></thead><tbody>
      ${pr.map(t => { const d = discOf(t); return `<tr class="${rcls(t)}"><td class="num nowrap">${esc(fdate(t.ann))}</td><td class="nowrap">${starBtn(t.no)}<a class="tn" href="#/tender/${encodeURIComponent(t.no)}">${esc(t.no)}</a> <span class="rdot read-${t.read}" role="img" data-tip="${esc(READ_L[t.read] || '')}" tabindex="0" aria-label="${esc(READ_L[t.read] || '')}"></span></td><td class="tcell"><div class="clamp2" title="${esc(TT2(t))}">${ndot(t)}${esc(TT(t))}</div><div class="rowacts"><a href="${link('/tenders/similar', { no: t.no })}">მსგავსი</a></div></td><td class="small">${esc(t.buyer)}</td><td class="small">${esc(t.cat)}</td><td class="num">${M(t.est)}</td><td class="small">${t.winner ? tipx(TIP.company(t.winner_code || t.winner), esc(t.winner)) : '—'}</td><td class="num">${M(winPrice(t))}</td><td>${resPill(t)}</td><td class="num">${N(t.bidders)}</td><td class="num">${d == null ? '—' : Math.round(d * 100) + '%'}</td><td>${t.url ? `<a href="${esc(t.url)}" target="_blank" rel="noopener" aria-label="პორტალზე" title="პორტალზე">↗</a>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="12" class="empty-state">ვერ მოიძებნა</td></tr>`}
      </tbody></table></div>${pager}`;
      $('#lib').querySelectorAll('th[data-k]').forEach(h => h.onclick = e => { if (e.target.closest('.tipt')) return; const k = h.dataset.k; if (sortK === k) dir = -dir; else { sortK = k; dir = -1; } f.sort = sortK; f.dir = dir > 0 ? 'asc' : ''; setParams(base, f); draw(); });
    }
    $('#pp').onclick = () => { if (page > 0) { page--; draw(); scrollTo(0, 0); } }; $('#pn').onclick = () => { if ((page + 1) * PS < total) { page++; draw(); scrollTo(0, 0); } };
    $('#xcsv').onclick = () => download('gt-analyst-tenders.csv', toCSV(rows, [['ann', 'თარიღი'], ['no', '№'], [t => TT(t), 'დასახელება'], ['buyer', 'შემსყიდველი'], ['cat', 'კატეგორია'], ['est', 'სავარაუდო ₾'], ['winner', 'გამარჯვებული'], [t => winPrice(t) || '', 'მოგებული ფასი ₾'], [t => ({ won: 'მოიგო', lost: 'წააგო', bid: 'მონაწილეობს', no: 'არ მონაწილეობდა' })[gtRes(t)], 'GT'], ['bidders', 'მონაწილე'], [t => { const d = discOf(t); return d == null ? '' : Math.round(d * 100) + '%'; }, 'ფასდაკლება'], ['url', 'ბმული']]));
    const fc = $('#fcount'); if (fc) fc.textContent = `${N(total)} ტენდერი შეესაბამება`;
  };
  const rerender = () => { page = 0; syncPill(); draw(); };
  let tmo; $('#lsearch').oninput = e => { clearTimeout(tmo); tmo = setTimeout(() => { f.s = e.target.value; page = 0; setParams(base, f); draw(); }, 200); };
  $('#lsearch').onkeydown = e => { if (e.key !== 'Enter') return; const rest = parseCmd(e.target.value, f); f.s = rest; e.target.value = rest; setParams(base, f); $('#pmorebox').innerHTML = filterBar(f, true); wireFilters(base, f, rerender); rerender(); };
  $('#pcat').onchange = e => { f.cat = e.target.value; f.type = ''; setParams(base, f); $('#pmorebox').innerHTML = filterBar(f, true); wireFilters(base, f, rerender); rerender(); };
  $('#pyear').onchange = e => { f.year = e.target.value; setParams(base, f); $('#pmorebox').innerHTML = filterBar(f, true); wireFilters(base, f, rerender); rerender(); };
  $('#pmore').onclick = () => { const b = $('#pmorebox'); b.hidden = !b.hidden; $('#pmore').setAttribute('aria-expanded', String(!b.hidden)); };
  V().querySelectorAll('[data-view]').forEach(b => b.onclick = () => { const nf = { view: b.dataset.view === 'all' ? '' : b.dataset.view }; setParams(base, nf); TSUB.library(nf); });
  V().querySelectorAll('[data-uview]').forEach(b => b.onclick = e => { const i = +b.dataset.uview; if (e.target.dataset.del != null) { const a = UV.get(); a.splice(i, 1); UV.set(a); TSUB.library(f); return; } const nf = { ...UV.get()[i].f }; setParams(base, nf); TSUB.library(nf); });
  $('#vsave').onclick = () => { const box = document.createElement('span'); box.className = 'vname'; box.innerHTML = `<input aria-label="ხედის სახელი" placeholder="სახელი" maxlength="30"><button class="btn tiny">შენახვა</button>`; $('#vsave').replaceWith(box); const inp = box.querySelector('input'); inp.focus(); const save = () => { const n = inp.value.trim(); if (!n) return; const keep = {}; FKEYS.forEach(k => { if (f[k]) keep[k] = f[k]; }); const a = UV.get(); a.push({ n, f: keep }); UV.set(a); TSUB.library(f); }; box.querySelector('button').onclick = save; inp.onkeydown = e => { if (e.key === 'Enter') save(); }; };
  wireFilters(base, f, rerender); draw();
};

/* ---- 4. overviews and reports: four charts drawn on canvas, chip filters inside, PNG + Excel ---- */
function cvDraw(cv, rows, opt = {}) {
  const dpr = window.devicePixelRatio || 1; const W = cv.parentElement.clientWidth || 600; const rh = 28, top = 8, H = top + rows.length * rh + 26;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d'); g.scale(dpr, dpr); g.clearRect(0, 0, W, H);
  if (opt.bg) { g.fillStyle = '#0d1413'; g.fillRect(0, 0, W, H); }
  const font = '"Noto Sans Georgian", system-ui, sans-serif'; g.font = `12px ${font}`; g.textBaseline = 'middle';
  const lw = Math.min(W * .38, Math.max(...rows.map(r => g.measureText(r.l).width), 40) + 12); const vw = 96; const bw = Math.max(40, W - lw - vw - 8);
  const max = Math.max(...rows.map(r => r.parts.reduce((s, p) => s + p.v, 0)), 1);
  rows.forEach((r, i) => {
    const y = top + i * rh; g.fillStyle = '#c9dcd8'; let lab = r.l; while (g.measureText(lab).width > lw - 10 && lab.length > 3) lab = lab.slice(0, -2); if (lab !== r.l) lab += '…'; g.textAlign = 'right'; g.fillText(lab, lw - 8, y + rh / 2);
    let x = lw; r.parts.forEach(p => { const w = p.v / max * bw; g.fillStyle = p.c; g.fillRect(x, y + 6, Math.max(0, w), rh - 12); x += w; });
    g.textAlign = 'left'; g.fillStyle = '#e9f3f1'; g.fillText(r.lab || '', x + 6, y + rh / 2);
  });
  g.fillStyle = '#6f8c87'; g.textAlign = 'left'; g.fillText(opt.src || '', 4, H - 10);
}
const RC = { won: '#0aa596', lost: '#c9933f', other: '#d9cfb5', gt: '#0aa596' };
const RCHARTS = [
  { id: 'wl', t: 'GT-ის მოგებები და წაგებები', help: 'ტენდერები, სადაც GT-ს შეთავაზება ჰქონდა: მოიგო (ფირუზისფერი) და წააგო (ოხრა). კატეგორიის არჩევისას გრაფიკი წლებს აჩვენებს.', fl: ['year', 'cat'], build: f => { const L = applyFilters(D.T, { year: f.year, cat: f.cat }).filter(t => t.gt_bid && (t.gt_won || t.winner)); const key = f.cat ? (t => t.year) : (t => t.cat); const ks = f.cat ? D.years : [...new Set(L.map(key))]; const rows = ks.map(k => { const S = L.filter(t => key(t) === k); const w = S.filter(t => t.gt_won).length; return { l: String(k), parts: [{ v: w, c: RC.won }, { v: S.length - w, c: RC.lost }], lab: `${w} / ${S.length}`, csv: [k, w, S.length - w] }; }).filter(r => r.csv[1] + r.csv[2]).sort((a, b) => f.cat ? 0 : (b.csv[1] + b.csv[2]) - (a.csv[1] + a.csv[2])); return { rows, legend: [['მოიგო', RC.won], ['წააგო', RC.lost]], head: [f.cat ? 'წელი' : 'კატეგორია', 'მოიგო', 'წააგო'] }; } },
  { id: 'size', t: 'ბაზრის ზომა კატეგორიებით', help: 'ხელმოწერილი ხელშეკრულებების ჯამი კატეგორიის მიხედვით, ჩვენს არეალში. ფირუზისფერი = GT-ის მოგებული წილი.', fl: ['year', 'buyer'], build: f => { const L = applyFilters(D.T.filter(t => !t.off && !t.works), { year: f.year, buyer: f.buyer }).filter(t => t.con); const rows = groupSum(L, t => t.cat, t => t.con).map(r => { const g = L.filter(t => t.cat === r.l && t.gt_won).reduce((s, t) => s + t.con, 0); return { l: r.l, parts: [{ v: g, c: RC.gt }, { v: r.v - g, c: RC.other }], lab: M(r.v), csv: [r.l, Math.round(r.v), Math.round(g)] }; }); return { rows, legend: [['GT-ის მოგებული', RC.gt], ['სხვები', RC.other]], head: ['კატეგორია', 'ხელშეკრულებები ₾', 'მათ შორის GT ₾'] }; } },
  { id: 'buyers', t: 'დიდი შემსყიდველები', help: 'ათი შემსყიდველი ხელმოწერილი ხელშეკრულებების ჯამით. ფირუზისფერი = GT-ის მოგებული წილი.', fl: ['year', 'cat'], build: f => { const L = applyFilters(D.T.filter(t => !t.off && !t.works), { year: f.year, cat: f.cat }).filter(t => t.con); const rows = groupSum(L, t => t.buyer, t => t.con).slice(0, 10).map(r => { const g = L.filter(t => t.buyer === r.l && t.gt_won).reduce((s, t) => s + t.con, 0); return { l: r.l, parts: [{ v: g, c: RC.gt }, { v: r.v - g, c: RC.other }], lab: M(r.v), csv: [r.l, Math.round(r.v), Math.round(g)] }; }); return { rows, legend: [['GT-ის მოგებული', RC.gt], ['სხვები', RC.other]], head: ['შემსყიდველი', 'ხელშეკრულებები ₾', 'მათ შორის GT ₾'] }; } },
  { id: 'rivals', t: 'GT და ხუთი მთავარი მეტოქე', help: 'მოგებული ტენდერების რაოდენობა: GT ჯგუფი და ხუთი კომპანია ან ჯგუფი, ვინც ამ ფილტრით ყველაზე მეტს იგებს. „კომპანია“ ფილტრი ტოვებს მხოლოდ ტენდერებს, სადაც ის მონაწილეობდა.', fl: ['year', 'cat', 'comp'], build: f => { let L = applyFilters(D.T, { year: f.year, cat: f.cat }).filter(t => t.winner); if (f.comp) L = L.filter(t => (D.offBy.get(t.no) || []).some(o => entityOf(o.company, o.code) === f.comp) || entityOf(t.winner, t.winner_code) === f.comp); const g = groupSum(L, t => entityOf(t.winner, t.winner_code)); const gtE = g.find(r => isGTn(r.l)) || { l: 'GT ჯგუფი', v: 0 }; const top = [gtE, ...g.filter(r => !isGTn(r.l)).slice(0, 5)]; const rows = top.map(r => { const m = L.filter(t => entityOf(t.winner, t.winner_code) === r.l).reduce((s, t) => s + (t.con || 0), 0); return { l: r.l, parts: [{ v: r.v, c: isGTn(r.l) ? RC.gt : RC.other }], lab: `${N(r.v)} · ${M(m)}`, csv: [r.l, r.v, Math.round(m)] }; }); return { rows, legend: [['GT', RC.gt], ['მეტოქე', RC.other]], head: ['კომპანია / ჯგუფი', 'მოგებული ტენდერი', 'ხელშეკრულებები ₾'] }; } }
];
function rivalsList() { if (D._rl) return D._rl; D._rl = groupSum(D.T.filter(t => t.winner), t => entityOf(t.winner, t.winner_code)).filter(r => !isGTn(r.l)).slice(0, 30).map(r => r.l); return D._rl; }
TSUB.reports = params => {
  V().innerHTML = tcrumbs(['მიმოხილვები და რეპორტები']) + backbar() + `<h1 class="pg">მიმოხილვები და რეპორტები</h1>
  <div class="rgrid">${RCHARTS.map(c => `<section class="glass panel rchart" id="rc-${c.id}">${qh(c.help)}<h3>${esc(c.t)}</h3><div class="chips tight" data-chips="${c.id}"></div><div class="cvwrap"><canvas role="img" aria-label="${esc(c.t)}"></canvas></div><div class="legend small"></div><div class="ractions"><button class="btn small" data-png="${c.id}">PNG</button><button class="btn small" data-xl="${c.id}">Excel</button><span class="dim small">${tipk('mark', 'წყარო')}: პორტალი, წაკითხულია 19.12.2026 ${mk('proposed')}</span></div></section>`).join('')}</div>
  <h2>სხვა ხედები</h2><div class="tiles quiet">${[['map', 'ტენდერების რუკა', 'კატეგორია × წელი, წაკითხვა და GT-ის მონაწილეობა'], ['prices', 'ფასები', 'შეთავაზების ფასები, ბრენდები'], ['results', 'შედეგები და გაკვეთილები', 'დისკვალიფიკაციები და მიზეზები'], ['upcoming', 'ახალი და ვადები', 'კალენდარი, შეწყვეტილი და ხელახლა'], ['pipeline', 'გეგმიდან ხელშეკრულებამდე', 'კვლევა → ტენდერი → ხელშეკრულება'], ['export', 'ექსპორტი', 'Excel და AI-სთვის, ფილტრებით']].map(([k, t, d]) => `<a class="glass tile" href="#/tenders/${k}"><div class="t">${t}</div><div class="d">${d}</div></a>`).join('')}</div>`;
  markSq('reports');
  const st = {}; RCHARTS.forEach(c => st[c.id] = {});
  const chipRow = (c) => { const s = st[c.id]; const yr = c.fl.includes('year') ? `<div class="chiprow" role="group" aria-label="წელი">${['', ...D.years].map(y => `<button class="chip" data-c="${c.id}" data-k="year" data-v="${y}" aria-pressed="${(s.year || '') === y}">${y || 'ყველა წელი'}</button>`).join('')}</div>` : '';
    const cat = c.fl.includes('cat') ? `<select class="chipsel" data-c="${c.id}" data-k="cat" aria-label="კატეგორია"><option value="">ყველა კატეგორია</option>${D.cats.map(x => `<option${x === s.cat ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>` : '';
    const buy = c.fl.includes('buyer') ? `<input class="chipsel" data-c="${c.id}" data-k="buyer" list="rbuyers" placeholder="შემსყიდველი" value="${esc(s.buyer || '')}" aria-label="შემსყიდველი">` : '';
    const comp = c.fl.includes('comp') ? `<select class="chipsel" data-c="${c.id}" data-k="comp" aria-label="კომპანია"><option value="">ყველა ტენდერი</option>${rivalsList().map(x => `<option${x === s.comp ? ' selected' : ''} value="${esc(x)}">მხოლოდ სადაც: ${esc(x)}</option>`).join('')}</select>` : '';
    return yr + `<div class="chiprow">${cat}${buy}${comp}</div>`; };
  V().insertAdjacentHTML('beforeend', `<datalist id="rbuyers">${uniq(D.T, 'buyer').map(b => `<option value="${esc(b)}">`).join('')}</datalist>`);
  const last = {};
  const drawOne = c => { const box = $('#rc-' + c.id); box.querySelector('[data-chips]').innerHTML = chipRow(c); const r = c.build(st[c.id]); last[c.id] = r; const cv = box.querySelector('canvas'); if (!r.rows.length) { cv.style.height = '0'; box.querySelector('.legend').innerHTML = '<span class="dim">ამ ფილტრით მონაცემი არ არის</span>'; } else { cvDraw(cv, r.rows); box.querySelector('.legend').innerHTML = r.legend.map(([l, c2]) => `<span><i style="background:${c2}"></i>${esc(l)}</span>`).join(''); }
    box.querySelectorAll('[data-k]').forEach(el => { const ev = el.tagName === 'BUTTON' ? 'click' : 'change'; el.addEventListener(ev, () => { st[c.id][el.dataset.k] = el.tagName === 'BUTTON' ? el.dataset.v : el.value; drawOne(c); }); }); };
  RCHARTS.forEach(drawOne);
  V().querySelectorAll('[data-png]').forEach(b => b.onclick = () => { const c = RCHARTS.find(x => x.id === b.dataset.png); const r = last[c.id]; if (!r || !r.rows.length) return; const cv = document.createElement('canvas'); const wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;left:-9999px;width:900px'; wrap.appendChild(cv); document.body.appendChild(wrap); const s = st[c.id]; cvDraw(cv, r.rows, { bg: true, src: `${c.t}${s.year ? ' · ' + s.year : ''}${s.cat ? ' · ' + s.cat : ''}${s.buyer ? ' · ' + s.buyer : ''}${s.comp ? ' · ' + s.comp : ''} · პორტალი, 19.12.2026 · GT Analyst` }); cv.toBlob(bl => { const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = `gt-analyst-${c.id}.png`; a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); wrap.remove(); }, 2000); }); });
  V().querySelectorAll('[data-xl]').forEach(b => b.onclick = () => { const c = RCHARTS.find(x => x.id === b.dataset.xl); const r = last[c.id]; if (!r) return; download(`gt-analyst-${c.id}.csv`, toCSV(r.rows.map(x => x.csv), r.head.map((h, i) => [i, h]))); });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (location.hash.startsWith('#/tenders/reports')) RCHARTS.forEach(c => { const r = last[c.id]; if (r && r.rows.length) cvDraw($('#rc-' + c.id + ' canvas'), r.rows); }); }, 200); });
};

/* ---- 5. market research: early signals with a watch button ---- */
TSUB.research = params => {
  const f = { ...params }; const S = signals();
  V().innerHTML = tcrumbs(['ბაზრის კვლევები']) + backbar() + `<h1 class="pg">ბაზრის კვლევები</h1>
  <div class="fpill glass"><select id="rcat" aria-label="კატეგორია"><option value="">ყველა კატეგორია</option>${D.cats.map(c => `<option${c === f.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select><div class="seg" role="group" aria-label="მდგომარეობა"><button data-st="" aria-pressed="${!f.st}">ტენდერი ჯერ არ არის</button><button data-st="done" aria-pressed="${f.st === 'done'}">ტენდერი გამოჩნდა</button><button data-st="w" aria-pressed="${f.st === 'w'}">★ ვადევნებ</button></div>${qh(TIPS.research + ' თარიღი: ბოლო კვლევის გახსნის დღე. „რას იკვლევდნენ“ აჩვენებს თითო კვლევის სათაურს და ვადას. ★ ღილაკი კვლევას შენს სიაში და „ჩემ დღეში“ დაამატებს და მონიშნავს, როგორც კი მისი ტენდერი გამოჩნდება.')}</div><div id="rlist"></div>`;
  markSq('research');
  const draw = () => {
    let L = S.filter(r => (!f.cat || r.cat === f.cat) && (f.st === 'done' ? r.done : f.st === 'w' ? RW.has(r) : !r.done));
    const yN = new Date().getFullYear();
    $('#rlist').innerHTML = `<p class="dim small">${N(L.length)} კვლევა</p>` + (L.slice(0, 200).map(r => `<article class="glass sigrow${r.done ? ' done' : ''}"><div class="sg1"><b>${esc(r.buyer)}</b><span class="dim small">${esc(r.cat)}</span></div><div class="sg2"><span>კვლევა გაიხსნა: ${r.year}${r.year === yN ? ' (წელს)' : ` (${yN - r.year} წლის წინ)`}</span>${r.money ? `<span>${M(r.money)}</span>` : ''}${r.n > 1 ? `<span>${N(r.n)} კვლევა</span>` : ''}${r.done ? `<span class="pill gt">ტენდერი გამოჩნდა${r.tender ? `: <a href="#/tender/${encodeURIComponent(r.tender.no)}">${esc(r.tender.no)}</a>` : ''}</span>` : ''}</div><div class="sg3">${r.past.length ? `<a href="${link('/tenders/library', { buyer: r.past[0].buyer, cat: r.cat })}">მსგავსი წარსული ტენდერები ამ შემსყიდველთან (${N(r.past.length)})</a>` : '<span class="dim small">ამ შემსყიდველთან ამ კატეგორიაში წარსული ტენდერი არ ჩანს</span>'}<button class="star rstar${RW.has(r) ? ' on' : ''}" data-rk="${esc(RW.key(r))}" aria-label="ვადევნება" title="ჩემს სიაში">${RW.has(r) ? '★' : '☆'}</button></div></article>`).join('') || '<div class="glass panel empty-state">ამ ფილტრით კვლევა არ არის.</div>');
    $('#rlist').querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { const r = S.find(x => RW.key(x) === b.dataset.rk); const on = RW.toggle(r); b.classList.toggle('on', on); b.textContent = on ? '★' : '☆'; });
  };
  $('#rcat').onchange = e => { f.cat = e.target.value; setParams('/tenders/research', f); draw(); };
  V().querySelectorAll('[data-st]').forEach(b => b.onclick = () => { f.st = b.dataset.st; V().querySelectorAll('[data-st]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); setParams('/tenders/research', f); draw(); });
  draw();
};

/* ---- 6. database info: day-by-day reading sheet in Pirosmani colours ---- */
/* ---- 6. database info: the stage sheet (category × quarter, coloured by how much we read) ---- */
const STAGE_UNTYPED = 'ტიპი განუსაზღვრელია';
TSUB.database = params => {
  if (params.view === 'days') return databaseDays(params);
  const rows = (Array.isArray(D.stage_sheet) ? D.stage_sheet : (D.stage_sheet && D.stage_sheet.rows) || []);
  if (!rows.length) return databaseDays(params);
  const tKey = r => r.type === 'not typed' ? STAGE_UNTYPED : r.type;
  const now = new Date(); const curQ = now.getFullYear() * 10 + Math.ceil((now.getMonth() + 1) / 3);
  const years = [...new Set(rows.map(r => +r.year))].sort();
  const cols = []; years.forEach(y => ['Q1', 'Q2', 'Q3', 'Q4'].forEach(q => { if (y * 10 + +q[1] <= curQ) cols.push([String(y), q]); }));
  const z = () => ({ t: 0, w: 0, p: 0, n: 0, e: 0 });
  const addTo = (a, r) => { a.t += r.count_total; a.w += r.count_whole; a.p += r.count_part; a.n += r.count_not; a.e += r.count_new; };
  const cats = new Map();
  rows.forEach(r => { if (!cats.has(r.category)) cats.set(r.category, { name: r.category, en: r.category_name, types: new Map(), cell: new Map(), all: z() }); const c = cats.get(r.category); const k = String(r.year) + r.quarter;
    if (!c.cell.has(k)) c.cell.set(k, z()); addTo(c.cell.get(k), r); addTo(c.all, r);
    const tk = tKey(r); if (!c.types.has(tk)) c.types.set(tk, { name: tk, cell: new Map(), all: z() }); const ty = c.types.get(tk); if (!ty.cell.has(k)) ty.cell.set(k, z()); addTo(ty.cell.get(k), r); addTo(ty.all, r); });
  const C = [...cats.values()].sort((a, b) => b.all.t - a.all.t);
  const colTot = new Map(); const grand = z(); rows.forEach(r => { const k = String(r.year) + r.quarter; if (!colTot.has(k)) colTot.set(k, z()); addTo(colTot.get(k), r); addTo(grand, r); });
  const yearOfMap = (m, y) => { const a = z(); ['Q1', 'Q2', 'Q3', 'Q4'].forEach(q => { const v = m.get(y + q); if (v) { a.t += v.t; a.w += v.w; a.p += v.p; a.n += v.n; a.e += v.e; } }); return a; };
  const cls = a => !a || !a.t ? 's-none' : (a.n + a.e) > 0 ? 's-not' : a.p > 0 ? 's-part' : 's-whole';
  const tipOf = a => a && a.t ? `სრულად ${a.w} · ნაწილობრივ ${a.p} · წაუკითხავი ${a.n}${a.e ? ' · ახალი ' + a.e : ''}` : 'ტენდერი არ არის';
  const cell = (a, q, tag = 'td', extra = '') => `<${tag} class="sc ${cls(a)}${extra}"${a && a.t ? ` tabindex="0" role="button" data-q='${esc(JSON.stringify(q))}' aria-label="${esc(tipOf(a))}"` : ''}>${a && a.t ? N(a.t) + (a.e ? '<i class="snew" aria-hidden="true"></i>' : '') : ''}</${tag}>`;
  const open = new Set((params.open || '').split('|').filter(Boolean));
  const rowHtml = (label, m, all, q, sub, k) => `<tr class="${sub ? 'srow-t' : 'srow-c'}"><th scope="row" class="sname">${sub ? '' : `<button class="sexp" data-cat="${esc(k)}" aria-expanded="${open.has(k)}" aria-label="ტიპების ჩვენება">${open.has(k) ? '▾' : '▸'}</button>`}<span>${esc(label)}</span></th>${years.map(y => cols.filter(c => c[0] === String(y)).map(([yy, qq]) => cell(m.get(yy + qq), { ...q, year: yy, q: qq })).join('') + cell(yearOfMap(m, String(y)), { ...q, year: String(y) }, 'td', ' sy')).join('')}${cell(all, q, 'td', ' sg')}</tr>`;
  const head = `<thead><tr><th class="sname" rowspan="2">კატეგორია / ტიპი</th>${years.map(y => `<th colspan="${cols.filter(c => c[0] === String(y)).length + 1}" class="syh">${y}</th>`).join('')}<th rowspan="2" class="sg">სულ</th></tr><tr>${years.map(y => cols.filter(c => c[0] === String(y)).map(c => `<th>${c[1]}</th>`).join('') + '<th class="sy">წელი</th>').join('')}</tr></thead>`;
  const body = C.map(c => rowHtml(c.name, c.cell, c.all, { cat: c.name }, false, c.name) + (open.has(c.name) ? [...c.types.values()].sort((a, b) => b.all.t - a.all.t).map(ty => rowHtml(ty.name, ty.cell, ty.all, { cat: c.name, type: ty.name }, true)).join('') : '')).join('');
  const foot = `<tfoot>${rowHtml('სულ', colTot, grand, {}, true)}</tfoot>`;
  V().innerHTML = tcrumbs(['ინფორმაცია ბაზაზე']) + backbar() + `<h1 class="pg">ინფორმაცია ბაზაზე</h1>
  <section class="glass panel">${qh('თითო სტრიქონი კატეგორიაა (▸ გახსნის ტიპებს), თითო სვეტი კვარტალი. უჯრაში ტენდერების რაოდენობაა, ფერი აჩვენებს რამდენი წავიკითხეთ. დააჭირე უჯრას დეტალებისთვის და ბიბლიოთეკის ბმულისთვის.')}
   <div class="phd"><h3>რა წავიკითხეთ: კატეგორია × კვარტალი</h3><div class="seg" role="group" aria-label="ხედი"><a class="btn small on" aria-current="page" href="${link('/tenders/database')}">ცხრილი</a><a class="btn small" href="${link('/tenders/database', { view: 'days' })}">დღე-დღე</a></div></div>
   <div class="kpis four"><div class="kpi"><div class="v">${N(grand.t)}</div><div class="l">${tipx('ტენდერები ჩვენს 14 კატეგორიასა და კონტეინერებში, 2024 წლიდან. წყარო: ლეპტოპის ბიბლიოთეკის ექსპორტი, ' + esc((D.manifest || {}).export_date || ''), 'ტენდერი არეალში')}</div></div><div class="kpi"><div class="v">${share(grand.w, grand.t)}</div><div class="l">${tipk('read', 'სრულად წაკითხული')}</div></div><div class="kpi"><div class="v">${N(grand.p)}</div><div class="l">${tipk('read', 'ნაწილობრივ')}</div></div><div class="kpi"><div class="v">${N(grand.n + grand.e)}</div><div class="l">${tipx('ჯერ წაუკითხავი, მათ შორის ' + grand.e + ' ახალი, რომლებიც 19 დეკემბერს დაემატა.', 'წაუკითხავი')}</div></div></div>
   <div class="sheetwrap stagewrap"><table class="stage">${head}<tbody>${body}</tbody>${foot}</table></div>
   <div class="legend slegend"><span><i class="s-whole"></i>ყველა სრულად წაკითხული</span><span><i class="s-part"></i>ზოგი ნაწილობრივ</span><span><i class="s-not"></i>ზოგი წაუკითხავი</span><span><i class="snew"></i>ახალი, დაემატა 19 დეკ.</span><span><i class="s-none"></i>ტენდერი არ არის</span></div>
   <div id="sday" class="dday" aria-live="polite"></div></section>
  <h2>წყაროები და საზღვრები</h2><div class="tiles quiet"><a class="glass tile" href="#/sources"><div class="t">წყაროები</div><div class="d">საიდან მოდის თითოეული ფაილი და როდის განახლდა</div></a><a class="glass tile" href="#/limits"><div class="t">რისი ცოდნა არ შეგვიძლია</div><div class="d">რა არ ჩანს მონაცემებში და რატომ</div></a><a class="glass tile" href="#/glossary"><div class="t">ლექსიკონი</div><div class="d">ტერმინები და ნიშნები</div></a></div>`;
  markSq('database');
  V().querySelectorAll('.sexp').forEach(b => b.onclick = () => { const k = b.dataset.cat; open.has(k) ? open.delete(k) : open.add(k); const y = scrollY; location.hash = link('/tenders/database', open.size ? { open: [...open].join('|') } : {}); setTimeout(() => scrollTo(0, y), 60); });
  const show = el => { V().querySelectorAll('.sc.sel').forEach(x => x.classList.remove('sel')); el.classList.add('sel'); const q = JSON.parse(el.dataset.q);
    const L = applyFilters(D.T, q); const c = k => L.filter(t => t.read === k).length; const lbl = [q.cat || 'ყველა კატეგორია', q.type, q.year, q.q].filter(Boolean).join(' · ');
    const lk = extra => link('/tenders/library', { ...q, ...extra });
    $('#sday').innerHTML = `<b>${esc(lbl)}</b>: ${N(L.length)} ტენდერი · <a href="${lk({ read: 'whole' })}">სრულად ${N(c('whole'))}</a> · <a href="${lk({ read: 'part' })}">ნაწილობრივ ${N(c('part'))}</a> · <a href="${lk({ read: 'not' })}">წაუკითხავი ${N(c('not'))}</a>${c('new') ? ` · <a href="${lk({ read: 'new' })}">ახალი ${N(c('new'))}</a>` : ''} · <a href="${lk({})}">ყველა ბიბლიოთეკაში →</a>`; };
  V().querySelectorAll('.sc[data-q]').forEach(el => { el.onclick = () => show(el); el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(el); } }; });
};

const databaseDays = params => {
  const byDay = new Map(); D.T.forEach(t => { const d = String(t.ann).slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return; if (!byDay.has(d)) byDay.set(d, []); byDay.get(d).push(t); });
  const first = D.years[0] + '-01-01', last = TODAY();
  const months = []; for (let d = new Date(first + 'T00:00:00Z'); d.toISOString().slice(0, 10) <= last; d.setUTCMonth(d.getUTCMonth() + 1)) months.push(d.toISOString().slice(0, 7));
  const col = L => { if (!L || !L.length) return 'c-none'; const w = L.filter(t => t.read === 'whole').length, p = L.filter(t => t.read === 'part').length; if (w === L.length) return 'c-whole'; if (w + p === L.length) return 'c-part'; return 'c-not'; };
  const tot = { whole: 0, part: 0, not: 0, new: 0 }; D.T.forEach(t => tot[t.read] = (tot[t.read] || 0) + 1);
  V().innerHTML = tcrumbs(['ინფორმაცია ბაზაზე']) + backbar() + `<h1 class="pg">ინფორმაცია ბაზაზე</h1>
  <section class="glass panel"><div class="seg dswitch" role="group" aria-label="ხედი"><a class="btn small" href="${link('/tenders/database')}">ცხრილი</a><a class="btn small on" aria-current="page" href="${link('/tenders/database', { view: 'days' })}">დღე-დღე</a></div>${qh('თითო უჯრა ერთი დღეა. ფერი აჩვენებს, რა წავიკითხეთ იმ დღეს გამოცხადებული ტენდერებიდან ჩვენს 14 კატეგორიასა და კონტეინერებში. დააჭირე დღეს დეტალებისთვის.')}<h3>რა წავიკითხეთ, დღე-დღე</h3>
   <div class="kpis three"><div class="kpi"><div class="v">${N(D.T.length)}</div><div class="l">${tipx('ტენდერები ჩვენს 14 კატეგორიასა და კონტეინერებში, 2024 წლიდან. წყარო: ლეპტოპის ბიბლიოთეკის ექსპორტი, ' + esc((D.manifest || {}).export_date || ''), 'ტენდერი არეალში')}</div></div><div class="kpi"><div class="v">${share(tot.whole, D.T.length)}</div><div class="l">${tipk('read', 'სრულად წაკითხული')}</div></div><div class="kpi"><div class="v">${N(tot.part)}</div><div class="l">${tipk('read', 'ნაწილობრივ')}</div></div></div>
   <div class="dsheet" role="grid" aria-label="დღიური წაკითხვა"><div class="dsh"><span></span>${Array.from({ length: 31 }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>${months.map(m => { const [y, mo] = m.split('-'); const days = new Date(Date.UTC(+y, +mo, 0)).getUTCDate(); return `<div class="dsr" role="row"><span class="dsm">${MONTHS[+mo - 1].slice(0, 3)} ${y.slice(2)}</span>${Array.from({ length: 31 }, (_, i) => { if (i >= days) return '<span class="dc c-out"></span>'; const d = `${m}-${String(i + 1).padStart(2, '0')}`; if (d > last) return '<span class="dc c-out"></span>'; const L = byDay.get(d); return `<button class="dc ${col(L)}" data-d="${d}" aria-label="${d}: ${L ? L.length : 0} ტენდერი" role="gridcell"></button>`; }).join('')}</div>`; }).join('')}</div>
   <div class="legend dlegend"><span><i class="c-whole"></i>ყველა სრულად წაკითხული</span><span><i class="c-part"></i>ყველა წაკითხული, ზოგი ნაწილობრივ</span><span><i class="c-not"></i>ზოგი ჯერ წაუკითხავი</span><span><i class="c-none"></i>ამ დღეს არეალში ტენდერი არ ჩანს</span></div>
   <div id="dday" class="dday" aria-live="polite"></div></section>
  <h2>წყაროები და საზღვრები</h2><div class="tiles quiet"><a class="glass tile" href="#/sources"><div class="t">წყაროები</div><div class="d">საიდან მოდის თითოეული ფაილი და როდის განახლდა</div></a><a class="glass tile" href="#/limits"><div class="t">რისი ცოდნა არ შეგვიძლია</div><div class="d">რა არ ჩანს მონაცემებში და რატომ</div></a><a class="glass tile" href="#/glossary"><div class="t">ლექსიკონი</div><div class="d">ტერმინები და ნიშნები</div></a></div>`;
  markSq('database');
  V().querySelectorAll('.dc[data-d]').forEach(b => b.onclick = () => { V().querySelectorAll('.dc.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); const d = b.dataset.d; const L = byDay.get(d) || []; const c = k => L.filter(t => t.read === k).length;
    $('#dday').innerHTML = `<b>${esc(fdate(d))}</b>: ${N(L.length)} ტენდერი${L.length ? ` · სრულად ${N(c('whole'))} · ნაწილობრივ ${N(c('part'))} · წაუკითხავი ${N(c('not') + c('new'))} · <a href="${link('/tenders/library', { day: d })}">ამ დღის ტენდერები →</a>` : ''}`; });
};

/* ---- 2. tender products: first level now; the deep tree comes in part 2 ---- */
TSUB.products = params => {
  V().innerHTML = tcrumbs(['ტენდერის პროდუქტები']) + backbar() + `<h1 class="pg">ტენდერის პროდუქტები</h1><div id="pmap"></div>`;
  markSq('products'); (window.PRODUCT_MAP || productMapLite)(params);
};
function productMapLite() {
  const cats = D.cats.map(c => { const L = D.T.filter(t => t.cat === c); return { c, n: L.length, sum: L.reduce((s, t) => s + (t.con || 0), 0) }; }).sort((a, b) => b.n - a.n);
  $('#pmap').innerHTML = `<div class="carousel" role="list">${cats.map(x => `<a role="listitem" class="glass pcard" href="${link('/tenders/library', { cat: x.c })}"><b>${esc(x.c)}</b><span class="dim small">${N(x.n)} ტენდერი · ${M(x.sum)}</span></a>`).join('')}</div>${placeholder('პროდუქტების ღრმა ხე', 'ოჯახი → ტიპი → ზომა → ბრენდი და მოდელი, მზადდება')}`;
}

/* ---- export square (was the old reports page) ---- */
TSUB.export = params => {
  const f = { ...params };
  V().innerHTML = tcrumbs(['მიმოხილვები და რეპორტები', '#/tenders/reports'], ['ექსპორტი']) + backbar() + `<h1 class="pg">ექსპორტი</h1>${filterBar(f)}<div class="glass panel"><p class="dim" id="xn"></p><button class="btn" id="rx1">Excel (CSV)</button> <button class="btn primary" id="rx2">AI-სთვის ექსპორტი</button> <button class="btn" onclick="print()">ბეჭდვა / PDF</button></div>`;
  markSq('reports');
  const draw = () => { const rows = applyFilters(D.T, f); $('#xn').textContent = `ფილტრით: ${N(rows.length)} სტრიქონი.`; $('#rx1').onclick = () => download('gt-analyst-report.csv', toCSV(rows, TCOLS)); $('#rx2').onclick = () => aiExport(rows); };
  wireFilters('/tenders/export', f, draw); draw();
};

/* ================= PART 2: product map (ტენდერის პროდუქტები) ================= */
const CPV_OF = Object.fromEntries(Object.entries(CPV_KA).map(([k, v]) => [v, k]));
const PMU = { m3: 'მ³', l: 'ლ', t: 'ტ', m: 'მ', hp: 'ცხ.ძ.', kw: 'კვტ', seats: 'ადგილი', cc: 'სმ³', ha: 'ჰა', pcs_size: 'ც.' };
const PMI = {
  'ავტოსატრანსპორტო საშუალებები': '<path d="M3 15l2-6h14l2 6v3H3z M3 15h18 M7 18v2 M17 18v2" /><circle cx="7.5" cy="15.5" r="1"/><circle cx="16.5" cy="15.5" r="1"/>',
  'ნარჩენების კონტეინერები': '<path d="M5 7h14l-1.5 13h-11z M4 7h16 M9 4h6v3 M10 10v7 M14 10v7"/>',
  'მიწის სამუშაო ტექნიკა': '<path d="M3 18h10v-4H6z M13 15l4-7 4 3-2 3 M17 8l-3-2 M3 20h11"/>',
  'სამკალი ტექნიკა': '<path d="M12 21V9 M12 9c-3-1-4-4-4-6 3 1 4 3 4 6z M12 13c3-1 4-4 4-6-3 1-4 3-4 6z M12 17c-3-1-4-4-4-6 3 1 4 3 4 6z"/>',
  'ტრაქტორები': '<circle cx="7" cy="16" r="4"/><circle cx="18" cy="17" r="2.5"/><path d="M5 12V6h6l2 6h6v3"/>',
  'სასოფლო ტექნიკის ნაწილები': '<circle cx="12" cy="12" r="3"/><path d="M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1"/>',
  'სამშენებლო ტექნიკა': '<path d="M4 21V5h3v16 M7 5l12 3 M7 9h10 M17 8v6 M15 14h4v3h-4z M3 21h6"/>',
  'გემები და ნავები': '<path d="M3 15h18l-3 5H6z M12 3v12 M12 4l6 9h-6"/>',
  'სპეციალური სასოფლო ტექნიკა': '<path d="M5 19c8 0 14-6 14-14C11 5 5 11 5 19z M5 19l8-8"/>',
  'სამთო მოწყობილობა': '<path d="M4 20l9-9 M10 5c4-2 8 0 10 4-4-1-7 0-9 2z"/>',
  'ნიადაგის დამამუშავებელი ტექნიკა': '<path d="M3 8h12l3 3 M15 8v4l-4 6 M3 20c3-2 6-2 9 0s6 2 9 0"/>',
  'მინერალების გადამამუშავებელი ტექნიკა': '<path d="M4 4h16l-5 8v8H9v-8z"/>',
  'ძარები და მისაბმელები': '<path d="M2 7h14v9H2z M16 12h4l2 4h-6"/><circle cx="6" cy="18" r="1.7"/><circle cx="18" cy="18" r="1.7"/>',
  'შემასხურებლები': '<path d="M7 9h6v12H7z M10 9V5h5 M15 5l3-1 M15 5l3 1 M18 3v0 M20 6v0"/>',
  'სამშენებლო ტექნიკის ნაწილები': '<path d="M14 4a4 4 0 0 0-4 5l-6 6 3 3 6-6a4 4 0 0 0 5-4l-2 2-2-2 2-2z"/>'
};
const pmIco = c => `<svg class="pmico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${PMI[c] || '<circle cx="12" cy="12" r="7"/>'}</svg>`;

function PM() {
  if (D._pm) return D._pm;
  const src = D.product_map || { tax: [], t: {} };
  const byId = new Map(src.tax.map(x => [x.id, { ...x, kids: [] }]));
  byId.forEach(x => { if (x.p && byId.has(x.p)) byId.get(x.p).kids.push(x.id); });
  D.T.forEach(t => { const r = src.t[t.no]; if (r) { t.pn = r[0]; t.psv = r[1]; t.psu = r[2]; t.phi = !!r[3]; t.off = /^OUT(\.|$)/.test(t.pn); t.pnx = r[4] || null; } });
  const roots = src.tax.filter(x => !x.p).map(x => x.id);
  // nodes where GT has offered before (GT fit)
  const gtNodes = new Set(); D.O.forEach(o => { if (!isGTo(o)) return; const t = D.byNo.get(o.no); if (!t || !t.pn) return; let id = t.pn; while (id) { gtNodes.add(id); id = byId.get(id) && byId.get(id).p; } });
  D._pm = { byId, roots, gtNodes, ok: src.tax.length > 0 };
  return D._pm;
}
const pmName = id => { const n = PM().byId.get(id); return n ? (LANG.get() === 'en' ? n.en : n.ka) : id; };
const pmFull = id => { const n = PM().byId.get(id); return n && n.l >= 2 && n.p ? pmName(n.p) + ' · ' + pmName(id) : pmName(id); };
const pmPath = id => { const out = []; let x = PM().byId.get(id); while (x) { out.unshift(x.id); x = x.p ? PM().byId.get(x.p) : null; } return out; };
const under = (t, id) => !!t.pn && (t.pn === id || t.pn.startsWith(id + '.'));
const sizeKey = t => t.psv != null && t.psu ? t.psv + '|' + t.psu : '';
const sizeLbl = k => { const [v, u] = k.split('|'); return String(v).replace('.', ',') + ' ' + (PMU[u] || u); };
const isOutN = id => /^OUT(\.|$)/.test(id || '');
// GT fit mark for a tender: GT has offered before in this product node
function pmFit(t) {
  if (!PM().ok || !t.pn || isOutN(t.pn)) return '';
  const on = PM().gtNodes.has(t.pn);
  return tipx(on ? `GT-ს ამ პროდუქტზე („${esc(pmName(t.pn))}“) შეთავაზება ადრე ჰქონია.` : `GT-ს ამ პროდუქტზე („${esc(pmName(t.pn))}“) შეთავაზება ჯერ არ ჰქონია.`, `<span class="fitdot ${on ? 'on' : ''}" role="img" aria-label="${on ? 'GT-ის პროდუქტი' : 'GT-ის პროდუქტი არ ჩანს'}"></span>`);
}
window.pmFit = pmFit;

function pmScope(f) {
  let L = D.T.filter(t => t.pn);
  if (f.cat) L = L.filter(t => t.cat === f.cat);
  if (f.node) L = L.filter(t => under(t, f.node));
  if (f.sz) L = L.filter(t => t.pn === f.node && sizeKey(t) === f.sz);
  return L;
}
function pmSummary(L) {
  const est = L.reduce((s, t) => s + (t.est || 0), 0), con = L.reduce((s, t) => s + (t.con || 0), 0);
  const ds = L.map(discOf).filter(v => v != null); const disc = ds.length ? ds.reduce((a, b) => a + b, 0) / ds.length : null;
  const bs = L.map(t => t.bidders).filter(v => v); const comp = bs.length ? bs.reduce((a, b) => a + b, 0) / bs.length : null;
  const gtB = L.filter(t => t.gt_bid).length, gtW = L.filter(t => t.gt_won).length;
  return { n: L.length, est, con, disc, nd: ds.length, comp, gtB, gtW };
}
function pmQuarters(L) {
  const qs = []; D.years.forEach(y => ['Q1', 'Q2', 'Q3', 'Q4'].forEach(q => qs.push(y + ' ' + q)));
  const now = new Date(); const cur = now.getFullYear() + ' Q' + Math.ceil((now.getMonth() + 1) / 3);
  const keep = qs.filter(q => q <= cur);
  const v = keep.map(q => L.filter(t => t.year + ' ' + t.q === q).length);
  const mx = Math.max(1, ...v), w = 220, h = 44, step = keep.length > 1 ? w / (keep.length - 1) : w;
  const pts = v.map((x, i) => `${(i * step).toFixed(1)},${(h - 4 - (x / mx) * (h - 10)).toFixed(1)}`).join(' ');
  return `<div class="spark">${tipx(keep.map((q, i) => `${q}: ${v[i]}`).join('<br>'), `<svg viewBox="-2 0 ${w + 4} ${h}" width="100%" height="${h}" role="img" aria-label="ტენდერები კვარტლების მიხედვით"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.6"/>${v.map((x, i) => x ? `<circle cx="${(i * step).toFixed(1)}" cy="${(h - 4 - (x / mx) * (h - 10)).toFixed(1)}" r="1.8" fill="currentColor"/>` : '').join('')}</svg>`)}<div class="dim small sparkl"><span>${esc(keep[0] || '')}</span><span>კვარტლები, ტენდერების რაოდენობა</span><span>${esc(keep[keep.length - 1] || '')}</span></div></div>`;
}
function pmProducts(L) {
  const offs = L.flatMap(t => (D.offBy.get(t.no) || []).map(o => ({ o, t })));
  const grp = (arr) => { const m = new Map(); arr.forEach(({ o, t }) => { const b = brandKey(o.brand); if (!b) return; const mdl = String(o.model || '').length > 48 ? String(o.model).slice(0, 46) + '…' : (o.model || ''); const k = b + '|' + modelKey(mdl, o.brand); if (!m.has(k)) m.set(k, { b, model: mdl, n: 0, won: 0, dq: 0, prices: [], cos: new Set(), ts: [] }); const x = m.get(k); x.n++; if (o.won || (t.winner && o.company === t.winner)) x.won++; if (o.ok === false) x.dq++; if (o.price) x.prices.push(o.price); x.cos.add(o.company); x.ts.push(t.no); }); return [...m.values()].sort((a, b) => b.won - a.won || b.n - a.n); };
  return { gt: grp(offs.filter(x => isGTo(x.o))), riv: grp(offs.filter(x => !isGTo(x.o))) };
}
const prRange = p => { if (!p.length) return '—'; const s = p.slice().sort((a, b) => a - b); return s[0] === s[s.length - 1] ? M(s[0]) : M(s[0]) + ' – ' + M(s[s.length - 1]); };
function pmH2H(L) {
  // GT against the rival met most often in this node
  const m = new Map(); L.forEach(t => { const offs = D.offBy.get(t.no) || []; if (!offs.some(isGTo)) return; offs.filter(o => !isGTo(o)).forEach(o => { const k = entityOf(o.company, o.code); if (!m.has(k)) m.set(k, []); m.get(k).push(t); }); });
  const top = [...m.entries()].sort((a, b) => b[1].length - a[1].length)[0]; if (!top || top[1].length < 2) return '';
  const [name, ts] = top; let gtLow = 0, rivLow = 0, gtWin = 0, rivWin = 0;
  ts.forEach(t => { const offs = D.offBy.get(t.no) || []; const g = offs.filter(isGTo).map(o => o.price).filter(Boolean), r = offs.filter(o => !isGTo(o) && entityOf(o.company, o.code) === name).map(o => o.price).filter(Boolean); if (g.length && r.length) { if (Math.min(...g) < Math.min(...r)) gtLow++; else rivLow++; } if (t.gt_won) gtWin++; else if (offs.some(o => !isGTo(o) && entityOf(o.company, o.code) === name && (o.won || o.company === t.winner))) rivWin++; });
  return `<div class="pmh2h"><div class="dim small">GT და ${esc(name)}: ერთად ${N(ts.length)} ტენდერში</div><table class="mini"><tr><th></th><th>GT</th><th>${esc(name)}</th></tr><tr><td>იაფი ფასი</td><td class="num">${N(gtLow)}</td><td class="num">${N(rivLow)}</td></tr><tr><td>მოგება</td><td class="num">${N(gtWin)}</td><td class="num">${N(rivWin)}</td></tr></table></div>`;
}
function pmPanel(f, L) {
  const ys = D.years; const Ly = f.y ? L.filter(t => t.year === f.y) : L; const s = pmSummary(Ly); const pr = pmProducts(Ly);
  const node = f.node; const base = { cat: f.cat || '', node: node || '', sz: f.sz || '' };
  const libQ = extra => link('/tenders/library', { cat: f.cat || '', pn: node || '', psz: f.sz || '', year: f.y || '', ...extra });
  const cpvs = [...new Set(Ly.map(t => t.cat))].map(c => `${esc(CPV_OF[c] || '—')} · ${esc(c)}`);
  const buyers = groupSum(Ly, t => t.buyer).slice(0, 8), winners = groupSum(Ly.filter(t => t.winner), t => t.winner, t => t.con || 0).slice(0, 8);
  const sig = signals().filter(r => (!f.cat || r.cat === f.cat) && Ly.some(t => bnorm(t.buyer) === bnorm(r.buyer)));
  const noGT = Ly.filter(t => !t.gt_bid).length;
  const prow = x => `<li><b>${brandLink(x.b)}</b> <span class="dim">${esc(x.model)}</span><span class="pmn">${tipx(`შეთავაზება ${x.n}, მოგება ${x.won}${x.dq ? ', დისკვალიფიკაცია ' + x.dq : ''}<br>ვინ შესთავაზა: ${[...x.cos].map(esc).join(', ')}<br>ფასი: ${prRange(x.prices)}`, `${N(x.n)} შეთ. · ${N(x.won)} მოგ.`)}</span><div class="dim small">${prRange(x.prices)} · ${[...x.cos].slice(0, 2).map(esc).join(', ')}${x.cos.size > 2 ? ' +' + (x.cos.size - 2) : ''}</div></li>`;
  return `<aside class="glass panel pmside" aria-live="polite">${qh('არჩეული კვანძის შეჯამება: რამდენი ტენდერი გამოცხადდა, რა თანხით, საშუალო ფასდაკლება და კონკურენცია. ქვემოთ: GT-ის პროდუქტები, მეტოქეების პროდუქტები და ღილაკები დეტალებისთვის.')}
   <h3>${esc(node ? pmName(node) : (f.cat || 'ყველა პროდუქტი'))}${f.sz ? ' · ' + esc(sizeLbl(f.sz)) : ''}</h3>
   <div class="chiprow" role="group" aria-label="წელი"><button class="chipsel" data-py="" aria-pressed="${!f.y}">ყველა წელი</button>${ys.map(y => `<button class="chipsel" data-py="${y}" aria-pressed="${f.y === y}">${y}</button>`).join('')}</div>
   <div class="kpis two"><div class="kpi"><div class="v">${N(s.n)}</div><div class="l">${tipx('ტენდერები ამ კვანძში და მის ქვეკვანძებში' + (f.y ? ', ' + esc(f.y) + ' წელს' : '') + '. ადგილი Claude-მა სათაურით დასვა.', 'ტენდერი გამოცხადდა')}</div></div><div class="kpi"><div class="v">${M(s.est)}</div><div class="l">${tipk('est', 'სავარაუდო თანხა')}</div></div><div class="kpi"><div class="v">${s.disc == null ? '—' : Math.round(s.disc * 100) + '%'}</div><div class="l">${tipk('disc', 'საშ. ფასდაკლება')}${s.nd ? ` <span class="dim">(${N(s.nd)})</span>` : ''}</div></div><div class="kpi"><div class="v">${s.comp == null ? '—' : D1(s.comp)}</div><div class="l">${tipk('bidders', 'საშ. მონაწილე')}</div></div></div>
   ${pmQuarters(Ly)}
   <div class="tcat"><div class="catlbl">ტენდერების კატალოგი ${qh('მოდელები, რომლებიც ტენდერების შეთავაზებებში გამოჩნდა: ვინ შესთავაზა, რამდენჯერ, რა ფასად. წყარო: მხოლოდ ტენდერების მონაცემები.')}</div><h4>GT-ის მოდელები</h4>${pr.gt.length ? `<ul class="pmlist">${pr.gt.slice(0, 6).map(prow).join('')}</ul>` : `<p class="dim small">ამ კვანძის ტენდერებში GT-ის მოდელი ჯერ არ ჩანს.</p>`}
   <h4>მეტოქეების მოდელები</h4>${pr.riv.length ? `<ul class="pmlist">${pr.riv.slice(0, 8).map(prow).join('')}</ul>${pr.riv.length > 8 ? `<details><summary class="dim small">კიდევ ${N(pr.riv.length - 8)}</summary><ul class="pmlist">${pr.riv.slice(8, 40).map(prow).join('')}</ul></details>` : ''}` : '<div class="dim small">შეთავაზებები ჩაწერილი არ არის.</div>'}
   </div>${pmH2H(Ly)}
   <div class="pmbtns">
    <details><summary class="btn small">CPV კოდი</summary><div class="dim small">${cpvs.join('<br>') || '—'}</div></details>
    <a class="btn small" href="${libQ({})}">ტენდერები (${N(s.n)})</a>
    <details><summary class="btn small">შემსყიდველები</summary><ol class="mini">${buyers.map(b => `<li><a href="#/buyer/${encodeURIComponent(b.l)}">${esc(b.l)}</a> · ${N(b.v)}</li>`).join('') || '<li class="dim">—</li>'}</ol></details>
    <details><summary class="btn small">გამარჯვებულები და ფასები</summary><ol class="mini">${winners.map(w => `<li>${esc(w.l)}${isGTn(w.l) ? ' <span class="pill gt">GT</span>' : ''} · ${M(w.v)}</li>`).join('') || '<li class="dim">—</li>'}</ol></details>
    <details><summary class="btn small">GT-ის მოგების წილი</summary><div class="small">GT-ს შეთავაზება ჰქონდა ${N(s.gtB)} ტენდერში, მოიგო ${N(s.gtW)}${s.gtB >= 5 ? ` (${pct(s.gtW, s.gtB)})` : ''}.</div></details>
    <details><summary class="btn small">ბაზრის კვლევები (${N(sig.length)})</summary><ul class="mini">${sig.slice(0, 8).map(r => `<li>${esc(r.buyer)} · ${esc(r.year)}${r.done ? ' · ტენდერი გამოცხადდა' : ''}</li>`).join('') || '<li class="dim">ამ კვანძის შემსყიდველებისგან კვლევა არ ჩანს</li>'}</ul><a class="small" href="${link('/tenders/research', { cat: f.cat || '' })}">ყველა კვლევა →</a></details>
    <a class="btn small" href="${libQ({ gtbid: 'false' })}">GT-ის შეთავაზების გარეშე (${N(noGT)})</a>
   </div></aside>`;
}

function productMap(params) {
  const f = { ...params }; const P = PM(); const el = $('#pmap');
  if (!P.ok) { el.innerHTML = placeholder('პროდუქტების ხე', 'ფაილი product_map ვერ ჩაიტვირთა'); return; }
  const go = (patch) => { const n = { ...f, ...patch }; Object.keys(n).forEach(k => { if (n[k] === '' || n[k] == null) delete n[k]; }); location.hash = link('/tenders/products', n); };
  if (f.review) return pmReview(el);
  const allIn = D.T.filter(t => t.pn);
  const catCards = D.cats.map(c => { const L = allIn.filter(t => t.cat === c && !isOutN(t.pn)); return { c, L }; }).sort((a, b) => b.L.length - a.L.length);
  const outs = P.byId.get('OUT') ? P.byId.get('OUT').kids : [];
  const low = allIn.filter(t => !t.phi).length;
  const outN = allIn.filter(t => isOutN(t.pn)).length;
  // carousel
  let html = `<section class="glass panel">${qh('ჩვენი 14 კატეგორია და ნარჩენების კონტეინერები. აირჩიე ბარათი, მერე ჩადი ხეში ღრმად: ოჯახი, ტიპი, ზომა. მარჯვნივ თითო კვანძის შეჯამებაა. „…“ ღილაკი აჩვენებს ტენდერებს, რომლებიც ჩვენს პროდუქტებს არ ეხება.')}
   <div class="carousel pmcar">${catCards.map(x => { const s = pmSummary(x.L); return `<a class="glass pcard${f.cat === x.c ? ' on' : ''}" href="${link('/tenders/products', { cat: x.c })}" ${f.cat === x.c ? 'aria-current="true"' : ''}>${pmIco(x.c)}<b>${esc(x.c)}</b><span class="dim small">${N(s.n)} ტენდერი · ${M(s.est)}</span><span class="dim small">${s.disc == null ? '' : 'ფასდაკლება ' + Math.round(s.disc * 100) + '% · '}${s.comp == null ? '' : 'საშ. ' + D1(s.comp) + ' მონაწ.'}</span></a>`; }).join('')}
    <button class="glass pcard grey" id="pmmore" aria-expanded="${!!f.out}"><b>…</b><span class="dim small">სხვა ჯგუფები, რომლებსაც GT არ ყიდის (${N(outN)})</span></button>
    <a class="glass pcard check" href="${link('/tenders/products', { review: 1 })}"><b>${N(low)}</b><span class="dim small">ტენდერი ჯერ საბოლოოდ არ არის დასმული: ადგილი საეჭვოა, გადასამოწმებელი</span></a></div>
   ${f.out ? `<div class="pmout">${outs.map(id => `<span class="pill grey">${esc(pmName(id))}</span>`).join('')}<span class="dim small">ეს ტენდერები პორტალმა ჩვენს კატეგორიებში ჩასვა, მაგრამ ჩვენს პროდუქტს არ ეხება: მომსახურება, ლაბორატორია, საყოფაცხოვრებო საქონელი და სხვა. მხოლოდ სახელები.</span></div>` : ''}</section>`;
  // tree for the chosen category (or all)
  const scopeCat = f.cat ? allIn.filter(t => t.cat === f.cat) : allIn;
  const kidsWith = id => (id ? P.byId.get(id).kids : P.roots).filter(k => !isOutN(k) && scopeCat.some(t => under(t, k)));
  const path = f.node ? pmPath(f.node) : [];
  const crumbsT = `<nav class="pmpath" aria-label="ხის გზა"><a href="${link('/tenders/products', { cat: f.cat || '' })}">${esc(f.cat || 'ყველა')}</a>${path.map(id => ` › <a href="${link('/tenders/products', { cat: f.cat || '', node: id })}">${esc(pmName(id))}</a>`).join('')}${f.sz ? ' › ' + esc(sizeLbl(f.sz)) : ''}</nav>`;
  const kids = kidsWith(f.node);
  const here = f.node ? scopeCat.filter(t => t.pn === f.node) : [];
  const sizes = f.node ? groupSum(here.filter(sizeKey), sizeKey).sort((a, b) => { const [va, ua] = a.l.split('|'), [vb, ub] = b.l.split('|'); return ua.localeCompare(ub) || +va - +vb; }) : [];
  const nodeCard = id => { const L = scopeCat.filter(t => under(t, id)); const s = pmSummary(L); const fit = P.gtNodes.has(id); const deep = P.byId.get(id).kids.some(k => scopeCat.some(t => under(t, k))); return `<a class="glass pnode" href="${link('/tenders/products', { cat: f.cat || '', node: id })}"><span class="pnt">${esc(pmName(id))}${fit ? ' ' + tipx('GT-ს ამ კვანძში შეთავაზება ადრე ჰქონია', '<span class="fitdot on"></span>') : ''}</span><span class="dim small">${N(s.n)} ტენდერი · ${M(s.est)}</span><span class="dim small">${s.gtB ? 'GT: ' + N(s.gtW) + '/' + N(s.gtB) : 'GT-ის შეთავაზების გარეშე'}${deep ? ' · ↓' : ''}</span></a>`; };
  const tree = `<section class="glass panel pmtree">${qh('ხე: დააჭირე კვანძს ერთი დონით ჩასასვლელად. ბოლო დონეზე ჩანს ზომები, მაგალითად 6 მ³. მწვანე წერტილი ნიშნავს, რომ GT-ს ამ პროდუქტზე შეთავაზება ადრე ჰქონია.')}${crumbsT}
    ${kids.length ? `<div class="pnodes">${kids.map(nodeCard).join('')}</div>` : ''}
    ${f.node && here.length && kids.length ? `<div class="dim small">ამ დონეზე, უფრო ზუსტი ტიპის გარეშე: ${N(here.length)} ტენდერი</div>` : ''}
    ${sizes.length ? `<h4>ზომები</h4><div class="chiprow">${sizes.map(z => `<a class="chipsel" href="${link('/tenders/products', { cat: f.cat || '', node: f.node, sz: z.l })}"${f.sz === z.l ? ' aria-current="true"' : ''}>${esc(sizeLbl(z.l))} · ${N(z.v)}</a>`).join('')}</div>` : ''}
    ${f.node && !kids.length ? (pmScope(f).length ? pmTenderList(pmScope(f)) : '<div class="glass empty-state">ამ კვანძში ჩვენს ბაზაში ტენდერი ჯერ არ ჩანს. კვანძი ხეში იმიტომ დგას, რომ GT-ს ასეთი პროდუქტი შეიძლება ჰქონდეს.</div>') : ''}
   </section>`;
  el.innerHTML = html + `<div class="pmgrid">${tree}${pmPanel(f, pmScope(f).filter(t => !isOutN(t.pn)))}</div>`;
  $('#pmmore').onclick = () => go({ out: f.out ? '' : 1 });
  el.querySelectorAll('[data-py]').forEach(b => b.onclick = () => go({ y: b.dataset.py }));
}
function pmTenderList(L) {
  const S = L.slice().sort((a, b) => String(b.ann).localeCompare(String(a.ann)));
  return `<h4>ტენდერები (${N(S.length)})</h4><div class="pmts">${S.slice(0, 30).map(t => `<a class="pmt" href="#/tender/${encodeURIComponent(t.no)}"><span class="clamp2">${esc(TT(t))}</span><span class="dim small">${esc(fdate(t.ann))} · ${esc(t.buyer)} · ${M(t.est)}${t.winner ? ' · ' + esc(t.winner) : ''}${sizeKey(t) ? ' · ' + esc(sizeLbl(sizeKey(t))) : ''}</span>${resPill(t)}</a>`).join('')}</div>${S.length > 30 ? `<a class="btn small" href="${link('/tenders/library', { pn: L[0] && L[0].pn })}">ყველა ბიბლიოთეკაში →</a>` : ''}`;
}
function pmReview(el) {
  const P = PM(); const all = D.T.filter(t => t.pn);
  const rows = [...P.byId.values()].filter(n => all.some(t => under(t, n.id)));
  const low = all.filter(t => !t.phi).sort((a, b) => a.pn.localeCompare(b.pn));
  el.innerHTML = `<section class="glass panel">${qh('გადასამოწმებელი სია Gio-სა და ანდროსთვის: ხის ყველა კვანძი თავისი რაოდენობით, ქვემოთ კი ტენდერები, რომელთა ადგილი საეჭვოა. ადგილი Claude-მა სათაურის მიხედვით დასვა.')}<h3>ხის შემოწმება</h3><p class="dim small">${N(all.length)} ტენდერი დასმულია, აქედან ${N(low.length)} საეჭვო ადგილით. ${mk('proposed')}</p>
   <div class="tablewrap"><table class="data"><thead><tr><th>კვანძი</th><th class="num">ტენდერი</th><th class="num">საეჭვო</th><th>მაგალითი</th></tr></thead><tbody>${rows.map(n => { const L = all.filter(t => under(t, n.id)); const ex = all.find(t => t.pn === n.id) || L[0]; return `<tr><td style="padding-left:${8 + n.l * 14}px"><a href="${link('/tenders/products', { node: n.id })}">${esc(LANG.get() === 'en' ? n.en : n.ka)}</a></td><td class="num">${N(L.length)}</td><td class="num">${N(L.filter(t => !t.phi).length) || ''}</td><td class="dim small clamp1">${ex ? esc(TT(ex)) : ''}</td></tr>`; }).join('')}</tbody></table></div>
   <h3>საეჭვო ადგილი (${N(low.length)})</h3><div class="tablewrap"><table class="data"><thead><tr><th>ტენდერი</th><th>დასმულია</th><th>ზომა</th></tr></thead><tbody>${low.map(t => `<tr><td><a href="#/tender/${encodeURIComponent(t.no)}">${esc(t.no)}</a> <span class="dim small">${esc(TT(t))}</span></td><td>${esc(pmPath(t.pn).map(pmName).join(' › '))}</td><td>${sizeKey(t) ? esc(sizeLbl(sizeKey(t))) : ''}</td></tr>`).join('')}</tbody></table></div>
   <button class="btn small" id="pmrx">Excel</button></section>`;
  $('#pmrx').onclick = () => download('product-tree-review.csv', toCSV(all, [['no', 'ტენდერის №'], ['title', 'დასახელება'], ['cat', 'კატეგორია'], [t => pmPath(t.pn).map(pmName).join(' > '), 'ხის გზა'], [t => sizeKey(t) ? sizeLbl(sizeKey(t)) : '', 'ზომა'], [t => t.phi ? 'კი' : 'საეჭვო', 'დარწმუნებული']]));
}
window.PRODUCT_MAP = productMap;
// library filters by product node and size
FKEYS.push('pn', 'psz'); Object.assign(FLABEL, { pn: 'პროდუქტი', psz: 'ზომა' });
const _applyP = applyFilters;
applyFilters = (rows, f) => { let L = _applyP(rows, f); if (f.pn) { PM(); L = L.filter(t => under(t, f.pn)); if (f.psz) L = L.filter(t => t.pn === f.pn && sizeKey(t) === f.psz); } return L; };
// node for a brand: where its offers fall most often
const brandNode = k => { PM(); const g = groupSum(D.O.filter(o => brandKey(o.brand) === k).map(o => D.byNo.get(o.no)).filter(t => t && t.pn && !isOutN(t.pn)), t => t.pn); return g[0] ? g[0].l : ''; };
window.brandNode = brandNode;

TSUB.map = p => hubMap(p);
/* ---- plain-words help for blocks and columns, added after each page renders ---- */
const HELP = [
  ['ბაზრის რუკა: ტიპი × წელი', 'სტრიქონი ავტომობილის ტიპია (მსუბუქი, მსუბუქი კომერციული, ავტობუსი და ა.შ.), სვეტი წელი. უჯრაში იმ წელს პირველად დარეგისტრირებული ავტომობილების რაოდენობაა შსს-ის რეესტრით. „ცვლ.“ აჩვენებს ზრდას ან კლებას წინა წლის იმავე პერიოდთან.'],
  ['GT-ის ბრენდები ბაზარზე', 'GT-ის ბრენდების (BMW, Ford, Suzuki, BYD, IVECO და სხვ.) პირველადი რეგისტრაციები წლების მიხედვით და ადგილი ბრენდებს შორის. წყარო: შსს-ის რეესტრი.'],
  ['პირველადი რეგისტრაციები კვარტლების', 'რამდენი ავტომობილი დარეგისტრირდა საქართველოში პირველად თითო კვარტალში, ახალიც და ჩამოყვანილი მეორადიც. წყარო: შსს-ის რეესტრი.'],
  ['პირველადი რეგისტრაციები წლების', 'რამდენი ავტომობილი დარეგისტრირდა საქართველოში პირველად თითო წელს. მიმდინარე წელი ჯერ სრული არ არის.'],
  ['ტიპების მიხედვით', 'იგივე რეგისტრაციები, დაყოფილი ავტომობილის ტიპებად. დააჭირე ტიპს, რომ მისი ბრენდები ნახო.'],
  ['ტოპ ბრენდები', 'ყველაზე ხშირად დარეგისტრირებული ბრენდები არჩეულ წელს და ტიპში. GT-ის ბრენდები მონიშნულია.'],
  ['აქტიური პარკი', 'რამდენი ავტომობილია რეესტრში რეგისტრირებული ახლა, ტიპების მიხედვით. რეესტრი ძველ ავტომობილებსაც ინახავს, ამიტომ რეალური პარკი ნაკლებია.'],
  ['სახელმწიფო და ბაზარი: შეუსაბამობები', 'ადგილები, სადაც სახელმწიფო ტენდერებში ნაყიდი ტექნიკა და რეესტრის რიცხვები ერთმანეთს არ ემთხვევა: მაგალითად, ტენდერში ბევრი იყიდეს, რეესტრში კი ცოტა ჩანს. ეს ჩვენი წაკითხვაა, გადასამოწმებელია.'],
  ['ანგარიშები და პროფილები', 'Detective-ის ანგარიშები ჯგუფებზე და კომპანიებზე: ვინ ფლობს, ფინანსები, ბრენდები, სიახლეები. თითო ანგარიშს აქვს თარიღი და წყაროები.'],
  ['ვინ იგებს', 'კომპანიები და ჯგუფები, რომლებმაც ყველაზე მეტი ტენდერი და თანხა მოიგეს ჩვენს 14 კატეგორიასა და კონტეინერებში. წელი და კატეგორია ზემოთ აირჩიე.'],
  ['მიმართულებები', 'GT-ის მიმართულებების (მანქანები, სატვირთო, სასოფლო ტექნიკა და ა.შ.) იმპორტი საბაჟო კოდებით. წყარო: საქსტატი.'],
  ['იმპორტი წლების მიხედვით', 'რამდენი შემოვიდა საქართველოში ამ მიმართულებით თითო წელს, დოლარში და ცალობით. მიმდინარე წელი ოქტომბრამდეა.'],
  ['სასაქონლო პოზიციები', 'საბაჟო კოდები (HS), რომლებიც ამ მიმართულებას ქმნის: რა შემოვიდა, რამდენი და საშუალოდ რა ღირდა ცალი.'],
  ['იგივე მიმართულება სხვა წყაროებში', 'იგივე ბაზარი სამი წყაროდან გვერდიგვერდ: იმპორტი, პირველადი რეგისტრაცია და სახელმწიფო ტენდერები. ასე ჩანს, რა წილი მოდის სახელმწიფოზე.'],
  ['სხვა პოზიციები', 'საბაჟო კოდები, რომლებიც მიმართულებას ახლოს დგას, მაგრამ ჯამში არ ითვლება, რადგან მასში სხვა საქონელიც ერევა.'],
  ['რა ეხება GT-ს', 'სიახლეები, რომლებიც Claude-მა GT-ის ბრენდებთან, კონკურენტებთან, შემსყიდველებთან ან ბაზართან დააკავშირა, და რატომ.'],
  ['რატომ არის აქ ასე ცოტა', 'ახლანდელი წყაროები ზოგადი სიახლეებია, ამიტომ GT-ს მათი მცირე ნაწილი ეხება. დარგობრივი წყაროები უფრო მეტს მოიტანდა.'],
  ['ჯგუფები', 'კომპანიების ჯგუფები, რომლებზეც Detective-ის პროფილი არსებობს: წევრები, წილები და კავშირები.'],
  ['GT-ის ბრენდები: ბაზარი და ტენდერები', 'GT-ის თითო ბრენდისთვის: რამდენი დარეგისტრირდა ბაზარზე და რამდენჯერ შესთავაზეს ან მოიგეს ტენდერებში.'],
  ['ვინ სთავაზობს', 'კომპანიები, რომლებმაც ეს ბრენდი ტენდერებში შესთავაზეს, და რამდენი მოიგეს.'],
  ['შეთავაზებები წლების მიხედვით', 'რამდენჯერ შესთავაზეს ეს ბრენდი ტენდერებში თითო წელს და რამდენი მოიგო.'],
  ['კატეგორიები', 'რომელ კატეგორიებში ჩანს ეს ბრენდი ან კომპანია ტენდერებში.'],
  ['სად წააგო და ვის', 'ტენდერები, სადაც ეს ბრენდი შესთავაზეს, მაგრამ სხვამ მოიგო: ვინ და რა ფასით.'],
  ['მოდელები: რა შესთავაზეს', 'მოდელები, რომლებიც ამ ბრენდით შესთავაზეს: რამდენჯერ, რამდენი მოიგო და მოგებული ფასის დიაპაზონი.'],
  ['ტენდერები', 'ტენდერები, რომლებიც ამ გვერდს ეხება, უახლესი ზემოთ. დააჭირე ნომერს დეტალებისთვის.'],
  ['Detective-ის პროფილი', 'Detective-ის მოკლე პროფილი: ვინ არის, ვის ეკუთვნის, რას ყიდის. თარიღი და წყაროები ქვემოთაა.'],
  ['იმპორტი მის მიმართულებაში', 'იმპორტი საბაჟო კოდებით იმ მიმართულებაში, რომელსაც ეს ბრენდი ან კომპანია ეკუთვნის. წყარო: საქსტატი.'],
  ['იმპორტი მის მიმართულებებში', 'იმპორტი საბაჟო კოდებით იმ მიმართულებებში, რომლებშიც ეს კომპანია ვაჭრობს. წყარო: საქსტატი.'],
  ['მოგებული თანხა წლების მიხედვით', 'ხელშეკრულებების ჯამი, რომლებიც ამ კომპანიამ ან ჯგუფმა მოიგო თითო წელს ჩვენს არეალში.'],
  ['ჩვეული მეტოქეები', 'კომპანიები, რომლებიც ყველაზე ხშირად შეხვდნენ ამას ერთსა და იმავე ტენდერში.'],
  ['ბრენდები, რომლებიც შესთავაზა', 'ბრენდები, რომლებიც ამ კომპანიამ ტენდერებში შესთავაზა, და რამდენი მოიგო თითოთი.'],
  ['ჯგუფი, ფინანსები, სიახლეები', 'ვის ეკუთვნის კომპანია, ფინანსური ანგარიშგება და სიახლეები. წყარო: Detective და საჯარო რეესტრები.'],
  ['მისი ბრენდები ბაზარზე', 'ამ კომპანიის ბრენდების პირველადი რეგისტრაციები ბაზარზე.'],
  ['სიახლეები', 'სიახლეები, რომლებიც ამ კომპანიას, ბრენდს ან შემსყიდველს ეხება.'],
  ['რას ყიდულობს', 'რა კატეგორიებსა და ტიპებს ყიდულობს ეს შემსყიდველი და რა თანხით.'],
  ['ჩვეული გამარჯვებულები', 'ვინ იგებს ყველაზე ხშირად ამ შემსყიდველის ტენდერებს.'],
  ['სტატუსები', 'ამ შემსყიდველის ტენდერები სტატუსის მიხედვით: დასრულებული, მიმდინარე, შეწყვეტილი.'],
  ['ბოლო ტენდერები', 'ამ შემსყიდველის უახლესი ტენდერები.'],
  ['ბაზრის კვლევები', 'როცა შემსყიდველი ფასებს აგროვებს, ტენდერამდე. ზუსტი თარიღები და სათაურები ბაზრის კვლევების გვერდზეა.'],
  ['ხარვეზები', 'რა აკლია მონაცემებს და რატომ: წყაროები, რომლებიც ჯერ არ წაგვიკითხავს ან არ განახლებულა.'],
  ['ამ საიტის მონაცემები', 'ფაილები, რომლითაც ეს საიტი მუშაობს, და როდის განახლდა თითო.'],
  ['ნიშნები', 'სამი ნიშანი ყოველ ბლოკზე: დადასტურებული, შემოთავაზებული და სუსტი. რას ნიშნავს თითო.'],
  ['მცირე რიცხვები', 'როცა შემთხვევა 10-ზე ნაკლებია, პროცენტს არ ვაჩვენებთ, რადგან ის შეცდომაში შეიყვანს.'],
  ['ტენდერები GT-ის შეთავაზების გარეშე', 'ტენდერები ჩვენს კატეგორიებში, სადაც GT-ს შეთავაზება არ ჰქონდა. ეს არ ნიშნავს, რომ GT-ს მონაწილეობა შეეძლო.'],
  ['ერთი მონაწილე', 'ტენდერები, სადაც მხოლოდ ერთმა კომპანიამ შესთავაზა. ფასდაკლება აქ თითქმის არ ხდება.'],
  ['რეგიონები', 'რატომ არ ვაჩვენებთ რეგიონებს: რეესტრის მისამართი ხშირად მფლობელის მისამართია და არა იქ, სადაც მანქანა მუშაობს.'],
  ['პარკი: რეესტრი და რეალობა', 'რეესტრი ძველ ავტომობილებსაც ინახავს, ამიტომ „აქტიური პარკი“ რეალურზე მეტია.'],
  ['ახალი და მეორადი', 'პირველადი რეგისტრაცია ახალსაც და ჩამოყვანილ მეორადსაც მოიცავს; რეესტრი მათ ყოველთვის არ ყოფს.'],
  ['იმპორტი და რეგისტრაცია', 'იმპორტი და რეგისტრაცია ერთმანეთს არ ემთხვევა: ზოგი მანქანა ტრანზიტით მიდის, ზოგი გვიან რეგისტრირდება.'],
  ['კოდი, რომელიც არ არსებობს', 'საბაჟო კოდები, რომლებიც წყაროში ჩანს, მაგრამ ოფიციალურ ნუსხაში არ არის. ჯამში არ ვითვლით.'],
  ['კომპანიების პროფილები', 'Detective-ის პროფილები საჯარო წყაროებიდანაა; შიდა ინფორმაცია მათში არ არის.'],
  ['რაც საიტზე არასოდეს იქნება', 'GT-ის შიდა სისტემების რიცხვები, მარჟები და პირადი მონაცემები ამ საიტზე არ იქნება.'],
  ['ბრენდები: შეთავაზება და მოგება', 'ბრენდები ტენდერებში: რამდენჯერ შესთავაზეს, რამდენი მოიგეს და რა ფასით. დააჭირე ბრენდს, რომ ბიბლიოთეკა გაიხსნას.'],
  ['რას ნიშნავს', 'როგორ წავიკითხოთ ეს გვერდი და რა არ ჩანს მასში.'],
  ['დისკვალიფიკაციის მიზეზები', 'რატომ იჭრება შეთავაზებები: მიზეზები დაჯგუფებული და დათვლილი.'],
  ['დისკვალიფიკაციები', 'შეთავაზებები, რომლებიც შემსყიდველმა მოხსნა, მიზეზით.'],
  ['წაგებული შეთავაზებები', 'GT-ის შეთავაზებები, რომლებიც არ მოიგო: ვინ მოიგო და რა ფასით.'],
  ['ახალი ტენდერები', 'ბოლოს გამოცხადებული ტენდერები ჩვენს კატეგორიებში.'],
  ['ვადების კალენდარი', 'შეთავაზების ბოლო დღეები ამ თვეში. დააჭირე დღეს.'],
  ['ღია ტენდერები', 'ტენდერები, რომლებზეც შეთავაზება ჯერ კიდევ შეიძლება, უახლოესი ვადა ზემოთ.'],
  ['შეწყვეტილი და ხელახლა', 'ტენდერები, რომლებიც შეწყდა და იგივე შემსყიდველმა ხელახლა გამოაცხადა.'],
  ['ადრეული სიგნალი', 'შემსყიდველმა ბაზრის კვლევა ჩაატარა, ტენდერი კი ჯერ არ გამოუცხადებია. ხშირად მომავალი ტენდერის პირველი ნიშანია.'],
  ['ბაზრის კვლევიდან ტენდერამდე', 'გზა გეგმიდან ხელშეკრულებამდე: კვლევა, ტენდერი, გამარჯვებული, ხელშეკრულება.'],
  ['ხელშეკრულებები', 'ხელმოწერილი ხელშეკრულებები: მომწოდებელი, თანხა, ხელმოწერის და მიწოდების თარიღები.'],
  ['რომელ მიმართულებაზე მუშაობ', 'აირჩიე შენი მიმართულებები; ტენდერების გვერდი და „ახალი“ ნიშნები მათზე მოერგება. ინახება ამ ბრაუზერში.'],
  ['ტრაქტორები: შემოვიდა და დარეგისტრირდა', 'ტრაქტორების იმპორტი და რეგისტრაცია გვერდიგვერდ, წლების მიხედვით.'],
  ['Ford და Ford Trucks', 'Ford-ისა და Ford Trucks-ის რეგისტრაციები და ტენდერები ერთ ადგილას.'],
  ['სიახლე და შემსყიდველი', 'სიახლე, რომელიც შემსყიდველს ეხება, და მისი ტენდერები.'],
  ['რამხელაა ბაზარი', 'კატეგორიის ზომა: რამდენი ტენდერი, რა თანხით, წლების მიხედვით.'],
  ['ვინ ყიდის', 'ვინ იგებს ამ კატეგორიაში და რა წილით.'],
  ['ვინ ყიდულობს', 'ყველაზე დიდი შემსყიდველები ამ კატეგორიაში.'],
  ['რა მოდის', 'ღია ტენდერები და ბაზრის კვლევები ამ კატეგორიაში.'],
  ['უახლესი ტენდერები', 'ბოლოს გამოცხადებული ტენდერები.'],
  ['უახლოესი ვადები', 'ტენდერები, რომელთა ვადა მალე მთავრდება.'],
  ['GT-ის ბოლო მოგებები', 'GT-ის ბოლო მოგებული ტენდერები.'],
  ['GT წლების მიხედვით', 'GT-ის მონაწილეობა და მოგებები თითო წელს.'],
  ['ტენდერების რუკა', 'კატეგორია და ტიპი × კვარტალი: რამდენი ტენდერი, რამდენი წაიკითხა და სად მონაწილეობდა GT.'],
  ['ვადები', 'შეთავაზების ვადები უახლოეს დღეებში.'],
  ['ახალი ბოლო', 'ბოლო დღეებში გამოცხადებული ტენდერები.'],
  ['GT-ის ბოლო შედეგები', 'GT-ის ბოლო მოგებები და წაგებები.'],
  ['სიახლეები, რომლებიც GT-ს ეხება', 'სიახლეები, რომლებიც Claude-მა GT-ს დაუკავშირა.'],
  ['ბაზრის ციფრები', 'ბაზრის მთავარი რიცხვები ერთ ადგილას: რეგისტრაციები, იმპორტი, ტენდერები.'],
  ['შინაარსი', 'ანგარიშის ნაწილები. დააჭირე სათაურს გადასასვლელად.'],
  ['კომპანიები', 'კომპანიები, რომლებიც ძიებას შეესაბამება.'],
  ['Detective-ის პროფილები', 'Detective-ის პროფილები, რომლებიც ძიებას შეესაბამება.'],
  ['იმპორტი', 'იმპორტის პოზიციები, რომლებიც ძიებას შეესაბამება.']
];
const COLHELP = {
  'ცვლ. Q1–Q3': 'ცვლილება წინა წლის იგივე სამ კვარტალთან.', 'ცვლ.': 'ცვლილება წინა წელთან.', 'ბრენდი': 'ბრენდი, როგორც წყაროშია.', 'ტიპი': 'ავტომობილის ან ტექნიკის ტიპი.',
  'მოგება / მონაწილეობა': 'მოგებული ტენდერები / ტენდერები, სადაც შეთავაზება ჰქონდა.', 'მოგების წილი': 'მოგება გაყოფილი მონაწილეობაზე. 10-ზე ნაკლებზე არ ვაჩვენებთ.',
  'ხელშეკრულებების თანხა': 'ხელმოწერილი ხელშეკრულებების ჯამი ლარში.', 'წილი თანხაში': 'რა წილი მოდის ამ კომპანიაზე ყველა ხელშეკრულების თანხიდან.', 'კოდი': 'საიდენტიფიკაციო კოდი.',
  'მონაწილეობა': 'რამდენ ტენდერში ჰქონდა შეთავაზება.', 'მოგება': 'რამდენი ტენდერი მოიგო.', 'მოგებული თანხა': 'მოგებული ხელშეკრულებების ჯამი.', 'დისკვ.': 'რამდენჯერ მოხსნეს შეთავაზება (დისკვალიფიკაცია).',
  'იმპორტი, $': 'იმპორტის ღირებულება აშშ დოლარში, საქსტატი.', 'პოზიცია': 'საბაჟო კოდი (HS).', 'ცალი 2025': 'შემოსული ცალობით 2025 წელს.', '$ ცალზე': 'საშუალო ფასი ცალზე, დოლარში.', 'იმპორტი, ცალი': 'შემოსული ცალობით.',
  'შეთავ.': 'შეთავაზებები.', 'მოგებული ფასი მინ. · მედ. · მაქს.': 'მოგებული ფასის მინიმუმი, მედიანა (შუა) და მაქსიმუმი.', 'GT მოიგო / მონაწ.': 'GT-ის მოგება / GT-ის მონაწილეობა.', 'GT წილი თანხაში': 'რა წილი მოიგო GT-მ თანხაში.',
  'ღია ახლა': 'ტენდერები, რომლებზეც შეთავაზება ჯერ შეიძლება.', 'კვლევა 2026': 'ბაზრის კვლევები 2026 წელს.', 'მედიანა': 'შუა მნიშვნელობა: ნახევარი მეტია, ნახევარი ნაკლები.', 'გამარჯვებულის მედიანა': 'გამარჯვებული ფასის შუა მნიშვნელობა.', 'GT-ის მედიანა': 'GT-ის ფასის შუა მნიშვნელობა.',
  'მოჰყვა ტენდერი': 'კვლევის შემდეგ ტენდერი გამოცხადდა თუ არა.', 'ფასდაკლება': '(სავარაუდო − მოგებული) ÷ სავარაუდო.', '≥99%-ით': 'ტენდერები, სადაც მოგებული ფასი სავარაუდოს 99%-ზე მეტია.', 'მონაწილე, საშუალოდ': 'საშუალოდ რამდენი კომპანია მონაწილეობს.',
  'GT მონაწ.': 'ტენდერები, სადაც GT-ს შეთავაზება ჰქონდა.', 'GT მოიგო': 'GT-ის მოგებული ტენდერები.', 'GT თანხა': 'GT-ის მოგებული თანხა.', 'სულ': 'ჯამი.', 'მოგებული ფასი': 'გამარჯვებულის ფასი ან ხელშეკრულების თანხა.',
  'მაჩვენებელი': 'რა იზომება.', 'შემოსავალი': 'წლიური შემოსავალი ანგარიშგებით.', 'წმინდა მოგება': 'მოგება ყველა ხარჯისა და გადასახადის შემდეგ.', 'მთლიანი მოგება': 'შემოსავალი მინუს თვითღირებულება.', 'სულ აქტივები': 'კომპანიის ყველა აქტივი.', 'კაპიტალი': 'საკუთარი კაპიტალი.', 'სესხები': 'ნასესხები თანხები.', 'საოპერაციო მოგება': 'მოგება ძირითადი საქმიანობიდან.'
};
const helpFor = h => { const k = String(h || '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/^[\d.\s]+/, '').trim(); const hits = HELP.filter(([p]) => k.startsWith(p) || (p.length >= 12 && k.includes(p))).sort((a, b) => b[0].length - a[0].length); return hits.length ? hits[0][1] : ''; };
function addHelp() {
  const v = V(); if (!v) return;
  v.querySelectorAll('.panel, section.glass').forEach(x => { if (x.parentElement.closest('.panel') || x.querySelector(':scope > .qh, :scope > .phd > .qh, :scope > .phd .qh') || x.dataset.hlp) return; x.dataset.hlp = 1; const hh = x.querySelector('h2, h3'); if (!hh) return; const t = helpFor(hh.textContent); if (t) x.insertAdjacentHTML('afterbegin', qh(t)); });
  v.querySelectorAll('th').forEach(th => { if (th.dataset.hlp || th.querySelector('.tipt, .qh')) return; th.dataset.hlp = 1; const t = COLHELP[th.textContent.trim()]; if (t) th.innerHTML = tipx(esc(t), th.innerHTML); });
}

/* ================= PART 3: Gio's 18 review notes (21 Dec) ================= */

/* ---- windows: open, stick, drag, resize, stack ---- */
const WIN = {
  z: 400, n: 0,
  open({ title, html, key, w, onMount }) {
    if (key) { const ex = document.querySelector(`.win[data-key="${CSS.escape(key)}"]`); if (ex) { WIN.front(ex); return ex; } }
    const el = document.createElement('section'); el.className = 'win glass'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title.replace(/<[^>]+>/g, ''));
    if (key) el.dataset.key = key;
    el.innerHTML = `<header class="winh"><b class="wint">${title}</b><span class="winsp"></span><button type="button" class="winx" aria-label="დახურვა" title="დახურვა (Esc)">✕</button></header><div class="winb">${html}</div>`;
    document.body.appendChild(el);
    const mob = innerWidth < 700, i = WIN.n++ % 6;
    if (mob) { el.style.left = '8px'; el.style.right = '8px'; el.style.top = '70px'; }
    else {
      const ww = Math.min(w || Math.max(420, Math.min(760, el.querySelector('.winb').scrollWidth + 40)), innerWidth - 40); el.style.width = ww + 'px';
      const hh = Math.min(el.offsetHeight, innerHeight - 140); el.style.height = hh + 'px';
      el.style.left = Math.max(20, Math.min(innerWidth - ww - 20, (innerWidth - ww) / 2 + i * 28)) + 'px'; el.style.top = Math.max(76, Math.min(innerHeight - hh - 90, 110 + i * 26)) + 'px';
    }
    WIN.front(el);
    el.querySelector('.winx').onclick = () => el.remove();
    el.addEventListener('pointerdown', () => WIN.front(el));
    if (!mob) WIN.drag(el);
    if (onMount) onMount(el.querySelector('.winb'), el);
    return el;
  },
  front(el) { el.style.zIndex = ++WIN.z; document.querySelectorAll('.win.wtop').forEach(x => x.classList.remove('wtop')); el.classList.add('wtop'); },
  drag(el) {
    const h = el.querySelector('.winh'); let d = null;
    h.addEventListener('pointerdown', e => { if (e.target.closest('button, a, input, select')) return; d = { x: e.clientX, y: e.clientY, l: el.offsetLeft, t: el.offsetTop }; h.setPointerCapture(e.pointerId); el.classList.add('moving'); });
    h.addEventListener('pointermove', e => { if (!d) return; el.style.left = Math.max(-el.offsetWidth + 80, Math.min(innerWidth - 80, d.l + e.clientX - d.x)) + 'px'; el.style.top = Math.max(60, Math.min(innerHeight - 40, d.t + e.clientY - d.y)) + 'px'; });
    h.addEventListener('pointerup', () => { d = null; el.classList.remove('moving'); });
  },
  closeTop() { const all = [...document.querySelectorAll('.win')]; if (!all.length) return false; all.sort((a, b) => +b.style.zIndex - +a.style.zIndex)[0].remove(); return true; }
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('.tippop') && !document.querySelector('.rv-pop') && !document.body.classList.contains('rv-on')) WIN.closeTop(); });

/* ---- one tender: short line and full card ---- */
const REG = new Map(); let regN = 0;
const reg = (list, title, lib) => { const k = 'L' + (++regN); REG.set(k, { list, title, lib }); return k; };
const tlBtn = (list, title, label, lib, cls = 'btn small') => `<button type="button" class="${cls}" data-tl="${reg(list, title, lib)}">${label}</button>`;
function offersTable(t) {
  const offs = (D.offBy.get(t.no) || []).slice().sort((a, b) => (a.price ?? 9e15) - (b.price ?? 9e15));
  if (!offs.length) return '<div class="dim small">შეთავაზებები ჯერ არ არის წაკითხული.</div>';
  return `<div class="tablewrap"><table class="data mini offt"><thead><tr><th>მონაწილე</th><th class="num">ფასი</th><th class="num">${tipk('disc', 'ფასდაკლება')}</th><th>ბრენდი / მოდელი</th><th>შედეგი</th></tr></thead><tbody>${offs.map(o => { const e = entityOf(o.company, o.code); const d = o.price && t.est ? (t.est - o.price) / t.est : null; return `<tr${isGTo(o) ? ' class="gtrow"' : ''}><td>${isGTo(o) ? '<span class="pill gt">GT</span> ' : rivalDot(e) + ' '}${tipx(TIP.company(o.code || e), esc(o.company))}</td><td class="num">${M(o.price)}</td><td class="num">${d == null ? '—' : Math.round(d * 100) + '%'}</td><td>${brandLink(o.brand)} <span class="dim">${esc(o.model)}</span></td><td>${o.won || (t.winner && o.company === t.winner) ? '<span class="pill gt">მოიგო</span>' : o.ok === false ? `<span class="pill bad">მოხსნეს</span><div class="dim small">${esc(DQ(o))}</div>` : esc(o.st || '—')}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function tFacts(t) {
  const fx = [['შემსყიდველი', t.buyer ? `<a href="#/buyer/${encodeURIComponent(t.buyer)}">${esc(t.buyer)}</a>` : '—'], ['გამოცხადდა', esc(fdate(t.ann))], ['ვადა', esc(fdate(t.dl)) || '—'], ['სტატუსი', esc(t.status || '—')], [tipk('est', 'სავარაუდო'), M(t.est)], [tipk('con', 'ხელშეკრულება'), M(winPrice(t)) + (discOf(t) != null ? ` <span class="dim small">−${Math.round(discOf(t) * 100)}%</span>` : '')], ['გამარჯვებული', t.winner ? tipx(TIP.company(t.winner_code || t.winner), esc(t.winner)) : '—'], [tipk('bidders', 'მონაწილე'), N(t.bidders)]];
  return `<dl class="kv tkv">${fx.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${t.pn ? `<div class="small">${window.pmFit ? pmFit(t) : ''} ${pmPath(t.pn).map(id => `<a href="${link('/tenders/products', { node: id })}">${esc(pmName(id))}</a>`).join(' › ')}${sizeKey(t) ? ' · ' + esc(sizeLbl(sizeKey(t))) : ''}</div>` : ''}`;
}
let tFull = t => `${tFacts(t)}<h5>შეთავაზებები</h5>${offersTable(t)}<div class="tfoot"><a href="#/tender/${encodeURIComponent(t.no)}">ტენდერის გვერდი →</a> ${t.url ? `<a href="${esc(t.url)}" target="_blank" rel="noopener">პორტალზე ↗</a>` : ''}</div>`;
const tLine = (t, ref) => `<div class="tl" data-no="${esc(t.no)}"><button type="button" class="tlh" aria-expanded="false"><span class="tlx" aria-hidden="true">▸</span><span class="tld">${esc(fdate(t.ann))}</span><span class="tln">${esc(t.no)}</span><span class="tlt">${esc(TT(t))}</span><span class="tlb">${esc(t.buyer)}</span><span class="tle num">${M(t.est)}</span><span class="tlw">${t.winner ? esc(t.winner) + (winPrice(t) ? ' · ' + M(winPrice(t)) : '') : '—'}</span>${resPill(t)}${ref ? ' <span class="pill grey" title="ეს ტენდერი რამდენიმე პროდუქტს ყიდულობს; მთავარი ადგილი სხვაგანაა, აქ მითითებაა">მითითება</span>' : ''}</button><div class="tlbody" hidden></div></div>`;
function wireLines(box) {
  box.querySelectorAll('.tl > .tlh').forEach(b => b.onclick = e => { if (e.target.closest('a, .tipt, .star')) return; tToggle(b.parentElement); });
}
function tToggle(row, open) {
  const b = row.querySelector('.tlh'), body = row.querySelector('.tlbody'); const on = open == null ? body.hidden : open;
  if (on && !body.innerHTML) body.innerHTML = tFull(D.byNo.get(row.dataset.no));
  body.hidden = !on; b.setAttribute('aria-expanded', String(on)); row.querySelector('.tlx').textContent = on ? '▾' : '▸';
}
WIN.tenders = (title, list, lib, refs = []) => {
  const L = list.slice().sort((a, b) => String(b.ann).localeCompare(String(a.ann)));
  const R = refs.filter(t => !L.includes(t)).sort((a, b) => String(b.ann).localeCompare(String(a.ann)));
  const html = `<div class="wbar"><span class="dim small">${N(L.length)} ტენდერი${R.length ? ` · +${N(R.length)} მითითება` : ''}</span><span class="winsp"></span><button type="button" class="btn small wall" aria-pressed="false">ყველას გაშლა</button>${lib ? `<a class="btn small" href="${lib}">ბიბლიოთეკაში →</a>` : ''}<button type="button" class="btn small wxl">Excel</button></div><div class="tls">${L.map(t => tLine(t)).join('')}${R.map(t => tLine(t, true)).join('')}</div>`;
  return WIN.open({ title: esc(title), html, w: 820, onMount: box => {
    wireLines(box);
    box.querySelector('.wall').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', String(on)); e.currentTarget.textContent = on ? 'ყველას აკეცვა' : 'ყველას გაშლა'; box.querySelectorAll('.tl').forEach(r => tToggle(r, on)); };
    box.querySelector('.wxl').onclick = () => download('gt-analyst-tenders.csv', toCSV([...L, ...R], TCOLS));
  } });
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tl]'); if (!b || document.body.classList.contains('rv-on')) return; const r = REG.get(b.dataset.tl); if (!r) return; e.preventDefault(); WIN.tenders(r.title, r.list, r.lib, r.refs || []); });

/* ---- tips: a button to go deeper into a window that stays ---- */
const _tipOpen = TIP.open;
TIP.open = function (el, imm) {
  _tipOpen.call(TIP, el, imm);
  const p = TIP.stack[TIP.stack.length - 1]; if (!p || p._owner !== el || p.querySelector('.tipdeep')) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'tipdeep'; b.textContent = 'უფრო ღრმად ↗'; p.appendChild(b);
  b.onclick = ev => { ev.stopPropagation(); const html = p.innerHTML.replace(/<button[^>]*class="tipdeep"[^>]*>.*?<\/button>/, ''); TIP.closeFrom(0);
    if (el.dataset.tipc || /კომპანიის გვერდი/.test(html)) { const k = el.dataset.tipc || (html.match(/#\/company\/([^"]+)"/) || [])[1]; if (k) return WIN.company(decodeURIComponent(k)); }
    WIN.open({ title: esc((el.textContent || 'განმარტება').trim().slice(0, 60)) || 'განმარტება', html: `<div class="wtext">${html}</div>`, w: 460 }); };
};
WIN.company = k => {
  const c = D.cBy.get(k) || [...D.cBy.values()].find(x => x.code === k || x.name === k); if (!c) return;
  const ts = [...c.tenders].map(n => D.byNo.get(n)).filter(Boolean).sort((a, b) => String(b.ann).localeCompare(String(a.ann)));
  const cats = groupSum(ts, t => t.cat).slice(0, 5); const brands = [...(c.brands || [])].slice(0, 8);
  const html = `<div class="kpis three"><div class="kpi"><div class="v">${N(c.bids)}</div><div class="l">${tipk('bidders', 'შეთავაზება')}</div></div><div class="kpi"><div class="v">${N(c.wins)}</div><div class="l">მოგება</div></div><div class="kpi"><div class="v">${M(c.money)}</div><div class="l">მოგებული თანხა</div></div></div>
   <div class="small"><b>კატეგორიები:</b> ${cats.map(x => `${esc(x.l)} (${x.v})`).join(', ') || '—'}</div><div class="small"><b>ბრენდები:</b> ${brands.map(esc).join(', ') || '—'}</div>
   <div class="wbar"><span class="dim small">ბოლო ტენდერები</span><span class="winsp"></span>${tlBtn(ts, c.name + ': ყველა ტენდერი', `ყველა ტენდერი (${N(ts.length)})`)}<a class="btn small" href="#/company/${encodeURIComponent(c.key)}">კომპანიის გვერდი →</a></div><div class="tls">${ts.slice(0, 8).map(t => tLine(t)).join('')}</div>`;
  WIN.open({ title: esc(c.name), html, key: 'co:' + c.key, w: 820, onMount: wireLines });
};

/* ---- stricter similar tenders: stay inside the same product family ---- */
const _similarTo = similarTo;
similarTo = (t, text) => {
  const all = _similarTo(t, text); if (!all.length) return all;
  let node = t && t.pn && !t.off ? t.pn : ''; if (!node) { const g = groupSum(all.slice(0, 6).filter(x => x.pn), x => x.pn); node = g[0] ? g[0].l : ''; }
  if (!node) return all;
  const seg = (id, n) => String(id || '').split('.').slice(0, n).join('.');
  const isPrt = /^PRT/.test(node); const fam2 = seg(node, 2), fam1 = seg(node, 1);
  const near = all.filter(x => x.pn && (seg(x.pn, 2) === fam2 || (x.pnx || []).some(y => seg(y, 2) === fam2)));
  if (near.length >= 5) return near.map(x => (x._t2 = false, x));
  const nearSet = new Set(near.map(x => x.no));
  const wide = all.filter(x => !nearSet.has(x.no) && x.pn && (isPrt ? /^PRT/.test(x.pn) : !/^PRT/.test(x.pn)) && seg(x.pn, 1) === fam1 && x._s >= 30).slice(0, 12);
  near.forEach(x => x._t2 = false); wide.forEach(x => x._t2 = true);
  return near.concat(wide);
};

/* ---- similar tenders: search on the left, list on the right, compare up to 5 ---- */
TSUB.similar = params => {
  const f = { ...params }; let shown = 12; const pick = new Set();
  const target = f.no ? D.byNo.get(f.no) : null; const hasQ = !!(target || f.q || f.w);
  V().innerHTML = tcrumbs(['მსგავსი ტენდერები']) + backbar() + `<h1 class="pg">მსგავსი ტენდერები</h1>
  <div class="sim3"><aside class="sim3l">
    <details class="glass panel sroll"${hasQ ? '' : ' open'}><summary><b>ძიება</b><span class="dim small">${hasQ ? esc(target ? target.no : (f.q || f.w)) + ' · შეცვლა' : 'ნომერი, სიტყვა ან რას ვყიდით'}</span></summary>
      ${qh('ჩაწერე ტენდერის ნომერი, ან მოძებნე სიტყვით, შემსყიდველით ან კატეგორიით. „რას ვყიდით“ ველში აღწერე ჩვენი პროდუქტი, მაგ. 6 მ³ მექანიკური საწმენდი.')}
      <label class="dim small" for="sno">ტენდერის ნომერი</label><input id="sno" list="snos" value="${esc(f.no || '')}" placeholder="მაგ. CON260000926"><datalist id="snos">${D.T.map(t => `<option value="${esc(t.no)}">`).join('')}</datalist>
      <label class="dim small" for="sw">სიტყვები, შემსყიდველი ან კატეგორია</label><input id="sw" value="${esc(f.w || '')}" placeholder="მაგ. ნაგავმზიდი, თბილისის მერია"><div id="swhits" class="swhits"></div>
      <label class="dim small" for="stext">რას ვყიდით</label><textarea id="stext" rows="3" placeholder="მაგ. 10 მ³ ნაგავმზიდი, IVECO შასი">${esc(f.q || '')}</textarea>
      <button class="btn primary" id="sgo">ძიება</button></details>
    <div id="smine"></div></aside>
   <div class="sim3r"><div class="simbar glass"><b id="scount" class="small"></b><span class="sp"></span><button class="btn small" id="sall" aria-pressed="false">ყველას გაშლა</button><button class="btn small" id="scmp" disabled>შედარება (0/5)</button><button class="btn small" id="sxl">Excel</button></div><div id="slist"></div></div></div>`;
  markSq('similar');
  const go = patch => { const n = { ...f, ...patch }; Object.keys(n).forEach(k => { if (!n[k]) delete n[k]; }); location.hash = link('/tenders/similar', n); };
  $('#sgo').onclick = () => go({ no: $('#sno').value.trim().toUpperCase(), w: $('#sw').value.trim(), q: $('#stext').value.trim() });
  $('#sno').addEventListener('change', () => { const v = $('#sno').value.trim().toUpperCase(); if (D.byNo.get(v)) go({ no: v, w: '', q: '' }); });
  ['sw', 'stext'].forEach(id => $('#' + id).addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#sgo').click(); } }));
  // word search shows matching tenders to pick from (main procurement search)
  let st; $('#sw').oninput = e => { clearTimeout(st); st = setTimeout(() => { const q = e.target.value.trim().toLowerCase(); const H = q.length < 2 ? [] : D.T.filter(t => (t.hay || '').includes(q)).slice(0, 8); $('#swhits').innerHTML = H.map(t => `<button type="button" class="swhit" data-no="${esc(t.no)}"><b>${esc(t.no)}</b> ${esc(TT(t)).slice(0, 80)}</button>`).join(''); $('#swhits').querySelectorAll('.swhit').forEach(b => b.onclick = () => go({ no: b.dataset.no, w: '', q: '' })); }, 200); };
  // my tender, opened
  if (target) $('#smine').innerHTML = `<article class="glass panel mycard">${qh('შენი ტენდერი სრულად: ფაქტები, შეთავაზებები, ბრენდები და მოდელები, დისკვალიფიკაციის მიზეზები.')}<div class="dim small">შენი ტენდერი · ${esc(target.no)}</div><h3>${esc(TT(target))}</h3>${tFull(target)}<p><button class="btn small" data-txo="${esc(target.no)}">რა მოითხოვეს და საჩივრები ↗</button></p></article>`;
  else if (f.q || f.w) $('#smine').innerHTML = `<article class="glass panel mycard"><div class="dim small">რას ვეძებთ</div><h3>${esc(f.q || f.w)}</h3></article>`;
  const sim = hasQ ? similarTo(target, [f.q, f.w].filter(Boolean).join(' ') || undefined) : [];
  const head = `<div class="tl tlhead" aria-hidden="true"><span class="tlx"></span><span class="tld">გამოცხადდა</span><span class="tln">ვადა</span><span class="tlt">დასახელება</span><span class="tlb">სტატუსი</span><span class="tle num">%</span><span class="tlw">გამარჯვებული</span><span></span></div>`;
  const row = x => `<div class="tl simrow" data-no="${esc(x.no)}"><button type="button" class="tlh" aria-expanded="false"><span class="tlx" aria-hidden="true">▸</span><span class="tld">${esc(fdate(x.ann))}</span><span class="tln">${esc(fdate(x.dl)) || '—'}</span><span class="tlt">${x._t2 ? '<em class="t2">ნაკლებად მსგავსი: იგივე ოჯახი, სხვა ტიპი</em>' : ''}${esc(TT(x))}${x._why && x._why.length ? `<em class="dim small">${x._why.map(esc).join(', ')}</em>` : ''}</span><span class="tlb">${esc(x.status || '—')}</span><span class="tle num">${x._s}%</span><span class="tlw">${x.winner ? esc(x.winner) + (winPrice(x) ? ' · ' + M(winPrice(x)) : '') : '—'}</span>${resPill(x)}</button><label class="cmpk" title="შედარებაში დამატება"><input type="checkbox" data-cmp="${esc(x.no)}"${pick.has(x.no) ? ' checked' : ''}> შედარება</label><div class="tlbody" hidden></div></div>`;
  const draw = () => {
    $('#scount').textContent = hasQ ? `${N(sim.length)} მსგავსი ტენდერი` : 'აირჩიე ტენდერი ან აღწერე პროდუქტი';
    $('#slist').innerHTML = hasQ ? (sim.length ? `<div class="glass panel tls">${head}${sim.slice(0, shown).map(row).join('')}</div>${sim.length > shown ? `<button class="btn" id="smore">მეტის ჩვენება (${N(sim.length - shown)})</button>` : ''}` : '<div class="glass panel empty-state">მსგავსი ტენდერი ვერ მოიძებნა იმავე პროდუქტის ოჯახში.</div>') : `<div class="glass panel empty-state">მარცხნივ ჩაწერე ნომერი ან სიტყვა.</div>`;
    wireLines($('#slist'));
    $('#slist').querySelectorAll('[data-cmp]').forEach(c => c.onchange = () => { if (c.checked) { if (pick.size >= 5) { c.checked = false; return; } pick.add(c.dataset.cmp); } else pick.delete(c.dataset.cmp); syncCmp(); });
    const m = $('#smore'); if (m) m.onclick = () => { shown += 12; draw(); };
  };
  const syncCmp = () => { const b = $('#scmp'); b.textContent = `შედარება (${pick.size}/5)`; b.disabled = !pick.size; };
  $('#sall').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', String(on)); e.currentTarget.textContent = on ? 'ყველას აკეცვა' : 'ყველას გაშლა'; $('#slist').querySelectorAll('.tl.simrow').forEach(r => tToggle(r, on)); };
  $('#scmp').onclick = () => compareWin([target, ...[...pick].map(n => D.byNo.get(n))].filter(Boolean));
  $('#sxl').onclick = () => download('gt-analyst-similar.csv', toCSV(sim, TCOLS));
  draw(); syncCmp();
};
function compareWin(L) {
  const rows = [['გამოცხადდა', t => esc(fdate(t.ann))], ['შემსყიდველი', t => esc(t.buyer)], ['პროდუქტი', t => t.pn ? esc(pmFull(t.pn)) + (sizeKey(t) ? ' · ' + esc(sizeLbl(sizeKey(t))) : '') : '—'], ['სავარაუდო', t => M(t.est)], ['გამარჯვებული', t => esc(t.winner || '—')], ['მოგებული ფასი', t => M(winPrice(t))], ['ფასდაკლება', t => discOf(t) == null ? '—' : Math.round(discOf(t) * 100) + '%'], ['მონაწილე', t => N(t.bidders)], ['GT', t => resPill(t) + (gtOffer(t) ? ' ' + M(gtOffer(t)) : '')], ['ბრენდები', t => [...new Set((D.offBy.get(t.no) || []).map(o => brandKey(o.brand)).filter(Boolean))].map(esc).join(', ') || '—'], ['მოხსნილი', t => (D.offBy.get(t.no) || []).filter(o => o.ok === false).map(o => `${esc(o.company)}: ${esc(DQ(o))}`).join('<br>') || '—']];
  const html = `<div class="tablewrap"><table class="data cmpt"><thead><tr><th></th>${L.map(t => `<th><a href="#/tender/${encodeURIComponent(t.no)}">${esc(t.no)}</a><div class="dim small clamp2">${esc(TT(t))}</div></th>`).join('')}</tr></thead><tbody>${rows.map(([l, fn]) => `<tr><th scope="row">${l}</th>${L.map(t => `<td>${fn(t)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="wbar"><span class="winsp"></span><button class="btn small" onclick="print()">ბეჭდვა</button></div>`;
  WIN.open({ title: `შედარება: ${L.length} ტენდერი`, html, w: Math.min(innerWidth - 60, 220 + L.length * 220) });
}

/* ---- product map: references for mixed tenders, brand carousels, lists in windows ---- */
const underX = (t, id) => (t.pnx || []).some(x => x === id || x.startsWith(id + '.'));
const pmRefs = f => f.node ? D.T.filter(t => t.pnx && !under(t, f.node) && underX(t, f.node) && (!f.cat || t.cat === f.cat) && (!f.sz)) : [];
function pmBrands(L) {
  const m = { gt: new Map(), riv: new Map() };
  L.forEach(t => (D.offBy.get(t.no) || []).forEach(o => { const b = brandKey(o.brand); if (!b) return; const side = isGTo(o) ? m.gt : m.riv; if (!side.has(b)) side.set(b, { b, n: 0, won: 0, cos: new Set(), ts: new Set(), models: new Map() }); const x = side.get(b); x.n++; x.cos.add(o.company); x.ts.add(t);
    const won = o.won || (t.winner && o.company === t.winner); if (won) x.won++;
    const mdl = String(o.model || '').length > 48 ? String(o.model).slice(0, 46) + '…' : (o.model || 'მოდელი არ ჩანს'); const mk = modelKey(mdl, o.brand) || mdl;
    if (!x.models.has(mk)) x.models.set(mk, { model: mdl, n: 0, won: 0, prices: [], ts: new Set(), cos: new Set() }); const y = x.models.get(mk); y.n++; if (won) y.won++; if (o.price) y.prices.push(o.price); y.ts.add(t); y.cos.add(o.company); }));
  const arr = s => [...s.values()].sort((a, b) => b.won - a.won || b.n - a.n);
  return { gt: arr(m.gt), riv: arr(m.riv) };
}
function brandCarousel(list, side) {
  if (!list.length) return '';
  return `<div class="bcar" data-side="${side}">${list.slice(0, 24).map((x, i) => `<button type="button" class="glass bcard" data-bi="${i}" aria-expanded="false"><b>${esc(x.b)}</b><span class="dim small">${N(x.n)} შეთ. · ${N(x.won)} მოგ.</span><span class="dim small">${N(x.models.size)} მოდელი</span></button>`).join('')}</div>${list.slice(0, 24).map((x, i) => `<div class="bmodels" data-bm="${i}" hidden><div class="dim small">${esc(x.b)}: ვინ შესთავაზა: ${[...x.cos].slice(0, 4).map(esc).join(', ')}${x.cos.size > 4 ? ' +' + (x.cos.size - 4) : ''} · ${brandLink(x.b).replace('>' + esc(x.b) + '<', '>ბრენდის გვერდი<')}</div><ul class="pmlist">${[...x.models.values()].sort((a, b) => b.won - a.won || b.n - a.n).map(y => `<li>${tlBtn([...y.ts], x.b + ' ' + y.model, `<b>${esc(y.model)}</b><span class="pmn">${N(y.n)} შეთ. · ${N(y.won)} მოგ.</span><span class="dim small">${prRange(y.prices)} · ${[...y.cos].slice(0, 2).map(esc).join(', ')}</span>`, '', 'pmodel')}</li>`).join('')}</ul></div>`).join('')}`;
}
pmPanel = function (f, L) {
  const ys = D.years; const Ly = f.y ? L.filter(t => t.year === f.y) : L; const s = pmSummary(Ly); const pb = pmBrands(Ly);
  const node = f.node; const nm = node ? pmName(node) : (f.cat || 'ყველა პროდუქტი');
  const libQ = extra => link('/tenders/library', { cat: f.cat || '', pn: node || '', psz: f.sz || '', year: f.y || '', ...extra });
  const refs = pmRefs(f).filter(t => !f.y || t.year === f.y);
  const cpvs = [...new Set(Ly.map(t => t.cat))].map(c => `${esc(CPV_OF[c] || '—')} · ${esc(c)}`);
  const buyers = groupSum(Ly, t => t.buyer).slice(0, 8), winners = groupSum(Ly.filter(t => t.winner), t => t.winner, t => t.con || 0).slice(0, 8);
  const sig = signals().filter(r => (!f.cat || r.cat === f.cat) && Ly.some(t => bnorm(t.buyer) === bnorm(r.buyer)));
  const noGT = Ly.filter(t => !t.gt_bid);
  const win = (list, t, extra) => { const k = reg(list, t, libQ(extra || {})); REG.get(k).refs = []; return k; };
  const allK = reg(Ly, nm + ': ტენდერები', libQ({})); REG.get(allK).refs = refs;
  return `<aside class="glass panel pmside" aria-live="polite">${qh('არჩეული კვანძის შეჯამება: რამდენი ტენდერი გამოცხადდა, რა თანხით, საშუალო ფასდაკლება და კონკურენცია. ქვემოთ ბრენდების კარუსელი: დააჭირე ბრენდს მოდელების სანახავად, მოდელს კი მისი ტენდერებისთვის.')}
   <h3>${esc(nm)}${f.sz ? ' · ' + esc(sizeLbl(f.sz)) : ''}</h3>
   <div class="chiprow" role="group" aria-label="წელი"><button class="chipsel" data-py="" aria-pressed="${!f.y}">ყველა წელი</button>${ys.map(y => `<button class="chipsel" data-py="${y}" aria-pressed="${f.y === y}">${y}</button>`).join('')}</div>
   <div class="kpis two"><button type="button" class="kpi kbtn" data-tl="${allK}"><div class="v">${N(s.n)}</div><div class="l">${tipx('ტენდერები ამ კვანძში და მის ქვეკვანძებში' + (f.y ? ', ' + esc(f.y) + ' წელს' : '') + '. დააჭირე სიისთვის.' + (refs.length ? ' ' + refs.length + ' ტენდერი აქ მითითებად დგას: ისინი რამდენიმე პროდუქტს ყიდულობს და ჯამში არ ითვლება.' : ''), 'ტენდერი გამოცხადდა')}${refs.length ? ` <span class="dim">+${N(refs.length)} მითით.</span>` : ''}</div></button><div class="kpi"><div class="v">${M(s.est)}</div><div class="l">${tipk('est', 'სავარაუდო თანხა')}</div></div><div class="kpi"><div class="v">${s.disc == null ? '—' : Math.round(s.disc * 100) + '%'}</div><div class="l">${tipk('disc', 'საშ. ფასდაკლება')}${s.nd ? ` <span class="dim">(${N(s.nd)})</span>` : ''}</div></div><div class="kpi"><div class="v">${s.comp == null ? '—' : D1(s.comp)}</div><div class="l">${tipk('bidders', 'საშ. მონაწილე')}</div></div></div>
   ${pmQuarters(Ly)}
   <div class="tcat"><div class="catlbl">ტენდერების კატალოგი ${qh('ბრენდები და მოდელები, რომლებიც ტენდერების შეთავაზებებში გამოჩნდა: ვინ შესთავაზა, რამდენჯერ, რა ფასად. წყარო: მხოლოდ ტენდერების მონაცემები. ბრენდების კატალოგები და საიტები ცალკეა, ვებ-კატალოგში.')}</div><h4>GT-ის ბრენდები</h4>${pb.gt.length ? brandCarousel(pb.gt, 'gt') : `<p class="dim small">ამ კვანძის ტენდერებში GT-ის მოდელი ჯერ არ ჩანს.</p>`}
   <h4>მეტოქეების ბრენდები</h4>${pb.riv.length ? brandCarousel(pb.riv, 'riv') : '<div class="dim small">შეთავაზებები ჩაწერილი არ არის.</div>'}</div><!--webcat-->
   ${pmH2H(Ly)}
   <div class="pmbtns">
    <details><summary class="btn small">CPV კოდი</summary><div class="dim small">${cpvs.join('<br>') || '—'}</div></details>
    <button type="button" class="btn small" data-tl="${allK}">ტენდერები (${N(s.n)}${refs.length ? ' +' + N(refs.length) : ''})</button>
    <details><summary class="btn small">შემსყიდველები</summary><ol class="mini">${buyers.map(b => `<li><button type="button" class="linkbtn" data-tl="${win(Ly.filter(t => t.buyer === b.l), b.l + ' · ' + nm, { buyer: b.l })}">${esc(b.l)}</button> · ${N(b.v)}</li>`).join('') || '<li class="dim">—</li>'}</ol></details>
    <details><summary class="btn small">გამარჯვებულები და ფასები</summary><ol class="mini">${winners.map(w => `<li><button type="button" class="linkbtn" data-tl="${win(Ly.filter(t => t.winner === w.l), w.l + ' · ' + nm)}">${esc(w.l)}</button>${isGTn(w.l) ? ' <span class="pill gt">GT</span>' : ''} · ${M(w.v)}</li>`).join('') || '<li class="dim">—</li>'}</ol></details>
    <details><summary class="btn small">GT-ის მოგების წილი</summary><div class="small">GT-ს შეთავაზება ჰქონდა ${N(s.gtB)} ტენდერში, მოიგო ${N(s.gtW)}${s.gtB >= 5 ? ` (${pct(s.gtW, s.gtB)})` : ''}. ${s.gtB ? `<button type="button" class="linkbtn" data-tl="${win(Ly.filter(t => t.gt_bid), 'GT-ის შეთავაზებები · ' + nm, { gtbid: 'true' })}">სია →</button>` : ''}</div></details>
    <details><summary class="btn small">ბაზრის კვლევები (${N(sig.length)})</summary><ul class="mini">${sig.slice(0, 8).map(r => `<li>${esc(r.buyer)} · ${esc(r.year)}${r.done ? ' · ტენდერი გამოცხადდა' : ''}</li>`).join('') || '<li class="dim">ამ კვანძის შემსყიდველებისგან კვლევა არ ჩანს</li>'}</ul><a class="small" href="${link('/tenders/research', { cat: f.cat || '' })}">ყველა კვლევა →</a></details>
    <button type="button" class="btn small" data-tl="${win(noGT, 'GT-ის შეთავაზების გარეშე · ' + nm, { gtbid: 'false' })}">GT-ის შეთავაზების გარეშე (${N(noGT.length)})</button>
   </div></aside>`;
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.bcard'); if (!b) return; const car = b.closest('.bcar'); const box = car.parentElement; const i = b.dataset.bi; const side = car.dataset.side;
  const panes = [...box.querySelectorAll('.bmodels')].filter(p => p.previousElementSibling && true); const mine = [...box.querySelectorAll(`.bcar[data-side="${side}"] ~ .bmodels`)];
  const target = mine.find(p => p.dataset.bm === i && p.closest('.pmside') === b.closest('.pmside') && sideOf(p) === side);
  const open = b.getAttribute('aria-expanded') !== 'true';
  car.querySelectorAll('.bcard').forEach(x => x.setAttribute('aria-expanded', 'false')); mine.filter(p => sideOf(p) === side).forEach(p => p.hidden = true);
  if (open && target) { target.hidden = false; b.setAttribute('aria-expanded', 'true'); } });
function sideOf(p) { let x = p.previousElementSibling; while (x && !x.classList.contains('bcar')) x = x.previousElementSibling; return x ? x.dataset.side : ''; }
// tree: node cards also count references; leaf lists show them
const _pmTL = pmTenderList;
pmTenderList = L => { const f = Object.fromEntries(new URLSearchParams((location.hash.split('?')[1] || ''))); const R = pmRefs(f); return _pmTL(L) + (R.length ? `<h4>მითითებები (${N(R.length)})</h4><p class="dim small">ეს ტენდერები რამდენიმე პროდუქტს ყიდულობს. მთავარი ადგილი სხვაგანაა, ამიტომ ჯამში აქ არ ითვლება.</p><div class="pmts">${R.slice(0, 20).map(t => `<a class="pmt" href="#/tender/${encodeURIComponent(t.no)}"><span class="clamp2">${esc(TT(t))}</span><span class="dim small">${esc(fdate(t.ann))} · ${esc(t.buyer)} · მთავარი: ${esc(pmFull(t.pn))}</span></a>`).join('')}</div>` : ''); };

/* ---- library: extend one or all rows to see opponents ---- */
const LX = { all: false, open: new Set() };
function libExtend() {
  const lib = $('#lib'); if (!lib) return; const tb = lib.querySelector('table.lib2 tbody');
  if (tb) tb.querySelectorAll(':scope > tr:not(.offrow)').forEach(tr => {
    const a = tr.querySelector('a.tn'); if (!a) return; const no = a.textContent.trim(); const acts = tr.querySelector('.rowacts');
    if (acts && !acts.querySelector('.rxp')) acts.insertAdjacentHTML('beforeend', `<button type="button" class="linkbtn rxp" data-no="${esc(no)}" aria-expanded="false">მეტოქეები ▸</button>`);
    const want = LX.all || LX.open.has(no); const next = tr.nextElementSibling; const has = next && next.classList.contains('offrow');
    if (want && !has) { tr.insertAdjacentHTML('afterend', `<tr class="offrow"><td colspan="12">${offersTable(D.byNo.get(no))}</td></tr>`); } else if (!want && has) next.remove();
    const b = tr.querySelector('.rxp'); if (b) { b.setAttribute('aria-expanded', String(want)); b.textContent = want ? 'მეტოქეები ▾' : 'მეტოქეები ▸'; }
  });
  lib.querySelectorAll('.lcard').forEach(c => { const a = c.querySelector('a.tn'); if (!a) return; const no = a.textContent.trim(); let o = c.querySelector('.offbox'); const want = LX.all || LX.open.has(no);
    if (!c.querySelector('.rxp')) c.insertAdjacentHTML('beforeend', `<button type="button" class="linkbtn rxp" data-no="${esc(no)}">მეტოქეები</button>`);
    if (want && !o) c.insertAdjacentHTML('beforeend', `<div class="offbox">${offersTable(D.byNo.get(no))}</div>`); else if (!want && o) o.remove(); });
  const all = $('#lxall'); if (all) { all.setAttribute('aria-pressed', String(LX.all)); all.textContent = LX.all ? 'ყველას აკეცვა' : 'ყველას გაშლა'; }
}
const _lib = TSUB.library;
TSUB.library = params => {
  _lib(params); LX.open.clear();
  const pill = $('#fpill'); if (pill && !$('#lxall')) pill.querySelector('#pmore').insertAdjacentHTML('afterend', `<button class="btn small" id="lxall" aria-pressed="false" title="ყველა სტრიქონის გაშლა მეტოქეებით">ყველას გაშლა</button>`);
  $('#lxall').onclick = () => { LX.all = !LX.all; LX.open.clear(); libExtend(); };
  const lib = $('#lib'); lib.addEventListener('click', e => { const b = e.target.closest('.rxp'); if (!b) return; e.preventDefault(); const no = b.dataset.no; if (LX.all) { LX.all = false; D.T.forEach(() => {}); lib.querySelectorAll('a.tn').forEach(a => LX.open.add(a.textContent.trim())); } LX.open.has(no) ? LX.open.delete(no) : LX.open.add(no); libExtend(); });
  new MutationObserver(() => { if (!lib.querySelector('.rxp') && lib.querySelector('a.tn')) libExtend(); }).observe(lib, { childList: true });
  libExtend();
};

/* ---- tenders front: "my day" removed (note 1) ---- */
const _hub = hub;
hub = function () { _hub(); const md = V().querySelector('.myday'); if (md) md.remove(); };

/* ---- database: unread numbers inside cells, tenders in a window, day view removed ---- */
const _db = TSUB.database;
TSUB.database = params => {
  _db({ ...params, view: '' });
  const v = V(); const sw = v.querySelector('.phd .seg'); if (sw) sw.remove();
  v.querySelectorAll('.sc[data-q]').forEach(el => {
    const q = JSON.parse(el.dataset.q); const L = applyFilters(D.T, q); const p = L.filter(t => t.read === 'part').length, u = L.filter(t => t.read === 'not' || t.read === 'new').length;
    if (p || u) el.insertAdjacentHTML('beforeend', `<span class="sbad">${p ? `<i class="bp" title="ნაწილობრივ">${p}</i>` : ''}${u ? `<i class="bu" title="წაუკითხავი">${u}</i>` : ''}</span>`);
    el.onclick = () => { const lbl = [q.cat || 'ყველა კატეგორია', q.type, q.year, q.q].filter(Boolean).join(' · '); WIN.tenders(lbl, L, link('/tenders/library', q)); };
  });
  const lg = v.querySelector('.slegend'); if (lg) lg.insertAdjacentHTML('beforeend', '<span><i class="bp leg">2</i>ნაწილობრივ წაკითხულის რიცხვი</span><span><i class="bu leg">1</i>წაუკითხავის რიცხვი</span>');
};

/* ---- companies: squares like the tenders tab (note 16) ---- */
const CSQ = [
  ['reports', '#/reports', 'ანგარიშები და პროფილები', 'Detective-ის ანგარიშები ჯგუფებზე და კომპანიებზე', '<path d="M6 3h9l4 4v14H6z M15 3v4h4 M9 12h7 M9 16h7" fill="none" stroke="currentColor" stroke-width="1.5"/>'],
  ['board', '#/companies/board', 'ვინ იგებს', 'ლიდერები წლით და კატეგორიით', '<path d="M4 20V12 M10 20V6 M16 20v-9 M22 20H2" fill="none" stroke="currentColor" stroke-width="1.5"/>'],
  ['list', '#/companies/list', 'კომპანიების სია', 'ყველა მონაწილე და გამარჯვებული, ძიებით', '<path d="M4 6h16 M4 12h16 M4 18h10" fill="none" stroke="currentColor" stroke-width="1.5"/>'],
  ['buyers', '#/buyers', 'შემსყიდველები', 'ვინ რას ყიდულობს და ვის ირჩევს', '<path d="M3 21V9l9-5 9 5v12 M9 21v-6h6v6" fill="none" stroke="currentColor" stroke-width="1.5"/>'],
  ['h2h', '#/h2h', 'პირისპირ შედარება', 'ორი ან მეტი კომპანია გვერდიგვერდ', '<path d="M8 4v16 M16 4v16 M4 8h8 M12 16h8" fill="none" stroke="currentColor" stroke-width="1.5"/>'],
  ['brands', '#/brands', 'ბრენდები', 'ვინ რა ბრენდით მონაწილეობს, რეგისტრაციები', '<path d="M4 4h9l7 7-9 9-7-7z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="9" r="1.5" fill="currentColor"/>']
];
const _companies = PAGES.companies;
PAGES.companies = (parts, params = {}) => {
  const sub = parts[1] || '';
  const nav = `<div class="sqnav" role="navigation" aria-label="კომპანიების სივრცეები">${CSQ.map(([k, h, l, , p]) => `<a href="${h}" data-sq="${k}"${k === sub ? ' class="on" aria-current="page"' : ''}>${sqIco(p)}<span>${esc(l)}</span></a>`).join('')}</div>`;
  if (!sub) {
    V().innerHTML = crumbs(['მთავარი', '#/'], ['კომპანიები და კონკურენცია']) + nav + `<h1 class="pg">კომპანიები და კონკურენცია</h1><p class="lead">ყველა მონაწილე, გამარჯვებული და შემსყიდველი. აირჩიე სივრცე.</p><section aria-label="სივრცეები"><div class="squares">${CSQ.map(([k, h, l, d, p], i) => `<a class="glass square" href="${h}"><span class="sqn">${i + 1}</span>${sqIco(p)}<b>${esc(l)}</b><span class="d">${esc(d)}</span></a>`).join('')}</div></section>`;
    return;
  }
  _companies([parts[0]], params);
  const v = V(); const panels = [...v.querySelectorAll(':scope > .glass.panel')];
  const rep = panels.find(x => /ანგარიშები და პროფილები/.test((x.querySelector('h3') || {}).textContent || ''));
  const board = $('#bdout') && $('#bdout').closest('.glass.panel'); const cs = $('#cs'); const list = cs && cs.parentElement; const cl = $('#cl'); const tiles = v.querySelector(':scope > .tiles');
  const keep = sub === 'board' ? [board] : [list, cl];
  [rep, board, list, cl, tiles].forEach(x => { if (x && !keep.includes(x)) x.remove(); });
  v.querySelectorAll('.lead').forEach(x => x.remove());
  const h1 = v.querySelector('h1.pg'); if (h1) h1.textContent = sub === 'board' ? 'ვინ იგებს' : 'კომპანიების სია';
  const cr = v.querySelector('.crumbs'); if (cr) cr.outerHTML = crumbs(['მთავარი', '#/'], ['კომპანიები', '#/companies'], [sub === 'board' ? 'ვინ იგებს' : 'კომპანიების სია']) + nav;
  if (sub === 'list' && list) { list.querySelectorAll('a.btn').forEach(a => a.remove()); }
};

/* ---- news: rebuilt around what matters to GT (note 18) ---- */
PAGES.news = (parts, params = {}) => {
  const NG = newsGT(); const B = Object.keys(NB).filter(k => NG.rel.some(x => x.bucket === k));
  const card = x => { const links = (x.links || []).map(l => { const [k, v] = String(l).split(':'); if (k === 'cat') { const L = D.T.filter(t => t.cat === v); return tlBtn(L, v, `${esc(v)} · ${N(L.length)} ტენდერი`, link('/tenders/library', { cat: v }), 'chip'); } if (k === 'brand') return `<a class="chip" href="#/brand/${encodeURIComponent(v)}">${esc(v)}</a>`; if (k === 'buyer') { const L = D.T.filter(t => bnorm(t.buyer) === bnorm(v)); return tlBtn(L, v, `${esc(v)} · ${N(L.length)}`, '', 'chip'); } return ''; }).join('');
    return `<article class="glass ncard"><div class="dim small">${esc(fdate(x.date))} · ${esc(x.source || (String(x.url || '').split('/')[2] || ''))} · ${esc(NB[x.bucket] || '')}</div><h3><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)} ↗</a></h3>${x.why ? `<p class="nwhy">${esc(String(x.why).replace(/^GT-სთვის:\s*/, ''))}</p>` : ''}${links ? `<div class="chips">${links}</div>` : ''}</article>`; };
  V().innerHTML = crumbs(['მთავარი', '#/'], ['სიახლეები']) + `<h1 class="pg">სიახლეები</h1>
  <p class="lead">მხოლოდ ის, რაც GT-ის ბრენდებს, კონკურენტებს, შემსყიდველებს ან ბაზარს ეხება: რა მოხდა და რატომ არის ეს GT-სთვის მნიშვნელოვანი. ${mk('reading')}</p>
  <div class="views" role="group" aria-label="თემა"><button data-nb="" aria-pressed="${!params.b}">ყველა (${N(NG.rel.length)})</button>${B.map(k => `<button data-nb="${k}" aria-pressed="${params.b === k}">${esc(NB[k])} (${N(NG.rel.filter(x => x.bucket === k).length)})</button>`).join('')}</div>
  <div class="ngrid" id="ngrid"></div>
  <details class="glass panel"><summary><b>ყველა სათაური (${N(NG.all.length)})</b> <span class="dim small">ზოგადი სიახლეები ძიებით; GT-ს არ ეხება</span></summary><input id="nq" placeholder="სიტყვა, ბრენდი, კომპანია…" value="${esc(params.q || '')}"><div id="nall"></div></details>
  <div class="glass panel">${qh('რატომ ცოტაა: ახლანდელი წყაროები ზოგადი სიახლეებია. დარგობრივი წყაროები (ავტო, სასოფლო ტექნიკა, მშენებლობა, ბიზნესი) უფრო მეტს მოიტანდა.')}<h3>წყაროები</h3><p class="small">${groupSum(NG.all, x => x.source).map(x => `${esc(x.l)}: ${N(x.v)} სათაური, GT-ს ეხება ${N(NG.rel.filter(r => r.source === x.l).length)}`).join(' · ')}. ბოლოს გადახედა Claude-მა: ${esc(String((NG.all[0] || {}).date || ''))}.</p></div>`;
  const draw = () => { const b = params.b || ''; const L = NG.rel.filter(x => !b || x.bucket === b); $('#ngrid').innerHTML = L.map(card).join('') || '<div class="glass panel empty-state">ამ თემაში არაფერია.</div>'; };
  V().querySelectorAll('[data-nb]').forEach(x => x.onclick = () => { params.b = x.dataset.nb; setParams('/news', { b: params.b || undefined }); V().querySelectorAll('[data-nb]').forEach(y => y.setAttribute('aria-pressed', String(y === x))); draw(); });
  const drawAll = () => { const q = $('#nq').value.trim().toLowerCase(); const L = NG.all.filter(x => !q || (x.title + ' ' + (x.tags || []).join(' ')).toLowerCase().includes(q)).slice(0, 60); $('#nall').innerHTML = L.map(x => `<div class="nrow small"><span class="dim">${esc(fdate(x.date))} · ${esc(x.source)}</span> <a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></div>`).join('') || '<div class="dim">არ არის</div>'; };
  let t; $('#nq').oninput = () => { clearTimeout(t); t = setTimeout(drawAll, 200); };
  draw(); drawAll();
};

/* ---- places waiting for the notebook export ---- */
const _tenderPage = PAGES.tender;
PAGES.tender = parts => {
  _tenderPage(parts); const v = V(); const t = D.byNo.get(parts[1]); if (!t) return;
  v.querySelectorAll('.banner.ph').forEach(b => { if (/სპეციფიკაციის მოკლე შინაარსი/.test(b.textContent)) b.innerHTML = '<span class="mk ph">ჯერ არ ჩამოსულა</span> ამ ტენდერის დოკუმენტები წაკითხულია, მაგრამ „რა მოითხოვეს“ (სპეციფიკაცია, გამოცდილება, წარმოშობა, გარანტია, ვადა) საიტზე ჯერ არ გადმოსულა. ჩაიტვირთება ლეპტოპის ექსპორტით.'; if (/საჩივრები/.test(b.textContent)) b.innerHTML = '<span class="mk ph">ჯერ არ ჩამოსულა</span> საჩივრები და დავები ჩაიტვირთება ლეპტოპის ექსპორტით.'; });
  // certificates are not read: drop the empty column
  const tbl = [...v.querySelectorAll('table.data')].find(x => /სერტიფიკატები/.test(x.tHead ? x.tHead.textContent : ''));
  if (tbl) { const offs = D.offBy.get(t.no) || []; if (!offs.some(o => o.had || o.miss)) tbl.querySelectorAll('tr').forEach(r => { const c = r.lastElementChild; if (c) c.remove(); }); }
};
const _research = TSUB.research;
TSUB.research = params => { _research(params); const h = V().querySelector('h1.pg'); if (h && !V().querySelector('.rdate-note')) h.insertAdjacentHTML('afterend', '<div class="banner ph rdate-note"><span class="mk ph">ჯერ არ ჩამოსულა</span> კვლევების ზუსტი თარიღები ლეპტოპის ექსპორტით ჩაიტვირთება. ახლა ჩანს მხოლოდ წელი და რამდენი ხნის წინ გაიხსნა.</div>'); };
const _imports = PAGES.imports;
PAGES.imports = (parts, params = {}) => { _imports(parts, params); const v = V(); if (!v.querySelector('.imp-wait')) { const first = v.querySelector('.glass.panel'); const box = `<div class="glass panel imp-wait">${qh('იმპორტი ქვეყნების და თვეების მიხედვით: საიდან შემოდის და რომელ თვეში. სრული ნაკრები (845 014 სტრიქონი) ლეპტოპზეა.')}<h3>ქვეყნები და თვეები</h3><div class="banner ph"><span class="mk ph">ჯერ არ ჩამოსულა</span> ქვეყნების ჭრილი და თვეები ჩაიტვირთება ლეპტოპის ექსპორტით. აქ გამოჩნდება: ტოპ ქვეყნები თითო მიმართულებაში, თვეების მრუდი და ფასი ცალზე ქვეყნების მიხედვით.</div></div>`; if (first) first.insertAdjacentHTML('beforebegin', box); } };

/* ---- help after each render ---- */
let _hlpT; new MutationObserver(() => { clearTimeout(_hlpT); _hlpT = setTimeout(addHelp, 60); }).observe(document.getElementById('view'), { childList: true, subtree: true });
/* ===== part 4: notebook export 2 (texts, complaints, all-years read sheet, research dates, import months/countries) ===== */
const LAZY = {}; const lazy = name => LAZY[name] || (LAZY[name] = getJSON(name).then(x => x || null));
const TXC = new Map(); const txGet = no => TXC.get(no) || (TXC.set(no, getJSON('tx/' + no).then(x => x || null)), TXC.get(no));
const RQ_KA = { 'read in detail': 'Claude-მა დოკუმენტები დეტალურად წაიკითხა', "buyer's text and summary": 'Claude-ის მოკლე შინაარსი + შემსყიდველის ტექსტი', 'summary only': 'მხოლოდ Claude-ის მოკლე შინაარსი' };
const TERM_KA = { delivery_term: 'მიწოდების ვადა', delivery_place: 'მიწოდების ადგილი', warranty_required: 'გარანტია', payment_terms: 'გადახდა', contract_guarantee: 'ხელშეკრულების გარანტია', bid_guarantee: 'სატენდერო გარანტია', penalty_supply: 'ჯარიმა (მიწოდება)', penalty_service: 'ჯარიმა (მომსახურება)', how_judged: 'როგორ აფასებენ', advance: 'ავანსი', experience: 'გამოცდილება', origin: 'წარმოშობა' };
const BT_KA = { object: 'შესყიდვის ობიექტი', description: 'აღწერა', delivery_term: 'მიწოდების ვადა', delivery_place: 'მიწოდების ადგილი', warranty: 'გარანტია', technical_specification: 'ტექნიკური სპეციფიკაცია' };
const CT_KA = { technical: 'ტექნიკური', other: 'სხვა', documents: 'დოკუმენტები', guarantee: 'გარანტია', experience: 'გამოცდილება' };
const KA = () => LANG.get() !== 'en';
const MT = '<span class="mk ph mtmark" title="Claude-ის ჩანაწერი ინგლისურად იყო; ქართულად მანქანურად ითარგმნა. ზუსტი სიტყვები: EN ღილაკი ან შემსყიდველის ტექსტი.">მანქანური თარგმანი</span>';
const txAsked = (x, o = {}) => {
  if (!x) return `<div class="dim small">ამ ტენდერის ტექსტი ექსპორტში არ არის.</div>`;
  const ka = KA(); const tr = (en, k) => ka && k ? k : en;
  const cut = new Set(x.buyer_text_cut || []);
  const items = (x.items || []).length ? `<h5>რა ყიდულობენ</h5><div class="tablewrap" tabindex="0"><table class="data small"><thead><tr><th>პოზიცია</th><th class="num">რაოდ.</th><th>ახალი / წელი</th><th>მოთხოვნები</th></tr></thead><tbody>${x.items.map(i => `<tr><td><b>${esc(i.item || '')}</b>${i.kind ? `<div class="dim small">${esc(tr(i.kind, i.kind_ka))}</div>` : ''}${i.brand_named || i.model_named ? `<div class="small">დასახელებული: ${esc([i.brand_named, i.model_named].filter(Boolean).join(' '))}</div>` : ''}</td><td class="num">${i.quantity != null ? N(i.quantity) : '—'} ${esc(i.unit || '')}</td><td class="small">${esc([tr(i.new_or_used, i.new_or_used_ka), i.year_or_newer ? i.year_or_newer + '+' : ''].filter(Boolean).join(', '))}</td><td class="small">${(i.specs || []).length ? `<ul class="tspec">${(ka && i.specs_ka ? i.specs_ka : i.specs).slice(0, o.short ? 6 : 99).map(s => `<li>${esc(s)}</li>`).join('')}</ul>${o.short && i.specs.length > 6 ? `<span class="dim">+${i.specs.length - 6}</span>` : ''}` : ''}</td></tr>`).join('')}</tbody></table></div>` : '';
  const tk = Object.entries(x.terms || {}).filter(([, v]) => v).map(([k, v]) => [k, tr(v, (x.terms_ka || {})[k])]);
  const terms = tk.length ? `<h5>პირობები ${ka && x.terms_ka && Object.keys(x.terms_ka).length ? MT : ''}</h5><dl class="tkv tkv2">${tk.map(([k, v]) => `<dt>${esc(TERM_KA[k] || k.replace(/_/g, ' '))}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '';
  const OT = ka && x.other_terms_ka && x.other_terms_ka.length ? x.other_terms_ka : (x.other_terms || []);
  const other = OT.length ? `<h5>სხვა მოთხოვნები (${N(OT.length)})</h5><ul class="tspec">${OT.slice(0, o.short ? 5 : 99).map(s => `<li>${esc(s)}</li>`).join('')}</ul>${o.short && OT.length > 5 ? `<span class="dim small">+${OT.length - 5} ტენდერის გვერდზე</span>` : ''}` : '';
  const bt = Object.entries(x.buyer_text || {}).filter(([, v]) => v && String(v).trim());
  const btH = bt.length && !o.short ? `<h5>შემსყიდველის ტექსტი ${qh('შემსყიდველის საკუთარი სიტყვები, ტენდერის დოკუმენტაციიდან და სპეციფიკაციის ფაილებიდან. პროგრამით გადმოწერილი, მკითხველს არ გადაუმოწმებია. ✂ ნიშნავს, რომ ტექსტი მოჭრილია და სრული ვერსია პორტალზეა.')}</h5><p class="dim small">პროგრამით გადმოწერილი, გადაუმოწმებელი.${cut.size ? ` ${N(cut.size)} ნაწილი მოჭრილია (✂), სრული ტექსტი პორტალზეა.` : ''}</p>${bt.map(([k, v]) => `<details class="btxt"><summary>${esc(BT_KA[k] || k)}${cut.has(k) ? ' <span class="mk ph">✂ მოჭრილია</span>' : ''}</summary><div class="btbody">${esc(v)}</div></details>`).join('')}` : '';
  return `<div class="txhead"><span class="pill">${esc(RQ_KA[x.request_status] || x.request_status || '')}</span></div>${x.request_summary ? `<p class="sentence">${esc(tr(x.request_summary, x.request_summary_ka))} ${ka && x.request_summary_ka ? MT : '<span class="dim small">(Claude-ის ჩანაწერი)</span>'}</p>` : ''}${items}${terms}${other}${btH}`;
};
const txComplaints = x => {
  if (!x) return '';
  const L = x.complaints || [];
  const st = x.complaints_status === 'found' ? '' : x.complaints_status === 'only about another tender' ? '<p class="small">ჩანაწერები მხოლოდ სხვა ტენდერის საჩივარს ახსენებს.</p>' : '<p class="small dim">ჩვენს ფაილებში საჩივარი არ ჩანს. ეს არ ნიშნავს, რომ საჩივარი არ ყოფილა: დავების საბჭოს ყველა გადაწყვეტილება ჯერ არ გვაქვს.</p>';
  return st + (L.length ? `<div class="tablewrap" tabindex="0"><table class="data small"><thead><tr><th>თარიღი</th><th>ნომერი</th><th>ვინ არის ჩანაწერში</th><th>თემა</th><th>რა მოხდა</th></tr></thead><tbody>${L.map(c => `<tr><td>${esc(fdate(c.date) || '—')}</td><td>${esc(c.complaint_no || '—')}${c.about && c.about !== 'this tender' ? `<div class="dim">${esc(c.about.replace('earlier tender', 'წინა ტენდერი').replace('other tender', 'სხვა ტენდერი'))}</div>` : ''}</td><td>${c.company_named ? (c.company_named === 'private person' ? 'ფიზიკური პირი' : companyLinkByName(c.company_named)) : '—'}</td><td>${esc(CT_KA[c.topic] || '—')}</td><td>${esc(KA() && c.what_ka ? c.what_ka : (c.what || ''))}${c.protocol ? ` <span class="dim">(${esc(c.protocol)})</span>` : ''}${c.source && c.source !== 'read by Claude' ? `<div class="mk ph">${c.source.startsWith('found by') ? 'ნაპოვნია ტექსტის ძიებით, Claude-ს ჯერ არ წაუკითხავს' : 'მკითხველის შენიშვნა, ზუსტი არ არის'}</div>` : ''}</td></tr>`).join('')}</tbody></table></div><p class="dim small">„ვინ არის ჩანაწერში“: კომპანია, რომელსაც ჩანაწერი ასახელებს. ის ყოველთვის მომჩივანი არ არის. თარიღი შეიძლება იყოს საბჭოს გადაწყვეტილების ან კომისიის სხდომის დღე. „რა მოხდა“ Claude-ის ჩანაწერია${KA() ? ', მანქანურად თარგმნილი ქართულად (ორიგინალი: EN ღილაკი)' : ''}.</p>` : '');
};
const companyLinkByName = nm => { const c = (D.C || []).find(c => c.name === nm || KA_NAME(c.name) === nm); return c ? `<a href="#/company/${encodeURIComponent(c.key)}">${esc(nm)}</a>` : esc(nm); };
// one window with the full reading of a tender
document.addEventListener('click', e => { const b = e.target.closest('[data-txo]'); if (!b) return; e.preventDefault(); const no = b.dataset.txo; const t = D.byNo.get(no);
  WIN.open({ title: esc('რა მოითხოვეს: ' + no), key: 'tx' + no, w: 720, html: '<div class="dim">იტვირთება…</div>', onMount: box => txGet(no).then(x => { box.innerHTML = `<div class="dim small">${esc(t ? TT(t) : no)}</div>${txAsked(x)}<h5>საჩივრები და დავები</h5>${txComplaints(x)}<div class="tfoot"><a href="#/tender/${encodeURIComponent(no)}">ტენდერის გვერდი →</a></div>`; }) }); });
const _tFull4 = tFull; tFull = t => _tFull4(t).replace('<div class="tfoot">', `<div class="tfoot"><button class="linkbtn" data-txo="${esc(t.no)}">რა მოითხოვეს და საჩივრები ↗</button>`);
// tender page: fill the two places
const _tenderPage4 = PAGES.tender;
PAGES.tender = parts => {
  _tenderPage4(parts); const v = V(); const t = D.byNo.get(parts[1]); if (!t) return;
  const askP = [...v.querySelectorAll('.glass.panel')].find(p => (p.querySelector('h3') || {}).textContent === 'რა მოითხოვეს');
  const cb = [...v.querySelectorAll('.banner.ph')].find(b => /საჩივრები/.test(b.textContent)); const cP = cb ? cb.closest('.glass.panel') || cb : null;
  if (askP) [...askP.children].forEach(c => { if (!c.matches('h3,.qh')) c.remove(); });
  if (askP) askP.insertAdjacentHTML('beforeend', '<div class="txbox dim">იტვირთება…</div>');
  if (cP && cP !== cb) [...cP.children].forEach(c => { if (!c.matches('h3,.qh')) c.remove(); }); else if (cb) cb.remove();
  let cBox = cP && cP !== cb ? cP : null;
  if (!cBox && askP) { askP.insertAdjacentHTML('afterend', `<div class="glass panel txc">${qh('საჩივრები და დავების საბჭოს გადაწყვეტილებები ამ ტენდერზე, ტენდერის ფაილებიდან.')}<h3>საჩივრები და დავები</h3></div>`); cBox = askP.nextElementSibling; }
  if (cBox) cBox.insertAdjacentHTML('beforeend', '<div class="txcbox dim">იტვირთება…</div>');
  txGet(t.no).then(x => { if (!D.byNo.get(parts[1]) || location.hash.indexOf(t.no) < 0) return; const a = v.querySelector('.txbox'); if (a) { a.classList.remove('dim'); a.innerHTML = txAsked(x); } const c = v.querySelector('.txcbox'); if (c) { c.classList.remove('dim'); c.innerHTML = txComplaints(x) || '<p class="dim small">ჩანაწერი არ არის.</p>'; } });
};

/* ---- research: real dates (note 11) ---- */
const rdAttach = R => { if (!R || D._rdOn) return; D._rdOn = true; const idx = new Map();
  R.rows.forEach(([no, buyer, cpv, title, pub, end]) => { const cat = CPV_KA[cpv]; if (!cat) return; const k = bnorm(buyer) + '|' + cat; if (!idx.has(k)) idx.set(k, []); idx.get(k).push({ no, title, pub, end }); });
  signals().forEach(r => { const L = (idx.get(bnorm(r.buyer) + '|' + r.cat) || []).filter(i => +i.pub.slice(0, 4) === +r.year).sort((a, b) => b.pub.localeCompare(a.pub)); r.items = L; r.last = L[0] ? L[0].pub : null; r.first = L.length ? L[L.length - 1].pub : null; });
  D._sig.sort((a, b) => (a.done - b.done) || String(b.last || b.year).localeCompare(String(a.last || a.year)));
};
const daysAgo = d => { const n = Math.round((new Date(new Date().toISOString().slice(0, 10)) - new Date(d)) / 864e5); return n <= 0 ? 'დღეს' : n === 1 ? 'გუშინ' : n < 60 ? n + ' დღის წინ' : Math.round(n / 30) + ' თვის წინ'; };
const _research4 = TSUB.research;
TSUB.research = params => {
  if (!D._rdOn) { V().innerHTML = '<div class="glass panel dim">კვლევების თარიღები იტვირთება…</div>'; lazy('research_dates').then(R => { rdAttach(R || { rows: [] }); D._rdOn = true; if (/research/.test(location.hash)) TSUB.research(params); }); return; }
  _research4(params); const v = V(); const n0 = v.querySelector('.rdate-note'); if (n0) n0.remove();
  const enh = () => v.querySelectorAll('#rlist article.sigrow').forEach(a => { if (a.dataset.rd) return; a.dataset.rd = 1; const k = (a.querySelector('[data-rk]') || {}).dataset; const r = k && signals().find(x => RW.key(x) === k.rk); if (!r || !r.items || !r.items.length) return;
    const s = a.querySelector('.sg2 span'); if (s) s.innerHTML = `ბოლო კვლევა: <b>${esc(fdate(r.last))}</b> (${esc(daysAgo(r.last))})${r.items.length > 1 ? `, პირველი ${esc(fdate(r.first))}` : ''}`;
    a.insertAdjacentHTML('beforeend', `<details class="rditems"><summary>რას იკვლევდნენ (${N(r.items.length)})</summary>${r.items.slice(0, 12).map(i => `<div class="rdi"><span class="tld">${esc(fdate(i.pub))}</span> <span class="dim small">ვადა ${esc(fdate(i.end))}</span> <span class="dim small">${esc(i.no)}</span><div>${esc(i.title)}</div></div>`).join('')}${r.items.length > 12 ? `<div class="dim small">+${N(r.items.length - 12)}</div>` : ''}</details>`); });
  enh(); const rl = $('#rlist'); if (rl) new MutationObserver(enh).observe(rl, { childList: true });
  const h = v.querySelector('h1.pg'); if (h) h.insertAdjacentHTML('afterend', `<p class="dim small">თარიღები: პორტალის ბაზრის კვლევები, 15 სექ. 2025 – 17 ნოე. 2026, ლეპტოპის ექსპორტით (22 დეკ.). ახალი კვლევები, რომლებიც ამის შემდეგ გაიხსნა, ჯერ არ ჩანს.</p>`);
};

/* ---- database: all categories 2017–2026 (note 13) ---- */
const _db4 = TSUB.database;
TSUB.database = params => {
  const sw = `<div class="seg dbv" role="group" aria-label="ხედი"><button data-dbv="" aria-pressed="${!params.all}">ჩვენი 15 კატეგორია, კვარტლებით</button><button data-dbv="1" aria-pressed="${!!params.all}">ყველა კატეგორია, 2017–2026</button></div>`;
  const wire = () => V().querySelectorAll('[data-dbv]').forEach(b => b.onclick = () => { location.hash = link('/tenders/database', b.dataset.dbv ? { all: 1 } : {}).slice(1); });
  if (!params.all) { _db4(params); const h = V().querySelector('h1.pg'); if (h) h.insertAdjacentHTML('afterend', sw); wire(); return; }
  V().innerHTML = tcrumbs(['მონაცემთა ბაზა']) + backbar() + `<h1 class="pg">რამდენი წავიკითხეთ</h1>${sw}<div class="glass panel dim">იტვირთება…</div>`; wire(); markSq('database');
  lazy('read_all').then(A => { if (!/all=1/.test(location.hash)) return; if (!A) { V().querySelector('.glass.panel.dim').textContent = 'ფაილი ვერ ჩაიტვირთა.'; return; }
    const years = [...new Set(A.rows.map(r => r[1]))].sort(); const z = () => ({ t: 0, w: 0, p: 0, n: 0, q: {} });
    const C = A.cats.map((c, i) => ({ i, code: c[0], name: CPV_KA[c[0]] || c[1], en: c[1], mine: c[2], y: {}, all: z() }));
    A.rows.forEach(([ci, y, q, t, w, p, n]) => { const c = C[ci]; const a = c.y[y] || (c.y[y] = z()); a.t += t; a.w += w; a.p += p; a.n += n; a.q[q] = [t, w, p, n]; c.all.t += t; c.all.w += w; c.all.p += p; c.all.n += n; });
    const f = params.f || 'mine'; const q = (params.q || '').toLowerCase();
    let L = C.filter(c => (f === 'all' || (f === 'mine' ? c.mine : !c.mine)) && (!q || (c.name + ' ' + c.en + ' ' + c.code).toLowerCase().includes(q))).sort((a, b) => (b.mine - a.mine) || b.all.t - a.all.t);
    const cls = a => !a || !a.t ? 's-none' : a.n > 0 ? 's-not' : a.p > 0 ? 's-part' : 's-whole';
    const cell = (c, y) => { const a = c.y[y]; if (!a || !a.t) return `<td class="sc s-none" title="არ შეგროვებულა"></td>`; return `<td class="sc ${cls(a)}" data-ac="${c.i}" data-ay="${y}" tabindex="0" title="სულ ${a.t} · სრულად ${a.w} · ნაწილობრივ ${a.p} · წაუკითხავი ${a.n}"><span class="scn">${N(a.t)}</span><span class="sbad">${a.p ? `<i class="bp">${N(a.p)}</i>` : ''}${a.n ? `<i class="bu">${N(a.n)}</i>` : ''}</span></td>`; };
    const tot = z(); C.forEach(c => { tot.t += c.all.t; tot.w += c.all.w; tot.p += c.all.p; tot.n += c.all.n; });
    const box = V().querySelector('.glass.panel.dim'); box.classList.remove('dim');
    box.innerHTML = `${qh('ყველა ტენდერი, რომელიც პორტალზე გამოცხადდა, კატეგორიით და წლით. უჯრის ფერი: მწვანე, ყველა სრულად წავიკითხეთ; ოხრა, ნაწილობრივ; წითელი, ერთი მაინც წაუკითხავია. უჯრაში რიცხვი სულ ტენდერებია, ოხრა ნიშანი ნაწილობრივ წაკითხულებს ითვლის, წითელი წაუკითხავებს. 2017–2024 წლებში მხოლოდ 35–38 კატეგორია შეგროვდა, 2025–2026 წლებში ყველა (≈220), ამიტომ 2024-დან 2025-ზე ჯამის ზრდა ბაზრის ზრდა არ არის, ეს მეტი შეგროვებული კატეგორიაა. 2017–2023 წლებში ჯერ არაფერი წაგვიკითხავს.')}
      <div class="kpis"><div class="glass kpi"><div class="v">${N(tot.t)}</div><div class="l">ტენდერი, ${years[0]}–${years[years.length - 1]}</div><div class="s">${N(A.cats.length)} კატეგორია</div></div><div class="glass kpi"><div class="v">${N(tot.w)}</div><div class="l">სრულად წაკითხული</div><div class="s">${share(tot.w, tot.t)}</div></div><div class="glass kpi"><div class="v">${N(tot.p)}</div><div class="l">ნაწილობრივ</div><div class="s">${share(tot.p, tot.t)}</div></div><div class="glass kpi"><div class="v">${N(tot.n)}</div><div class="l">წაუკითხავი</div><div class="s">${share(tot.n, tot.t)}</div></div></div>
      <div class="banner ph">2017–2024: მხოლოდ შეგროვებული 35–38 კატეგორია. 2025–2026: ყველა კატეგორია. წლებს შორის ჯამებს ნუ შეადარებ 2024/2025 საზღვარზე.</div>
      <div class="fpill glass"><div class="seg" role="group" aria-label="კატეგორიები"><button data-af="mine" aria-pressed="${f === 'mine'}">ჩვენი (${N(C.filter(c => c.mine).length)})</button><button data-af="other" aria-pressed="${f === 'other'}">სხვა (${N(C.filter(c => !c.mine).length)})</button><button data-af="all" aria-pressed="${f === 'all'}">ყველა</button></div><input id="aq" placeholder="კატეგორია ან კოდი" value="${esc(params.q || '')}" aria-label="ძიება"></div>
      <div class="sheetwrap" tabindex="0"><table class="stage stageall"><thead><tr><th>კატეგორია</th>${years.map(y => `<th class="num">${y}</th>`).join('')}<th class="num">სულ</th></tr></thead><tbody>${L.map(c => `<tr${c.mine ? ' class="gtrow"' : ''}><th scope="row"><span>${esc(c.name)}</span><div class="dim small">${esc(c.code)}${c.name !== c.en && LANG.get() === 'en' ? ' · ' + esc(c.en) : ''}</div></th>${years.map(y => cell(c, y)).join('')}<td class="num">${N(c.all.t)}</td></tr>`).join('') || `<tr><td colspan="${years.length + 2}" class="empty-state">ვერ მოიძებნა</td></tr>`}</tbody></table></div>
      <div class="slegend"><span><i class="s-whole"></i>სრულად</span><span><i class="s-part"></i>ნაწილობრივ</span><span><i class="s-not"></i>ერთი მაინც წაუკითხავი</span><span><i class="s-none"></i>არ შეგროვებულა</span><span><i class="bp leg">2</i>ნაწილობრივ</span><span><i class="bu leg">1</i>წაუკითხავი</span></div>
      <p class="dim small">წყარო: ლეპტოპის ექსპორტი, 22 დეკ. 2026 (წაკითხვის ჩანაწერები 19 დეკ., ბიბლიოთეკა 20 დეკ.). კატეგორია: ჩვენი, თუ ტენდერი ჩვენს არეალშია, თორემ პორტალის მთავარი კოდი.</p>`;
    const set = p => { location.hash = link('/tenders/database', { all: 1, f: p.f || f, q: p.q != null ? p.q : (params.q || '') }).slice(1); };
    box.querySelectorAll('[data-af]').forEach(b => b.onclick = () => set({ f: b.dataset.af }));
    $('#aq').onchange = e => set({ q: e.target.value.trim() });
    box.querySelectorAll('[data-ac]').forEach(td => td.onclick = () => { const c = C[+td.dataset.ac], y = +td.dataset.ay, a = c.y[y];
      const lib = c.mine && CPV_KA[c.code] && y >= 2024 ? `<p><a class="btn small" href="${link('/tenders/library', { cat: CPV_KA[c.code], year: y })}">ტენდერები ბიბლიოთეკაში →</a></p>` : `<p class="dim small">${y < 2024 ? 'ამ წლის ტენდერები ბიბლიოთეკაში ჯერ არ არის.' : 'ეს კატეგორია ჩვენს ბიბლიოთეკაში არ შედის.'}</p>`;
      WIN.open({ title: esc(`${c.name} · ${y}`), key: 'ra' + c.i + y, w: 440, html: `<table class="data"><thead><tr><th>კვარტალი</th><th class="num">სულ</th><th class="num">სრულად</th><th class="num">ნაწილობრივ</th><th class="num">წაუკითხავი</th></tr></thead><tbody>${[1, 2, 3, 4].filter(qq => a.q[qq]).map(qq => `<tr><td>Q${qq}</td>${a.q[qq].map(v => `<td class="num">${N(v)}</td>`).join('')}</tr>`).join('')}<tr><th>${y}</th><td class="num"><b>${N(a.t)}</b></td><td class="num">${N(a.w)}</td><td class="num">${N(a.p)}</td><td class="num">${N(a.n)}</td></tr></tbody></table>${lib}` }); });
  });
};

/* ---- GT brand catalogue in the product map ---- */
const CMK = { confirmed: ['დადასტურებული', 'ok'], proposed: ['სავარაუდო', 'prop'], weak: ['სუსტი', 'weak'] };
const catRows = node => { const R = (D.gt_catalogue && D.gt_catalogue.rows) || []; return node ? R.filter(r => r.n.some(n => n === node || n.startsWith(node + '.'))) : []; };
const catRow = r => `<li class="catrow"><div><b>${esc(r.b)}</b> ${esc(r.m)} <span class="dim small">${r.lv === 'model' ? 'მოდელი' : r.lv === 'family' ? 'მოდელების ოჯახი' : 'ბრენდის ასორტიმენტი'}</span></div><div class="small dim">${esc(LANG.get() === 'en' ? r.ty : (r.ty_ka || r.ty))}${r.sz ? ' · ' + esc(r.sz) : ''}${r.yr ? ' · ' + esc(r.yr) : ''}</div><div class="small">${r.unc ? '<span class="mk ph">დაუდასტურებელი: ყიდის თუ არა GT, ვამოწმებთ</span>' : `<span class="cmk cmk-${CMK[r.mk] ? CMK[r.mk][1] : 'weak'}" title="${esc(r.src)}">${esc(CMK[r.mk] ? CMK[r.mk][0] : r.mk)}</span>`}${r.note ? ` <span class="dim">${esc(r.note)}</span>` : ''}</div>${r.src ? `<div class="small catsrc">წყარო: ${esc(r.src)}</div>` : ''}</li>`;
const _pmPanel5 = pmPanel;
pmPanel = function (f, L) {
  let h = _pmPanel5(f, L); const R = catRows(f.node);
  const box = R.length ? `<section class="webcat"><div class="catlbl">ვებ-კატალოგი ${qh('ტენდერებისგან ცალკე: GT-ის ბრენდების კატალოგები, მწარმოებლების საიტები და სხვა წყაროები. ყველა ჩანაწერს თავისი წყარო აწერია.')}</div><h4>GT-ის ბრენდების მოდელები (${N(R.length)}) ${qh('რას ყიდის GT ამ კვანძში ბრენდების კატალოგების მიხედვით (ლეპტოპის ფაილები, 22 დეკ.). დადასტურებული: მწარმოებლის ტექსტი ან მიწოდებული მანქანა. სავარაუდო: დილერის ასლი, კატალოგი ან ტენდერის შეთავაზება. სუსტი: დასკვნა. „მოდელების ოჯახი“ ნიშნავს მთელ ხაზს, არა ერთ მოდელს.')}</h4><ul class="catlist">${R.slice(0, 6).map(catRow).join('')}</ul>${R.length > 6 ? `<button class="linkbtn" data-catw="${esc(f.node)}">ყველა ${N(R.length)} →</button>` : ''}</section>` : (f.node ? `<section class="webcat"><div class="catlbl">ვებ-კატალოგი</div><p class="dim small">ამ კვანძში ვებ-კატალოგის ჩანაწერი არ გვაქვს. ზოგ ბრენდზე (მაგ. ${esc(((D.gt_catalogue || {}).nocat || []).slice(0, 4).join(', '))}) კატალოგი ჯერ არ მოიძებნა: მალე.</p></section>` : '');
  const i = h.indexOf('<!--webcat-->'); if (i >= 0) h = h.slice(0, i) + box + h.slice(i); else h = h.replace('</aside>', box + '</aside>');
  if (R.length) h = h.replace(/<div class="banner ph"><span class="mk ph">მალე<\/span> GT-ის შეთავაზება ამ კვანძში ჯერ არ ჩანს\. ბრენდების კატალოგი დაემატება, როცა მივიღებთ\.<\/div>/, '<p class="dim small">GT-ს ამ კვანძში ტენდერზე ჯერ არ შეუთავაზებია.</p>');
  return h;
};
document.addEventListener('click', e => { const b = e.target.closest('[data-catw]'); if (!b) return; const R = catRows(b.dataset.catw); WIN.open({ title: esc('ვებ-კატალოგი: ' + pmName(b.dataset.catw)), w: 560, html: `<ul class="catlist">${R.map(catRow).join('')}</ul>` }); });

/* ---- plain look (Dec 21, Gio): no Pirosmani art for now, plain dark background, GT logo entry.
   Set PLAIN = false to bring back the painted café, doorman and building placeholders (that code is untouched above). ---- */
const PLAIN = true;
if (PLAIN) {
  document.body.classList.add('plain');
  const LOGO = '<img class="gtlogo" src="/assets/gt-group-logo.png" alt="GT Group" width="427" height="408">';
  const br = document.querySelector('.brand.lamp'); if (br) { br.classList.remove('lamp'); br.classList.add('gtbrand'); br.title = 'მთავარი'; br.setAttribute('aria-label', 'GT Group Analyst: მთავარი'); br.innerHTML = `<img src="/assets/gt-group-logo.png" alt="" width="34" height="32"><span>Analyst</span>`; }
  const sb = document.getElementById('soundBtn'); if (sb) sb.remove();
  const PIN_TX = { ka: 'შეიყვანეთ ოთხნიშნა კოდი', en: 'Enter the four-digit code' };
  ENTRY.door = function () {
    const t = ENTRY.tx(); const L = LANG.get();
    ENTRY.show(`${LOGO}<div class="entry-pill" role="group" aria-label="ენა და შესვლა"><button type="button" class="lg" data-el="ka" aria-pressed="${L === 'ka'}" lang="ka">GEO</button><span class="dv" aria-hidden="true"></span><button type="button" class="lg" data-el="en" aria-pressed="${L === 'en'}" lang="en">ENG</button><button type="button" class="go" id="egoBtn">${t.start}</button></div>`).then(() => {
      ENTRY.el().querySelectorAll('[data-el]').forEach(b => b.onclick = () => { LANG.set(b.dataset.el); document.querySelectorAll('[data-ui-lang]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.uiLang === LANG.get()))); ENTRY.el().querySelectorAll('[data-el]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.el === LANG.get()))); $('#egoBtn').textContent = ENTRY.tx().start; });
      $('#egoBtn').onclick = () => ENTRY.doorman(); $('#egoBtn').focus({ preventScroll: true });
    });
  };
  ENTRY.walk = () => ENTRY.doorman();
  ENTRY.doorman = function () {
    const t = ENTRY.tx(); if (ENTRY.el().querySelector('.pinrow')) return;
    ENTRY.show(`${LOGO.replace('gtlogo', 'gtlogo small')}<div class="pinbox"><div class="pinrow" role="group" aria-label="${esc(t.pin)}">${[1, 2, 3, 4].map(i => `<input type="password" inputmode="numeric" autocomplete="off" maxlength="1" pattern="[0-9]*" aria-label="${esc(t.digit)} ${i}">`).join('')}</div><p class="pinmsg" id="pinmsg" aria-live="polite">${esc(t.pin)}</p></div>`).then(() => {
      const ins = [...ENTRY.el().querySelectorAll('.pinrow input')]; ins[0].focus();
      ins.forEach((inp, i) => {
        inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(-1); if (inp.value && i < 3) ins[i + 1].focus(); if (ins.every(x => x.value)) ENTRY.check(ins); };
        inp.onkeydown = e => { if (e.key === 'Backspace' && !inp.value && i > 0) { ins[i - 1].focus(); ins[i - 1].value = ''; } };
        inp.onpaste = e => { const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 4); if (d.length === 4) { e.preventDefault(); d.split('').forEach((c, j) => ins[j].value = c); ENTRY.check(ins); } };
      });
    });
  };
  ENTRY.check = async function (ins) {
    const t = ENTRY.tx(); const code = ins.map(x => x.value).join('');
    let hit = null; try { const h = await sha('gta:' + code); hit = PINS.find(p => p.h === h); } catch (e) { hit = null; }
    const m = $('#pinmsg');
    if (!hit) { const row = ENTRY.el().querySelector('.pinrow'); row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake'); m.textContent = t.wrong; m.classList.add('bad'); ins.forEach(x => x.value = ''); ins[0].focus(); clearTimeout(ENTRY._t); ENTRY._t = setTimeout(() => { m.classList.remove('bad'); m.textContent = t.pin; }, 1800); return; }
    m.textContent = t.ok; sessionStorage.setItem('gta-level', hit.level); await ENTRY.wait(400); ENTRY.close();
  };
  // start page: the five work areas, nothing painted
  const SECS = [['#/tenders', 'ტენდერები', 'მსგავსი ტენდერები, პროდუქტების რუკა, ბიბლიოთეკა, რეპორტები, კვლევები, ბაზა', 'tenders'], ['#/vehicles', 'ავტობაზარი', 'რეგისტრაციები, ბრენდები, სეგმენტები, GT-ის წილი', 'vehicles'], ['#/companies', 'კომპანიები', 'ვინ იგებს, კომპანიები, შემსყიდველები, ბრენდები, ანგარიშები', 'companies'], ['#/imports', 'იმპორტი', 'საქსტატის იმპორტი მიმართულებებით, თვეები, ქვეყნები', 'imports'], ['#/news', 'სიახლეები', 'რა ეხება GT-ს და რატომ', 'news']];
  PAGES[''] = () => {
    const ico = k => (document.querySelector(`#nav a[data-sec="${k}"] .ico`) || {}).innerHTML || '';
    V().innerHTML = `<section class="startpg"><h1 class="sr-only">GT Analyst</h1><div class="sthead"><img src="/assets/gt-group-logo.png" alt="GT Group" width="64" height="61"><div><div class="stt">Analyst</div><div class="dim small">GT Group-ის ბაზრის ანალიტიკა · სატესტო ვერსია</div></div></div>
      <form class="stsearch" id="stsearch"><input placeholder="ტენდერის ნომერი, კომპანია, ბრენდი, სიტყვა" aria-label="ძიება"></form>
      <div class="stgrid">${SECS.map(([h, t, s, k]) => `<a class="glass stcard" href="${h}"><span class="stico">${ico(k)}</span><b>${t}</b><span class="dim small">${s}</span></a>`).join('')}</div>
      <div class="stlinks"><a href="#/watch">★ ჩემი სია</a><a href="#/overview">მიმოხილვა</a><a href="#/reports">ანგარიშები</a><a href="#/sources">წყაროები</a></div></section>`;
    const f = $('#stsearch'); f.onsubmit = e => { e.preventDefault(); const q = f.querySelector('input').value.trim(); if (!q) return; const t = D.byNo.get(q.toUpperCase()) || D.byNo.get(q); location.hash = t ? '#/tender/' + encodeURIComponent(t.no) : link('/search', { q }); };
  };
}

/* ---- price lines (circle 1): vehicle price apart from planned service; discount compares like with like ---- */
const DFX = no => (D.disc_fix || {})[no];
const _discOf7 = discOf;
discOf = t => { const f = DFX(t.no); if (f && f.own) return f.d == null ? null : f.d; return _discOf7(t); };
const vehPrice = t => { const f = DFX(t.no); return f ? (f.veh || null) : null; };
const ownNote = t => { const f = DFX(t.no); if (!f || !f.own) return ''; return f.d == null ? 'ეს ტენდერი მანქანას და მის მომსახურებას ერთად ყიდულობს. სავარაუდო ღირებულება ორივეს მოიცავს, ხელშეკრულება კი ხშირად მხოლოდ მანქანისაა, ამიტომ ფასდაკლებას აქ არ ვაჩვენებთ: ორი ფასი ერთმანეთს ვერ შევადარეთ.' : `ეს ტენდერი მანქანას და მის მომსახურებას ერთად ყიდულობს. ფასდაკლება ითვლება გამარჯვებულის სრულ შეთავაზებაზე (მანქანა + მომსახურება = ${M(f.tot)}), რადგან სავარაუდო ღირებულებაც ორივეს მოიცავს. ხელშეკრულების თანხა მხოლოდ მანქანისაა.`; };
const olNorm = s => String(s || '').toLowerCase().replace(/[\s'"„“~`.,()\-]|შპს|სს|ltd|llc/g, '');
const olTable = (no, L, o = {}) => { if (!L || !L.length) return ''; const own = L.some(r => r[5] || r[6]);
  const by = new Map(); L.forEach(r => { const k = r[0]; if (!by.has(k)) by.set(k, []); by.get(k).push(r); });
  const rows = [...by.entries()].sort((a, b) => (b[1].some(r => r[11]) - a[1].some(r => r[11]))).slice(0, o.max || 99);
  return `<div class="tablewrap" tabindex="0"><table class="data small olt"><thead><tr><th>კომპანია</th><th>ბრენდი, მოდელი</th><th class="num">რაოდ.</th><th class="num">${tipx('ერთი მანქანის (ან ნივთის) ფასი, მომსახურების გარეშე, პრეტენდენტის ფასების ცხრილიდან.', 'ფასი ცალზე')}</th>${own ? `<th class="num">${tipx('დაგეგმილი მომსახურების ხარჯი ერთ მანქანაზე, საგარანტიო პერიოდში.', 'მომსახურება')}</th><th class="num">${tipx('მანქანა + მომსახურება (+ საწვავი, თუ ტენდერი ითხოვს), ერთ მანქანაზე. ამით აფასებს შემსყიდველი.', 'ფლობის ფასი')}</th>` : ''}<th class="num">სულ</th></tr></thead><tbody>${rows.map(([c, rs]) => rs.map((r, i) => `<tr${r[11] ? ' class="gtrow"' : ''}>${i === 0 ? `<td rowspan="${rs.length}">${c === 'private person' ? 'ფიზიკური პირი' : esc(KA_NAME(c))}${r[11] ? ' <span class="pill gt">გამარჯვებული</span>' : ''}</td>` : ''}<td>${esc([r[1], r[2]].filter(Boolean).join(' ') || r[10] || '—')}${r[9] ? `<div class="dim small">${esc(r[9])}</div>` : ''}</td><td class="num">${r[3] != null ? N(r[3]) : '—'}</td><td class="num">${r[4] ? M(r[4]) : '—'}</td>${own ? `<td class="num">${r[6] ? M(r[6]) : '—'}</td><td class="num">${r[5] ? M(r[5]) : '—'}</td>` : ''}<td class="num">${r[8] ? M(r[8]) : '—'}</td></tr>`).join('')).join('')}</tbody></table></div>${by.size > rows.length ? `<p class="dim small">+${N(by.size - rows.length)} კომპანია ტენდერის გვერდზე</p>` : ''}`; };
// tender page: price lines panel
const _tenderPage7 = PAGES.tender;
PAGES.tender = parts => {
  _tenderPage7(parts); const v = V(); const t = D.byNo.get(parts[1]); if (!t) return;
  const note = ownNote(t); const facts = v.querySelector('.facts'); if (note && facts) facts.insertAdjacentHTML('afterend', `<p class="banner ph ownnote">${esc(note)}</p>`);
  const anchor = v.querySelector('.txc') || [...v.querySelectorAll('.glass.panel')].find(p => (p.querySelector('h3') || {}).textContent === 'რა მოითხოვეს');
  if (!anchor) return; anchor.insertAdjacentHTML('beforebegin', `<div class="glass panel olp">${qh('თითო პრეტენდენტის ფასების ცხრილი ხაზებად: რა ბრენდი და მოდელი, რამდენი, ერთეულის ფასი და, თუ ტენდერი მომსახურებასაც ყიდულობს, მომსახურება ცალკე. წყარო: შეთავაზებების დოკუმენტები, 2024–2026.')}<h3>ფასები ხაზებად</h3><div class="olbox dim">იტვირთება…</div></div>`);
  lazy('offer_lines').then(OL => { const b = v.querySelector('.olbox'); if (!b) return; const L = OL && OL[t.no]; b.classList.remove('dim'); b.innerHTML = L ? olTable(t.no, L) : '<p class="dim small">ამ ტენდერის ფასების ხაზები ჯერ არ გვაქვს.</p>'; });
};
// windows and similar rows: vehicle price per unit next to the winner's price
const _tFull7 = tFull; tFull = t => { let h = _tFull7(t); const vp = vehPrice(t), n = ownNote(t); if (vp || n) h = h.replace('<h5>შეთავაზებები</h5>', `${vp ? `<p class="small">გამარჯვებულის ფასი ცალზე, მომსახურების გარეშე: <b>${M(vp)}</b></p>` : ''}${n ? `<p class="dim small">${esc(n)}</p>` : ''}<h5>შეთავაზებები</h5>`); return h; };
lazy('offer_lines');

/* ---- circle 1: phone similar page — my tender card folds so the list is in view ---- */
const _similar8 = TSUB.similar;
TSUB.similar = params => { _similar8(params); if (innerWidth >= 700) return; const c = V().querySelector('#smine .mycard'); if (!c || c.dataset.fold) return; c.dataset.fold = 1; c.classList.add('folded');
  c.insertAdjacentHTML('beforeend', '<button type="button" class="btn small mcfold" aria-expanded="false">სრულად ▾</button>');
  c.querySelector('.mcfold').onclick = e => { const o = c.classList.toggle('folded'); e.currentTarget.textContent = o ? 'სრულად ▾' : 'აკეცვა ▴'; e.currentTarget.setAttribute('aria-expanded', String(!o)); }; };

/* ===== circle 2: older tenders 2017–2023, registrations by model, NBG rates, contract lines, research items, buyers ===== */
const OLD_NOTE = '2017–2023: პორტალის ფაქტები (თარიღი, შემსყიდველი, ღირებულება, შეთავაზებები, გამარჯვებული). დოკუმენტები არ წაგვიკითხავს და ეს ტენდერები 2024–2026 წლების ჯამებში არ ითვლება.';
const OST = { won: 'მოიგო', lost: 'წააგო', disqualified: 'დისკვალიფიცირდა', 'tender cancelled': 'ტენდერი შეწყდა', 'pending (winner chosen)': 'გამარჯვებული შერჩეულია', pending: 'მიმდინარე', 'tender failed': 'არ შედგა' };
const oldRows = O => (O && O.rows || []).map(r => ({ no: r[0], ann: r[1], cpv: r[2], cat: CPV_KA[r[2]] || r[2], buyer: r[3], bcode: r[4], qty: r[5], est: r[6], con: r[7], winner: r[8], status: r[9], proc: r[10], url: r[11], offs: r[12], wcode: r[13] }));
const oldName = s => s === 'private person' ? 'ფიზიკური პირი' : KA_NAME(s || '');
const oldTable = (L, max = 200) => `<div class="tablewrap" tabindex="0"><table class="data small oldt"><thead><tr><th>გამოცხადდა</th><th>ნომერი</th><th>შემსყიდველი</th><th>რაოდენობა</th><th class="num">სავარაუდო</th><th class="num">ხელშეკრულება</th><th>გამარჯვებული</th><th class="num">შეთავ.</th></tr></thead><tbody>${L.slice(0, max).map(t => `<tr data-old="${esc(t.no)}" tabindex="0"><td class="nowrap">${esc(fdate(t.ann))}</td><td class="nowrap">${t.url ? `<a href="${esc(t.url)}" target="_blank" rel="noopener">${esc(t.no)} ↗</a>` : esc(t.no)}</td><td>${esc(t.buyer || '—')}<div class="dim small">${esc(t.cat)}</div></td><td class="small">${esc(t.qty || '—')}</td><td class="num">${M(t.est)}</td><td class="num">${M(t.con)}</td><td>${t.winner ? esc(oldName(t.winner)) : `<span class="dim small">${esc(t.status || '—')}</span>`}</td><td class="num"><button class="linkbtn" data-oldw="${esc(t.no)}">${N((t.offs || []).length)} ▸</button></td></tr>`).join('')}</tbody></table></div>${L.length > max ? `<p class="dim small">+${N(L.length - max)}; დააზუსტე ფილტრით.</p>` : ''}`;
let OLDL = null; const oldGet = () => lazy('old_tenders').then(O => OLDL || (OLDL = oldRows(O)));
document.addEventListener('click', e => { const b = e.target.closest('[data-oldw]'); if (!b) return; e.preventDefault(); oldGet().then(L => { const t = L.find(x => x.no === b.dataset.oldw); if (!t) return;
  WIN.open({ title: esc(t.no + ' · ' + (t.buyer || '')), w: 560, html: `<p class="dim small">${esc(OLD_NOTE)}</p><dl class="tkv tkv2"><dt>გამოცხადდა</dt><dd>${esc(fdate(t.ann))}</dd><dt>კატეგორია</dt><dd>${esc(t.cat)}</dd><dt>პროცედურა</dt><dd>${esc(t.proc || '—')}</dd><dt>რაოდენობა</dt><dd>${esc(t.qty || '—')}</dd><dt>სავარაუდო</dt><dd>${M(t.est)}</dd><dt>ხელშეკრულება</dt><dd>${M(t.con)}</dd><dt>სტატუსი</dt><dd>${esc(t.status || '—')}</dd></dl><h5>შეთავაზებები</h5>${(t.offs || []).length ? `<table class="data small"><thead><tr><th>კომპანია</th><th class="num">ბოლო ფასი</th><th>შედეგი</th></tr></thead><tbody>${t.offs.sort((a, b) => (a[1] || 9e15) - (b[1] || 9e15)).map(o => `<tr${isGTn(o[0]) ? ' class="gtrow"' : ''}><td>${esc(oldName(o[0]))}</td><td class="num">${M(o[1])}</td><td>${esc(OST[o[2]] || o[2] || '—')}</td></tr>`).join('')}</tbody></table>` : '<p class="dim small">შეთავაზება არ ჩანს.</p>'}${t.url ? `<div class="tfoot"><a href="${esc(t.url)}" target="_blank" rel="noopener">პორტალზე ↗</a></div>` : ''}` }); }); });
TSUB.history = params => {
  const f = { ...params };
  V().innerHTML = tcrumbs(['2017–2023']) + backbar() + `<h1 class="pg">ტენდერები 2017–2023</h1><div class="banner ph">${esc(OLD_NOTE)}</div><div class="glass panel dim">იტვირთება…</div>`;
  oldGet().then(L => { if (!/history/.test(location.hash)) return; const cats = groupSum(L, t => t.cat).map(x => x.l); const yrs = [...new Set(L.map(t => String(t.ann).slice(0, 4)))].sort();
    const box = V().querySelector('.glass.panel.dim'); box.classList.remove('dim');
    box.innerHTML = `${qh('ჩვენი 15 კატეგორიის ტენდერები 2017–2023 წლებში, პორტალიდან: ვინ იყიდა, რამდენად, ვინ მოიგო და რა ფასით. „შეთავ.“ ღილაკი ხსნის შეთავაზებებს ფასებით. დოკუმენტები არ წაგვიკითხავს.')}<div class="fpill glass"><select id="hcat" aria-label="კატეგორია"><option value="">ყველა კატეგორია</option>${cats.map(c => `<option${c === f.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select><select id="hy" aria-label="წელი"><option value="">ყველა წელი</option>${yrs.map(y => `<option${y === f.year ? ' selected' : ''}>${y}</option>`).join('')}</select><input id="hq" placeholder="შემსყიდველი, გამარჯვებული, რაოდენობა" value="${esc(f.q || '')}" aria-label="ძიება"><label class="small"><input type="checkbox" id="hgt"${f.gt ? ' checked' : ''}> GT-მ შესთავაზა</label></div><div id="hlist"></div>`;
    const draw = () => { const q = (f.q || '').toLowerCase(); const R = L.filter(t => (!f.cat || t.cat === f.cat) && (!f.year || String(t.ann).startsWith(f.year)) && (!f.gt || (t.offs || []).some(o => isGTn(o[0]))) && (!q || [t.buyer, t.winner, t.qty, t.no].join(' ').toLowerCase().includes(q))).sort((a, b) => String(b.ann).localeCompare(a.ann));
      const sum = R.reduce((s, t) => s + (t.con || 0), 0), gtB = R.filter(t => (t.offs || []).some(o => isGTn(o[0]))).length, gtW = R.filter(t => isGTn(t.winner)).length;
      $('#hlist').innerHTML = `<div class="kpis"><div class="glass kpi"><div class="v">${N(R.length)}</div><div class="l">ტენდერი</div></div><div class="glass kpi"><div class="v">${M(sum)}</div><div class="l">ხელშეკრულებები</div></div><div class="glass kpi accent"><div class="v">${N(gtW)} / ${N(gtB)}</div><div class="l">GT მოიგო / შესთავაზა</div></div></div>` + oldTable(R) + `<button class="btn small" id="hx">Excel (CSV)</button>`;
      $('#hx').onclick = () => download('gt-analyst-2017-2023.csv', toCSV(R, [['ნომერი', t => t.no], ['თარიღი', t => t.ann], ['კატეგორია', t => t.cat], ['შემსყიდველი', t => t.buyer], ['რაოდენობა', t => t.qty], ['სავარაუდო', t => t.est], ['ხელშეკრულება', t => t.con], ['გამარჯვებული', t => oldName(t.winner)], ['შეთავაზებები', t => (t.offs || []).length]]));
      setParams('/tenders/history', f); };
    $('#hcat').onchange = e => { f.cat = e.target.value || undefined; draw(); }; $('#hy').onchange = e => { f.year = e.target.value || undefined; draw(); };
    $('#hq').oninput = e => { f.q = e.target.value.trim() || undefined; draw(); }; $('#hgt').onchange = e => { f.gt = e.target.checked ? 1 : undefined; draw(); }; draw(); });
};
// links into the history: library, database, similar card, buyer and company pages
const _lib9 = TSUB.library; TSUB.library = params => { _lib9(params); const h = V().querySelector('h1.pg'); if (h && !V().querySelector('.histlink')) h.insertAdjacentHTML('afterend', `<p class="small histlink"><a href="#/tenders/history">2017–2023 წლების ტენდერები (პორტალის ფაქტები, წაუკითხავი) →</a></p>`); };
const _db9 = TSUB.database; TSUB.database = params => { _db9(params); const h = V().querySelector('.dbv'); if (h) h.insertAdjacentHTML('afterend', `<p class="small"><a href="#/tenders/history">2017–2023 წლების ტენდერების სია →</a></p>`); };
const _sim9 = TSUB.similar; TSUB.similar = params => { _sim9(params); const t = params.no && D.byNo.get(params.no); const c = V().querySelector('#smine .mycard'); if (!t || !c) return;
  oldGet().then(L => { const R = L.filter(x => x.cpv === CPV_OF[t.cat] && (x.bcode && x.bcode === t.buyer_code || bnorm(x.buyer) === bnorm(t.buyer))); if (!R.length) return;
    c.insertAdjacentHTML('beforeend', `<p class="small"><button class="linkbtn" id="oldbuy">ამ შემსყიდველმა იგივე კატეგორიაში 2017–2023 წლებში ${N(R.length)} ტენდერი გამოაცხადა ↗</button></p>`);
    $('#oldbuy').onclick = () => WIN.open({ title: esc(t.buyer + ': 2017–2023'), w: 900, html: `<p class="dim small">${esc(OLD_NOTE)}</p>${oldTable(R.sort((a, b) => String(b.ann).localeCompare(a.ann)), 60)}` }); }); };
const _buyer9 = PAGES.buyer; PAGES.buyer = parts => { _buyer9(parts); const b = parts[1]; const t0 = D.T.find(t => t.buyer === b); if (!t0) return; const v = V();
  lazy('buyers').then(B => { const x = B && B[t0.buyer_code]; const h = v.querySelector('h1.pg'); if (x && h) h.insertAdjacentHTML('afterend', `<p class="dim small">${esc(x[0])}${x[1] ? ' · ' + esc(x[1]) : ''} · კოდი ${esc(t0.buyer_code)}</p>`); });
  oldGet().then(L => { const R = L.filter(x => (x.bcode && x.bcode === t0.buyer_code) || bnorm(x.buyer) === bnorm(b)).sort((a, c) => String(c.ann).localeCompare(a.ann)); if (!R.length) return;
    v.insertAdjacentHTML('beforeend', `<div class="glass panel">${qh(OLD_NOTE)}<h3>2017–2023 წლების ტენდერები ჩვენს კატეგორიებში (${N(R.length)})</h3>${oldTable(R, 40)}</div>`); }); };
const _comp9 = PAGES.company; PAGES.company = parts => { _comp9(parts); const c = D.cBy.get(parts[1]) || D.C.find(x => x.name === parts[1]); if (!c || !c.code) return; const v = V();
  oldGet().then(L => { const R = L.filter(t => (t.offs || []).some(o => KA_NAME(o[0]) === KA_NAME(c.name)) || t.wcode === c.code); if (!R.length) return; const w = R.filter(t => t.wcode === c.code || KA_NAME(t.winner) === KA_NAME(c.name));
    v.insertAdjacentHTML('beforeend', `<div class="glass panel">${qh(OLD_NOTE)}<h3>2017–2023: მონაწილეობდა ${N(R.length)}, მოიგო ${N(w.length)} (${M(w.reduce((s, t) => s + (t.con || 0), 0))})</h3>${oldTable(R.sort((a, b) => String(b.ann).localeCompare(a.ann)), 30)}</div>`); }); };

/* ---- brand page: first registrations by model (police) ---- */
const _brand9 = PAGES.brand; PAGES.brand = parts => { _brand9(parts); const k = parts[1]; const v = V();
  v.insertAdjacentHTML('beforeend', `<div class="glass panel pmods"><h3>მოდელები რეგისტრაციით</h3><div class="dim small">იტვირთება…</div></div>`);
  lazy('police_models').then(P => { const box = v.querySelector('.pmods'); if (!box) return; if (!P) { box.remove(); return; }
    const R = P.fr.filter(r => brandKey(r[1]) === k); if (!R.length) { box.querySelector('.dim').textContent = 'ამ ბრენდის პირველადი რეგისტრაცია მოდელებით არ ჩანს.'; return; }
    const qs = [...new Set(R.flatMap(r => Object.keys(r[3])))].sort(); const last4 = qs.slice(-4); const prev4 = qs.filter(q => last4.some(l => +l.slice(0, 4) - 1 === +q.slice(0, 4) && l.slice(4) === q.slice(4)));
    const sumQ = (r, Q) => Q.reduce((s, q) => s + (r[3][q] || 0), 0); const fleet = new Map(P.fleet.filter(r => brandKey(r[1]) === k).map(r => [r[0] + '|' + r[2], r[3]]));
    const M2 = new Map(); R.forEach(r => { const key = r[2]; const o = M2.get(key) || { m: key, ty: new Set(), a: 0, b: 0, all: 0, fl: 0 }; o.ty.add(r[0]); o.a += sumQ(r, last4); o.b += sumQ(r, prev4); o.all += Object.values(r[3]).reduce((s, x) => s + x, 0); o.fl += fleet.get(r[0] + '|' + r[2]) || 0; M2.set(key, o); });
    const L = [...M2.values()].sort((a, b) => b.a - a.a || b.all - a.all);
    box.innerHTML = `${qh('პირველადი რეგისტრაციები (police.ge) მოდელების მიხედვით: ბოლო 4 კვარტალი, წინა წლის იგივე კვარტლები და სულ 2017-დან. „პარკი“: ამჟამად რეგისტრირებული მანქანები ' + esc(P.fleet_date) + '-ის მდგომარეობით. ზოგ ჩანაწერს ტიპი არ აქვს, ისინი აქ არ ჩანს.')}<h3>მოდელები რეგისტრაციით</h3><div class="tablewrap" tabindex="0"><table class="data small"><thead><tr><th>მოდელი</th><th>ტიპი</th><th class="num">${esc(last4[0] || '')}–${esc(last4[last4.length - 1] || '')}</th><th class="num">წინა წელს</th><th class="num">სულ 2017-დან</th><th class="num">პარკი</th></tr></thead><tbody>${L.slice(0, 25).map(o => `<tr><td><b>${esc(o.m)}</b></td><td class="small dim">${esc([...o.ty].join(', '))}</td><td class="num">${N(o.a)}</td><td class="num">${N(o.b)}</td><td class="num">${N(o.all)}</td><td class="num">${o.fl ? N(o.fl) : '—'}</td></tr>`).join('')}</tbody></table></div>${L.length > 25 ? `<p class="dim small">+${N(L.length - 25)} მოდელი</p>` : ''}<p class="dim small">წყარო: police.ge, ლეპტოპის ექსპორტი 22 დეკ. ${N(Object.values(P.notype_q).reduce((s, x) => s + x, 0))} რეგისტრაციას ტიპი ჯერ არ აქვს და მხოლოდ ჯამშია.</p>`; }); };

/* ---- tender page: estimate in USD/EUR at announce date, contract lines and amendments ---- */
const _tender9 = PAGES.tender; PAGES.tender = parts => { _tender9(parts); const t = D.byNo.get(parts[1]); if (!t) return; const v = V();
  if (t.est && t.ann) lazy('rates').then(R => { if (!R) return; let d = String(t.ann).slice(0, 10), i = 0; while (!R[d] && i++ < 10) { const x = new Date(d); x.setDate(x.getDate() - 1); d = x.toISOString().slice(0, 10); } const r = R[d]; if (!r) return;
    const f = [...v.querySelectorAll('.facts > div, .facts dt, .facts span')].find(e => /სავარაუდო/.test(e.textContent)); const tgt = v.querySelector('.facts'); if (tgt && !v.querySelector('.fxline')) tgt.insertAdjacentHTML('afterend', `<p class="small dim fxline">${tipx('ეროვნული ბანკის ოფიციალური კურსი გამოცხადების დღეს (' + esc(fdate(d)) + '): 1 $ = ' + r[0] + ' ₾, 1 € = ' + r[1] + ' ₾.', 'სავარაუდო ღირებულება')} გამოცხადების დღის კურსით: ≈ ${N(Math.round(t.est / r[0]))} $ · ≈ ${N(Math.round(t.est / r[1]))} €</p>`); });
  lazy('contract_lines').then(C => { const E = C && C[t.no]; if (!E) return; const anchor = v.querySelector('.olp') || v.querySelector('.txc'); if (!anchor) return;
    anchor.insertAdjacentHTML('afterend', `<div class="glass panel">${qh('რა ჩაიწერა ხელშეკრულებაში (Claude-მა წაიკითხა ხელშეკრულება) და მისი ცვლილებები. სახელმწიფო ნომრები და VIN კოდები მოხსნილია.')}<h3>ხელშეკრულება ხაზებად (${N(E.length)})</h3>${E.map(([k, L, A]) => `<details class="btxt"><summary>${esc(k)} · ${N(L.length)} ხაზი${A.length ? ` · ${N(A.length)} ცვლილება` : ''}</summary>${L.length ? `<table class="data small"><thead><tr><th>პოზიცია</th><th>ბრენდი, მოდელი</th><th class="num">რაოდ.</th><th class="num">ფასი ცალზე</th><th class="num">სულ</th></tr></thead><tbody>${L.slice(0, 40).map(l => `<tr><td>${esc(l[0])}${l[1] ? `<div class="dim small">${esc(l[1])}</div>` : ''}</td><td>${esc([l[2], l[3]].filter(Boolean).join(' ') || '—')}${l[7] ? `<div class="dim small">${esc(l[7])}</div>` : ''}</td><td class="num">${l[4] != null ? N(l[4]) : '—'}</td><td class="num">${l[5] ? M(l[5]) : '—'}</td><td class="num">${l[6] ? M(l[6]) : '—'}</td></tr>`).join('')}</tbody></table>${L.length > 40 ? `<p class="dim small">+${N(L.length - 40)}</p>` : ''}` : ''}${A.length ? `<h5>ცვლილებები</h5><ul class="tspec">${A.map(a => `<li><b>${esc(fdate(a[0]) || '')}</b> ${esc(a[1])}</li>`).join('')}</ul><p class="dim small">ცვლილებების აღწერა Claude-ის ჩანაწერია, ინგლისურად.</p>` : ''}</details>`).join('')}</div>`); }); };

/* ---- research: what each research asked for ---- */
const _research9 = TSUB.research; TSUB.research = params => { _research9(params); if (!D._rdOn) return; const rl = $('#rlist'); if (!rl) return;
  lazy('research_items').then(RI => { if (!RI) return; const enh = () => rl.querySelectorAll('.rdi').forEach(d => { if (d.dataset.ri) return; d.dataset.ri = 1; const no = (d.querySelectorAll('span.dim.small')[1] || {}).textContent; const it = no && RI[no.trim()]; if (!it) return;
    d.insertAdjacentHTML('beforeend', `<ul class="tspec small">${it.slice(0, 4).map(i => `<li><b>${esc(i[0])}</b>${i[2] != null ? ` · ${N(i[2])} ${esc(i[3] || '')}` : ''}${i[4] && i[4].length ? `<div class="dim">${esc(i[4].slice(0, 3).join('; '))}</div>` : ''}</li>`).join('')}</ul>`); });
    enh(); new MutationObserver(enh).observe(rl, { childList: true, subtree: true }); }); };

/* ---- imports: months and countries (note 17) ---- */
const CTRY = { Russia: 'რუსეთი', Turkey: 'თურქეთი', China: 'ჩინეთი', Romania: 'რუმინეთი', Bulgaria: 'ბულგარეთი', Germany: 'გერმანია', Azerbaijan: 'აზერბაიჯანი', Turkmenistan: 'თურქმენეთი', Italy: 'იტალია', Greece: 'საბერძნეთი', Netherlands: 'ნიდერლანდები', Poland: 'პოლონეთი', Belgium: 'ბელგია', 'United Kingdom': 'გაერთიანებული სამეფო', Austria: 'ავსტრია', France: 'საფრანგეთი', Ukraine: 'უკრაინა', Belarus: 'ბელარუსი', Japan: 'იაპონია', 'Korea, Republic of': 'სამხრეთ კორეა', 'United Arab Emirates': 'არაბთა გაერთიანებული საამიროები', Cyprus: 'კვიპროსი', Spain: 'ესპანეთი', Kazakhstan: 'ყაზახეთი', 'United States': 'აშშ', India: 'ინდოეთი', Egypt: 'ეგვიპტე', 'Czech Republic': 'ჩეხეთი', Malta: 'მალტა', 'Hong Kong, SAR of China': 'ჰონკონგი', 'Lithuania (Lietuva)': 'ლიტვა', Armenia: 'სომხეთი', Iran: 'ირანი', Thailand: 'ტაილანდი', Switzerland: 'შვეიცარია', Sweden: 'შვედეთი', Uzbekistan: 'უზბეკეთი', Finland: 'ფინეთი', 'Taiwan, Province of China': 'ტაივანი', Israel: 'ისრაელი', Latvia: 'ლატვია', Serbia: 'სერბეთი', Hungary: 'უნგრეთი', Slovenia: 'სლოვენია', Denmark: 'დანია', Slovakia: 'სლოვაკეთი', Singapore: 'სინგაპური', 'Viet Nam': 'ვიეტნამი', Croatia: 'ხორვატია', Canada: 'კანადა', Kuwait: 'ქუვეითი', Moldova: 'მოლდოვა', Portugal: 'პორტუგალია', Estonia: 'ესტონეთი', Ireland: 'ირლანდია', Norway: 'ნორვეგია', Kyrgyzstan: 'ყირგიზეთი', Malaysia: 'მალაიზია', Indonesia: 'ინდონეზია', Mexico: 'მექსიკა', Australia: 'ავსტრალია', Pakistan: 'პაკისტანი', 'South Africa': 'სამხრეთ აფრიკა', Brazil: 'ბრაზილია', 'Saudi Arabia': 'საუდის არაბეთი', Luxembourg: 'ლუქსემბურგი' };
const ctry = c => CTRY[c] || c;
const MON = ['იან', 'თებ', 'მარ', 'აპრ', 'მაი', 'ივნ', 'ივლ', 'აგვ', 'სექ', 'ოქტ', 'ნოე', 'დეკ'];
const _imports4 = PAGES.imports;
PAGES.imports = (parts, params = {}) => {
  _imports4(parts, params); const v = V(); const w = v.querySelector('.imp-wait'); v.querySelectorAll('.banner.ph').forEach(b => { if (/ქვეყნების ჭრილი და თვეები/.test(b.textContent) && !b.closest('.imp-wait')) b.remove(); });
  if (!w) return; w.innerHTML = '<div class="dim">თვეები და ქვეყნები იტვირთება…</div>';
  lazy('imports_detail').then(X => { if (!X) { w.innerHTML = '<div class="dim">ფაილი ვერ ჩაიტვირთა.</div>'; return; }
    const I = impStats(); const sel = I.lines.find(l => l.k === params.line) || I.lines[0]; const hs = sel.hs.filter(h => X.m[h]); if (!hs.length) { w.remove(); return; }
    const h = hs.includes(params.hs) ? params.hs : hs[0]; const nm = hsName({ hs: h, name: (X.heads[h] || [])[0] }); const pcs = (X.heads[h] || [])[1];
    const M0 = X.m[h].slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const last = M0[M0.length - 1]; const ly = last[0];
    const last24 = M0.slice(-24);
    const byY = (y, i) => M0.filter(r => r[0] === y).reduce((s, r) => s + (r[i] || 0), 0);
    const P = (X.p[h] || []); const ys = [...new Set(P.map(r => r[0]))].sort(); const py = ys[ys.length - 2] || ly; const yy = params.cy && ys.includes(+params.cy) ? +params.cy : ly;
    const top = P.filter(r => r[0] === yy).sort((a, b) => b[2] - a[2]); const tsum = top.reduce((s, r) => s + r[2], 0);
    const prevOf = c => (P.find(r => r[0] === yy - 1 && r[1] === c) || [])[2];
    w.innerHTML = `${qh('საქსტატის იმპორტი თვეების და ქვეყნების მიხედვით, 4-ნიშნა საბაჟო პოზიციით. ' + ly + ' წელი ' + MON[last[1] - 1] + '-ით მთავრდება. ქვეყანა: საიდან შემოვიდა საქონელი (საქსტატის პარტნიორი ქვეყანა). ცალი მხოლოდ 8429, 8430, 8701, 8704 და 8705 პოზიციებზეა.')}<h3>თვეები და ქვეყნები: ${esc(sel.l)}</h3>
      <div class="chips" role="group" aria-label="პოზიცია">${hs.map(x => `<a class="chip${x === h ? ' chipsel' : ''}" href="${link('/imports', { line: sel.k, hs: x })}"${x === h ? ' aria-current="true"' : ''}>${esc(hsName({ hs: x, name: (X.heads[x] || [])[0] }))}</a>`).join('')}</div>
      <div class="grid2"><div><h4>ბოლო 24 თვე, ${esc(nm)}</h4>${colChart(last24.map(r => ({ l: MON[r[1] - 1] + (r[1] === 1 ? ' ' + String(r[0]).slice(2) : ''), v: r[2], hl: r[0] === ly })), { fmt: v => D1(v / 1e6).replace(',0', ''), unit: 'მლნ $', lHead: 'თვე', vHead: 'იმპორტი, $' })}
        <p class="sentence">${ly} (${MON[last[1] - 1]}-მდე): ${USD(byY(ly, 2))}${pcs ? `, ${N(byY(ly, 4))} ცალი` : ''}. იგივე თვეები ${ly - 1}-ში: ${USD(M0.filter(r => r[0] === ly - 1 && r[1] <= last[1]).reduce((s, r) => s + r[2], 0))}.</p></div>
      <div><h4>საიდან შემოდის, ${yy}${yy === ly ? ` (${MON[last[1] - 1]}-მდე)` : ''}</h4><div class="chips">${ys.slice(-4).map(y => `<a class="chip${y === yy ? ' chipsel' : ''}" href="${link('/imports', { line: sel.k, hs: h, cy: y })}">${y}</a>`).join('')}</div>
        <div class="tablewrap" tabindex="0"><table class="data"><thead><tr><th>ქვეყანა</th><th class="num">$</th><th class="num">წილი</th><th class="num">${yy - 1}-თან</th>${pcs ? '<th class="num">ცალი</th><th class="num">$ ცალზე</th>' : ''}</tr></thead><tbody>${top.slice(0, 12).map(r => `<tr><td>${esc(ctry(r[1]))}</td><td class="num">${USD(r[2])}</td><td class="num">${share(r[2], tsum)}</td><td class="num">${yy === ly ? '<span class="dim small">ნაწ. წელი</span>' : chgS(chg(r[2], prevOf(r[1])))}</td>${pcs ? `<td class="num">${r[4] ? N(r[4]) : '—'}</td><td class="num">${r[4] ? USD(r[2] / r[4]) : '—'}</td>` : ''}</tr>`).join('')}</tbody></table></div>${top.length > 12 ? `<p class="dim small">+${N(top.length - 12)} ქვეყანა, ${share(top.slice(12).reduce((s, r) => s + r[2], 0), tsum)}</p>` : ''}</div></div>
      <p class="dim small">წყარო: საქსტატი, იმპორტი, იან. 2017 – ოქტ. 2026, ლეპტოპის ექსპორტი 22 დეკ. თანხა აშშ დოლარში, საბაჟო ღირებულება. 8716 (მისაბმელები) ახლა ერთხელ ითვლება; ადრე ორჯერ იყო.</p>`;
  });
};



/* ---- painted speakeasy entrance (Dec 21, Gio: "when everything is ready we will put all of it on site").
   Set ENTRANCE = false to go back to the plain GT logo entry above. Files: /ent/ent.js, /ent/ent.css, /ent/people.js,
   loaded only when the entrance is shown; videos and pictures stay on the design storage (Higgsfield) and load scene by scene. ---- */
const ENTRANCE = 'glass'; // 'glass' = black canvas, logo, liquid glass PIN (Gio, Dec 22) · 'painted' = the speakeasy · 'plain' = GT logo entry
if (ENTRANCE === 'painted') {
  const TABR = ['#/tenders', '#/vehicles', '#/companies', '#/imports', '#/news'];
  const plainOpen = ENTRY.open;
  const addCss = h => { if (!document.querySelector(`link[href="${h}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; document.head.append(l); } };
  const addJs = s => new Promise((ok, no) => { if (document.querySelector(`script[src="${s}"]`)) return ok(); const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = no; document.head.append(e); });
  let entP = null;
  const loadEnt = () => entP || (entP = (addCss('https://fonts.googleapis.com/css2?family=Noto+Serif+Georgian:wght@600;800&display=swap'), addCss('/ent/ent.css'), addJs('/ent/people.js').then(() => addJs('/ent/ent.js'))));
  const syncL = () => document.querySelectorAll('[data-ui-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.uiLang === LANG.get())));
  const site = on => { const a = $('#app'); if (on) { a.removeAttribute('aria-hidden'); a.inert = false; } else { a.setAttribute('aria-hidden', 'true'); a.inert = true; } };
  const BB = { ka: ['ბარი', 'სურათის ჩამოშვება: ბარში დაბრუნება'], en: ['Bar', 'Lower the painting: back to the bar'] };
  const barBtn = () => {
    if (sessionStorage.getItem('gta-in') !== '1') return;
    let b = document.getElementById('barBtn'); const L = LANG.get() === 'en' ? 'en' : 'ka';
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'barBtn'; b.className = 'iconbtn barbtn'; const h = document.querySelector('.hicons'); if (!h) return; h.insertBefore(b, h.querySelector('.langsw')); b.onclick = () => { site(false); loadEnt().then(() => window.GTENT.lower(opts())).catch(() => site(true)); }; }
    b.title = BB[L][1]; b.setAttribute('aria-label', BB[L][1]);
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l-1 8a4 4 0 0 1-8 0z M12 15v5 M8 21h8 M7.6 7h8.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg><span>${BB[L][0]}</span>`;
  };
  const opts = () => ({
    lang: LANG.get(),
    setLang: l => { LANG.set(l); syncL(); barBtn(); if (D.T && D.T.length) render(); },
    check: async pin => { const h = await sha('gta:' + pin); const hit = PINS.find(p => p.h === h); if (hit) sessionStorage.setItem('gta-level', hit.level); return !!hit; },
    passed: () => sessionStorage.setItem('gta-in', '1'),
    go: i => { if (location.hash === TABR[i]) render(); else location.hash = TABR[i]; },
    done: () => { site(true); barBtn(); const f = document.querySelector('#view h1, #view a, #view button'); if (f && f.focus) f.focus({ preventScroll: true }); }
  });
  ENTRY.open = function () { site(false); loadEnt().then(() => window.GTENT.start(opts())).catch(() => { site(true); plainOpen(); }); };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-ui-lang]')) setTimeout(barBtn, 0); });
  barBtn();
}

/* ---- Gio's notes Dec 22: 6 (deeper button only where it opens something new), 7 (no data line), 8 (no footer text; links in a ? menu) ---- */
{
  // 6: the tip's "go deeper" button stays only where it opens a different window (a company), otherwise it is gone
  const _open6 = TIP.open;
  TIP.open = function (el, imm) {
    _open6.call(TIP, el, imm);
    const p = TIP.stack[TIP.stack.length - 1]; if (!p) return; const b = p.querySelector('.tipdeep'); if (!b) return;
    const html = p.innerHTML; const co = el.dataset.tipc || (html.match(/#\/company\/([^"]+)"/) || [])[1];
    if (co) b.textContent = 'კომპანიის ფანჯარა ↗'; else b.remove();
  };
  // 7: the "data is fresh" line goes; the dates move into the ? menu
  const db = document.getElementById('databar'); if (db) { db.hidden = true; db.style.display = 'none'; }
  // 8: footer text goes; its links and buttons move into a small ? menu in the header
  const foot = document.querySelector('footer.foot'); const hi = document.querySelector('.hicons');
  if (foot && hi) {
    const wrap = document.createElement('div'); wrap.className = 'qmenu';
    wrap.innerHTML = `<button type="button" class="iconbtn qbtn" aria-expanded="false" aria-haspopup="true" title="დახმარება და ბმულები" aria-label="დახმარება და ბმულები">?</button><div class="qpanel" hidden role="menu"><div class="qtitle">GT Analyst · სატესტო ვერსია</div><div class="qlinks"></div><div class="qfresh dim small"></div><div class="qmarks dim small">ყოველ ბლოკს აქვს წყარო, თარიღი და ნიშანი: <span class="mk confirmed">დადასტურებული</span> <span class="mk proposed">შემოთავაზებული</span> <span class="mk weak">სუსტი</span></div></div>`;
    const L = wrap.querySelector('.qlinks'); foot.querySelectorAll('a, button').forEach(x => { x.setAttribute('role', 'menuitem'); L.appendChild(x); });
    hi.insertBefore(wrap, hi.querySelector('.langsw')); foot.hidden = true; foot.style.display = 'none';
    const btn = wrap.querySelector('.qbtn'), pan = wrap.querySelector('.qpanel');
    const fresh = () => { const sd = (D.manifest || {}).source_dates || {}; wrap.querySelector('.qfresh').innerHTML = `მონაცემები: ტენდერები ${esc(fdate(sd.reader_export || '2026-12-19'))} · რეესტრი 2026 Q3-მდე · იმპორტი ოქტ. 2026-მდე · სიახლეები ${esc(fdate(sd.news || '2026-12-19'))}`; };
    const shut = () => { pan.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.onclick = e => { e.stopPropagation(); const on = pan.hidden; pan.hidden = !on; btn.setAttribute('aria-expanded', String(on)); if (on) fresh(); };
    pan.addEventListener('click', e => { if (e.target.closest('a')) shut(); });
    document.addEventListener('click', e => { if (!pan.hidden && !wrap.contains(e.target)) shut(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pan.hidden) { shut(); btn.focus(); } });
    window.addEventListener('hashchange', shut);
  }
}

/* ---- glass entrance (Gio, Dec 22): "forget about all this pirosmani staff and just have our handpainted black canvas,
   and GT logo, ENG/GEO and PIN liquid glass, all fade in". Canvas = the design channel's settled black canvas (Higgsfield). ---- */
if (ENTRANCE === 'glass') {
  const CANVAS = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3JoiuNEC7PIDZ49SCfof1xGtUug/98cbf2b4-4103-4303-aa86-80caaeae68ca.jpg';
  const GX = { ka: { pin: 'შეიყვანეთ პინი', wrong: 'პინი არასწორია, სცადეთ თავიდან', ok: 'მობრძანდით', digit: 'ციფრი' }, en: { pin: 'Enter your PIN', wrong: 'Wrong PIN, try again', ok: 'Welcome', digit: 'digit' } };
  const gx = () => GX[LANG.get() === 'en' ? 'en' : 'ka'];
  const syncL = () => document.querySelectorAll('[data-ui-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.uiLang === LANG.get())));
  ENTRY.door = function () {
    const e = ENTRY.el(); e.classList.add('glassent'); e.classList.remove('intro', 'intro-done'); const L = LANG.get();
    e.innerHTML = `<div class="gl-canvas" aria-hidden="true"></div><div class="gl-stage">
      <img class="gl-logo" src="/assets/gt-group-logo.png" alt="GT Group" width="427" height="408">
      <div class="gl-glass" role="group" aria-label="GT Analyst">
        <div class="gl-lang" role="group" aria-label="ენა / language"><button type="button" data-gl="ka" lang="ka" aria-pressed="${L !== 'en'}">GEO</button><i aria-hidden="true"></i><button type="button" data-gl="en" lang="en" aria-pressed="${L === 'en'}">ENG</button></div>
        <div class="gl-pin">${[1, 2, 3, 4].map(i => `<input type="password" inputmode="numeric" autocomplete="off" maxlength="1" pattern="[0-9]*" aria-label="${gx().digit} ${i}">`).join('')}</div>
        <p class="gl-msg" id="glmsg" aria-live="polite">${gx().pin}</p>
      </div></div>`;
    const cv = e.querySelector('.gl-canvas'); const im = new Image(); im.onload = () => { cv.style.backgroundImage = `url(${CANVAS})`; cv.classList.add('on'); }; im.onerror = () => cv.classList.add('on'); im.src = CANVAS;
    setTimeout(() => cv.classList.add('on'), 1800);
    requestAnimationFrame(() => e.classList.add('gl-in'));
    const ins = [...e.querySelectorAll('.gl-pin input')]; const msg = e.querySelector('#glmsg');
    const relabel = () => { const t = gx(); msg.textContent = msg.classList.contains('bad') ? t.wrong : t.pin; ins.forEach((x, i) => x.setAttribute('aria-label', `${t.digit} ${i + 1}`)); };
    e.querySelectorAll('[data-gl]').forEach(b => b.onclick = () => { LANG.set(b.dataset.gl); syncL(); e.querySelectorAll('[data-gl]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.gl === LANG.get()))); relabel(); ins[0].focus(); });
    const check = async () => {
      const code = ins.map(x => x.value).join(''); let hit = null; try { const h = await sha('gta:' + code); hit = PINS.find(p => p.h === h); } catch (er) { hit = null; }
      const g = e.querySelector('.gl-glass');
      if (!hit) { g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); msg.classList.add('bad'); msg.textContent = gx().wrong; ins.forEach(x => x.value = ''); ins[0].focus(); clearTimeout(ENTRY._t); ENTRY._t = setTimeout(() => { msg.classList.remove('bad'); msg.textContent = gx().pin; }, 1800); return; }
      ins.forEach(x => x.value = ''); msg.classList.remove('bad'); msg.textContent = gx().ok; g.classList.add('ok'); sessionStorage.setItem('gta-level', hit.level);
      await ENTRY.wait(550); e.classList.add('gl-out'); await ENTRY.wait(450); e.classList.remove('glassent', 'gl-in', 'gl-out'); ENTRY.close();
    };
    ins.forEach((inp, i) => {
      inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(-1); if (inp.value && i < 3) ins[i + 1].focus(); if (ins.every(x => x.value)) check(); };
      inp.onkeydown = ev => { if (ev.key === 'Backspace' && !inp.value && i > 0) { ins[i - 1].focus(); ins[i - 1].value = ''; } };
      inp.onpaste = ev => { const d = (ev.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 4); if (d.length === 4) { ev.preventDefault(); d.split('').forEach((c, j) => ins[j].value = c); check(); } };
    });
    setTimeout(() => ins[0].focus({ preventScroll: true }), 900);
  };
  ENTRY.walk = ENTRY.door; ENTRY.doorman = ENTRY.door;
}

/* ---- note 5 (Dec 22): sort and filter on every column, in every sheet of this kind (table.data) ---- */
{
  const SKIP = ['lib2', 'cmp', 'cmpt', 'nosort'];
  const SAVED = new Map(); // per page + header: { col, dir, f: {col: text|[min,max]} }
  const txt = c => (c ? c.textContent : '').replace(/\s+/g, ' ').trim();
  const num = s => { if (s == null) return NaN; let t = String(s).replace(/[\s\u00a0\u202f]/g, ''); const m = t.match(/-?\d+(?:[.,]\d+)?/); if (!m) return NaN; let v = parseFloat(m[0].replace(',', '.')); if (/მლრდ|bn/i.test(t)) v *= 1e9; else if (/მლნ|m₾|mln|million/i.test(t)) v *= 1e6; else if (/ათ\.?|ათას|k₾/i.test(t)) v *= 1e3; return v; };
  const cellVal = (tr, i) => { const c = tr.cells[i]; if (!c) return ''; return c.dataset.v != null ? c.dataset.v : txt(c); };
  const isTotal = tr => /^(სულ|ჯამი|total|სულ ერთად)\b/i.test(txt(tr.cells[0]));
  function enhance(t) {
    if (t._srt || SKIP.some(k => t.classList.contains(k)) || !t.tHead || !t.tBodies[0]) return;
    const body = t.tBodies[0]; const rows = [...body.rows];
    if (rows.length < 4 || rows.some(r => [...r.cells].some(c => c.colSpan > 1 || c.rowSpan > 1))) return;
    const hr = t.tHead.rows[t.tHead.rows.length - 1]; if (!hr || [...hr.cells].some(c => c.colSpan > 1)) return;
    t._srt = true; const heads = [...hr.cells]; const N0 = rows.filter(r => !isTotal(r));
    const kind = heads.map((h, i) => { if (h.classList.contains('num')) return 'n'; const vals = N0.slice(0, 40).map(r => cellVal(r, i)).filter(Boolean); if (!vals.length) return 'x'; const nn = vals.filter(v => !isNaN(num(v)) && /^[\d\s\u00a0\u202f.,%₾$€\-–/+<>]+|\d/.test(v) && v.replace(/[^\d]/g, '').length >= v.replace(/[\s\u00a0]/g, '').length * 0.4).length; return nn >= vals.length * 0.7 ? 'n' : 't'; });
    const key = location.hash.split('?')[0] + '|' + heads.map(txt).join('|');
    const st = SAVED.get(key) || { col: -1, dir: 0, f: {} }; SAVED.set(key, st);
    const bar = document.createElement('div'); bar.className = 'tfbar'; bar.hidden = true;
    const wrap = t.closest('.tablewrap, .sheetwrap') || t; wrap.parentNode.insertBefore(bar, wrap);
    heads.forEach((h, i) => {
      if (kind[i] === 'x' && !txt(h)) return;
      h.classList.add('srt'); h.setAttribute('aria-sort', 'none');
      const fb = document.createElement('button'); fb.type = 'button'; fb.className = 'tfbtn'; fb.title = 'ფილტრი: ' + txt(h); fb.setAttribute('aria-label', 'ფილტრი: ' + txt(h));
      fb.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3h11l-4.2 5v4.3l-2.6 1.2V8z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
      h.appendChild(fb);
      fb.onclick = e => { e.stopPropagation(); pop(i, fb); };
      h.addEventListener('click', e => { if (e.target.closest('a, button, .tipt, .qh, input, select')) return; st.dir = st.col === i ? -st.dir : (kind[i] === 'n' ? -1 : 1); st.col = i; apply(); });
    });
    function pop(i, anchor) {
      document.querySelectorAll('.tfpop').forEach(x => x.remove());
      const p = document.createElement('div'); p.className = 'tfpop'; const cur = st.f[i];
      if (kind[i] === 'n') p.innerHTML = `<b>${esc(txt(heads[i]))}</b><div class="tfr"><input type="number" step="any" placeholder="მინ." value="${cur ? esc(cur[0] ?? '') : ''}" aria-label="მინიმუმი"><input type="number" step="any" placeholder="მაქს." value="${cur ? esc(cur[1] ?? '') : ''}" aria-label="მაქსიმუმი"></div>`;
      else { const vals = new Map(); N0.forEach(r => { const v = cellVal(r, i); if (v) vals.set(v, (vals.get(v) || 0) + 1); }); const top = [...vals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
        p.innerHTML = `<b>${esc(txt(heads[i]))}</b><input type="search" placeholder="შეიცავს…" value="${cur ? esc(cur) : ''}" aria-label="ფილტრის ტექსტი">${vals.size > 1 && vals.size <= 60 ? `<div class="tfvals">${top.map(([v, n]) => `<button type="button" data-v="${esc(v)}">${esc(v.slice(0, 40))} <span class="dim">${n}</span></button>`).join('')}</div>` : ''}`; }
      p.insertAdjacentHTML('beforeend', `<div class="tfr2"><button type="button" class="btn small tfclr">გასუფთავება</button><button type="button" class="btn small tfok">კარგი</button></div>`);
      document.body.appendChild(p); const r = anchor.getBoundingClientRect(); p.style.top = (r.bottom + 6) + 'px'; p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.left - 10)) + 'px';
      const ins = [...p.querySelectorAll('input')]; ins[0].focus();
      const read = () => { if (kind[i] === 'n') { const a = ins[0].value, b = ins[1].value; st.f[i] = a === '' && b === '' ? undefined : [a === '' ? null : +a, b === '' ? null : +b]; } else st.f[i] = ins[0].value.trim() || undefined; if (st.f[i] === undefined) delete st.f[i]; apply(); };
      ins.forEach(x => { x.oninput = read; x.onkeydown = e => { if (e.key === 'Enter' || e.key === 'Escape') p.remove(); }; });
      p.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { ins[0].value = b.dataset.v; read(); });
      p.querySelector('.tfclr').onclick = () => { delete st.f[i]; ins.forEach(x => x.value = ''); apply(); p.remove(); };
      p.querySelector('.tfok').onclick = () => p.remove();
      setTimeout(() => { const off = e => { if (!p.contains(e.target)) { p.remove(); document.removeEventListener('pointerdown', off, true); } }; document.addEventListener('pointerdown', off, true); }, 0);
    }
    function apply() {
      const all = [...body.rows]; const tot = all.filter(isTotal); let main = all.filter(r => !isTotal(r));
      if (st.col >= 0) { const i = st.col, d = st.dir; main.forEach((r, k) => { if (r._o == null) r._o = k; });
        main.sort((a, b) => { const x = cellVal(a, i), y = cellVal(b, i); if (kind[i] === 'n') { const p = num(x), q = num(y); if (isNaN(p) && isNaN(q)) return a._o - b._o; if (isNaN(p)) return 1; if (isNaN(q)) return -1; return (p - q) * d || a._o - b._o; } return (x.localeCompare(y, 'ka') * d) || a._o - b._o; });
        main.concat(tot).forEach(r => body.appendChild(r)); }
      let shown = 0; main.forEach(r => { const ok = Object.entries(st.f).every(([i, f]) => { const v = cellVal(r, +i); if (Array.isArray(f)) { const n = num(v); if (isNaN(n)) return false; return (f[0] == null || n >= f[0]) && (f[1] == null || n <= f[1]); } return v.toLowerCase().includes(String(f).toLowerCase()); }); r.hidden = !ok; if (ok) shown++; });
      heads.forEach((h, i) => { h.setAttribute('aria-sort', st.col === i ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'); h.classList.toggle('fon', st.f[i] !== undefined); });
      const fs = Object.entries(st.f); bar.hidden = !fs.length;
      bar.innerHTML = fs.length ? `<span class="dim small">${N(shown)} / ${N(main.length)} სტრიქონი</span>${fs.map(([i, f]) => `<button type="button" class="chip on" data-x="${i}">${esc(txt(heads[+i]))}: ${esc(Array.isArray(f) ? `${f[0] ?? '…'}–${f[1] ?? '…'}` : f)} ×</button>`).join('')}<button type="button" class="linkbtn small" data-x="all">ყველა ფილტრის მოხსნა</button>` : '';
      bar.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { if (b.dataset.x === 'all') st.f = {}; else delete st.f[b.dataset.x]; apply(); });
    }
    if (st.col >= 0 || Object.keys(st.f).length) apply();
  }
  const scan = root => (root || document).querySelectorAll('table.data').forEach(enhance);
  let tmo; new MutationObserver(() => { clearTimeout(tmo); tmo = setTimeout(() => scan(document), 120); }).observe(document.body, { childList: true, subtree: true });
}

/* ---- note 1 (Dec 22): what the tender asked for, shown openly (similar page card and every opened tender line), not behind a button ---- */
{
  const txBrief = (x, no) => {
    if (!x) return `<div class="dim small">ამ ტენდერის ტექსტი ჯერ არ გვაქვს.</div>`;
    const ka = KA(); const tr = (en, k) => ka && k ? k : en;
    const sum = x.request_summary ? `<p class="txsum">${esc(tr(x.request_summary, x.request_summary_ka))} ${ka && x.request_summary_ka ? MT : ''}</p>` : '';
    const its = (x.items || []).slice(0, 8).map(i => { const kind = tr(i.kind, i.kind_ka); const specs = (ka && i.specs_ka && i.specs_ka.length ? i.specs_ka : (i.specs || [])).slice(0, 3);
      return `<li><b>${esc(i.item || kind || '—')}</b>${i.quantity != null ? ` <span class="pill">${N(i.quantity)} ${esc(i.unit || '')}</span>` : ''}${kind && kind !== i.item ? ` <span class="dim small">${esc(kind)}</span>` : ''}${i.brand_named || i.model_named ? ` <span class="small">· დასახელებული: ${esc([i.brand_named, i.model_named].filter(Boolean).join(' '))}</span>` : ''}${specs.length ? `<div class="small txsp">${specs.map(esc).join(' · ')}</div>` : ''}</li>`; }).join('');
    const more = (x.items || []).length > 8 ? `<div class="dim small">+${N(x.items.length - 8)} პოზიცია</div>` : '';
    const tk = Object.entries(x.terms || {}).filter(([, v]) => v).slice(0, 4).map(([k, v]) => `<span class="chip">${esc(TERM_KA[k] || k.replace(/_/g, ' '))}: ${esc(String(tr(v, (x.terms_ka || {})[k])).slice(0, 60))}</span>`).join('');
    const nc = (x.complaints || []).filter(c => !c.about || c.about === 'this tender').length;
    return `${sum}${its ? `<ul class="txitems">${its}</ul>${more}` : ''}${tk ? `<div class="chips tight">${tk}</div>` : ''}<div class="txmore"><button type="button" class="linkbtn small" data-txo="${esc(no)}">სრულად: პირობები, შემსყიდველის ტექსტი${nc ? `, საჩივრები (${nc})` : ', საჩივრები'} ↗</button></div>`;
  };
  const fill = root => (root || document).querySelectorAll('[data-txp]:not([data-txd])').forEach(el => { el.dataset.txd = 1; const no = el.dataset.txp; txGet(no).then(x => { el.classList.remove('dim'); el.innerHTML = txBrief(x, no); }); });
  const box = no => `<section class="txopen"><h5>რა მოითხოვეს ${qh('შემსყიდველის მოთხოვნა ტენდერის დოკუმენტებიდან: რას ყიდულობენ, რამდენს, რა მახასიათებლებით. სრული ტექსტი, პირობები და საჩივრები: ღილაკი ქვემოთ.')}</h5><div class="dim small" data-txp="${esc(no)}">იტვირთება…</div></section>`;
  // every opened tender line (tFull) shows it at the top
  const _tF14 = tFull; tFull = t => { const h = _tF14(t).replace(/<button class="linkbtn" data-txo="[^"]*">რა მოითხოვეს და საჩივრები ↗<\/button>/, ''); return box(t.no) + h; };
  // similar page: the my-tender card shows it right under the title
  const _sim14 = TSUB.similar; TSUB.similar = params => { _sim14(params); const c = V().querySelector('#smine .mycard'); if (!c) return; c.querySelectorAll('p > [data-txo]').forEach(b => b.parentElement.remove()); fill(c); };
  let tm; new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(() => fill(document), 60); }).observe(document.body, { childList: true, subtree: true });
}

/* ---- note 3 (Dec 22): Companies in two tabs: tender reports and other data reports ---- */
{
  const ICO = k => (CSQ.find(x => x[0] === k) || [])[4] || '';
  const TABS = {
    tender: { l: 'ტენდერების ანგარიშები', d: 'ტენდერების მონაცემებიდან: ვინ იგებს, ვინ მონაწილეობს, ვინ ყიდულობს, ვინ ვის ეჯიბრება.',
      sq: [['board', '#/companies/board', 'ვინ იგებს', 'ლიდერები წლით და კატეგორიით'], ['list', '#/companies/list', 'კომპანიების სია', 'ყველა მონაწილე და გამარჯვებული, ძიებით'], ['buyers', '#/buyers', 'შემსყიდველები', 'ვინ რას ყიდულობს და ვის ირჩევს'], ['h2h', '#/h2h', 'პირისპირ შედარება', 'ორი ან მეტი კომპანია გვერდიგვერდ'], ['history', '#/tenders/history', '2017–2023 ტენდერები', 'პორტალის ფაქტები, ჩვენ არ წაგვიკითხავს']] },
    other: { l: 'სხვა მონაცემების ანგარიშები', d: 'ტენდერების გარეთ: საჯარო რეესტრები, ფინანსური ანგარიშგება, კომპანიების ხე, რეგისტრაციები, სიახლეები.',
      sq: [['gt', '#/report/gt', 'GT Group: პროფილი', 'კომპანიების ხე, ფინანსები, ბრენდები, ტენდერები'], ['tegeta', '#/report/tegeta', 'თეგეტა: პროფილი', 'მთავარი კონკურენტის ჯგუფი'], ['reports', '#/reports', 'ყველა ანგარიში და პროფილი', 'Detective-ის 1 027 პროფილი: კომპანიები, ბრენდები, ჯგუფები'], ['brands', '#/brands', 'ბრენდები', 'ვინ რა ბრენდით მონაწილეობს, რეგისტრაციები']] }
  };
  const icoOf = k => ICO(k) || (k === 'history' ? '<path d="M12 7v5l3 2 M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5" fill="none" stroke="currentColor" stroke-width="1.5"/>' : '<path d="M4 20V10l8-6 8 6v10z M9 20v-5h6v5" fill="none" stroke="currentColor" stroke-width="1.5"/>');
  const _co15 = PAGES.companies;
  PAGES.companies = (parts, params = {}) => {
    if (parts[1]) return _co15(parts, params);
    const tab = params.tab === 'other' ? 'other' : 'tender'; const T = TABS[tab];
    V().innerHTML = crumbs(['მთავარი', '#/'], ['კომპანიები და კონკურენცია']) + `<h1 class="pg">კომპანიები და კონკურენცია</h1>
      <div class="ctabs" role="tablist" aria-label="ანგარიშების ტიპი">${Object.entries(TABS).map(([k, x]) => `<a role="tab" href="${link('/companies', k === 'other' ? { tab: 'other' } : {})}" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}">${esc(x.l)}</a>`).join('')}</div>
      <p class="lead">${esc(T.d)}</p>
      <section aria-label="${esc(T.l)}"><div class="squares">${T.sq.map(([k, h, l, d], i) => `<a class="glass square" href="${h}"><span class="sqn">${i + 1}</span>${sqIco(icoOf(k))}<b>${esc(l)}</b><span class="dim small">${esc(d)}</span></a>`).join('')}</div></section>`;
  };
}

/* ---- note 4 (Dec 22): company profiles redone: company tree, infographics, carousels ("like really redo").
   Group reports (#/report/gt, #/report/tegeta) and every Detective profile (#/profile/...) use the same design. ---- */
{
  const MD = new Map(); const mdGet = f => MD.get(f) || (MD.set(f, fetch('/data/' + f, { cache: 'no-cache' }).then(x => x.ok ? x.text() : '').catch(() => '')), MD.get(f));
  const splitH = (txt, lv) => { const re = new RegExp('^' + '#'.repeat(lv) + ' (.*)$', 'gm'); const out = []; let m, last = null; while ((m = re.exec(txt))) { if (last) last.body = txt.slice(last.at, m.index); last = { title: m[1].trim(), at: m.index + m[0].length }; out.push(last); } if (last) last.body = txt.slice(last.at); return out; };
  const tables = body => { const out = []; let cur = null; body.split('\n').forEach(l => { if (/^\s*\|/.test(l)) { const cells = l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()); if (cells.every(c => /^:?-{2,}:?$/.test(c))) return; if (!cur) { cur = { head: cells, rows: [] }; out.push(cur); } else cur.rows.push(cells); } else cur = null; }); return out; };
  const bullets = body => body.split('\n').filter(l => /^\s*-\s+/.test(l)).map(l => l.replace(/^\s*-\s+/, '').trim()).filter(Boolean);
  const paras = body => body.split(/\n\s*\n/).map(p => p.trim()).filter(p => p && !/^[|#-]/.test(p) && !/^\*\*/.test(p));
  const sec = (S, re) => S.find(s => re.test(s.title));
  const NONMONEY = l => /^(თანამშრომლები|employees|staff count|headcount|number of)/i.test(String(l).trim()) || /კოეფიციენტ|ratio|%|რაოდენობა|ცალი|units/i.test(String(l));
  const MKW = { 'დადასტურებული': 'confirmed', 'confirmed': 'confirmed', 'სავარაუდო': 'proposed', 'proposed': 'proposed', 'სუსტი': 'weak', 'weak': 'weak' };
  // "(სავარაუდო; R2)" → a small mark with its sources
  const rich = s => esc(String(s).replace(/\*\*/g, '')).replace(/\((დადასტურებული|სავარაუდო|სუსტი|confirmed|proposed|weak);\s*([^)]*)\)/g, (m, k, src) => `<span class="mk ${MKW[k]}" title="წყაროები: ${src}">${esc(k)}</span>`);
  const n0 = s => { const v = parseFloat(String(s || '').replace(/[,\s]/g, '')); return isNaN(v) ? null : v; };
  const STK = { owner: ['მფლობელი', 'own'], parent: ['მშობელი', 'par'], active: ['მოქმედი', 'act'], joint: ['ერთობლივი', 'jnt'], unclear: ['გაურკვეველი', 'unc'], left: ['გასული', 'lft'], inactive: ['არააქტიური', 'ina'], abroad: ['საზღვარგარეთ', 'abr'], 'abroad-inactive': ['საზღვარგარეთ, არააქტიური', 'ina'], related: ['დაკავშირებული', 'rel'] };
  const LANES = [['active', 'მოქმედი კომპანიები'], ['joint', 'ერთობლივი'], ['abroad', 'საზღვარგარეთ'], ['unclear', 'გაურკვეველი სტატუსი'], ['inactive', 'არააქტიური'], ['abroad-inactive', 'საზღვარგარეთ, არააქტიური'], ['left', 'გასული'], ['related', 'დაკავშირებული']];
  const ring = sh => { const v = n0(sh); return v == null ? '<span class="dring empty" title="წილი უცნობია">?</span>' : `<span class="dring" style="--p:${Math.max(0, Math.min(100, v))}" title="წილი ${v}%"><b>${v % 1 ? v.toFixed(1) : v}%</b></span>`; };
  const car = (id, items, cls = '') => items.length ? `<div class="dcar ${cls}" data-car="${id}"><button type="button" class="dcb prev" aria-label="წინა">‹</button><div class="dtrack" tabindex="0">${items.join('')}</div><button type="button" class="dcb next" aria-label="შემდეგი">›</button></div>` : '';
  const wireCar = root => root.querySelectorAll('.dcar').forEach(c => { const t = c.querySelector('.dtrack'); const upd = () => { c.querySelector('.prev').disabled = t.scrollLeft < 8; c.querySelector('.next').disabled = t.scrollLeft + t.clientWidth > t.scrollWidth - 8; }; c.querySelector('.prev').onclick = () => t.scrollBy({ left: -t.clientWidth * .85, behavior: 'smooth' }); c.querySelector('.next').onclick = () => t.scrollBy({ left: t.clientWidth * .85, behavior: 'smooth' }); t.addEventListener('scroll', upd, { passive: true }); setTimeout(upd, 50); });
  const KL = { 'Revenue': 'შემოსავალი', 'Net profit': 'წმინდა მოგება', 'Total assets': 'სულ აქტივები', 'Equity': 'კაპიტალი', 'Employees': 'თანამშრომლები', 'Companies': 'კომპანიები' };
  const kpiCard = (l, v, s, cls = '') => `<div class="dkpi ${cls}"><div class="l">${esc(l)}</div><div class="v">${esc(v)}</div>${s ? `<div class="s">${esc(s)}</div>` : ''}</div>`;

  let TREEKIDS = new Map();
  // --- the company tree: owner chain on top, then lanes of companies by status; each card opens its own section
  function orgTree(rows, info) {
    if (!rows.length) return '';
    const byName = new Map(rows.map(r => [r.name, r])); const kids = new Map(); TREEKIDS = kids; rows.forEach(r => { if (r.owner && byName.has(r.owner)) { if (!kids.has(r.owner)) kids.set(r.owner, []); kids.get(r.owner).push(r); } });
    const roots = rows.filter(r => !r.owner || !byName.has(r.owner)); const chain = []; let top = roots.find(r => r.status === 'owner') || roots.find(r => r.status === 'parent') || roots[0];
    while (top) { chain.push(top); const k = (kids.get(top.name) || []); const next = k.find(x => x.status === 'parent'); if (!next) break; top = next; }
    const hub = chain[chain.length - 1]; const under = (kids.get(hub.name) || []).filter(r => !chain.includes(r)); const others = roots.filter(r => !chain.includes(r));
    const node = (r, cls = '') => { const st = STK[r.status] || [r.status || '—', 'unc']; const sub = kids.get(r.name) || []; const co = (D.C || []).find(c => c.code === r.code);
      return `<button type="button" class="dnode st-${st[1]} ${cls}" data-dn="${esc(r.name)}">${cls ? '' : ring(r.share)}<span class="dn-b"><b>${esc(r.name)}</b>${r.alt ? `<span class="dim small">${esc(r.alt)}</span>` : ''}<span class="dn-a small">${esc(r.act && !/^მითითებული არ არის|^not stated/i.test(r.act) ? r.act : '')}</span><span class="dn-m"><span class="dst">${esc(st[0])}</span>${r.code ? `<span class="dim small">${esc(r.code)}</span>` : ''}${co ? '<span class="pill">ტენდერები</span>' : ''}${sub.length && cls === '' ? `<span class="pill">+${sub.length} შვილობილი</span>` : ''}</span></span></button>`; };
    const lanes = LANES.map(([k, l]) => { const L = under.concat(others).filter(r => r.status === k || (k === 'unclear' && !STK[r.status])); return L.length ? `<div class="dlane"><div class="dlh"><span class="dst st-${(STK[k] || ['', 'unc'])[1]}">${esc(l)}</span> <span class="dim small">${N(L.length)}</span></div>${car('lane' + k, L.map(r => node(r)))}</div>` : ''; }).join('');
    return `<div class="dtree"><div class="dchain">${chain.map((r, i) => (i ? '<span class="dlink" aria-hidden="true"></span>' : '') + node(r, 'top')).join('')}</div><span class="dlink" aria-hidden="true"></span>${lanes}</div>`;
  }
  // --- finance: paired 2025 / 2024 bars per company statement
  function finCards(S) {
    const cards = []; let split = [];
    S.forEach(s => { const t = tables(s.body)[0]; if (!t || t.head.length < 3 || !/^\d{4}$/.test(t.head[1])) return; const [ent, kind] = s.title.split(/:\s*/);
      const rows = t.rows.filter(r => n0(r[1]) != null).slice(0, 7); if (!rows.length) return; const mx = Math.max(...rows.filter(r => !NONMONEY(r[0])).map(r => Math.max(Math.abs(n0(r[1]) || 0), Math.abs(n0(r[2]) || 0)))) || 1;
      const rev = rows.find(r => /^(შემოსავალი|Revenue)$/.test(r[0])); if (rev && !/კონსოლიდ|Consolid|ნახევარი|half|Balance|ბალანსი/i.test(s.title)) split.push({ l: ent, v: n0(rev[1]) * 1000, p: n0(rev[2]) * 1000 });
      cards.push(`<article class="dfin"><div class="dim small">${esc(kind || '')}</div><h4>${esc(ent)}</h4>${rows.map(r => { const a = n0(r[1]), b = n0(r[2]); const d = a != null && b ? (a - b) / Math.abs(b) * 100 : null;
        if (NONMONEY(r[0])) return `<div class="frow nm"><div class="fl">${esc(r[0])}</div><div class="fb dim small">${/თანამშრომ|employ|staff|headcount/i.test(r[0]) ? 'ადამიანი, არა ფული' : 'რაოდენობა, არა ფული'}</div><div class="fv"><b>${N(a)}</b>${b != null ? ` <span class="dim small">${N(b)}</span>` : ''}</div></div>`;
        return `<div class="frow"><div class="fl">${esc(r[0])}</div><div class="fb"><span class="b25" style="width:${Math.abs(a) / mx * 100}%"></span>${b != null ? `<span class="b24" style="width:${Math.abs(b) / mx * 100}%"></span>` : ''}</div><div class="fv"><b>${M(a * 1000)}</b>${d != null ? ` <span class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(0)}%</span>` : ''}</div></div>`; }).join('')}<div class="flg dim small"><span class="b25"></span>${esc(t.head[1])} <span class="b24"></span>${esc(t.head[2] || '')}</div></article>`); });
    split = split.sort((a, b) => b.v - a.v); const sm = split.reduce((x, r) => x + r.v, 0);
    const splitH = split.length > 1 ? `<div class="dsplit"><h4>შემოსავალი კომპანიებით, ${esc('2025')} <span class="dim small">თითოეულის საკუთარი ანგარიშგებით</span></h4><div class="sbar">${split.map((r, i) => `<span style="flex:${r.v};--h:${(i * 47) % 360}" title="${esc(r.l)}: ${M(r.v)}"></span>`).join('')}</div><div class="slist">${split.map((r, i) => `<div><i style="--h:${(i * 47) % 360}"></i>${esc(r.l)} <b>${M(r.v)}</b> <span class="dim small">${pct(r.v, sm)}</span>${r.p ? ` <span class="${r.v >= r.p ? 'up' : 'dn'} small">${r.v >= r.p ? '▲' : '▼'} ${Math.abs((r.v - r.p) / r.p * 100).toFixed(0)}%</span>` : ''}</div>`).join('')}</div></div>` : '';
    return { cards, splitH };
  }
  const cardsOf = (L, cls) => L.map(x => `<article class="dcard ${cls || ''}">${x}</article>`);
  const yearOf = s => (String(s).match(/\b(20[0-2]\d)\b/) || [])[1] || '';

  function dossier(p, txt, r) {
    const S = txt ? splitH(txt, 2) : []; const v = V(); const L = LANG.get();
    const sum = sec(S, /შეჯამება|Summary/); const sumT = sum ? tables(sum.body)[0] : null; const sumP = sum ? paras(sum.body)[0] : (L === 'en' ? p.summary : (p.summary_ka || p.summary));
    const kf = sum ? splitH(sum.body, 3).find(s => /ძირითადი ფაქტები|Key facts/.test(s.title)) : null; const ct = sum ? splitH(sum.body, 3).find(s => /კონტაქტები|contacts/i.test(s.title)) : null;
    const kpis = sumT ? sumT.rows.map(x => kpiCard(x[0], x[1], x[2])) : (p.kpi || []).map(([l, a, b]) => kpiCard(KL[l.replace(/ \d{4}$/, '')] ? KL[l.replace(/ \d{4}$/, '')] + (l.match(/ \d{4}$/) || [''])[0] : l, String(a).replace(/ m GEL/, ' მლნ ₾'), b));
    const ent = r && r.entity ? D.cBy.get(r.entity) : null; if (ent) kpis.push(kpiCard('ტენდერები საიტზე', `${N(ent.wins)} / ${N(ent.bids)}`, 'მოგება / შეთავაზება, 2024–2026', 'site'), kpiCard('მოგებული თანხა', M(ent.money), 'ტენდერებში, 2024–2026', 'site'));
    const treeS = sec(S, /კომპანიების ხე|Company tree/); const tt = treeS ? tables(treeS.body)[0] : null;
    const trows = tt ? tt.rows.map(x => ({ name: x[0], alt: x[1], code: x[2], owner: x[3], share: x[4], status: x[5], country: x[6], act: x[7] })) : (p.companies || []).map(c => ({ name: L === 'en' ? c.name : (c.name_ka || c.name), alt: L === 'en' ? c.name_ka : c.name, code: c.code, owner: c.parent ? '__root' : '', share: c.share, status: c.status, act: '' }));
    if (!tt && trows.length) { const root = trows.find(x => !x.owner); trows.forEach(x => { if (x.owner === '__root') x.owner = root ? root.name : ''; }); }
    const coS = sec(S, /^კომპანიები$|^Companies$/); const coSub = coS ? splitH(coS.body, 3).concat(...splitH(coS.body, 3).map(s => splitH(s.body, 4))) : [];
    const money = sec(S, /^ფული$|^Money$/); const fin = money ? finCards(splitH(money.body, 3)) : { cards: [], splitH: '' };
    const brS = sec(S, /^ბრენდები$|^Brands$/); const bt = brS ? tables(brS.body)[0] : null;
    const brandCards = bt ? bt.rows.map(x => { const bp = (DET().profiles || []).find(q => q.kind === 'brand' && q.name.toLowerCase() === x[0].toLowerCase()); const cat = bp && L !== 'en' ? ((bp.sections || []).find(s => s.title === 'კატეგორია') || {}).text_ka : null;
      return `<a class="dbrand" href="#/brand/${encodeURIComponent(brandKey(x[0]))}"><b>${esc(x[0])}</b><span class="small">${esc(cat || x[1])}</span><span class="dim small">${esc(x[2])}${x[3] ? ' · ' + esc(x[3]) + '-დან' : ''}</span>${x[5] ? `<span class="small dbs">${esc(x[5])}</span>` : ''}${x[6] ? `<span class="mk ${MKW[x[6]] || 'proposed'}">${esc(x[6])}</span>` : ''}</a>`; }) : (p.brands || []).map(b => `<a class="dbrand" href="#/brand/${encodeURIComponent(brandKey(b))}"><b>${esc(b)}</b></a>`);
    const stS = sec(S, /სახელმწიფო|public sector|tenders/i); const stB = stS ? bullets(stS.body).map(b => ({ y: yearOf(b), b })).sort((a, b) => (b.y || '0').localeCompare(a.y || '0')) : [];
    const dis = sec(S, /დავები|Disputes/), news = sec(S, /^სიახლეები$|^News$/), oq = sec(S, /ღია კითხვები|Open questions/), nr = sec(S, /არ წაკითხულა|Not read/), own = sec(S, /მფლობელები|Owners/), src = sec(S, /^წყაროები$|^Sources$/);
    const blist = (s, n = 12) => s ? bullets(s.body).slice(0, n) : [];
    const ownP = own ? paras(own.body)[0] : '';
    v.innerHTML = crumbs(['კომპანიები', link('/companies', { tab: 'other' })], ['ანგარიშები', '#/reports'], [r ? r.title : p.name]) + `
    <section class="dhero glass"><div class="dh-l"><div class="dim small">${esc(({ group: 'ჯგუფის პროფილი', company: 'კომპანიის პროფილი', brand: 'ბრენდის პროფილი' })[p.kind] || 'პროფილი')} · Detective · ${esc(r ? r.date : (p.date || ''))} ${mk('proposed')}</div><h1 class="pg">${esc(r ? r.company || p.name : p.name)}</h1>${sumP ? `<p class="lead">${rich(sumP)}</p>` : ''}
      <div class="chips">${ent ? `<a class="chip" href="#/company/${encodeURIComponent(ent.key)}">ტენდერები და ბაზარი საიტზე →</a>` : ''}<a class="chip" href="#dfull">სრული ტექსტი ↓</a>${r && Object.keys(r.files || {}).length > 1 ? `<span class="seg sm" role="group" aria-label="ენა">${Object.keys(r.files).map(l => `<button type="button" data-dl="${l}" aria-pressed="${l === (L === 'en' ? 'en' : 'ka')}">${l === 'ka' ? 'ქართ' : 'EN'}</button>`).join('')}</span>` : ''}</div></div>
      ${ct ? `<dl class="dcontact small">${(tables(ct.body)[0] || { rows: [] }).rows.filter(x => !/წყარო|Source/.test(x[0])).map(x => `<dt>${esc(x[0])}</dt><dd>${esc(x[1]).replace(/https?:\/\/[^\s,]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}</a>`)}</dd>`).join('')}</dl>` : ''}</section>
    ${kpis.length ? `<h2 class="dh">მთავარი ციფრები</h2>${car('kpi', kpis, 'kpis')}` : ''}
    ${trows.length ? `<h2 class="dh">კომპანიების ხე ${qh('ვინ ვის ფლობს. ზემოთ: მფლობელი და მშობელი კომპანია; ქვემოთ: შვილობილები სტატუსით. წრე: წილი პროცენტებში. დააჭირე კომპანიას: მისი ნაწილი ანგარიშიდან. ხალხის სახელები არ ჩანს.')}</h2>${ownP ? `<p class="small dim">${rich(ownP)}</p>` : ''}${orgTree(trows)}` : ''}
    ${fin.cards.length ? `<h2 class="dh">ფინანსები ${qh('ათასი ლარი, თითოეული კომპანიის საკუთარი ანგარიშგებიდან (Reportal). ზოლი: მწვანე ბოლო წელი, ნაცრისფერი წინა წელი. ისარი: ცვლილება.')}</h2>${fin.splitH}${car('fin', fin.cards, 'fin')}` : ''}
    ${brandCards.length ? `<h2 class="dh">ბრენდები (${N(brandCards.length)})</h2>${car('br', brandCards, 'brands')}` : ''}
    ${stB.length || ent ? `<h2 class="dh">სახელმწიფო და ტენდერები</h2>${ent ? `<div class="dsite glass">${(() => { const ts = [...ent.tenders].map(n => D.byNo.get(n)).filter(Boolean); const cats = groupSum(ts, t => t.cat).slice(0, 6); const mx = Math.max(1, ...cats.map(c => c.v)); return `<div class="dim small">საიტის ტენდერები, 2024–2026</div><div class="dcats">${cats.map(c => `<div><span>${esc(c.l)}</span><i style="width:${c.v / mx * 100}%"></i><b>${N(c.v)}</b></div>`).join('')}</div><a class="btn small" href="#/company/${encodeURIComponent(ent.key)}">ყველა ტენდერი →</a>`; })()}</div>` : ''}${car('st', stB.map(x => `<article class="dcard tl">${x.y ? `<span class="dyear">${esc(x.y)}</span>` : ''}<p>${rich(x.b)}</p></article>`))}` : ''}
    ${blist(dis).length ? `<h2 class="dh">დავები და შავი სია</h2>${car('dis', cardsOf(blist(dis).map(b => `<p>${rich(b)}</p>`), 'warn'))}` : ''}
    ${blist(news).length ? `<h2 class="dh">სიახლეები</h2>${car('nw', cardsOf(blist(news).map(b => `${yearOf(b) ? `<span class="dyear">${esc(yearOf(b))}</span>` : ''}<p>${rich(b)}</p>`)))}` : ''}
    ${blist(kf ? { body: kf.body } : null).length ? `<h2 class="dh">ძირითადი ფაქტები</h2>${car('kf', cardsOf(blist({ body: kf.body }).map(b => `<p>${rich(b)}</p>`)))}` : ''}
    ${blist(oq).length || blist(nr).length ? `<div class="grid2"><div class="glass panel"><h3>ღია კითხვები</h3><ul class="dq">${blist(oq, 20).map(b => `<li>${rich(b)}</li>`).join('')}</ul></div><div class="glass panel"><h3>ჯერ არ წაკითხულა</h3><ul class="dq">${blist(nr, 20).map(b => `<li>${rich(b)}</li>`).join('') || '<li class="dim">—</li>'}</ul></div></div>` : ''}
    ${src ? `<details class="glass panel"><summary><b>წყაროები</b> <span class="dim small">${N(bullets(src.body).length || (tables(src.body)[0] || { rows: [] }).rows.length)}</span></summary><div class="md small">${md(src.body)}</div></details>` : ''}
    <details class="glass panel" id="dfull"><summary><b>სრული ტექსტი</b> <span class="dim small">Detective-ის ანგარიში მთლიანად</span></summary><article class="md" id="rbody">${txt ? md(txt) : ''}</article></details>
    <p class="dim small">ანგარიში შედგენილია მხოლოდ საჯარო წყაროებით. პირების სახელები და პირადი კონტაქტები ამოღებულია.</p>`;
    wireCar(v);
    v.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => { const nm = b.dataset.dn; const row = trows.find(x => x.name === nm) || {}; const part = coSub.find(s => s.title.indexOf(nm) === 0 || (row.alt && s.title.indexOf(row.alt) >= 0) || s.title.indexOf(nm) >= 0);
      const co = (D.C || []).find(c => c.code === row.code); const st = STK[row.status] || [row.status || '—'];
      WIN.open({ title: esc(nm), key: 'dn' + nm, w: 620, html: `<div class="chips tight"><span class="chip">${esc(st[0])}</span>${row.share ? `<span class="chip">წილი ${esc(row.share)}%</span>` : ''}${row.code ? `<span class="chip">კოდი ${esc(row.code)}</span>` : ''}${row.owner ? `<span class="chip">ეკუთვნის: ${esc(row.owner)}</span>` : ''}</div>${row.act ? `<p>${esc(row.act)}</p>` : ''}${(TREEKIDS.get(nm) || []).length ? `<h5>შვილობილები (${N(TREEKIDS.get(nm).length)})</h5><ul class="dq">${TREEKIDS.get(nm).map(k => `<li><b>${esc(k.name)}</b>${k.share ? ` · ${esc(k.share)}%` : ''} <span class="dim small">${esc((STK[k.status] || [k.status || ''])[0])}${k.act ? ' · ' + esc(k.act) : ''}</span></li>`).join('')}</ul>` : ''}${part ? `<div class="md small">${md(part.body)}</div>` : '<p class="dim small">ამ კომპანიაზე ანგარიშში ცალკე ნაწილი არ არის.</p>'}${co ? `<div class="tfoot"><a href="#/company/${encodeURIComponent(co.key)}">ტენდერები ამ კომპანიაზე →</a></div>` : ''}` }); });
    v.querySelectorAll('[data-dl]').forEach(b => b.onclick = () => { LANG.set(b.dataset.dl); document.querySelectorAll('[data-ui-lang]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.uiLang === LANG.get()))); render(); });
  }
  PAGES.report = parts => {
    const id = decodeURIComponent(parts[1] || ''); const r = (DET().reports || []).find(x => x.id === id);
    if (!r) { V().innerHTML = crumbs(['კომპანიები', '#/companies'], ['ანგარიშები', '#/reports'], ['ვერ მოიძებნა']) + '<h1 class="pg">ანგარიში ვერ მოიძებნა</h1>'; return; }
    const p = (DET().profiles || []).find(x => x.id === r.profile) || { kind: 'group', name: r.company };
    const f = r.files[LANG.get() === 'en' && r.files.en ? 'en' : 'ka'] || Object.values(r.files)[0];
    V().innerHTML = `<div class="glass panel">იტვირთება…</div>`; mdGet(f).then(txt => { if (location.hash.indexOf(encodeURIComponent(id)) < 0 && location.hash.indexOf(id) < 0) return; dossier(p, txt, r); });
  };
  // Detective profiles (companies, brands, groups): same design from their structured sections
  const _prof16 = PAGES.profile;
  PAGES.profile = parts => {
    const id = decodeURIComponent(parts[1] || ''); const p = (DET().profiles || []).find(x => x.id === id); if (!p) return _prof16(parts);
    const rep = (DET().reports || []).find(r => r.profile === p.id); if (rep) return PAGES.report(['report', rep.id]);
    const go = x => {
      const L = LANG.get(); const ts = x.tender_stats; const ci = x.company_info; const ent = p.code ? [...D.cBy.values()].find(c => c.code === String(p.code)) : (p.kind === 'brand' ? null : null);
      const kp = []; if (ts) { kp.push(kpiCard('მონაწილეობა', N(ts.bids), `${N(ts.tenders)} ტენდერში, 2025–2026`), kpiCard('მოგება', N(ts.wins), ts.bids ? pct(ts.wins, ts.bids) + ' შეთავაზებებიდან' : ''), kpiCard('ხელშეკრულებები', M(ts.contract_sum_gel), 'ჯამში')); if (ts.rank) kp.push(kpiCard('ადგილი', '#' + N(ts.rank), 'Detective-ის რეიტინგში')); if (ts.vs_gt && ts.vs_gt.tenders) kp.push(kpiCard('GT-სთან შეხვედრა', N(ts.vs_gt.tenders), `იგი მოიგო ${N(ts.vs_gt.it_won)}, GT ${N(ts.vs_gt.gt_won)}`, 'site')); Object.entries(ts.by_year || {}).forEach(([y, b]) => kp.push(kpiCard(y, `${N(b.wins)} / ${N(b.bids)}`, 'მოგება / შეთავაზება · ' + M(b.contracts)))); }
      if (ent) kp.push(kpiCard('ტენდერები საიტზე', `${N(ent.wins)} / ${N(ent.bids)}`, 'მოგება / შეთავაზება, 2024–2026', 'site'));
      const secs = (x.sections || []).map(s => ({ t: s.title, b: (L !== 'en' && s.text_ka) || s.text || '' })).filter(s => s.b);
      const tree = (x.companies || p.companies || []).map(c => ({ name: L === 'en' ? c.name : (c.name_ka || c.name), alt: L === 'en' ? c.name_ka : c.name, code: c.code, owner: c.parent ? '__root' : '', share: c.share, status: c.status, act: '' })); const root = tree.find(t => !t.owner); tree.forEach(t => { if (t.owner === '__root') t.owner = root ? root.name : ''; });
      const v = V();
      v.innerHTML = crumbs(['კომპანიები', link('/companies', { tab: 'other' })], ['ანგარიშები', '#/reports'], [p.name]) + `
      <section class="dhero glass"><div class="dh-l"><div class="dim small">${esc(({ group: 'ჯგუფის პროფილი', company: 'კომპანიის პროფილი', brand: 'ბრენდის პროფილი' })[p.kind] || 'პროფილი')} · Detective${p.date ? ' · ' + esc(p.date) : ''} ${mk('proposed')}</div><h1 class="pg">${esc(p.name)}</h1>${p.summary || p.summary_ka ? `<p class="lead">${esc(L === 'en' ? p.summary : (p.summary_ka || p.summary))}</p>` : ''}
        <div class="chips">${ent ? `<a class="chip" href="#/company/${encodeURIComponent(ent.key)}">ტენდერები და ბაზარი საიტზე →</a>` : ''}${p.kind === 'brand' ? `<a class="chip" href="#/brand/${encodeURIComponent(brandKey(p.name))}">ბრენდის გვერდი →</a>` : ''}${p.code ? `<span class="chip">კოდი ${esc(p.code)}</span>` : ''}</div></div>
        ${ci ? `<dl class="dcontact small">${[['ფორმა', ci.legal_form], ['ქალაქი', ci.city], ['ქვეყანა', ci.country], ['ვებგვერდი', ci.website]].filter(r => r[1]).map(([a, b]) => `<dt>${a}</dt><dd>${/^http/.test(b) ? `<a href="${esc(b)}" target="_blank" rel="noopener">${esc(b.replace(/^https?:\/\/(www\.)?/, ''))}</a>` : esc(b)}</dd>`).join('')}</dl>` : ''}</section>
      ${kp.length ? `<h2 class="dh">მთავარი ციფრები</h2>${car('kpi', kp, 'kpis')}` : ''}
      ${tree.length ? `<h2 class="dh">კომპანიების ხე</h2>${orgTree(tree)}` : ''}
      ${(p.brands || []).length > 1 ? `<h2 class="dh">ბრენდები</h2>${car('br', p.brands.map(b => `<a class="dbrand" href="#/brand/${encodeURIComponent(brandKey(b))}"><b>${esc(b)}</b></a>`), 'brands')}` : ''}
      ${secs.length ? `<h2 class="dh">პროფილი ნაწილებად</h2>${car('sec', secs.map(s => `<article class="dcard"><h4>${esc(s.t)}</h4>${/\n\s*-\s/.test('\n' + s.b) ? `<ul class="dq">${bullets('\n' + s.b).slice(0, 10).map(b => `<li>${rich(b)}</li>`).join('')}</ul>` : `<p>${rich(s.b.slice(0, 700))}</p>`}</article>`), 'secs')}` : ''}
      ${(x.tenders || []).length ? `<h2 class="dh">ტენდერები (${N(x.tenders.length)})</h2><div class="glass tablewrap"><table class="data"><thead><tr><th>ტენდერი</th><th>წელი</th><th>შემსყიდველი</th><th>რა</th><th>შედეგი</th><th class="num">ბოლო შეთავაზება</th><th class="num">ხელშეკრულება</th><th>გამარჯვებული</th></tr></thead><tbody>${x.tenders.map(t => `<tr><td>${D.byNo.get(t.tender) ? `<a href="#/tender/${encodeURIComponent(t.tender)}">${esc(t.tender)}</a>` : esc(t.tender)}</td><td>${esc(t.year || '')}</td><td>${esc(t.buyer || '')}</td><td>${esc(t.what || '')}</td><td>${esc(({ won: 'მოიგო', lost: 'წააგო', disqualified: 'დისკვალიფიკაცია' })[t.status] || t.status || '')}</td><td class="num">${t.last_offer_gel != null ? M(t.last_offer_gel) : ''}</td><td class="num">${t.contract_gel != null ? M(t.contract_gel) : ''}</td><td>${esc(t.winner || '')}</td></tr>`).join('')}</tbody></table></div>` : ''}
      <p class="dim small">მხოლოდ საჯარო წყაროები. პირების სახელები და პირადი კონტაქტები ამოღებულია.</p>`;
      wireCar(v);
      v.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => { const row = tree.find(t => t.name === b.dataset.dn) || {}; const co = (D.C || []).find(c => c.code === row.code); WIN.open({ title: esc(row.name || ''), w: 460, html: `<div class="chips tight">${row.share ? `<span class="chip">წილი ${esc(row.share)}%</span>` : ''}${row.code ? `<span class="chip">კოდი ${esc(row.code)}</span>` : ''}</div>${co ? `<div class="tfoot"><a href="#/company/${encodeURIComponent(co.key)}">ტენდერები ამ კომპანიაზე →</a></div>` : ''}` }); });
    };
    if (p.kind === 'company' && p.file && !p._x) { V().innerHTML = `<div class="glass panel">იტვირთება…</div>`; getJSON('det/' + p.file).then(x => { p._x = x || {}; go(p._x); }); return; }
    go(p._x || p);
  };
}

/* ---- note 9 (Dec 22): procurement updates: new tenders and market research on the product tree, status updates, favourites ---- */
{
  SQUARES.splice(1, 0, ['updates', 'შესყიდვების განახლებები', 'ახალი ტენდერები და კვლევები პროდუქტებით, სტატუსები, რჩეულები', '<path d="M12 3v3 M12 18v3 M3 12h3 M18 12h3 M6 6l2 2 M16 16l2 2 M6 18l2-2 M16 8l2-2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.5"/>']);
  const END = () => String(((D.manifest || {}).source_dates || {}).reader_export || '2026-12-19').slice(0, 10);
  const back = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() - n); return x.toISOString().slice(0, 10); };
  const WINS = [['7', '7 დღე'], ['30', '30 დღე'], ['90', '90 დღე'], ['365', 'წელი']];
  const NOTES = { get: () => { try { return JSON.parse(localStorage.getItem('gta-fav-notes') || '{}'); } catch (e) { return {}; } }, set: (no, v) => { const o = NOTES.get(); if (v) o[no] = v; else delete o[no]; localStorage.setItem('gta-fav-notes', JSON.stringify(o)); } };
  const cpvCat = cpv => { const c = String(cpv || ''); const hit = Object.entries(CPV_OF).find(([, v]) => String(v) === c) || Object.entries(CPV_OF).find(([, v]) => String(v).slice(0, 3) === c.slice(0, 3)); return hit ? hit[0] : null; };
  const evts = t => { const E = []; if (t.ann) E.push([String(t.ann).slice(0, 10), 'ann', 'გამოცხადდა']); if (t.dl) E.push([String(t.dl).slice(0, 10), 'dl', 'წინადადებების ვადა']); D.contracts.filter(k => k.tender_no === t.no && k.signed_date).forEach(k => E.push([String(k.signed_date).slice(0, 10), 'con', 'ხელშეკრულება ' + (k.supplier ? '· ' + k.supplier : '') + (k.value_gel ? ' · ' + M(k.value_gel) : '')])); return E; };
  const TABS = [['new', 'ახალი ტენდერები'], ['mr', 'ბაზრის კვლევები'], ['status', 'განახლებები'], ['fav', 'რჩეულები']];
  TSUB.updates = params => {
    const v0 = TABS.some(x => x[0] === params.v) ? params.v : 'new'; const w = WINS.some(x => x[0] === params.w) ? params.w : '30'; const end = END(); const from = back(end, +w);
    V().innerHTML = tcrumbs(['შესყიდვების განახლებები']) + backbar() + `<h1 class="pg">შესყიდვების განახლებები</h1>
      <div class="banner ph"><span class="mk ph">მონაცემები ${esc(fdate(end))}-მდე</span> ყველაფერი აქ საიტის ბოლო ჩატვირთვიდანაა (${esc(fdate(end))}). ახალი ტენდერები, სტატუსის ცვლილებები და ახალი დოკუმენტები გამოჩნდება, როცა მონაცემებს რეგულარულად განვაახლებთ.</div>
      <div class="ctabs" role="tablist">${TABS.map(([k, l]) => `<a role="tab" href="${link('/tenders/updates', { v: k === 'new' ? '' : k, w: w === '30' ? '' : w })}" aria-selected="${k === v0}" class="${k === v0 ? 'on' : ''}">${esc(l)}${k === 'fav' ? ` (${N(WL.get().length)})` : ''}</a>`).join('')}</div>
      ${v0 !== 'fav' ? `<div class="chiprow" role="group" aria-label="პერიოდი">${WINS.map(([k, l]) => `<a class="chipsel" href="${link('/tenders/updates', { v: v0 === 'new' ? '' : v0, w: k === '30' ? '' : k })}" aria-pressed="${k === w}">ბოლო ${esc(l)}</a>`).join('')}<span class="dim small">${esc(fdate(from))} – ${esc(fdate(end))}</span></div>` : ''}<div id="upd"></div>`;
    markSq('updates'); const out = $('#upd');
    if (v0 === 'new') { PM(); const L = D.T.filter(t => t.ann && String(t.ann).slice(0, 10) > from && String(t.ann).slice(0, 10) <= end && !t.off);
      const cats = groupSum(L, t => t.cat).map(x => x.l); const all = groupSum(D.T.filter(t => !t.off), t => t.cat).map(x => x.l);
      out.innerHTML = `<p class="lead">${N(L.length)} ახალი ტენდერი ჩვენს პროდუქტებში ბოლო ${esc((WINS.find(x => x[0] === w) || [])[1])}ში. ფერადი რიცხვი: ახალი; ნაცრისფერი: სულ 2024–2026.</p><div class="utree">${all.map(c => { const Lc = L.filter(t => t.cat === c); const tot = D.T.filter(t => t.cat === c).length;
        const nodes = groupSum(Lc.filter(t => t.pn), t => pmPath(t.pn).slice(0, 3).pop()).map(x => ({ id: x.l, v: x.v }));
        const k = Lc.length ? reg(Lc, c + ': ახალი ტენდერები', link('/tenders/library', { cat: c })) : '';
        return `<div class="unode${Lc.length ? ' has' : ''}"><div class="uhead">${pmIco(c)}<b>${esc(c)}</b>${Lc.length ? `<button type="button" class="ucount" data-tl="${k}">+${N(Lc.length)}</button>` : '<span class="ucount zero">0</span>'}<span class="dim small">სულ ${N(tot)}</span></div>${nodes.length ? `<ul class="ukids">${nodes.map(n => { const Ln = Lc.filter(t => t.pn && (t.pn === n.id || t.pn.startsWith(n.id + '.'))); const kk = reg(Ln, pmName(n.id) + ': ახალი', ''); return `<li><span>${esc(pmName(n.id))}</span><button type="button" class="ucount sm" data-tl="${kk}">+${N(n.v)}</button></li>`; }).join('')}</ul>` : ''}</div>`; }).join('')}</div>`;
      return; }
    if (v0 === 'mr') { out.innerHTML = '<div class="dim">კვლევები იტვირთება…</div>';
      lazy('research_dates').then(R => { const rows = ((R || {}).rows || []).map(r => ({ no: r[0], buyer: r[1], cpv: r[2], title: r[3], pub: r[4], end: r[5], cat: cpvCat(r[2]) })); const L = rows.filter(r => r.pub && r.pub > from && r.pub <= end);
        const cats = [...new Set(rows.map(r => r.cat).filter(Boolean))].sort((a, b) => L.filter(r => r.cat === b).length - L.filter(r => r.cat === a).length);
        out.innerHTML = `<p class="lead">${N(L.length)} ახალი ბაზრის კვლევა ჩვენს პროდუქტებში ბოლო ${esc((WINS.find(x => x[0] === w) || [])[1])}ში. კვლევა ხშირად ტენდერის წინ მოდის.</p><div class="utree">${cats.map(c => { const Lc = L.filter(r => r.cat === c); const tot = rows.filter(r => r.cat === c).length;
          return `<div class="unode${Lc.length ? ' has' : ''}"><div class="uhead">${pmIco(c)}<b>${esc(c)}</b><span class="ucount${Lc.length ? '' : ' zero'}">${Lc.length ? '+' + N(Lc.length) : '0'}</span><span class="dim small">სულ ${N(tot)}</span></div>${Lc.length ? `<ul class="ukids">${Lc.slice(0, 8).map(r => `<li><span><b>${esc(r.buyer)}</b> · ${esc(r.title)}</span><span class="dim small">${esc(fdate(r.pub))}</span></li>`).join('')}${Lc.length > 8 ? `<li class="dim small">+${N(Lc.length - 8)} · <a href="${link('/tenders/research', { cat: c })}">ყველა →</a></li>` : ''}</ul>` : ''}</div>`; }).join('')}</div>`; });
      return; }
    if (v0 === 'status') { const E = []; D.T.forEach(t => evts(t).forEach(e => { if (e[0] > from && e[0] <= end) E.push({ d: e[0], k: e[1], l: e[2], t }); })); E.sort((a, b) => b.d.localeCompare(a.d));
      const f = params.k || ''; const L = E.filter(e => !f || e.k === f); const KS = [['', 'ყველა'], ['ann', 'გამოცხადდა'], ['dl', 'ვადა ამოიწურა'], ['con', 'ხელშეკრულება']];
      out.innerHTML = `<p class="lead">რა მოხდა ტენდერებზე ამ პერიოდში, მონაცემებში არსებული თარიღებით. ახლანდელი სტატუსი თითოეულთან ჩანს.</p><div class="chiprow">${KS.map(([k, l]) => `<a class="chipsel" href="${link('/tenders/updates', { v: 'status', w: w === '30' ? '' : w, k })}" aria-pressed="${k === f}">${esc(l)} (${N(E.filter(e => !k || e.k === k).length)})</a>`).join('')}</div>
        <div class="glass tablewrap"><table class="data"><thead><tr><th>თარიღი</th><th>რა მოხდა</th><th>ტენდერი</th><th>კატეგორია</th><th>ახლანდელი სტატუსი</th><th class="num">სავარაუდო</th></tr></thead><tbody>${L.slice(0, 400).map(e => `<tr><td>${esc(fdate(e.d))}</td><td><span class="evk ev-${e.k}">${esc(e.l)}</span></td><td><a href="#/tender/${encodeURIComponent(e.t.no)}">${esc(e.t.no)}</a><div class="small">${esc(TT(e.t)).slice(0, 90)}</div><div class="dim small">${esc(e.t.buyer || '')}</div></td><td>${esc(e.t.cat || '')}</td><td>${esc(e.t.status || '')}</td><td class="num">${M(e.t.est)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty-state">ამ პერიოდში ჩანაწერი არ არის.</td></tr>'}</tbody></table></div>${L.length > 400 ? `<p class="dim small">ნაჩვენებია 400 ${N(L.length)}-დან; შეამცირე პერიოდი.</p>` : ''}`;
      return; }
    // favourites: ★ list with comments (kept in this browser), documents and status updates
    const L = WL.get().map(no => D.byNo.get(no)).filter(Boolean); const notes = NOTES.get();
    out.innerHTML = L.length ? `<p class="lead">${N(L.length)} რჩეული ტენდერი. კომენტარი ინახება ამ ბრაუზერში.</p><div class="favs">${L.map(t => { const E = evts(t).sort((a, b) => b[0].localeCompare(a[0])); const dl = t.dl ? Math.round((new Date(t.dl) - new Date(END())) / 864e5) : null;
      return `<article class="glass fav"><div class="favh"><div><a class="tn" href="#/tender/${encodeURIComponent(t.no)}">${esc(t.no)}</a> <span class="pill">${esc(t.status || '')}</span>${dl != null && dl >= 0 ? ` <span class="pill warn">ვადამდე ${N(dl)} დღე</span>` : ''}</div><button type="button" class="star on" data-unfav="${esc(t.no)}" title="რჩეულებიდან ამოღება" aria-label="რჩეულებიდან ამოღება">★</button></div>
        <h3>${esc(TT(t))}</h3><div class="dim small">${esc(t.buyer || '')} · ${esc(t.cat || '')} · სავარაუდო ${M(t.est)}</div>
        <div class="favgrid"><section><h5>სტატუსის განახლებები</h5><ul class="favev">${E.map(e => `<li><span class="evk ev-${e[1]}">${esc(fdate(e[0]))}</span> ${esc(e[2])}</li>`).join('') || '<li class="dim">—</li>'}</ul></section>
        <section><h5>დოკუმენტები</h5><div class="chips tight">${t.url ? `<a class="chip" href="${esc(t.url)}" target="_blank" rel="noopener">პორტალი ↗</a>` : ''}<button type="button" class="chip" data-txo="${esc(t.no)}">რა მოითხოვეს ↗</button><a class="chip" href="${link('/tenders/similar', { no: t.no })}">მსგავსი</a></div></section>
        <section class="favnote"><h5>კომენტარი</h5><textarea data-fnote="${esc(t.no)}" rows="2" placeholder="შენი შენიშვნა ამ ტენდერზე">${esc(notes[t.no] || '')}</textarea></section></div></article>`; }).join('')}</div>`
      : `<div class="glass panel empty-state">რჩეული ტენდერი ჯერ არ გაქვს. ტენდერის გვერდზე ან სიაში ★ დააჭირე და აქ გამოჩნდება.</div>`;
    out.querySelectorAll('[data-fnote]').forEach(a => { let tm; a.oninput = () => { clearTimeout(tm); tm = setTimeout(() => NOTES.set(a.dataset.fnote, a.value.trim()), 300); }; });
    out.querySelectorAll('[data-unfav]').forEach(b => b.onclick = () => { WL.toggle(b.dataset.unfav); $('#wlcount').textContent = WL.get().length || ''; TSUB.updates(params); });
  };
}

/* ---- note 2, round 2 (Dec 22): web catalogue filled from makers' and dealers' sites, GT brands and rivals, each row with its source ---- */
{
  const WC = () => D.web_catalogue || { rows: [], empty: [] };
  const inNode = (r, node) => node && r.n.some(n => n === node || n.startsWith(node + '.') || node.startsWith(n + '.'));
  const MKL = { confirmed: ['მწარმოებლის საიტი', 'ok'], proposed: ['დილერი ან სხვა წყარო', 'prop'], weak: ['სუსტი წყარო', 'weak'] };
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const wrow = r => `<li class="catrow"><div><b>${esc(r.b)}</b> ${esc(r.m)} <span class="dim small">${r.lv === 'family' ? 'მოდელების ოჯახი' : 'მოდელი'}</span></div><div class="small dim">${esc(LANG.get() === 'en' ? r.ty : (r.ty_ka || r.ty))}${r.sz ? ' · ' + esc(r.sz) : ''}</div>${(r.specs || []).length ? `<div class="small">${((LANG.get() !== 'en' && r.specs_ka) || r.specs).slice(0, 3).map(esc).join(' · ')}</div>` : ''}<div class="small catsrc"><span class="cmk cmk-${(MKL[r.mk] || MKL.weak)[1]}">${esc((MKL[r.mk] || MKL.weak)[0])}</span> ${/^https:\/\//.test(r.url || '') ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(host(r.url))} ↗</a>` : esc(r.src || '')}${r.note ? ` · ${esc(r.note)}` : ''}</div></li>`;
  const list = (L, k, title) => L.length ? `<h4>${title} (${N(L.length)})</h4><ul class="catlist">${L.slice(0, 5).map(k).join('')}</ul>${L.length > 5 ? `<button type="button" class="linkbtn" data-wcw="${esc(title)}">ყველა ${N(L.length)} →</button>` : ''}` : '';
  let LAST = {};
  const _pm18 = pmPanel;
  pmPanel = function (f, L) {
    let h = _pm18(f, L); const node = f.node; const i = h.indexOf('<section class="webcat">'); if (i < 0) return h; const j = h.indexOf('</section>', i) + 10;
    const R = node ? catRows(node) : []; const W = WC().rows.filter(r => inNode(r, node)); const G = W.filter(r => !r.rival), Rv = W.filter(r => r.rival);
    const brandsHere = new Set(G.map(r => r.b.split(' ')[0].toLowerCase()).concat(R.map(r => String(r.b).split(' ')[0].toLowerCase())));
    LAST = { 'GT-ის ბრენდები: ბრენდის კატალოგი': [R, catRow], 'GT-ის ბრენდები: ვებიდან': [G, wrow], 'მეტოქეების მოდელები: ვებიდან': [Rv, wrow] };
    const emp = WC().empty || [];
    const box = `<section class="webcat"><div class="catlbl">ვებ-კატალოგი ${qh('ტენდერებისგან ცალკე: რას ყიდის ბრენდი მწარმოებლის საიტის, ოფიციალური დილერის ან ბრენდის კატალოგის მიხედვით. ყველა ჩანაწერს თავისი წყარო და ნიშანი აწერია: მწარმოებლის საიტი, დილერი ან სუსტი წყარო. წაკითხულია 22.12.2026.')}</div>
      ${!node ? '<p class="dim small">აირჩიე კვანძი, რომ ვებ-კატალოგი გამოჩნდეს.</p>' : (R.length || G.length || Rv.length) ? `${list(R, catRow, 'GT-ის ბრენდები: ბრენდის კატალოგი')}${list(G, wrow, 'GT-ის ბრენდები: ვებიდან')}${list(Rv, wrow, 'მეტოქეების მოდელები: ვებიდან')}` : '<p class="dim small">ამ კვანძში ვებ-კატალოგის ჩანაწერი ჯერ არ არის.</p>'}
      ${node ? `<details class="small"><summary class="dim">ბრენდები, რომლებზეც ვებიდან ვერაფერი ავიღეთ (${N(emp.length)})</summary><ul class="dq">${emp.map(e => `<li><b>${esc(e.b)}</b>: ${esc(e.why)}</li>`).join('')}</ul></details>` : ''}</section>`;
    return h.slice(0, i) + box + h.slice(j);
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-wcw]'); if (!b) return; const x = LAST[b.dataset.wcw]; if (!x) return; WIN.open({ title: esc('ვებ-კატალოგი: ' + b.dataset.wcw), w: 600, html: `<ul class="catlist">${x[0].map(x[1]).join('')}</ul>` }); });
}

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
  TIP.init();
  await loadAll(); dataBar(); render(); $('#wlcount').textContent = WL.get().length || '';
  window.addEventListener('hashchange', render);
  document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $('#topsearch input').focus(); } });
  $('#topsearch').onsubmit = e => { e.preventDefault(); const q = e.target.querySelector('input').value.trim(); if (!q) return; const t = D.byNo.get(q.toUpperCase()) || D.byNo.get(q); e.target.querySelector('input').value = t ? '' : q; e.target.querySelector('input').blur(); location.hash = t ? '#/tender/' + encodeURIComponent(t.no) : link('/search', { q }); };
}
start();
})();
