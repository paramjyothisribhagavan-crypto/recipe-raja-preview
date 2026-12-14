/* Recipe Raja public site · rotating data-driven landing templates + 23-language instant switching. */
(() => {
const CFG = window.RR_CONFIG || {};
const qs = new URLSearchParams(location.search);
const $ = (s, r = document) => r.querySelector(s);
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

const LANGS = [
 ["en","English","English","Latn"],["hi","Hindi","हिन्दी","Deva"],["te","Telugu","తెలుగు","Telu"],["ta","Tamil","தமிழ்","Taml"],
 ["kn","Kannada","ಕನ್ನಡ","Knda"],["ml","Malayalam","മലയാളം","Mlym"],["bn","Bengali","বাংলা","Beng"],["mr","Marathi","मराठी","Deva"],
 ["gu","Gujarati","ગુજરાતી","Gujr"],["pa","Punjabi","ਪੰਜਾਬੀ","Guru"],["or","Odia","ଓଡ଼ିଆ","Orya"],["as","Assamese","অসমীয়া","Beng"],
 ["ur","Urdu","اردو","Arab",1],["ks","Kashmiri","کٲشُر","Arab",1],["sd","Sindhi","سنڌي","Arab",1],["ne","Nepali","नेपाली","Deva"],
 ["kok","Konkani","कोंकणी","Deva"],["mai","Maithili","मैथिली","Deva"],["doi","Dogri","डोगरी","Deva"],["brx","Bodo","बड़ो","Deva"],
 ["mni","Manipuri","ꯃꯤꯇꯩꯂꯣꯟ","Mtei"],["sat","Santali","ᱥᱟᱱᱛᱟᱲᱤ","Olck"],["sa","Sanskrit","संस्कृतम्","Deva"]
].map(([code,en,native,script,rtl]) => ({code,en,native,script,rtl:!!rtl}));
const FONT = {Deva:"Noto Sans Devanagari",Telu:"Noto Sans Telugu",Taml:"Noto Sans Tamil",Knda:"Noto Sans Kannada",Mlym:"Noto Sans Malayalam",
 Beng:"Noto Sans Bengali",Gujr:"Noto Sans Gujarati",Guru:"Noto Sans Gurmukhi",Orya:"Noto Sans Oriya",Arab:"Noto Nastaliq Urdu",Mtei:"Noto Sans Meetei Mayek",Olck:"Noto Sans Ol Chiki"};
const FULL = new Set(["en","hi","te","ta","ur","kn","ml","bn","mr","gu","pa","or","as","ne"]); // packs shipped; others fall back to English with a visible notice

let EN = {}, STR = {}, DATA = { templates: [], regions: {}, language_regions: {}, gallery_order: [] }, lang = "en", tpl = null;

const fetchJSON = (u, ms = 2500, opt = {}) => Promise.race([fetch(u, opt).then(r => r.ok ? r.json() : Promise.reject(r.status)), new Promise((_, j) => setTimeout(() => j("timeout"), ms))]);
const sb = (path) => CFG.supabaseUrl ? fetchJSON(`${CFG.supabaseUrl}/rest/v1/${path}`, 2500, { headers: { apikey: CFG.supabaseKey, Authorization: `Bearer ${CFG.supabaseKey}` } }) : Promise.reject("no-sb");

async function loadData() {
  const [t, r] = await Promise.all([fetchJSON("data/templates.json"), fetchJSON("data/regions.json")]);
  DATA = { templates: t.templates, ...r };
  // Admin-managed overrides from the database (landing_templates / regions); silently keep static data if unreachable.
  try {
    const rows = await sb("landing_templates?select=code,name,config,is_active,weight&order=sort_order");
    if (Array.isArray(rows) && rows.length) DATA.templates = rows.map(x => ({ code: x.code, name: x.name, active: x.is_active, weight: x.weight, ...x.config }));
  } catch {}
  try {
    const [regs, imgs, lr] = await Promise.all([sb("food_regions?select=code,name,dishes&order=sort_order"), sb("region_images?select=region_code,image_key&is_active=eq.true&order=sort_order"), sb("language_regions?select=language_code,region_code,priority&order=priority")]);
    if (regs.length && imgs.length) {
      const R = {}; regs.forEach(x => R[x.code] = { name: x.name, dishes: x.dishes, images: [] });
      imgs.forEach(i => i.image_key && R[i.region_code]?.images.push(i.image_key));
      const L = {}; lr.forEach(x => (L[x.language_code] ||= []).push(x.region_code));
      Object.keys(R).forEach(k => { if (!R[k].images.length) delete R[k]; });
      DATA.regions = R; DATA.language_regions = L; DATA.gallery_order = DATA.gallery_order.filter(k => R[k]);
    }
  } catch {}
}

function t(k, vars) { let s = STR[k] ?? EN[k] ?? ""; if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace(`{${a}}`, b); return s; }

async function setLang(code, persist = true) {
  const L = LANGS.find(l => l.code === code) || LANGS[0];
  lang = L.code; if (persist) LS.set("rr_lang", lang);
  EN = Object.keys(EN).length ? EN : await fetchJSON("i18n/en.json");
  STR = lang === "en" ? EN : FULL.has(lang) ? await fetchJSON(`i18n/${lang}.json`).catch(() => ({})) : {};
  const fallback = lang !== "en" && !FULL.has(lang);
  const html = document.documentElement;
  html.lang = lang; html.dir = (L.rtl && !fallback) ? "rtl" : "ltr";
  if (FONT[L.script] && !fallback) {
    const fam = FONT[L.script];
    if (!document.getElementById("f-" + L.script)) { const l = document.createElement("link"); l.id = "f-" + L.script; l.rel = "stylesheet"; l.href = `https://fonts.googleapis.com/css2?family=${fam.replace(/ /g, "+")}:wght@400;600;700&display=swap`; document.head.appendChild(l); }
    html.style.setProperty("--script", `"${fam}"`);
  } else html.style.removeProperty("--script");
  $("#langName").textContent = L.native;
  const fn = $("#fallbackNote"); fn.hidden = !fallback;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  renderHero(); renderCriteria(); renderGallery(); renderEditions();
}

/* ---- template rotation: all active templates shown once before any repeats; never the same twice in a row ---- */
function pickTemplate() {
  const act = DATA.templates.filter(x => x.active !== false);
  const forced = act.find(x => x.code === qs.get("t"));
  if (forced) return forced;
  let seen = LS.get("rr_seen", []), last = LS.get("rr_last", null);
  let pool = act.filter(x => !seen.includes(x.code));
  if (!pool.length) { seen = []; pool = act.filter(x => x.code !== last); }
  const choice = pool[Math.floor(Math.random() * pool.length)];
  LS.set("rr_seen", [...seen, choice.code]); LS.set("rr_last", choice.code);
  return choice;
}

/* ---- images follow the viewer's language/region ---- */
function regionImages() {
  const regs = DATA.language_regions[lang] || ["pan_india"];
  let list = []; regs.forEach(r => (DATA.regions[r]?.images || []).forEach(i => list.push({ img: i, region: r })));
  if (lang === "en") DATA.gallery_order.forEach(r => list.push({ img: DATA.regions[r].images[0], region: r }));
  const seen = new Set(); list = list.filter(x => !seen.has(x.img) && seen.add(x.img));
  // fill with neighbouring regions so multi-image layouts never run short
  for (const r of DATA.gallery_order) { if (list.length >= 6) break; const i = DATA.regions[r].images[0]; if (!seen.has(i)) { seen.add(i); list.push({ img: i, region: r }); } }
  return list;
}
const fig = (x, eager) => `<figure><img src="img/${x.img}${innerWidth < 700 ? "-sm" : ""}.webp" srcset="img/${x.img}-sm.webp 560w, img/${x.img}.webp 1280w" sizes="(max-width:700px) 100vw, 60vw" alt="${DATA.regions[x.region]?.name || ""}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"><figcaption>${DATA.regions[x.region]?.name || ""}</figcaption></figure>`;

function heroCopy() {
  const ed = (CFG.editions || [])[0] || { year: 2027, n: 1 };
  const reg = DATA.regions[(DATA.language_regions[lang] || ["pan_india"])[0]];
  const dishes = reg?.dishes?.length ? `<p class="dishes"><b>${reg.name}</b> · ${reg.dishes.join(" · ")}</p>` : "";
  return `<div class="copy">
    <span class="edition">${t("hero.edition", { n: ed.n, year: ed.year })}</span>
    <p class="kicker">${t("hero.kicker")}</p>
    <h1 class="title"><span class="rr">RECIPE RAJA</span><span class="bci">${t("hero.title")}</span></h1>
    <p class="tagline">${t("hero.tagline")}</p>
    <p class="lead">${t("hero.lead")}</p>
    <div class="ctas"><a class="btn primary" href="#journey">${t("hero.cta.register")}</a><a class="btn ghost" href="#journey">${t("hero.cta.learn")}</a></div>
    <p class="status">${t("status.soon")}</p>${dishes}</div>`;
}

function renderHero() {
  if (!tpl) return;
  const h = $("#hero"), im = regionImages(), c = heroCopy();
  const flip = ["photo-left"].includes(tpl.hero) ? " flip" : "";
  const band = tpl.hero === "photo-band" ? " band" : "";
  h.className = `hero L-${tpl.layout}${flip}${band} M-${tpl.motion} H-${tpl.hero} T-${tpl.type}`;
  document.body.className = `P-${tpl.palette}`;
  const map = {
    split: () => c + fig(im[0], 1), magazine: () => c + fig(im[0], 1), fullbleed: () => fig(im[0], 1) + c + (tpl.motion === "steam" ? '<div class="steam"></div>' : ""),
    centered: () => fig(im[0], 1) + c, poster: () => c.replace('<div class="ctas">', fig(im[0], 1) + '<div class="ctas">'),
    mosaic: () => c + `<div class="mosaic">${im.slice(0, 3).map((x, i) => fig(x, i === 0)).join("")}</div>`,
    arch: () => c + fig(im[0], 1), duo: () => fig(im[0], 1) + c + fig(im[1] || im[0]),
    filmstrip: () => c + `<div style="overflow:hidden"><div class="strip">${[...im, ...im].map((x, i) => fig(x, i < 2)).join("")}</div></div>`,
    frame: () => `<div class="inner">${c}${fig(im[0], 1)}</div>`
  };
  h.innerHTML = (map[tpl.layout] || map.split)();
  $("#tplName").textContent = `· ${tpl.name}`;
}

function renderCriteria() {
  const C = [["taste", 40], ["creativity", 20], ["presentation", 15], ["technique", 15], ["hygiene", 10]];
  $("#criteria").innerHTML = C.map(([k, v]) => `<div class="crit"><span>${t("crit." + k)}</span><div class="bar"><i style="width:${v / 40 * 100}%"></i></div><em>${v}</em></div>`).join("");
}
function renderGallery() {
  const mine = new Set(DATA.language_regions[lang] || []);
  const order = [...DATA.gallery_order].sort((a, b) => mine.has(b) - mine.has(a));
  $("#gallery").innerHTML = order.slice(0, 12).map(r => { const R = DATA.regions[r]; return `<figure class="${mine.has(r) ? "mine" : ""}"><img src="img/${R.images[0]}-sm.webp" alt="${R.name}" loading="lazy" decoding="async"><figcaption><b>${R.name}</b>${R.dishes.join(" · ")}</figcaption></figure>`; }).join("");
}
function renderEditions() {
  $("#editions").innerHTML = (CFG.editions || []).map((e, i) => `<div class="ed ${i === 0 ? "next" : ""}"><b>${e.year}</b><small>${t("hero.edition", { n: e.n, year: e.year })}</small><br><small>${i === 0 ? t("hof.upcoming") : ""}</small></div>`).join("") + `<p class="lead" style="grid-column:1/-1">${t("hof.results_soon")}</p>`;
}

/* ---- language sheet ---- */
function openSheet() {
  const g = $("#langGrid"), s = $("#langSearch");
  const draw = q => { q = (q || "").toLowerCase(); g.innerHTML = LANGS.filter(l => !q || l.en.toLowerCase().includes(q) || l.native.includes(q) || l.code === q).map(l => `<button data-l="${l.code}" class="${l.code === lang ? "on" : ""}" lang="${l.code}" dir="${l.rtl ? "rtl" : "ltr"}"><b>${l.native}</b><small>${l.en}</small>${FULL.has(l.code) ? "" : "<i>English fallback · translation in progress</i>"}</button>`).join(""); };
  draw(); s.value = ""; s.oninput = () => draw(s.value);
  g.onclick = e => { const b = e.target.closest("button"); if (!b) return; setLang(b.dataset.l); $("#langSheet").hidden = true; renderHero(); };
  $("#langSheet").hidden = false; setTimeout(() => s.focus(), 50);
}
$("#langBtn").onclick = openSheet;
$("#langSheet").onclick = e => { if (e.target.id === "langSheet" && LS.get("rr_lang")) e.currentTarget.hidden = true; };
$("#themeBtn").onclick = () => { const cur = document.body.className; const dark = !/P-(ivory|white)/.test(cur); document.body.className = dark ? "P-ivory" : "P-noir-gold"; };

/* ---- certificate verification (public RPC, no PII beyond display name) ---- */
$("#verifyForm").onsubmit = async e => {
  e.preventDefault(); const out = $("#verifyOut"), code = $("#certNo").value.trim();
  try {
    const r = await fetchJSON(`${CFG.supabaseUrl}/rest/v1/rpc/verify_certificate`, 6000, { method: "POST", headers: { apikey: CFG.supabaseKey, Authorization: `Bearer ${CFG.supabaseKey}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_code: code }) });
    if (r.length && r[0].valid) out.textContent = `✓ ${t("verify.valid")}: ${r[0].certificate_no} · ${r[0].display_name} · ${r[0].edition_year}`;
    else out.textContent = t("verify.invalid");
  } catch { out.textContent = t("verify.offline"); }
};

(async () => {
  $("#yr").textContent = new Date().getFullYear();
  await loadData();
  tpl = pickTemplate();
  const want = qs.get("lang") || LS.get("rr_lang", null);
  await setLang(want || "en", !!qs.get("lang"));
  document.body.classList.remove("loading");
  if (!want && !qs.has("nopick")) openSheet();
})();
})();
