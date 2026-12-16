// api/news.js — K TV Feed taza khabar (Shiva order 2026-12-17).
// Uske shabd: "duniya mein koi bhi chij ho rahi ho to uska
// hamare feed mein hona chahiye" — company ki latest news, naya
// launch, sab kuch, har ghante nayi post.
// Khabar khule RSS source se aati hai, koi pehle se likha bank
// nahi hai. Ek source band ho to baaki se khabar aati rehti hai.
// Jawab 15 minute cache hota hai, isliye khabar hamesha taza
// rehti hai aur Shiva ko kuch tap nahi karna padta.

const GN = "https://news.google.com/rss";
const GN_Q = "?hl=hi&gl=IN&ceid=IN:hi";
const SOURCES = [
  { name: "BBC Hindi", cat: "TAZA KHABAR", url: "https://feeds.bbci.co.uk/hindi/rss.xml", cap: 14 },
  { name: "Dainik Bhaskar", cat: "BHARAT", url: "https://www.bhaskar.com/rss-v1--category-1061.xml", cap: 14 },
  { name: "Aaj Tak", cat: "TAZA KHABAR", url: "https://www.aajtak.in/rssfeeds?id=home", cap: 12 },
  { name: "Amar Ujala", cat: "TAZA KHABAR", url: "https://www.amarujala.com/rss/breaking-news.xml", cap: 10 },
  { name: "", cat: "DUNIYA", url: GN + "/headlines/section/topic/WORLD" + GN_Q, cap: 6 },
  { name: "", cat: "BHARAT", url: GN + "/headlines/section/topic/NATION" + GN_Q, cap: 6 },
  { name: "", cat: "TAKNEEK / LAUNCH", url: GN + "/headlines/section/topic/TECHNOLOGY" + GN_Q, cap: 7 },
  { name: "", cat: "FILM", url: GN + "/headlines/section/topic/ENTERTAINMENT" + GN_Q, cap: 6 },
  { name: "", cat: "CRICKET / KHEL", url: GN + "/headlines/section/topic/SPORTS" + GN_Q, cap: 6 },
  { name: "", cat: "PAISA", url: GN + "/headlines/section/topic/BUSINESS" + GN_Q, cap: 6 },
  { name: "", cat: "VIGYAAN", url: GN + "/headlines/section/topic/SCIENCE" + GN_Q, cap: 4 },
  { name: "", cat: "SEHAT", url: GN + "/headlines/section/topic/HEALTH" + GN_Q, cap: 4 },
  { name: "", cat: "MAUSAM", url: GN + "/search?q=" + encodeURIComponent("मौसम when:1d") + "&hl=hi&gl=IN&ceid=IN:hi", cap: 4 },
];

