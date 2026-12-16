// api/news.js — band hai (Shiva order 2026-12-17).
// Pehle Feed dusron ki khabar seedha dikhati thi. Shiva ne bola:
// khabar duniya ki ho, lekin likhi hamari apni ho, dusron ki
// copy na ho. Ab Feed apni likhi post dikhati hai jo likhne
// wali machine banati hai. Ye purana raasta band hai taaki
// copy wali khabar wapas na aaye.
module.exports = async function handler(req, res) {
  res.setHeader("content-type", "application/json; charset=utf-8");
  res.setHeader("cache-control", "no-store");
  res.statusCode = 410;
  res.end(JSON.stringify({ ok: false, items: [], error: "Ye raasta band hai. Feed me ab K TV ki apni likhi khabar aati hai." }));
};
