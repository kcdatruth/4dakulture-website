'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {CATS,article,wire,safeID,safeFile}=require('./build-universe.cjs');
const root=path.resolve(__dirname,'..'),read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8')),html=f=>fs.readFileSync(path.join(root,f),'utf8');
const catalog=read('4dk-universe-catalog.json'),entries=CATS.flatMap(c=>read('4dk-search-'+c+'.json').entries),ids=new Set(),paths=new Set(entries.map(d=>d.url));
assert.equal(catalog.indexed,entries.length);assert(catalog.topics.length>=200);assert.equal(catalog.topics.filter(t=>t.type==='team').length,62);assert(!paths.has('4dk-topic.html'));
const shards=Object.fromEntries(CATS.map(c=>[c,read('4dk-universe-'+c+'.json')]));
for(const t of catalog.topics){
 assert(safeID(t.id)&&!ids.has(t.id),t.id);ids.add(t.id);
 const s=shards[t.category],rows=s.topics[t.id];assert(rows&&rows.length===t.count&&t.count>0,t.id);
 assert.equal(rows.filter(r=>r[1]>=57).length,t.focused);assert.deepEqual(s.meta[t.id],t);
 if(t.path){assert(safeFile(t.path)&&html(t.path).includes('data-dk-topic="'+t.id+'"'),t.path);}
 assert.equal(new Set(rows.map(r=>r[0])).size,rows.length);
 for(const [p,score] of rows){assert(paths.has(p)&&s.cards[p]&&score>0&&safeFile(p),p);}
 for(const p of t.primary){assert(rows.some(r=>r[0]===p),p);}
}
let wired=0;
for(const d of entries.filter(article)){
 const content=html(d.url),s=shards[d.category],r=s.related[d.url];assert(r,d.url);
 assert.equal((content.match(/data-dk-universe-article=/g)||[]).length,1,d.url);
 assert(content.includes('data-dk-universe-article="'+d.category+'"'),d.url);
 assert(r.links.length<=4);assert.equal(new Set(r.links.map(x=>x[0])).size,r.links.length);
 for(const [p,reason] of r.links)assert(p!==d.url&&paths.has(p)&&s.cards[p]&&reason,d.url+' -> '+p);
 for(const id of r.topics)assert(s.meta[id]&&s.topics[id].some(x=>x[0]===d.url),id);
 wired++;
}
function has(cat,id,p){assert(shards[cat].topics[id].some(x=>x[0]===p),id+' '+p);}
has('nba','victor-wembanyama','4dk-player-victor-wembanyama.html');
has('nba','kobe-bryant','mamba-file-001-kobe-2005-06.html');
has('music','artist-clipse','album-files-lord-willin.html');
has('music','album-lord-willin','album-files-lord-willin.html');
has('music','artist-2pac','album-files-me-against-the-world.html');
has('music','artist-2pac','album-files-all-eyez-on-me.html');
assert(shards.nba.related['nba-weekly-boards-2026-12-22.html'].links.some(x=>x[0]==='nba-weekly-boards-2026-12-15.html'));
const sample='<html><body><p>Original editorial copy</p></body></html>';
const linked=wire(sample,'nba');assert.equal(wire(linked,'nba'),linked);
assert.equal(linked.replace(/<script defer src="\/4dk-universe\.js\?v=1" data-dk-universe-article="nba"><\/script>\n/,''),sample);
assert.equal(wire(sample,'invalid'),sample);
assert(!html('4dk-topic.html').includes('data-dk-universe-article='));
console.log('Universe verified: '+catalog.topics.length+' hubs, '+wired+' connected article pages, six curated hubs retained.');
