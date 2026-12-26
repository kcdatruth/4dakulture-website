/* 4DK Universal Search: local search of the generated public article catalog. */
(function(){
'use strict';
const DESKS={all:'All',nba:'NBA',nfl:'NFL',music:'Hip-Hop',culture:'Culture'};
const STOP=new Set('a an the of to and or for is are was were be been being with in on at by it its that this these those from as but not so than then they them their he she his her you your we our us me my has have had will would can could should do does did if when which who what how where why'.split(' '));
const ALIAS_GROUPS=[['wemby','wembanyama'],['luka','doncic'],['sga','gilgeous'],['joker','jokic'],['2pac','tupac','pac'],['niners','49ers','9ers'],['mamba','kobe'],['russ','westbrook'],['melo','carmelo'],['ai','iverson'],['hov','jayz','jay'],['bron','lebron'],['ant','edwards'],['sixers','76ers'],['clips','clippers'],['dbook','booker'],['sengun','alperen']];
const alias=new Map();for(const group of ALIAS_GROUPS)for(const t of group)alias.set(t,group.filter(x=>x!==t));
const fold=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’'‘]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const words=s=>fold(s).split(/\s+/).filter(Boolean);
const set=s=>new Set(words(s));
function queryTokens(q){const normalized=fold(q).replace(/\b2 pac\b/g,'2pac').replace(/\bjay z\b/g,'jayz');const all=words(normalized), filtered=all.filter(x=>!STOP.has(x));return [...new Set((filtered.length?filtered:all).slice(0,16))];}
function safeDoc(x){return x&&typeof x.title==='string'&&x.title.trim()&&typeof x.url==='string'&&/^[a-z0-9][a-z0-9-]*\.html$/i.test(x.url)&&Object.prototype.hasOwnProperty.call(DESKS,x.category)&&x.category!=='all'&&typeof x.kind==='string';}
function compile(entries){
  const seen=new Set();return entries.filter(x=>safeDoc(x)&&!seen.has(x.url)&&seen.add(x.url)).map(x=>{
    const title=fold(x.title),head=fold(x.head),summary=fold(x.summary),url=fold(x.url.replace(/\.html$/i,'')),kind=fold(x.kind);
    return {...x,_fields:[{text:title,words:set(title),score:35},{text:head,words:set(head),score:17},{text:summary,words:set(summary),score:12},{text:url,words:set(url),score:10},{text:kind,words:set(kind),score:7}],_terms:new Set(String(x.terms||'').split(' ').filter(Boolean)),_date:/^\d{4}-\d\d-\d\d$/.test(x.date||'')?x.date:''};
  });
}
function scoreDoc(doc,query){
  const ts=queryTokens(query);if(!ts.length)return {score:0,body:false};
  // 'The Drop' is the name of our TV franchise, not an ordinary sports verb.
  if(fold(query)==='the drop'&&doc.category!=='culture'&&!doc._fields.slice(0,3).some(f=>(' '+f.text+' ').includes(' the drop ')))return null;
  let score=0,body=false;
  for(let i=0;i<ts.length;i++){
    const token=ts[i],variants=[token,...(alias.get(token)||[])];let best=0,bestBody=false;
    for(const [index,v] of variants.entries()){
      const weight=index===0?1:0.82;
      for(const f of doc._fields)if(f.words.has(v)&&f.score*weight>best){best=f.score*weight;bestBody=false;}
      if(doc._terms.has(v)&&3*weight>best){best=3*weight;bestBody=true;}
    }
    // Prefix matching is useful while typing, but only on the last, substantial word
    // and only in headings/titles/summary/slug, never across the entire article body.
    if(!best&&i===ts.length-1&&token.length>=3){
      for(const f of doc._fields)if([...f.words].some(w=>w.startsWith(token))&&f.score*0.45>best){best=f.score*0.45;bestBody=false;}
    }
    if(!best)return null;score+=best;body=body||bestBody;
  }
  const phrase=fold(query);
  if(phrase&&doc._fields[0].text===phrase)score+=85;
  else if(phrase&&(' '+doc._fields[0].text+' ').includes(' '+phrase+' '))score+=48;
  if(phrase&&(' '+doc._fields[1].text+' ').includes(' '+phrase+' '))score+=18;
  if(phrase&&(' '+doc._fields[2].text+' ').includes(' '+phrase+' '))score+=10;
  if(ts.length===1&&!doc._fields[0].words.has(ts[0])&&[...(alias.get(ts[0])||[])].some(v=>doc._fields[0].words.has(v)))score+=35;
  if(doc.kind==='Player Files'&&ts.every(t=>[t,...(alias.get(t)||[])].some(v=>doc._fields[0].words.has(v))))score+=42;
  if(doc.url.startsWith('hub-')&&ts.every(t=>doc._fields[0].words.has(t)))score+=12;
  if(doc.kind==='Desk & Archive'&&body)score*=0.75;
  return {score,body};
}
function search(docs,query,{desk='all',kind='all',sort='relevance'}={}){
  const q=String(query||'').trim();const matches=[];
  for(const doc of docs){if(desk!=='all'&&doc.category!==desk||kind!=='all'&&doc.kind!==kind)continue;const sc=scoreDoc(doc,q);if(sc)matches.push({doc,...sc});}
  const chronological=(a,b)=>b.doc._date.localeCompare(a.doc._date);
  return matches.sort((a,b)=>(sort==='newest'||!q?chronological(a,b)||b.score-a.score:b.score-a.score||chronological(a,b))||a.doc.title.localeCompare(b.doc.title)||a.doc.url.localeCompare(b.doc.url));
}
if(typeof module!=='undefined'&&module.exports)module.exports={DESKS,fold,queryTokens,compile,scoreDoc,search,safeDoc};
if(typeof document==='undefined')return;
const $=s=>document.querySelector(s);
const init=async()=>{
  const form=$('#dk-search-form'),input=$('#dk-search-input'),results=$('#dk-search-results'),status=$('#dk-search-status'),kind=$('#dk-search-kind'),sort=$('#dk-search-sort'),more=$('#dk-search-more'),retry=$('#dk-search-retry'),reset=$('#dk-search-reset'),controls=$('#dk-search-controls'),examples=$('#dk-search-examples');
  if(!form||!input||!results||!status)return;
  const buttons=[...document.querySelectorAll('[data-search-desk]')];
  let docs=[],unavailable=[],active='all',limit=16,ready=false,timer,kindWanted='all';
  const mk=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  function readURL(){const p=new URLSearchParams(location.search);input.value=(p.get('q')||'').slice(0,200);active=Object.prototype.hasOwnProperty.call(DESKS,p.get('desk'))?p.get('desk'):'all';kindWanted=p.get('type')||'all';if(sort)sort.value=p.get('sort')==='newest'?'newest':'relevance';}
  function updateURL(){const p=new URLSearchParams();const q=input.value.trim();if(q)p.set('q',q);if(active!=='all')p.set('desk',active);if(kind?.value&&kind.value!=='all')p.set('type',kind.value);if(sort?.value==='newest')p.set('sort','newest');const next=location.pathname+(p.toString()?'?'+p.toString():'');if(next!==location.pathname+location.search)history.replaceState(null,'',next);}
  function card(hit){const d=hit.doc;const a=mk('a','dk-result');a.href='/'+d.url;
    const meta=mk('div','dk-result-meta');meta.append(mk('strong','dk-result-desk',DESKS[d.category]),mk('span','',d.kind));
    if(d._date){const t=mk('time','',new Date(d._date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}));t.dateTime=d._date;meta.append(t);}
    a.append(meta,mk('h2','dk-result-title',d.title));if(d.summary)a.append(mk('p','dk-result-deck',d.summary));if(hit.body&&input.value.trim())a.append(mk('span','dk-result-context','Also matched in article text'));
    const arrow=mk('span','dk-result-arrow','→');arrow.setAttribute('aria-hidden','true');a.append(arrow);return a;
  }
  function render({sync=true}={}){
    if(!ready)return;
    const matches=search(docs,input.value,{desk:active,kind:kind?.value||'all',sort:sort?.value||'relevance'});
    const q=input.value.trim();results.replaceChildren(...matches.slice(0,limit).map(card));
    for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.searchDesk===active));
    const count=matches.length;
    status.textContent=(q?count+' '+(count===1?'result':'results')+' for “'+q+'”':count+' '+(count===1?'indexed page':'indexed pages'))+(count>limit?' · Showing '+limit:'')+(unavailable.length?' · Some desks are temporarily unavailable.':'');
    if(!count){const box=mk('div','dk-search-empty');box.append(mk('h2','','No matching stories'),mk('p','','Try a shorter name, a different spelling, or another desk.'));const btn=mk('button','dk-search-secondary','Clear search and filters');btn.type='button';btn.addEventListener('click',clear);box.append(btn);results.append(box);}
    if(more)more.hidden=count<=limit;if(retry)retry.hidden=!unavailable.length;if(reset)reset.hidden=!q&&active==='all'&&(kind?.value||'all')==='all'&&(sort?.value||'relevance')==='relevance';
    if(examples)examples.hidden=Boolean(q);if(sync)updateURL();
  }
  function clear(){input.value='';active='all';if(kind)kind.value='all';if(sort)sort.value='relevance';limit=16;render();input.focus();}
  async function getIndex(cat){const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),12000);try{const res=await fetch('/4dk-search-'+cat+'.json',{cache:'no-cache',signal:ctrl.signal});if(!res.ok)throw Error('Index unavailable');const data=await res.json();if(data.version!==1||data.category!==cat||!Array.isArray(data.entries))throw Error('Invalid index');return data.entries.filter(x=>x.category===cat);}finally{clearTimeout(timeout);}}
  async function load(){ready=false;status.textContent='Loading the 4DK search index…';results.replaceChildren();if(retry)retry.hidden=true;if(controls)controls.setAttribute('aria-busy','true');const cats=Object.keys(DESKS).filter(x=>x!=='all');const pages=await Promise.allSettled(cats.map(getIndex));unavailable=cats.filter((x,i)=>pages[i].status==='rejected');docs=compile(pages.flatMap(x=>x.status==='fulfilled'?x.value:[]));ready=true;
    if(kind){const prior=kind.value!=='all'?kind.value:kindWanted;kind.replaceChildren(new Option('All types','all'),...[...new Set(docs.map(d=>d.kind))].sort().map(x=>new Option(x,x)));kind.value=[...kind.options].some(o=>o.value===prior)?prior:'all';kindWanted='all';}
    if(controls){controls.hidden=false;controls.removeAttribute('aria-busy');}
    if(!docs.length){status.textContent='The search index is temporarily unavailable. Please try again.';if(retry)retry.hidden=false;if(more)more.hidden=true;return;}
    render();
  }
  readURL();form.addEventListener('submit',e=>{e.preventDefault();clearTimeout(timer);limit=16;render();});
  input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{limit=16;render();},160);});
  buttons.forEach(b=>b.addEventListener('click',()=>{active=b.dataset.searchDesk;limit=16;render();}));
  for(const e of [kind,sort])e?.addEventListener('change',()=>{limit=16;render();});
  more?.addEventListener('click',()=>{limit+=16;render();if(more.hidden)status.focus();});
  reset?.addEventListener('click',clear);retry?.addEventListener('click',load);
  document.querySelectorAll('[data-search-example]').forEach(b=>b.addEventListener('click',()=>{input.value=b.dataset.searchExample;active='all';if(kind)kind.value='all';limit=16;render();input.focus();}));
  window.addEventListener('popstate',()=>{readURL();if(kind)kind.value=[...kind.options].some(o=>o.value===kindWanted)?kindWanted:'all';limit=16;render({sync:false});});
  await load();
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
