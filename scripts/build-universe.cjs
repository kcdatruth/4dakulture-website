/* 4DK Universe: connect public catalog entries to editorial topics and article recommendations. */
'use strict';
const CATS=['nba','nfl','music','culture'];
const fold=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’'‘]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const slug=s=>fold(s).replace(/\s+/g,'-');
const safeFile=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]*\.html$/i.test(s);
const safeID=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]*$/.test(s);
const STOP=new Set('a an the of to and or for is are was were be been being with in on at by it its that this these those from as but not so than then they them their he she his her you your we our us me my has have had will would can could should do does did if when which who what how where why'.split(' '));
const COMMON=new Set('nba nfl 4dk da kulture deluxe game games week season december november october september current latest rankings ranking hq archive watch player players team teams league basketball football recap recaps nightcap watch issue files album albums music year years night preview final most more new time top original history story stories edition analysis points point after win wins loss losses first second third fourth through every'.split(' '));
const words=s=>fold(s).split(/\s+/).filter(Boolean);
const includes=(s,p)=>Boolean(p)&&(' '+s+' ').includes(' '+p+' ');
const article=d=>safeFile(d.url)&&d.kind!=='Desk & Archive'&&!/^(?:about|kcdatruth|210west|podcast|next-up|rankings|nba-rosters|nfl-rosters|4dk-rewind|4dk-hubs|4dk-topic|hub-[a-z0-9-]+)\.html$/i.test(d.url);
function topics(config,docs){
  const known=new Set(docs.map(d=>d.url)), m=new Map();
  function add(t){
    if(!safeID(t.id)||!CATS.includes(t.category)||!t.name||!['player','team','artist','album','series'].includes(t.type))return;
    const old=m.get(t.id);
    const z={...old,...t,aliases:[...new Set([...(old?.aliases||[]),...(t.aliases||[])].filter(Boolean))],primary:[...new Set([...(old?.primary||[]),...(t.primary||[])].filter(p=>known.has(p)))],path:t.path&&known.has(t.path)?t.path:old?.path||''};
    m.set(t.id,z);
  }
  for(const [cat,list] of [['nba',config.nbaTeams],['nfl',config.nflTeams]])for(const [name,...aliases] of list)add({id:slug(name),name,category:cat,type:'team',aliases,description:'Connected 4DK team analysis, rankings, previews and recaps.'});
  for(const d of docs.filter(d=>d.url.startsWith('4dk-player-')&&d.kind==='Player Files')){
    const id=d.url.slice('4dk-player-'.length,-5);
    const name=d.title.split(/\s+[—–|]\s+/)[0].trim();
    add({id,name,category:'nba',type:'player',aliases:config.playerAliases[id]||[],primary:[d.url],description:'Player scouting, rankings, Nightcaps and connected 4DK coverage.'});
  }
  for(const [cat,players] of [['nba',config.nbaExtras],['nfl',config.nflPlayers]])for(const [name,...aliases] of players){
    const id=slug(name);add({id,name,category:cat,type:'player',aliases,description:'Rankings, original analysis and connected coverage from 4DK.'});
  }
  function album(artist,name,url,aliases){
    if(!known.has(url))return;
    const existingArtist=[...m.values()].find(t=>t.type==='artist'&&[t.name,...t.aliases].some(a=>fold(a)===fold(artist)));
    const artistId=existingArtist?.id||'artist-'+slug(artist);if(existingArtist)artist=existingArtist.name;
    let albumId='album-'+slug(name);if(m.has(albumId)&&m.get(albumId).artistId!==artistId)albumId+='-'+slug(artist);
    add({id:artistId,name:artist,category:'music',type:'artist',aliases:aliases.filter(x=>x!=='tip'),primary:[url],description:'Album reviews, rankings and musical context from the 4DK archive.'});
    add({id:albumId,name,category:'music',type:'album',aliases:[name],artist,artistId,primary:[url],description:'The original 4DK review and connected album or artist coverage.'});
  }
  for(const [artist,name,short,aliases] of config.albums)album(artist,name,'album-files-'+short+'.html',aliases);
  for(const [artist,name,url,aliases] of config.extraAlbums)album(artist,name,url,aliases);
  // Standard future Album Files headings register automatically, while irregular
  // historical titles remain mapped explicitly rather than guessing the artist.
  const registered=new Set([...m.values()].filter(t=>t.type==='album').flatMap(t=>t.primary));
  for(const d of docs.filter(d=>/^album-files-[a-z0-9-]+\.html$/.test(d.url)&&d.kind==='Album Files'&&!registered.has(d.url))){
    const match=d.title.match(/^(.{1,65}?)\s+[—–]\s+(.{1,100}?)\s*\|\s*4DK Album Files\b/i);
    if(match)album(match[1].trim(),match[2].trim(),d.url,[]);
  }
  for(const t of config.series)add(t);
  for(const t of config.legacy)add({...t,featured:true});
  return [...m.values()];
}
function prepare(d){
  return {...d,ft:fold(d.title),fh:fold(d.head),fs:fold(d.summary),fu:fold(d.url.replace(/\.html$/i,'')),terms:new Set(String(d.terms||'').split(' ').filter(Boolean)),metaWords:new Set(words(d.title+' '+d.summary+' '+d.head).filter(x=>x.length>=3&&!STOP.has(x)&&!COMMON.has(x)&&!/\d/.test(x)))};
}
function topicMatch(t,d){
  if(t.category!==d.category||d.url===t.path)return 0;
  if(t.primary.includes(d.url))return 110;
  if(!article(d))return 0;
  // The Game is an artist name, but the ordinary phrase is not a reliable match.
  if(t.id==='artist-the-game'&&!['the documentary','jayceon','the game rapper','compton rapper'].some(x=>[d.ft,d.fh,d.fs].some(f=>includes(f,x))))return 0;
  let score=0;
  const aliases=[...new Set([t.name,...t.aliases].map(fold).filter(Boolean))];
  for(const a of aliases){
    // Avoid treating numeric album titles and ordinary words as body mentions.
    if(t.type==='album'&&(/^\d+$/.test(a)||['the diary','take care','hard core','soul food','the infamous','the documentary'].includes(a))){
      if(includes(d.ft,a)&&includes(d.ft,fold(t.artist)))score=Math.max(score,85);
      else if((includes(d.fh,a)||includes(d.fs,a))&&[d.ft,d.fh,d.fs].some(f=>includes(f,fold(t.artist))))score=Math.max(score,65);
      continue;
    }
    if(includes(d.ft,a)||includes(d.fu,a))score=Math.max(score,88);
    if(includes(d.fs,a))score=Math.max(score,70);
    if(includes(d.fh,a))score=Math.max(score,57);
    if(t.type==='album')continue;
    if(t.type==='artist'&&['the game','t i','nas','yg'].includes(a))continue;
    if(t.type==='series'&&a==='the drop')continue;
    const parts=words(a).filter(x=>!STOP.has(x));
    if(parts.length>0&&parts.every(x=>d.terms.has(x)))score=Math.max(score,18);
  }
  return score;
}
function family(path){
  const patterns=[[/^nba-nightcap-/,'NBA Nightcap'],[/^nba-weekly-boards-/,'NBA Rankings HQ'],[/^nba-stock-watch-/,'Stock Watch'],[/^nba-film-room-/,'Film Room'],[/^nfl-rankings-week/,'NFL Rankings HQ'],[/^nfl-sunday-recap-week/,'What We Learned Sunday'],[/^nfl-thursday-recap|^nfl-tnf-/,'Thursday Night Football'],[/^nfl-mnf-/,'Monday Night Football'],[/^nfl-snf-/,'Sunday Night Football'],[/^nfl-playoff-hq-week/,'Playoff HQ'],[/^mamba-file-/,'Mamba Files'],[/^me7o-file-/,'ME7O Files'],[/^king-file-/,'King Files'],[/^the-answer-files-\d|^answer-file-/,'The Answer Files'],[/^vick-file-/,'Vick Files'],[/^album-files-/,'The Album Files'],[/^the-drop-/,'The Drop'],[/^movie-files-/,'The Movie Files'],[/^4dk-player-/,'Player Files']];
  return patterns.find(([r])=>r.test(path))?.[1]||'';
}
function build(config,entries){
  const docs=entries.filter(d=>safeFile(d.url)&&CATS.includes(d.category)).map(prepare);
  const byUrl=new Map(docs.map(d=>[d.url,d])), catalog=[], shards={};
  const allTopics=topics(config,docs);
  const articleTopics=new Map();
  for(const cat of CATS){
    const group=docs.filter(d=>d.category===cat), card=Object.fromEntries(group.map(d=>[d.url,{title:d.title,kind:d.kind,date:d.date||'',summary:d.summary||''}]));
    const details={},meta={};
    for(const t of allTopics.filter(t=>t.category===cat)){
      const hits=group.map(d=>({url:d.url,score:topicMatch(t,d)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||(byUrl.get(b.url).date||'').localeCompare(byUrl.get(a.url).date||'')||a.url.localeCompare(b.url));
      if(!hits.length)continue;
      const primary=t.primary.filter(p=>byUrl.has(p)&&p!==t.path);
      const item={id:t.id,name:t.name,type:t.type,category:cat,path:t.path||'',description:t.description,artist:t.artist||'',artistId:t.artistId||'',aliases:t.aliases,count:hits.length,focused:hits.filter(x=>x.score>=57).length,featured:Boolean(t.featured),primary};
      catalog.push(item);meta[t.id]=item;details[t.id]=hits.map(x=>[x.url,x.score]);
      for(const x of hits){if(!articleTopics.has(x.url))articleTopics.set(x.url,[]);articleTopics.get(x.url).push({id:t.id,name:t.name,type:t.type,score:x.score});}
    }
    // Within a desk, meaningful shared topic and distinctive metadata are stronger
    // than generic body mentions; series continuity is an explicit fallback.
    const pool=group.filter(article), df=new Map();
    for(const d of pool)for(const w of d.metaWords)df.set(w,(df.get(w)||0)+1);
    const related={};
    for(const d of pool){
      const tags=articleTopics.get(d.url)||[], dFamily=family(d.url), focusTags=tags.filter(x=>x.score>=70).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
      const broad=tags.filter(x=>x.score>=57).length>12;
      const topTags=(broad?focusTags.filter(x=>x.score>=88):focusTags).slice(0,4);
      const matches=[];
      for(const o of pool){
        if(o.url===d.url)continue;
        const other=articleTopics.get(o.url)||[], match=[];
        for(const x of tags){const y=other.find(z=>z.id===x.id);if(!y)continue;
          if(Math.max(x.score,y.score)>=70&&Math.min(x.score,y.score)>=57)match.push({name:x.name,value:Math.min(x.score,y.score)*0.8+Math.max(x.score,y.score)*0.15+(x.score>=88?28:0)});
          else if(Math.max(x.score,y.score)>=88&&Math.min(x.score,y.score)>=18&&!broad)match.push({name:x.name,value:17+(x.score>=88?10:0)});
        }
        match.sort((a,b)=>b.value-a.value);
        let weight=0,shared=0;
        for(const w of d.metaWords)if(o.metaWords.has(w)&&(df.get(w)||0)<Math.max(5,pool.length*0.42)){weight+=Math.log(1+pool.length/(df.get(w)||1));shared++;}
        const textScore=shared>=2?Math.min(26,weight/(Math.sqrt(Math.max(1,d.metaWords.size)*Math.max(1,o.metaWords.size)))*85):0;
        const sameSeries=Boolean(dFamily&&dFamily===family(o.url)&&dFamily!=='Player Files');
        const topical=match.length?match[0].value+Math.min(30,match.slice(1,4).reduce((n,x)=>n+x.value*0.15,0)):0;
        const score=topical+textScore+(sameSeries?(broad&&d.kind==='Rankings'?100:15):0);
        if(!topical&&!sameSeries&&textScore<4)continue;
        const reason=sameSeries&&broad&&d.kind==='Rankings'?('More from '+dFamily):topical>=17?('Shared topic: '+match[0].name):sameSeries?('More from '+dFamily):'Related coverage';
        matches.push({url:o.url,score,reason,date:o.date||''});
      }
      matches.sort((a,b)=>b.score-a.score||b.date.localeCompare(a.date)||a.url.localeCompare(b.url));
      related[d.url]={topics:topTags.map(x=>x.id),links:matches.slice(0,4).map(x=>[x.url,x.reason])};
    }
    shards[cat]={version:1,category:cat,cards:card,topics:details,meta,related};
  }
  catalog.sort((a,b)=>Number(b.featured)-Number(a.featured)||b.focused-a.focused||b.count-a.count||a.name.localeCompare(b.name));
  return {catalog:{version:1,topics:catalog,indexed:docs.length},shards};
}
function wire(html,category){
  if(!CATS.includes(category)||typeof html!=='string')return html;
  const tag='<script defer src="/4dk-universe.js?v=1" data-dk-universe-article="'+category+'"></script>';
  if(/<script\b[^>]*data-dk-universe-article=/i.test(html))return html.replace(/<script\b[^>]*data-dk-universe-article=["'][^"']+["'][^>]*>\s*<\/script>/i,tag);
  for(const re of [/<\/body\s*>/gi,/<\/html\s*>/gi]){const matches=[...html.matchAll(re)];if(matches.length){const i=matches[matches.length-1].index;return html.slice(0,i)+tag+'\n'+html.slice(i);}}
  return html+'\n'+tag+'\n';
}
module.exports={CATS,fold,slug,topics,article,topicMatch,prepare,build,wire,safeID,safeFile};
if(typeof require!=='undefined'&&require.main===module){
  const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
  const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
  const config=read('4dk-universe-topics-config.json'), entries=CATS.flatMap(c=>read('4dk-search-'+c+'.json').entries);
  if(entries.length<100)throw Error('Search catalog incomplete; preserve existing Universe.');
  const result=build(config,entries);
  if(result.catalog.topics.length<60)throw Error('Universe catalog incomplete.');
  fs.writeFileSync(path.join(root,'4dk-universe-catalog.json'),JSON.stringify(result.catalog)+'\n');
  for(const cat of CATS)fs.writeFileSync(path.join(root,'4dk-universe-'+cat+'.json'),JSON.stringify(result.shards[cat])+'\n');
  let wired=0;for(const doc of entries.filter(article)){
    const p=path.join(root,doc.url);if(!fs.existsSync(p))throw Error('Missing published page '+doc.url);
    const before=fs.readFileSync(p,'utf8'),after=wire(before,doc.category);if(after!==before){fs.writeFileSync(p,after);wired++;}
  }
  console.log('4DK Universe: '+result.catalog.topics.length+' topics; '+wired+' article pages newly connected.');
}
