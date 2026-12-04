// Renders PWA icons and the default Open Graph image into public/. Run: node scripts/gen-brand-assets.cjs
const { chromium } = require('playwright');
const path = require('path');
const out = (f) => path.join(__dirname, '..', 'public', f);
const icon = (size) => `<html><body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:linear-gradient(135deg,#6d5efc 0%,#a855f7 60%,#f97316 125%);font-family:Inter,Arial,sans-serif">
<div style="color:#fff;font-weight:800;font-size:${size * 0.4}px;letter-spacing:-${size * 0.01}px">TN</div></body></html>`;
const og = `<html><body style="margin:0;width:1200px;height:630px;font-family:Inter,Arial,sans-serif;background:#0c0c11;color:#fff;position:relative;overflow:hidden">
<div style="position:absolute;inset:0;background:radial-gradient(700px 400px at 15% 10%,#3b2f9e 0%,transparent 60%),radial-gradient(600px 400px at 100% 100%,#7a2f12 0%,transparent 60%)"></div>
<div style="position:relative;padding:80px">
<div style="display:flex;align-items:center;gap:22px"><div style="width:84px;height:84px;border-radius:24px;display:grid;place-items:center;background:linear-gradient(135deg,#6d5efc,#a855f7 60%,#f97316 125%);font-weight:800;font-size:34px">TN</div><div style="font-size:46px;font-weight:800">ToolNest</div></div>
<div style="margin-top:60px;font-size:76px;font-weight:800;line-height:1.05;letter-spacing:-2px">Every tool you need,<br><span style="background:linear-gradient(90deg,#8a7dff,#c084fc 50%,#fb923c);-webkit-background-clip:text;color:transparent">right in your browser.</span></div>
<div style="margin-top:34px;font-size:30px;color:#b9b9c6">Images · PDF · Data · Code · Text · Media · 600+ free tools · No uploads</div>
</div></body></html>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const s of [192, 512]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(icon(s));
    await p.screenshot({ path: out(`icon-${s}.png`) });
  }
  await p.setViewportSize({ width: 1200, height: 630 });
  await p.setContent(og);
  await p.screenshot({ path: out('og.png') });
  await b.close();
})();
