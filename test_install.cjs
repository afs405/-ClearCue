const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const events = {};
const scope = 'https://example.org/-ClearCue/';
let assets;
const context = {
  URL, Request, self: {
    registration: {scope},
    addEventListener: (type, listener) => { events[type] = listener; },
  },
  caches: {open: async () => ({addAll: async requests => {assets = requests.map(r => r.url)}})}
};
vm.runInNewContext(fs.readFileSync('sw.js','utf8'), context);

(async () => {
  let ready;
  events.install({waitUntil(promise){ready = promise;}});
  await ready;
  const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
  const html = fs.readFileSync('index.html','utf8');
  const required = [...html.matchAll(/(?:src|href)="(public\/[^"]+)"/g)].map(m=>m[1]);
  required.push('index.html','manifest.webmanifest',...manifest.icons.map(icon=>icon.src));
  for(const f of fs.readdirSync('public/vendor')){
    if(/\.(js|mjs|gz)$/.test(f))required.push('public/vendor/'+f);
  }
  for(const path of required)assert(assets.includes(scope + path),path+' missing from offline cache');
  for(const url of assets){
    assert(url.startsWith(scope));
    assert(fs.statSync(url.slice(scope.length)).size>0,url);
  }
  for(const [method,path] of [['POST',''],['GET','../'],['GET','private.pdf'],['GET','api/ask']]){
    events.fetch({request:new Request(new URL(path,scope),{method}),respondWith(){assert.fail('Attempted to cache '+path)}});
  }
  console.log(assets.length+' offline resources verified');
})().catch(err=>{console.error(err);process.exitCode=1});
