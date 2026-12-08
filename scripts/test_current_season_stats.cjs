/* Test the browser stats reader with the actual committed dataset. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const data=JSON.parse(fs.readFileSync('data/4dk-nba-league-stats-2026-27.json','utf8'));
const doc={readyState:'complete',querySelectorAll:()=>[]};
const window={};
const sandbox={window,document:doc,Date,fetch:async()=>({ok:true,json:async()=>data})};
vm.runInNewContext(fs.readFileSync('4dk-current-season-stats.js','utf8'),sandbox);
(async()=>{
 const api=window.FourDKSeasonStats;
 const snapshot=await api.load();
 assert.equal(snapshot.stamp,data.checked_utc);
 const names=[];
 for(const path of ['nba-top-50-december-2026.html','nba-weekly-boards-2026-12-01.html']){
  const html=fs.readFileSync(path,'utf8');
  for(const regex of [/<section class="rank-entry[^>]*>[\s\S]*?<h2>([^<]+)<\/h2>/g,/<article class="hm-profile"[^>]*>[\s\S]*?<h3>([^<]+)<\/h3>/g,/<h3 id="(?:mvp|rookie)-\d+">[\s\S]*?<span>([^<]+)<\/span><\/h3>/g]){
   for(const m of html.matchAll(regex))names.push(m[1]);
  }
 }
 assert.equal(names.length,82,'All Top 50, HM, MVP and rookie entries');
 for(const name of names){const row=api.find(snapshot,name);assert.ok(row,name+' missing verified stats');assert.ok(api.line(row).includes('PPG'));}
 assert.equal(api.find(snapshot,'not a real player'),null);
 console.log('PASS: all 82 ranking entries resolve to the canonical league dataset');
})().catch(e=>{console.error(e);process.exitCode=1;});
