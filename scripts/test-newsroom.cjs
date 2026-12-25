const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {sources,ingest,merge,normalize,validDate}=require('../4dk-newsroom.js');
const root=path.resolve(__dirname,'..');
assert(validDate('2026-12-25'));assert(!validDate('2026-02-29'));assert(!validDate('2026-13-01'));
const base={date:'2026-12-25',url:'example.html',title:'Example',category:'nba'};
assert.equal(normalize({...base,url:'https://example.com/test.html'}),null);assert.equal(normalize({...base,url:'../example.html'}),null);assert.equal(normalize({...base,category:'other'}),null);
assert.equal(merge([base],[{...base,summary:'Detailed summary'}]).length,1);assert.equal(merge([base],[{...base,summary:'Detailed summary'}])[0].summary,'Detailed summary');
assert.equal(merge([base],[{...base,date:'2026-12-24'}])[0].date,'2026-12-25');
const stories=merge(...sources.map(([file,kind])=>ingest(kind,JSON.parse(fs.readFileSync(path.join(root,file),'utf8')))));
assert(stories.length>0);assert.equal(new Set(stories.map(x=>x.url)).size,stories.length);
for(const [i,s] of stories.entries()){assert(fs.existsSync(path.join(root,s.url)),s.url);if(s.image)assert(fs.existsSync(path.join(root,s.image)),s.image);if(i)assert(stories[i-1].date>=s.date);}
for(const cat of ['nba','nfl','music','culture'])assert(stories.some(s=>s.category===cat),cat);
console.log('Newsroom: '+stories.length+' unique verified article paths, chronological ordering, four desks, safe URLs and date validation.');
