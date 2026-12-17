import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { DOWNLOAD_URL } from './release-config.mjs';
const html=fs.readFileSync('site/index.html','utf8');
assert.ok(html.includes('Creative'),'Published headline missing');
assert.ok(html.includes('See Vivid\u00a0Flow in '),'Creations heading must keep the product name together');
assert.ok(!html.includes('<title>Dream Motion'),'Old page title survived');
assert.ok(!html.includes('https://events.framer.com/script'),'Hosted analytics bootstrap remains');
assert.ok(!html.includes('id="__framer-badge-container"'),'Hosted badge mount remains');
assert.ok(fs.existsSync('site/hosting.css'),'Mobile navigation styles missing');
const report=JSON.parse(fs.readFileSync('reports/export.json'));
assert.ok(report.pages?.some(page=>page.route==='terms'),'Published privacy page was not exported');
for(const page of report.pages){
  const source=fs.readFileSync(path.join('site',page.file),'utf8');
  for (const match of source.matchAll(/href="(https:\/\/github\.com\/hellojulian\/vivid-flow\/releases\/download\/[^"]+)"/g)) assert.equal(match[1], DOWNLOAD_URL, 'Stale download link on '+page.file);
  assert.ok(!source.includes('id="__framer-badge-container"'),'Hosted badge remains on '+page.file);
  assert.ok(!source.includes('https://events.framer.com/script'),'Hosted analytics remains on '+page.file);
  assert.ok(!source.includes('https://decisive-adapts-589437.framer.app'),'Source-site URL remains on '+page.file);
  assert.ok(source.includes('/vivid-flow/hosting.css'),'Hosting styles missing on '+page.file);
  assert.ok(!/>Testimonials<|>Pricing<|>About</.test(source),'Template mobile menu labels remain on '+page.file);
  for(const match of source.matchAll(/(?:href|src)="(\/vivid-flow\/[^"?#]*)(?:[^\"]*)"/g)){
    const relative=decodeURIComponent(match[1].slice('/vivid-flow/'.length));
    const file=path.resolve('site',relative||'index.html');
    assert.ok(file.startsWith(path.resolve('site')+path.sep),'Link escaped the site directory');
    assert.ok(fs.existsSync(file),'Missing local link or asset on '+page.file+': '+relative);
    if(fs.statSync(file).isDirectory())assert.ok(fs.existsSync(path.join(file,'index.html')),'Missing linked page: '+relative);
  }
}
const privacy=fs.readFileSync('site/terms/index.html','utf8');
assert.ok(privacy.includes('Google Drive backup'),'Updated privacy content missing');
assert.ok(privacy.includes('hi@studiohola.au'),'Privacy contact missing');
assert.ok(privacy.includes('You can edit or delete supported prompts'),'Vivid Flow content controls missing');
assert.ok(privacy.includes('Existing Drive backups must be deleted separately'),'Drive deletion instructions missing');
assert.ok(!/Google Calendar|itinerar|shared-link management tokens|local plans and notes/i.test(privacy),'Daydreamer policy content remains');
assert.ok(fs.readFileSync('site/sitemap.xml','utf8').includes(report.target+'terms'),'Privacy URL missing from sitemap');
for(const asset of report.assets){
  const file=path.join('site',asset.local);
  assert.ok(fs.statSync(file).size>0,'Missing/empty asset: '+asset.local);
  if(/script_main\..*\.mjs$/.test(file)){
    const js=fs.readFileSync(file,'utf8');
    assert.ok(!js.includes('document.getElementById(`__framer-badge-container`)'),'Badge bootstrap remains');
    assert.ok(js.includes('/vivid-flow/'),'GitHub Pages base path missing');
    assert.ok(js.includes('siteCanonicalURL:'+JSON.stringify(new URL(report.target).origin)),'Canonical origin must not repeat the project path');
  }
  if(/\.mjs$/.test(file)){
    const js=fs.readFileSync(file,'utf8');
    for (const match of js.matchAll(/https:\/\/github\.com\/hellojulian\/vivid-flow\/releases\/download\/[^\s"'`<>\\]+?\.dmg(?:\?[^\s"'`<>\\]*)?/g)) assert.equal(match[0], DOWNLOAD_URL, 'Stale hydrated download link in '+asset.local);
    if(js.includes('framer-hwj3cv')) assert.ok(js.includes('See Vivid\u00a0Flow in '), 'Hydrated Creations heading must keep the product name together');
    if(js.includes('MobileStack')){
      assert.ok(!/children:`(?:Testimonials|Pricing|About)`/.test(js),'Template mobile links remain in hydrated navigation');
      for(const label of ['Overview','Use Cases','Examples','Download for Mac'])assert.ok(js.includes('children:'+JSON.stringify(label)),'Missing mobile navigation item: '+label);
    }
  }
}
assert.ok(html.includes('https://github.com/hellojulian/vivid-flow/releases/download/'),'App download missing');
console.log(`Static checks passed: ${report.pages.length} pages, ${report.assets.length} assets; local links, metadata, download, badge and telemetry bootstrap checked.`);
