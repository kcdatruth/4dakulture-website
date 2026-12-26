/* Build the public 4DK universal-search index from committed HTML. No external requests. */
'use strict';
const CATEGORIES=['nba','nfl','music','culture'];
const SKIP=/^(?:404|offline|index|homepage-classic|4dk-search|4dk-topic|4dk-latest|album-draft|82-0|17-0|4dk-my-career|4dk-interactive)\.html$|^4dk-oct27-complete-opening-week-results\.html$|^nba-4dk-oct27-editorial-hub\.html$|(?:release.blockers|editorial.draft|editorial.review|integrated.edition.review|stats.audit|game.log.audit|verification.ledger|verified.player.facts|verified.desk|primary.source.recheck|screenshot.verified|player.stats.verified|verified.addendum|card.snippet|cards.insert|article.template)/i;
function eligible(path){return typeof path==='string'&&/^[a-z0-9][a-z0-9-]*\.html$/i.test(path)&&!SKIP.test(path);}
const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',rsquo:"’",lsquo:"‘",rdquo:'”',ldquo:'“',ndash:'–',mdash:'—',hellip:'…',middot:'·',bull:'•',eacute:'é',Eacute:'É',ouml:'ö',uuml:'ü',aacute:'á',iacute:'í',oacute:'ó',uacute:'ú',ccedil:'ç'};
function decode(s){return String(s||'').replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi,(all,key)=>{if(key[0]==='#'){const n=key[1].toLowerCase()==='x'?parseInt(key.slice(2),16):parseInt(key.slice(1),10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):' ';}return named[key]??all;});}
const clean=s=>decode(String(s||'').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
function fold(s){return String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’'‘]/g,'').replace(/[^a-z0-9]+/g,' ').trim();}
const words=s=>fold(s).split(/\s+/).filter(Boolean);
const STOP=new Set('a an the of to and or for is are was were be been being with in on at by it its that this these those from as but not so than then they them their he she his her you your we our us me my has have had will would can could should do does did if when which who what how where why'.split(' '));
const tokens=s=>words(s).filter(x=>!STOP.has(x)&&x.length<=40);
const clamp=(s,n)=>s.length<=n?s:s.slice(0,n).replace(/\s+\S*$/,'')+'…';
function attributes(tag){const out={};for(const m of tag.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))out[m[1].toLowerCase()]=decode(m[2]??m[3]??m[4]);return out;}
function metas(html){const out={};for(const m of html.matchAll(/<meta\b[^>]*>/gi)){const a=attributes(m[0]);const key=(a.name||a.property||a['http-equiv']||'').toLowerCase();if(key)out[key]=a.content||'';}return out;}
function stripMarkup(html){
  return html.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|template|svg|nav|footer)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ');
}
function getMatch(s,regex){return clean(s.match(regex)?.[1]||'');}
function category(p){
  if(/^(?:nfl|afc-|nfc-|rams-|bears-patriots|hub-49ers|vick-file|top-50-nfl|4dk-nfl|jaxson-dart)/.test(p))return 'nfl';
  if(/^(?:nba|4dk-(?:nba|league-player|player-|nightcap|king-files)|top-50-nba|hub-(?:allen|kobe|lebron|carmelo|lakers)|mamba-file|me7o-file|king-file|the-answer-files|answer-file|when-kobe|russell-westbrook|giannis-|kawhi-|jalen-duren|minnesota-|milwaukee-)/.test(p))return 'nba';
  if(/^(?:hiphop|album-files|classic-albums|music-|top-\d+-(?:east|west|midwest|southern|rappers)|4dk-(?:album|music|rotation)|hov-|jeezy-|tha-carter|dangelo-|verzuz)/.test(p))return 'music';
  return 'culture';
}
function kind(p){
  if(/(?:nightcap-\d{4}|nightcap-opening|nightcap-preview|bears-patriots-tnf)/.test(p))return 'Nightcap';
  if(/(?:weekly-boards-\d|power-rankings-week|rankings-week|top-\d+-|mvp-watch-week|rookie-watch-week|nba-rookie-watch-\d|nba-power30-)/.test(p))return 'Rankings';
  if(/(?:film-room-)/.test(p))return 'Film Room';
  if(/^album-files-/.test(p))return 'Album Files';
  if(/^4dk-player-/.test(p))return 'Player Files';
  if(/^(?:nfl-(?:mnf-|snf-|sunday-recap-week|thursday-recap-week|tnf-|thanksgiving)|rams-week1-loss)/.test(p))return 'NFL Recap';
  if(/^(?:mamba-file-|me7o-file-|king-file-|the-answer-files-\d|answer-file-|vick-file-)/.test(p))return 'Retrospective';
  if(/^(?:the-drop-|movie-files-)/.test(p))return 'Film & TV';
  if(/(?:-hq\.html|-archive\.html|-recaps\.html|-directory\.html|-library\.html|-files\.html|^hub-|^stories\.html|^nba\.html|^nfl\.html|^hiphop\.html|^movies\.html|^throwback\.html|^rankings\.html|^magazine\.html|^4dk-hubs\.html)/.test(p))return 'Desk & Archive';
  if(/(?:preview|kickoff|gameday)/.test(p))return 'Preview';
  return 'Feature';
}
function validDate(s){if(!/^\d{4}-\d\d-\d\d$/.test(s||''))return false;try{return new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;}catch{return false;}}
function normalizeDate(s){const v=String(s||'').match(/\d{4}-\d\d-\d\d/)?.[0];return validDate(v)?v:'';}
function manifestMap(data){
  const m=new Map(), add=(url,date,title,summary,label)=>{
    if(!eligible(url))return;const old=m.get(url)||{}, d=normalizeDate(date);
    if(!old.date||d>=old.date)m.set(url,{date:d||old.date||'',title:title||old.title||'',summary:summary||old.summary||'',label:label||old.label||''});
  };
  for(const x of data['nba-nightcap-index.json']||[])add(x.href,x.date_iso,x.title,x.deck,'Nightcap');
  for(const name of ['nfl-weekly-index.json','nfl-articles.json'])for(const x of data[name]?.articles||[])add(x.url,x.date,x.title,x.summary,x.type==='RANKINGS'?'Rankings':x.type==='PREVIEW'?'Preview':'');
  const c=data['4dk-culture-headlines.json']||{};
  for(const x of c.music||[])add(x.url,x.date,x.title,x.summary,'Album Files');
  for(const x of c.tv||[])add(x.url,x.date,x.title,x.summary,'Film & TV');
  for(const x of data['4dk-newsroom-specials.json']?.articles||[])add(x.url,x.date,x.title,x.summary,'');
  const p=data['nba-power30-current-display.json'];if(p?.edition)add('nba-weekly-boards-'+p.edition+'.html',p.edition,'','','Rankings');
  return m;
}
const MANIFESTS=['nba-nightcap-index.json','nfl-weekly-index.json','nfl-articles.json','4dk-culture-headlines.json','4dk-newsroom-specials.json','nba-power30-current-display.json'];
function parse(path,html,manifest){
  if(!eligible(path)||typeof html!=='string'||!/<(?:html|head|body|article|main)\b/i.test(html))return null;
  const meta=metas(html);
  if(/\bnoindex\b/i.test(meta.robots||'')||meta.refresh||/\b(?:not for publication|editorial preview\s*[—–-]\s*not published|do not publish)\b/i.test(meta.description||''))return null;
  const raw=stripMarkup(html),body=raw.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i)?.[1]||raw;
  const main=body.match(/<main\b[^>]*>([\s\S]*?)<\/main\s*>/i)?.[1]||body;
  const type=kind(path), core=type==='Desk & Archive'?main.replace(/<details\b[^>]*>[\s\S]*?<\/details\s*>/gi,' '):main;
  let title=getMatch(raw,/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)||meta['og:title']||getMatch(core,/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/i);
  title=title.replace(/\s*(?:\||—|–|·)\s*(?:4\s*Da\s*Kulture|4DK Magazine|4 Da Kulture Media)\s*$/i,'').trim();
  if(!title||/^untitled|^error|^page not found/i.test(title))return null;
  const h=[...core.matchAll(/<h[123]\b[^>]*>([\s\S]*?)<\/h[123]\s*>/gi)].map(x=>clean(x[1])).filter(Boolean);
  const bodyText=clean(core);
  if(bodyText.length<60&&type!=='Desk & Archive')return null;
  let summary=clean(manifest?.summary||meta.description||meta['og:description']||'');
  if(!summary||/^(?:Original long-form sports, music and television analysis|4 Da Kulture is an independent publication)/i.test(summary)){
    summary=[...core.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p\s*>/gi)].map(x=>clean(x[1])).find(x=>x.length>=55&&!/^(?:updated|published|by 4dk|click|sign up|loading)/i.test(x))||'';
  }
  const date=manifest?.date||normalizeDate(meta['article:published_time'])||normalizeDate(meta.date)||normalizeDate(path)||(type==='Desk & Archive'?'':normalizeDate((core.match(/<time\b[^>]*datetime=["']([^"']+)["']/i)||[])[1]));
  const series=manifest?.label||type;
  const title2=clean(manifest?.title||''); // Preserve actual document title, plus original feed headline for matching.
  const head=clamp([title2,...h].filter(Boolean).join(' · '),2000);
  // Body is stored only as sorted, unique normalized terms, not as a copy of the article.
  const terms=[...new Set(tokens(bodyText))].sort().join(' ');
  return {url:path,title:clamp(title,180),category:category(path),kind:series,date:date||'',summary:clamp(summary,260),head,terms};
}
function archiveDoc(path,html,data){
  if(!/^nba-weekly-boards-\d{4}-\d\d-\d\d\.html$/.test(path)||!data||!Array.isArray(data.teams))return null;
  const meta=metas(html),title=getMatch(html,/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);if(!title)return null;
  const entries=[...data.teams,...(data.mvp_watch||[]),...(data.rookie_watch||[])];
  const heads=entries.map(x=>x.name).filter(Boolean);
  const text=entries.flatMap(x=>[x.name,x.headline,x.analysis,x.outlook,x.key_players?.join(' '),x.stat_note,x.stat_line]).filter(Boolean).join(' ');
  return {url:path,title:clamp(title,180),category:'nba',kind:'Rankings',date:normalizeDate(path),summary:clamp(clean(meta.description||''),260),head:clamp(heads.join(' · '),2000),terms:[...new Set(tokens(text))].sort().join(' ')};
}
function shards(entries){
  const valid=entries.filter(Boolean), seen=new Set();
  return Object.fromEntries(CATEGORIES.map(cat=>[cat,{version:1,category:cat,entries:valid.filter(x=>x.category===cat&&!seen.has(x.url)&&seen.add(x.url)).sort((a,b)=>a.url.localeCompare(b.url))}]));
}
module.exports={CATEGORIES,MANIFESTS,eligible,category,kind,fold,parse,archiveDoc,manifestMap,shards,tokens};
if(typeof require!=='undefined'&&require.main===module){
  const fs=require('node:fs'),path=require('node:path');
  const root=path.resolve(__dirname,'..');
  const data={};for(const name of MANIFESTS){const p=path.join(root,name);if(fs.existsSync(p))data[name]=JSON.parse(fs.readFileSync(p,'utf8'));}
  const map=manifestMap(data), docs=[];
  for(const f of fs.readdirSync(root).filter(eligible)){const full=path.join(root,f);if(!fs.statSync(full).isFile())continue;const html=fs.readFileSync(full,'utf8');let doc=parse(f,html,map.get(f));if(!doc&&/^nba-weekly-boards-\d{4}-\d\d-\d\d\.html$/.test(f)){const p=path.join(root,f.replace('nba-weekly-boards-','nba-weekly-boards-archive-').replace('.html','.json'));if(fs.existsSync(p))doc=archiveDoc(f,html,JSON.parse(fs.readFileSync(p,'utf8')));}if(doc)docs.push(doc);}
  if(docs.length<100||CATEGORIES.some(c=>!docs.some(d=>d.category===c)))throw Error('Refusing to replace a populated search index with an incomplete build.');
  for(const [c,d] of Object.entries(shards(docs)))fs.writeFileSync(path.join(root,'4dk-search-'+c+'.json'),JSON.stringify(d)+'\n');
  console.log('Indexed '+docs.length+' public 4DK pages.');
}
