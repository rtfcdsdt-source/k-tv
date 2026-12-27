export default function handler(req, res) {
  res.status(410).setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end("This website is closed.");
}
