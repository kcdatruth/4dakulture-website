'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const builder=require('./build-search-index.cjs'),engine=require('../4dk-search.js');
const root=path.resolve(__dirname,'..');
const entries=builder.CATEGORIES.flatMap(c=>{
 const file=JSON.parse(fs.readFileSync(path.join(root,'4dk-search-'+c+'.json'),'utf8'));
 assert.equal(file.version,1);assert.equal(file.category,c);assert(file.entries.every(x=>x.category===c));
 return file.entries;
});
assert(entries.length>=100);
assert.equal(new Set(entries.map(x=>x.url)).size,entries.length);
for(const d of entries){assert(builder.eligible(d.url),d.url);assert(fs.existsSync(path.join(root,d.url)),d.url);assert(engine.safeDoc(d),d.url);assert(!d.date||/^\d{4}-\d\d-\d\d$/.test(d.date),d.url);}
assert(!builder.eligible('nfl-rankings-week12-2026-editorial-draft.html'));
assert(!builder.eligible('drafts/article.html'));
assert(!builder.eligible('nba-4dk-oct27-editorial-hub.html'));
assert(!builder.parse('example.html','<html><head><title>Internal</title><meta name="robots" content="noindex"></head><body>Internal</body></html>'));
assert.equal(engine.fold('Luka Dončić'),'luka doncic');
for(const url of ['nba.html','nfl.html','hiphop.html','movies.html','4dk-music-hq.html','4dk-tv-hq.html']) { const d=entries.find(x=>x.url===url); assert(d&&d.date==='', 'Desk pages must not inherit an article publication date: '+url); }
assert(!engine.safeDoc({url:'https://external.example/article.html',title:'Example',kind:'Feature',category:'nba'}));
const docs=engine.compile(entries);
const has=(q,url,options)=>assert(engine.search(docs,q,options).some(x=>x.doc.url===url),q+' must find '+url);
has('Wemby','4dk-player-victor-wembanyama.html',{desk:'nba'});
has('Luka Dončić','4dk-player-luka-doncic.html');
has('Kobe Bryant','hub-kobe-bryant.html');
has('Clipse','album-files-lord-willin.html',{desk:'music'});
has('2Pac','album-files-me-against-the-world.html');
has('49ers','hub-49ers.html',{desk:'nfl'});
has('The Drop','the-drop-episode-8-hercules.html',{desk:'culture'});
has('Wembanyama','nba-weekly-boards-2026-11-03.html');
assert.equal(engine.search(docs,'randomzzqnotastory1234').length,0);
assert(engine.search(docs,'Kobe',{desk:'nba'}).every(x=>x.doc.category==='nba'));
const ranked=engine.search(docs,'MVP Watch',{desk:'nba',kind:'Rankings',sort:'newest'});
assert(ranked.length&&ranked.every(x=>x.doc.kind==='Rankings'));
assert(ranked.every((x,i)=>i===0||ranked[i-1].doc._date>=x.doc._date));
console.log('Universal Search: '+entries.length+' unique public pages; verified paths, aliases, accents, desk/type filters, date sorting and empty results.');