function decodeEntities(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(Number(n)); })
    .replace(/&#x([0-9a-fA-F]+);/g, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
    .replace(/&amp;/g, "&");
}
function stripTags(s) {
  return decodeEntities(s).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function tagText(block, tag) {
  const re = new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + tag + ">", "i");
  const m = block.match(re);
  return m ? m[1] : "";
}
function pickImage(block) {
  let m = block.match(/<media:content[^>]+url=["']([^"']+)["']/i)
    || block.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i)
    || block.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]*>/i)
    || decodeEntities(block).match(/<img[^>]+src=["']([^"']+)["']/i);
  if (!m) return "";
  let u = decodeEntities(m[1]).trim();
  if (u.indexOf("//") === 0) u = "https:" + u;
  if (!/^https?:\/\//i.test(u)) return "";
  if (/\.(svg|gif)(\?|$)/i.test(u)) return "";
  // BBC ki chhoti photo ko badi karo
  u = u.replace(/ichef\.bbci\.co\.uk\/ace\/ws\/\d+\//, "ichef.bbci.co.uk/ace/ws/976/");
  return u;
}
function cleanSummary(raw, title) {
  let s = stripTags(raw);
  if (!s) return "";
  // Google News ki description me doosri khabron ki list hoti hai, wo nahi chahiye
  if (/news\.google\.com/.test(raw) && s.length > 40 && s.indexOf(title.slice(0, 25)) !== -1) return "";
  if (s === title) return "";
  if (s.indexOf(title) === 0) s = s.slice(title.length).replace(/^[\s:–—-]+/, "").trim();
  if (s.length < 25) return "";
  if (s.length > 260) {
    s = s.slice(0, 260);
    const cut = Math.max(s.lastIndexOf("।"), s.lastIndexOf(". "), s.lastIndexOf(" "));
    if (cut > 120) s = s.slice(0, cut + 1);
    s = s.trim();
    if (!/[।.!?]$/.test(s)) s += "…";
  }
  return s;
}
function parseFeed(xml, src) {
  const items = [];
  const blocks = String(xml || "").split(/<item[\s>]/i).slice(1);
  for (const raw of blocks) {
    const block = raw.split(/<\/item>/i)[0];
    let title = stripTags(tagText(block, "title"));
    const link = stripTags(tagText(block, "link"));
    const dateStr = stripTags(tagText(block, "pubDate")) || stripTags(tagText(block, "dc:date"));
    const time = Date.parse(dateStr);
    if (!title || !link || !time) continue;
    let source = src.name;
    const srcTag = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i);
    if (srcTag) source = stripTags(srcTag[1]) || source;
    // Google News heading ke peeche " - Source" jodta hai, hatao
    if (source && title.length > source.length + 3 &&
        title.slice(-(source.length + 3)).toLowerCase() === (" - " + source).toLowerCase()) {
      title = title.slice(0, -(source.length + 3)).trim();
    }
    const summary = cleanSummary(tagText(block, "description"), title);
    items.push({
      title: title,
      summary: summary,
      image: pickImage(block),
      link: link,
      source: source || "Khabar",
      cat: src.cat,
      time: time,
    });
    if (items.length >= src.cap) break;
  }
  return items;
}
async function fetchSource(src) {
  const ctrl = new AbortController();
  const timer = setTimeout(function () { ctrl.abort(); }, 7000);
  try {
    const r = await fetch(src.url, {
      signal: ctrl.signal,
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; KTVFeed/1.0; +https://k-tv-phi.vercel.app)",
        "accept": "application/rss+xml, application/xml, text/xml, */*",
      },
    });
    if (!r.ok) return [];
    const xml = await r.text();
    return parseFeed(xml, src);
  } catch (e) {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
function normKey(title) {
  return title.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 70);
}

module.exports = async function handler(req, res) {
  const results = await Promise.all(SOURCES.map(fetchSource));
  const now = Date.now();
  const seen = new Set();
  let all = [];
  let sourcesOk = 0;
  results.forEach(function (items) {
    if (items.length) sourcesOk++;
    all = all.concat(items);
  });
  all = all.filter(function (it) {
    if (it.time > now + 3600000) return false;          // aage ki taarikh wali nahi
    if (it.time < now - 48 * 3600000) return false;     // 2 din se purani nahi
    const k = normKey(it.title);
    if (!k || seen.has(k) || seen.has(it.link)) return false;
    seen.add(k); seen.add(it.link);
    return true;
  });
  all.sort(function (a, b) { return b.time - a.time; });
  // Vishay ghumte rahein: ek hi vishay ki bahut saari post upar na bharein
  const catCount = {};
  const picked = [];
  const rest = [];
  for (const it of all) {
    catCount[it.cat] = (catCount[it.cat] || 0) + 1;
    if (picked.length < 36 && catCount[it.cat] <= 9) picked.push(it);
    else rest.push(it);
  }
  const items = picked.concat(rest).slice(0, 60);
  res.setHeader("content-type", "application/json; charset=utf-8");
  if (!items.length) {
    res.setHeader("cache-control", "public, s-maxage=60, stale-while-revalidate=300");
    res.statusCode = 502;
    res.end(JSON.stringify({ ok: false, items: [], updatedAt: now }));
    return;
  }
  res.setHeader("cache-control", "public, s-maxage=900, stale-while-revalidate=3600");
  res.statusCode = 200;
  res.end(JSON.stringify({ ok: true, items: items, sourcesOk: sourcesOk, updatedAt: now }));
};
