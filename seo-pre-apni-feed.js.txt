// api/seo.js — K TV Google pages (Shiva order par).
// Har film aur har web series ka alag server page + sitemap,
// taaki Google par film/series ka naam likhne par page mile.
// Data wahi data.json hai jo site chalati hai.
const DATA = require("../data.json");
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
function page(res, status, title, desc, canonical, img, body, jsonLd) {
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
    "footer{margin-top:28px;color:#8a8a8a;font-size:14px}footer a{color:#cfcfcf}</style></head><body>" +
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
  page(res, 404, "Page nahi mila — K TV", "Ye page K TV par nahi mila.", BASE + "/", "",
    "<h1>Page nahi mila</h1><a class=\"btn\" href=\"/\">K TV kholo</a>", null);
};
