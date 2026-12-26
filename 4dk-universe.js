/* 4DK Universe — progressive discovery on directory, topic hubs, and public articles. */
(function(){
'use strict';
const DESKS={nba:'NBA',nfl:'NFL',music:'Hip-Hop',culture:'Culture'};
const TYPES={player:'Player',team:'Team',artist:'Artist',album:'Album',series:'Series'};
const rootURL='/4dk-hubs.html';
const safeFile=p=>typeof p==='string'&&/^[a-z0-9][a-z0-9-]*\.html$/i.test(p);
const safeID=p=>typeof p==='string'&&/^[a-z0-9][a-z0-9-]*$/.test(p);
const fold=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’'‘]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const mk=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=String(txt);return e;};
const link=(text,url,cls='')=>{const a=mk('a',cls,text);a.href=url;return a;};
const button=(text,cls='dk-u-button')=>{const b=mk('button',cls,text);b.type='button';return b;};
function topicURL(t){return t.path&&safeFile(t.path)?'/'+t.path:safeID(t.id)?'/4dk-topic.html?topic='+encodeURIComponent(t.id):rootURL;}
function dateText(date){if(!/^\d{4}-\d\d-\d\d$/.test(date||''))return '';try{return new Date(date+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});}catch{return '';}}
const requests=new Map();
function fetchJSON(url){if(!requests.has(url))requests.set(url,(async()=>{const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);try{const r=await fetch(url,{cache:'no-cache',signal:ctrl.signal});if(!r.ok)throw Error('Unavailable');const data=await r.json();if(data.version!==1)throw Error('Invalid data');return data;}finally{clearTimeout(timer);}})().catch(e=>{requests.delete(url);throw e;}));return requests.get(url);}
const catalog=()=>fetchJSON('/4dk-universe-catalog.json');
const shard=cat=>Object.prototype.hasOwnProperty.call(DESKS,cat)?fetchJSON('/4dk-universe-'+cat+'.json'):Promise.reject(Error('Unknown desk'));
function addCSS(){if(!document.querySelector('link[href*="4dk-universe.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='/4dk-universe.css?v=1';document.head.append(l);}}
function labelSelect(label,options){const box=mk('label','dk-u-select');box.append(mk('span','',label));const s=mk('select');for(const [value,text] of options)s.add(new Option(text,value));box.append(s);return {box,s};}
function field(label,placeholder){const box=mk('label','dk-u-field');box.append(mk('span','',label));const i=mk('input');i.type='search';i.placeholder=placeholder;i.maxLength=100;box.append(i);return {box,i};}
function message(root,text,tryAgain){root.hidden=false;root.replaceChildren(mk('p','dk-u-status',text));if(tryAgain){const b=button('Retry');b.addEventListener('click',tryAgain);root.append(b);}root.append(link('Search the full 4DK archive →','/4dk-search.html','dk-u-link'));}
function card(t){
  const a=link('',topicURL(t),'dk-u-topic-card');const meta=mk('div','dk-u-meta');meta.append(mk('span','dk-u-desk',DESKS[t.category]),mk('span','',TYPES[t.type]+' hub'));
  a.append(meta,mk('h3','',t.name));if(t.artist)a.append(mk('p','dk-u-artist',t.artist));else a.append(mk('p','',t.description||'Explore connected 4DK coverage.'));
  const bottom=mk('div','dk-u-topic-bottom');bottom.append(mk('strong','',t.count+' connected '+(t.count===1?'page':'pages')),mk('span','dk-u-arrow','→'));a.append(bottom);return a;
}
function story(url,d,reason=''){
  if(!safeFile(url)||!d)return null;const a=link('','/'+url,'dk-u-story');const meta=mk('div','dk-u-meta');meta.append(mk('span','dk-u-desk',d.kind||'4DK'));
  const dt=dateText(d.date);if(dt){const tm=mk('time','',dt);tm.dateTime=d.date;meta.append(tm);}
  a.append(meta,mk('h3','',d.title||url));if(d.summary)a.append(mk('p','',d.summary));if(reason)a.append(mk('small','dk-u-reason',reason));return a;
}
function header(root,title,sub){const h=mk('div','dk-u-header');h.append(mk('h2','',title));if(sub)h.append(mk('p','',sub));root.append(h);}
function renderDirectory(root,data){
  const items=data.topics.filter(t=>safeID(t.id)&&TYPES[t.type]&&DESKS[t.category]);root.hidden=false;root.replaceChildren();
  const count=document.querySelector('[data-dk-universe-count]');if(count)count.textContent=items.length;
  const counts={};for(const t of Object.keys(TYPES))counts[t]=items.filter(x=>x.type===t).length;
  for(const t of Object.keys(counts)){const e=document.querySelector('[data-dk-universe-count-type="'+t+'"]');if(e)e.textContent=counts[t];}
  document.querySelectorAll('[data-dk-universe-fallback]').forEach(e=>e.hidden=true);
  header(root,'Explore the 4DK Universe','Find a player, team, artist, album or screen series. Every hub connects to real published 4DK coverage.');
  const form=mk('div','dk-u-filters'), q=field('Find a hub','Kobe, Wemby, 49ers, Clipse…'), desk=labelSelect('Desk',[['all','All desks'],...Object.entries(DESKS)]),type=labelSelect('Topic type',[['all','All topics'],...Object.entries(TYPES).map(([k,v])=>[k,k==='series'?v:v+'s'])]);
  form.append(q.box,desk.box,type.box);root.append(form);
  const status=mk('p','dk-u-status');status.setAttribute('role','status');status.tabIndex=-1;
  const grid=mk('div','dk-u-directory-grid'),more=button('Load more hubs'),bottom=mk('div','dk-u-bottom');bottom.append(more);root.append(status,grid,bottom);
  let limit=24;
  function render(){
    const query=fold(q.i.value);
    const hit=items.filter(t=>(desk.s.value==='all'||t.category===desk.s.value)&&(type.s.value==='all'||t.type===type.s.value)&&(!query||query.split(' ').every(w=>fold([t.name,t.artist,...t.aliases].join(' ')).includes(w))));
    grid.replaceChildren(...hit.slice(0,limit).map(card));status.textContent=hit.length+' '+(hit.length===1?'hub':'hubs')+(hit.length>limit?' · Showing '+limit:'');
    if(!hit.length){const empty=mk('div','dk-u-empty');empty.append(mk('strong','','No matching hubs'),mk('p','','Try a different name or filter. You can also search the entire article catalog.'),link('Universal Search →','/4dk-search.html','dk-u-link'));grid.append(empty);}
    more.hidden=hit.length<=limit;
  }
  q.i.addEventListener('input',()=>{limit=24;render();});for(const e of [desk.s,type.s])e.addEventListener('change',()=>{limit=24;render();});more.addEventListener('click',()=>{limit+=24;render();if(more.hidden)status.focus();});render();
}
async function directory(root){try{const data=await catalog();renderDirectory(root,data);}catch{message(root,'The hub directory is temporarily unavailable. The original six hubs are still available below.',()=>directory(root));}}
function renderTopic(root,t,data,standalone){
  const records=(data.topics[t.id]||[]).filter(x=>safeFile(x[0])&&data.cards[x[0]]);
  root.hidden=false;root.replaceChildren();
  if(standalone){
    const h=mk('div','dk-u-topic-heading');const meta=mk('p','dk-u-meta');meta.append(mk('span','dk-u-desk',DESKS[t.category]),mk('span','',TYPES[t.type]+' hub'));
    const title=mk('h1','',t.name);h.append(meta,title,mk('p','',t.artist?t.artist+' · '+t.description:t.description));root.append(h);
    document.title=t.name+' | 4DK Universe';
  }else header(root,'Connected coverage','Every matching published page, updated from the 4DK catalog. The original editorial picks above remain in place.');
  const quick=mk('div','dk-u-quick');quick.append(link('All hubs →',rootURL,'dk-u-link'),link('Universal Search →','/4dk-search.html?q='+encodeURIComponent(t.name),'dk-u-link'));
  if(t.artistId&&data.meta[t.artistId])quick.append(link('Artist hub: '+data.meta[t.artistId].name,topicURL(data.meta[t.artistId]),'dk-u-link'));
  root.append(quick);
  if(t.type==='artist'){const albumTopics=Object.values(data.meta).filter(x=>x.artistId===t.id);if(albumTopics.length){const wrap=mk('div','dk-u-album-links');wrap.append(mk('strong','','Album hubs'));const a=mk('div','dk-u-chips');for(const x of albumTopics)a.append(link(x.name,topicURL(x),'dk-u-chip'));wrap.append(a);root.append(wrap);}}
  const filters=mk('div','dk-u-filters'),kind=labelSelect('Content type',[['all','All types'],...[...new Set(records.map(([p])=>data.cards[p].kind))].sort().map(x=>[x,x])]),scope=labelSelect('Match type',[['all','All matches'],['focused','Headline/section matches'],['mention','Article-text mentions']]),sort=labelSelect('Sort by',[['relevant','Most relevant'],['newest','Newest first']]);filters.append(kind.box,scope.box,sort.box);root.append(filters);
  const status=mk('p','dk-u-status');status.setAttribute('role','status');status.tabIndex=-1;const grid=mk('div','dk-u-story-grid'),more=button('Load more coverage'),bottom=mk('div','dk-u-bottom');bottom.append(more);root.append(status,grid,bottom);
  let limit=12;
  function render(){
    let hits=records.filter(([p,s])=>(kind.s.value==='all'||data.cards[p].kind===kind.s.value)&&(scope.s.value==='all'||(scope.s.value==='focused'?s>=57:s<57)));
    if(sort.s.value==='newest')hits=hits.slice().sort((a,b)=>(data.cards[b[0]].date||'').localeCompare(data.cards[a[0]].date||'')||b[1]-a[1]||a[0].localeCompare(b[0]));
    status.textContent=hits.length+' connected '+(hits.length===1?'page':'pages')+(hits.length>limit?' · Showing '+limit:'');
    grid.replaceChildren(...hits.slice(0,limit).map(([p,s])=>story(p,data.cards[p],t.primary.includes(p)?'Featured 4DK file':s>=57?'Headline, heading or summary match':'Article-text mention')).filter(Boolean));
    if(!hits.length){const e=mk('div','dk-u-empty');e.append(mk('strong','','No matches for these filters'),mk('p','','Choose another content type or match type.'));grid.append(e);}
    more.hidden=hits.length<=limit;
  }
  for(const e of [kind.s,scope.s,sort.s])e.addEventListener('change',()=>{limit=12;render();});more.addEventListener('click',()=>{limit+=12;render();if(more.hidden)status.focus();});render();
}
async function topic(root){
  const standalone=root.hasAttribute('data-dk-topic-page');
  const id=standalone?new URLSearchParams(location.search).get('topic'):root.dataset.dkTopic;
  if(!safeID(id)){message(root,'Choose a hub from the 4DK Universe.');root.append(link('Browse all hubs →',rootURL,'dk-u-link'));return;}
  try{
    let cat=root.dataset.dkCategory;
    if(!cat){const data=await catalog();cat=data.topics.find(t=>t.id===id)?.category;}
    if(!cat){message(root,'That hub is not in the published catalog yet.');root.append(link('Browse all hubs →',rootURL,'dk-u-link'));return;}
    const data=await shard(cat),t=data.meta[id];if(!t)throw Error('Topic unavailable');
    renderTopic(root,t,data,standalone);
  }catch{message(root,'Connected coverage is temporarily unavailable. The original archive links remain available.',()=>topic(root));}
}
function currentPath(){const p=location.pathname.split('/').filter(Boolean).pop()||'';return p.endsWith('.html')?p:p+'.html';}
async function related(script){
  const cat=script.dataset.dkUniverseArticle;if(!DESKS[cat]||document.getElementById('dk-related-stories'))return;
  const page=currentPath();if(!safeFile(page))return;
  try{
    const data=await shard(cat),record=data.related[page];if(!record)return;
    const links=(record.links||[]).filter(([p])=>p!==page&&safeFile(p)&&data.cards[p]);const topics=(record.topics||[]).map(t=>data.meta[t]).filter(Boolean);
    if(!links.length&&!topics.length)return;
    addCSS();
    const root=mk('section','dk-universe dk-related');root.id='dk-related-stories';root.setAttribute('aria-labelledby','dk-related-heading');const h=mk('div','dk-u-header'),title=mk('h2','','Keep exploring');title.id='dk-related-heading';h.append(title,link('Explore all 4DK hubs →',rootURL,'dk-u-link'));root.append(h);
    if(topics.length){const chips=mk('div','dk-u-chips');for(const t of topics)chips.append(link(t.name+' hub',topicURL(t),'dk-u-chip'));root.append(chips);}
    if(links.length){const grid=mk('div','dk-u-related-grid');for(const [p,reason] of links){const a=story(p,data.cards[p],reason);if(a)grid.append(a);}root.append(grid);}
    const footer=document.querySelector('footer'),main=document.querySelector('main');
    if(main)main.insertAdjacentElement('afterend',root);else if(footer)footer.insertAdjacentElement('beforebegin',root);else document.body.append(root);
  }catch{ /* Keep the original story fully usable if the index cannot load. */ }
}
function start(){
  for(const root of document.querySelectorAll('[data-dk-universe-directory]')){addCSS();directory(root);}
  for(const root of document.querySelectorAll('[data-dk-topic], [data-dk-topic-page]')){addCSS();topic(root);}
  const script=document.querySelector('script[data-dk-universe-article]');
  if(script)related(script);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();