// api/seo.js — K TV Google pages (Shiva order par).
// Har film, har web series aur Feed ki har apni likhi khabar
// post ka alag server page + sitemap, taaki Google page padh sake.
// Data wahi data.json hai jo site chalati hai.
const DATA = require("../data.json");
const FEED_PHOTOS = require("./feed-photos-data.js");
const BASE = "https://k-tv-phi.vercel.app";
function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function slug(name) {
  return String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "series";
}
const MOVIE_MAP = {};
(DATA.movies || []).forEach(function (m) { if (m && m.id) MOVIE_MAP[m.id] = m; });
const SERIES_MAP = {};
(DATA.series || []).forEach(function (s) { if (s && s.name) SERIES_MAP[slug(s.name)] = s; });
function page(res, status, title, desc, canonical, img, body, jsonLd, light) {
  const html = "<!doctype html><html lang=\"hi\"><head><meta charset=\"utf-8\" />" +
    "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />" +
    "<title>" + esc(title) + "</title>" +
    "<meta name=\"description\" content=\"" + esc(desc) + "\" />" +
    "<link rel=\"canonical\" href=\"" + esc(canonical) + "\" />" +
    "<meta property=\"og:type\" content=\"website\" /><meta property=\"og:site_name\" content=\"K TV\" />" +
    "<meta property=\"og:title\" content=\"" + esc(title) + "\" />" +
    "<meta property=\"og:description\" content=\"" + esc(desc) + "\" />" +
    "<meta property=\"og:url\" content=\"" + esc(canonical) + "\" />" +
    (img ? "<meta property=\"og:image\" content=\"" + esc(img) + "\" />" : "") +
    "<meta name=\"twitter:card\" content=\"summary_large_image\" />" +
    (jsonLd ? "<script type=\"application/ld+json\">" + JSON.stringify(jsonLd).replace(/</g, "\\u003c") + "</script>" : "") +
    "<style>body{margin:0;font-family:system-ui,Arial,sans-serif;background:#050505;color:#fff}" +
    ".wrap{max-width:640px;margin:0 auto;padding:20px 16px 40px}h1{font-size:26px;line-height:1.3;margin:14px 0 8px}" +
    "p,li{color:#cfcfcf;line-height:1.6}.brand{font-weight:900;font-size:22px;color:#fff;text-decoration:none}.brand b{color:#ff2b2b}" +
    ".btn{display:block;text-align:center;background:#e7000c;color:#fff;font-weight:800;padding:15px;border-radius:14px;text-decoration:none;margin:14px 0}" +
    ".vid{position:relative;aspect-ratio:16/9;background:#1a1a1a;border-radius:16px;overflow:hidden}" +
    ".vid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}" +
    "footer{margin-top:28px;color:#8a8a8a;font-size:14px}footer a{color:#cfcfcf}" +
    (light ? "body{background:#fff;color:#111}p,li{color:#26262c}.brand{color:#111}" +
      ".cat{color:#e50914;font-weight:800;font-size:13px;letter-spacing:.07em;text-transform:uppercase}" +
      ".meta{color:#6b6b72;font-size:14px}.card{border-radius:16px;overflow:hidden;aspect-ratio:16/9;" +
      "background:linear-gradient(120deg,#47157f,#8b3fe0);display:flex;align-items:flex-end;padding:20px;" +
      "color:#fff;font-weight:800;font-size:30px;margin:16px 0}.card img{width:100%;height:100%;object-fit:cover}" +
      "footer a{color:#555}" : "") +
    "</style></head><body>" +
    "<div class=\"wrap\"><a class=\"brand\" href=\"/\">K <b>TV</b></a>" + body +
    "<footer><a href=\"/\">K TV home</a> · <a href=\"/sawaal-jawab\">Sawaal-Jawab (FAQ)</a></footer></div></body></html>";
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(status).send(html);
}
module.exports = async (req, res) => {
  const u = new URL(req.url, "http://localhost");
  const type = u.searchParams.get("type") || "";
  const id = u.searchParams.get("id") || "";
  if (type === "photo") {
    // Apni banayi Feed photo sangrah: /feed-photos/<naam>.jpg
    const b64 = FEED_PHOTOS[id];
    if (!b64) { res.status(404).send("Photo nahi mili"); return; }
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.status(200).send(Buffer.from(b64, "base64"));
    return;
  }
  if (type === "sitemap") {
    let xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
    xml += "<url><loc>" + BASE + "/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>\n";
    xml += "<url><loc>" + BASE + "/sawaal-jawab</loc><changefreq>monthly</changefreq><priority>0.7</priority></url>\n";
    (DATA.series || []).forEach(function (s) {
      xml += "<url><loc>" + BASE + "/series/" + slug(s.name) + "</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>\n";
    });
    (DATA.movies || []).forEach(function (m) {
      xml += "<url><loc>" + BASE + "/film/" + m.id + "</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>\n";
    });
    try {
      const kr = await fetch("https://fashion-website-theta-taupe.vercel.app/api/freeai?fn=ktv-feed&sitemap=1",
        { signal: AbortSignal.timeout(6000) });
      if (kr.ok) {
        const kd = await kr.json();
        (kd.posts || []).forEach(function (post) {
          xml += "<url><loc>" + BASE + "/khabar/" + post.slug + "</loc><lastmod>" +
            new Date(post.time).toISOString() + "</lastmod><changefreq>never</changefreq><priority>0.8</priority></url>\n";
        });
      }
    } catch (e) { /* khabar list na mile to film wala sitemap phir bhi jaye */ }
    xml += "</urlset>\n";
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400");
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.status(200).send(xml);
    return;
  }
  if (type === "film") {
    const m = MOVIE_MAP[id];
    if (!m) {
      page(res, 404, "Film nahi mili — K TV", "Ye film K TV par nahi mili. HD movie aur web series ke liye home page kholo.",
        BASE + "/", "", "<h1>Film nahi mili</h1><p>Ye film yahan nahi hai.</p><a class=\"btn\" href=\"/\">K TV kholo</a>", null);
      return;
    }
    const name = m.title + (m.year ? " (" + m.year + ")" : "");
    const img = "https://i.ytimg.com/vi/" + m.id + "/hqdefault.jpg";
    const desc = name + " — HD movie K TV par dekho. K TV par sirf HD movie aur web series hai, 2,766 filmein aur 24 web series.";
    const body = "<h1>" + esc(name) + "</h1><p>" + esc(desc) + "</p>" +
      "<div class=\"vid\"><iframe src=\"https://www.youtube.com/embed/" + m.id + "\" title=\"" + esc(name) +
      "\" loading=\"lazy\" allowfullscreen referrerpolicy=\"strict-origin-when-cross-origin\"></iframe></div>" +
      "<a class=\"btn\" href=\"/\">Aur HD movie dekho — K TV</a>" +
      "<p>Film YouTube par chalti hai. K TV par sirf movie aur web series hai, kuch aur nahi.</p>";
    page(res, 200, name + " — HD Movie | K TV", desc, BASE + "/film/" + m.id, img, body, {
      "@context": "https://schema.org", "@type": "Movie", "name": m.title,
      "url": BASE + "/film/" + m.id, "image": img, "inLanguage": "hi"
    });
    return;
  }
  if (type === "series") {
    const s = SERIES_MAP[id];
    if (!s) {
      page(res, 404, "Series nahi mili — K TV", "Ye web series K TV par nahi mili. HD movie aur web series ke liye home page kholo.",
        BASE + "/", "", "<h1>Series nahi mili</h1><p>Ye series yahan nahi hai.</p><a class=\"btn\" href=\"/\">K TV kholo</a>", null);
      return;
    }
    const eps = s.episodes || [];
    const first = eps[0];
    const img = first ? "https://i.ytimg.com/vi/" + first.id + "/hqdefault.jpg" : "";
    const desc = s.name + " web series ke saare " + eps.length + " episode K TV par, episode 1 se. K TV par sirf HD movie aur web series hai.";
    let list = "<ol>";
    eps.slice(0, 60).forEach(function (e) { list += "<li>" + esc(e.title || ("Episode " + e.ep)) + "</li>"; });
    list += "</ol>";
    if (eps.length > 60) list += "<p>...aur baaki episode K TV par milenge, kul " + eps.length + " episode.</p>";
    const body = "<h1>" + esc(s.name) + "</h1><p>" + esc(desc) + "</p>" +
      (first ? "<div class=\"vid\"><iframe src=\"https://www.youtube.com/embed/" + first.id + "\" title=\"" + esc(s.name) +
        " Episode 1\" loading=\"lazy\" allowfullscreen referrerpolicy=\"strict-origin-when-cross-origin\"></iframe></div>" : "") +
      "<a class=\"btn\" href=\"/\">Saare episode dekho — K TV</a><h2>Episode list</h2>" + list;
    page(res, 200, s.name + " Web Series — Saare Episode | K TV", desc, BASE + "/series/" + slug(s.name), img, body, {
      "@context": "https://schema.org", "@type": "TVSeries", "name": s.name,
      "url": BASE + "/series/" + slug(s.name), "image": img, "numberOfEpisodes": eps.length, "inLanguage": "hi"
    });
    return;
  }
  if (type === "khabar") {
    let post = null;
    try {
      const kr = await fetch("https://fashion-website-theta-taupe.vercel.app/api/freeai?fn=ktv-feed&slug=" +
        encodeURIComponent(id), { signal: AbortSignal.timeout(8000) });
      if (kr.ok) { const kd = await kr.json(); post = kd.post || null; }
    } catch (e) { post = null; }
    if (!post) {
      page(res, 404, "Khabar nahi mili — K TV", "Ye khabar post K TV par nahi mili. Taza khabar ke liye Feed kholo.",
        BASE + "/", "", "<h1>Khabar nahi mili</h1><p>Ye post yahan nahi hai.</p><a class=\"btn\" href=\"/\">K TV kholo</a>", null, true);
      return;
    }
    const when = new Date(post.time).toLocaleString("en-IN", { timeZone: "Asia/Kolkata",
      day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
    const paras = String(post.body || post.summary || "").split(/\n\n+/).filter(function (x) { return x.trim(); });
    // Apni banayi photo ka sangrah (Shiva order 2026-12-17): asli
    // photo na ho, ya photo wali site rok de (NDTV photo 403 deti
    // hai), to vishay se milti apni photo — Google page par bhi.
    const tLow = String(post.title || "").toLowerCase();
    const catUp = String(post.cat || "").toUpperCase();
    let apni = BASE + "/feed-photos/bharat.jpg";
    if (/ramayana|ramayan/.test(tLow)) apni = BASE + "/feed-photos/ramayana.jpg";
    else if (/phone|mobile|smartphone|vivo|samsung|iphone|oneplus|realme|redmi|oppo|pixel/.test(tLow) ||
        catUp.indexOf("TAKNEEK") !== -1 || catUp.indexOf("COMPANY") !== -1) apni = BASE + "/feed-photos/phone.jpg";
    else if (catUp.indexOf("CRICKET") !== -1 || catUp.indexOf("KHEL") !== -1) apni = BASE + "/feed-photos/cricket.jpg";
    const photo = (post.image && !/ndtvimg\.com/i.test(post.image)) ? post.image : apni;
    const media = "<div class=\"card\" style=\"padding:0\"><img src=\"" + esc(photo) + "\" alt=\"" +
      esc(post.title) + "\" referrerpolicy=\"no-referrer\" onerror=\"this.onerror=null;this.src='" + apni + "'\" /></div>";
    const body = "<span class=\"cat\">" + esc(post.cat || "Khabar") + "</span>" +
      "<h1>" + esc(post.title) + "</h1>" +
      "<p class=\"meta\"><b>K TV</b> · " + esc(when) + "</p>" + media +
      paras.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") +
      "<p class=\"meta\">Ye post K TV ne apne shabdon me likhi hai. Khabar " + esc(post.source) + " se mili thi. " +
      "<a href=\"" + esc(post.link) + "\" rel=\"noopener noreferrer\">Asal khabar padho</a></p>" +
      "<a class=\"btn\" href=\"/\">K TV par aur khabar, film aur series dekho</a>";
    page(res, 200, post.title + " | K TV", post.summary, BASE + "/khabar/" + post.slug,
      photo, body, {
        "@context": "https://schema.org", "@type": "NewsArticle", "headline": post.title,
        "description": post.summary, "datePublished": new Date(post.time).toISOString(),
        "author": { "@type": "Organization", "name": "K TV" },
        "publisher": { "@type": "Organization", "name": "K TV" },
        "mainEntityOfPage": BASE + "/khabar/" + post.slug, "inLanguage": "hi",
        "image": [photo]
      }, true);
    return;
  }
  page(res, 404, "Page nahi mila — K TV", "Ye page K TV par nahi mila.", BASE + "/", "",
    "<h1>Page nahi mila</h1><a class=\"btn\" href=\"/\">K TV kholo</a>", null);
};
