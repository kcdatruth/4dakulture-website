/* 4DK shared publication feed. Native editorial manifests remain the source of truth. */
(function () {
  'use strict';
  const categories = {nba:'NBA',nfl:'NFL',music:'Hip-Hop',culture:'Culture'};
  const sources = [
    ['nba-nightcap-index.json','nightcaps',['nba']],
    ['nightcap-latest.json','nightcap',['nba']],
    ['nba-power30-current-display.json','power',['nba']],
    ['nfl-articles.json','nfl',['nfl']],
    ['nfl-weekly-index.json','nfl',['nfl']],
    ['4dk-culture-headlines.json','culture',['music','culture']],
    ['4dk-newsroom-specials.json','specials',Object.keys(categories)]
  ];
  const safeURL = v => typeof v === 'string' && /^[a-z0-9][a-z0-9-]*\.html$/i.test(v);
  const safeImage = v => typeof v === 'string' && /^(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|png|jpe?g|avif)$/i.test(v) && !v.includes('..');
  const str = v => typeof v === 'string' ? v.trim() : '';
  function validDate(v) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return false;
    const d = new Date(v+'T00:00:00Z');
    return Number.isFinite(+d) && d.toISOString().slice(0,10) === v;
  }
  function normalize(x) {
    if (!x || !Object.prototype.hasOwnProperty.call(categories,x.category) || !validDate(x.date) || !safeURL(x.url) || !str(x.title)) return null;
    const label = str(x.label) || categories[x.category];
    return {category:x.category,date:x.date,url:x.url,title:str(x.title),label,summary:str(x.summary),image:safeImage(x.image)?x.image:'',imageAlt:str(x.imageAlt),order:Number.isFinite(x.order)?x.order:Number((label.match(/(?:ISSUE|#)\s*0*(\d+)/i)||[])[1]||0)};
  }
  function ingest(kind,d) {
    const arr = x => Array.isArray(x)?x:[];
    const n = (x,y) => Object.assign({},x,y);
    if (!d || typeof d!=='object') return [];
    switch(kind) {
      case 'nightcaps': return arr(d).filter(Boolean).map(x=>n(x,{category:'nba',date:x.date_iso,url:x.href,summary:x.deck,label:'NBA Nightcap Deluxe'}));
      case 'nightcap': return [n(d,{category:'nba',date:(str(d.url).match(/\d{4}-\d{2}-\d{2}/)||[])[0],title:d.headline,label:'NBA Nightcap Deluxe'})];
      case 'power': return arr(d.teams).length===30 ? [{category:'nba',date:d.edition,url:'nba-weekly-boards-'+d.edition+'.html',title:'NBA Rankings HQ Deluxe',label:'NBA Rankings',summary:'Power 30, MVP Watch and Rookie Watch.'}] : [];
      case 'nfl': return arr(d.articles).filter(Boolean).map(x=>n(x,{category:'nfl',label:({TNF:'Thursday Night Football',SUNDAY:'What We Learned Sunday',MNF:'Monday Night Football',PLAYOFF:'Playoff HQ',RANKINGS:'NFL Rankings HQ',SNF:'Sunday Night Football'})[x.type]||'NFL Coverage'}));
      case 'culture': return arr(d.music).filter(Boolean).map(x=>n(x,{category:'music',label:x.label||'The Album Files'})).concat(arr(d.tv).filter(Boolean).map(x=>n(x,{category:'culture',label:x.label||'Film & TV'})));
      case 'specials': return arr(d.articles);
      default:return [];
    }
  }
  function merge(...lists) {
    const byURL = new Map();
    for (const list of lists) for (const candidate of list) {
      const x=normalize(candidate);
      if (!x) continue;
      const old=byURL.get(x.url);
      if (!old || x.date > old.date) byURL.set(x.url,x);
      else if (x.date===old.date) {
        const richer = (x.summary.length + x.title.length + (x.image?40:0)) > (old.summary.length + old.title.length + (old.image?40:0));
        const primary=richer?x:old,secondary=richer?old:x;
        byURL.set(x.url,{...primary,summary:primary.summary||secondary.summary,image:primary.image||secondary.image,imageAlt:primary.imageAlt||secondary.imageAlt,order:Math.max(primary.order,secondary.order)});
      }
    }
    return [...byURL.values()].sort((a,b)=>b.date.localeCompare(a.date)||b.order-a.order||a.title.localeCompare(b.title)||a.url.localeCompare(b.url));
  }
  const formatDate = iso => new Date(iso+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  if (typeof module !== 'undefined' && module.exports) module.exports={categories,sources,validDate,normalize,ingest,merge};
  if (typeof document === 'undefined') return;
  const el = (tag,cls,value) => {const e=document.createElement(tag);if(cls)e.className=cls;if(value)e.textContent=value;return e;};
  function card(x) {
    const a=el('article','dk-newsroom-card');
    a.dataset.storyDate=x.date;a.dataset.storyCategory=x.category;a.dataset.storyLabel=x.label;a.dataset.storyUrl=x.url;a.dataset.storyOrder=x.order;
    const link=el('a','dk-newsroom-story');link.href='/'+x.url;
    if(x.image){const im=el('img','dk-newsroom-image');im.src='/'+x.image;im.alt=x.imageAlt;im.loading='lazy';im.width=96;im.height=96;im.addEventListener('error',()=>im.remove(),{once:true});link.append(im);}
    const body=el('div','dk-newsroom-body'),meta=el('div','dk-newsroom-meta');
    meta.append(el('span','dk-newsroom-category',categories[x.category]),el('span','dk-newsroom-label',x.label));
    const time=el('time','',formatDate(x.date));time.dateTime=x.date;meta.append(time);
    body.append(meta,el('h3','dk-newsroom-title',x.title));
    if(x.summary)body.append(el('p','dk-newsroom-summary',x.summary));
    link.append(body);a.append(link);return a;
  }
  function readFallback(root){
    return [...root.querySelectorAll('[data-story-date]')].map(a=>({date:a.dataset.storyDate,category:a.dataset.storyCategory,label:a.dataset.storyLabel,url:a.dataset.storyUrl,order:Number(a.dataset.storyOrder)||0,title:a.querySelector('.dk-newsroom-title')?.textContent,summary:a.querySelector('.dk-newsroom-summary')?.textContent,image:a.querySelector('img')?.getAttribute('src')?.replace(/^\//,''),imageAlt:a.querySelector('img')?.alt}));
  }
  const requests = new Map();
  function request(url){
    if(!requests.has(url))requests.set(url,(async()=>{
      const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),6500);
      try {const res=await fetch('/'+url,{signal:ctrl.signal,cache:'no-cache'});if(!res.ok)throw Error('HTTP '+res.status);return await res.json();}finally{clearTimeout(timer);}
    })());
    return requests.get(url);
  }
  async function init(root){
    const desk=root.dataset.newsroom, size=Math.max(1,Math.min(30,Number(root.dataset.pageSize)||6));
    const list=root.querySelector('.dk-newsroom-list'),buttons=[...root.querySelectorAll('[data-newsroom-filter]')],controls=root.querySelector('.dk-newsroom-controls'),more=root.querySelector('.dk-newsroom-more'),status=root.querySelector('.dk-newsroom-status');
    if(!list||!status)return;
    let stories=merge(readFallback(root)), active=desk==='all'?'all':desk, limit=size, incomplete=false;
    function render(){
      const matches=stories.filter(x=>active==='all'||x.category===active);
      list.replaceChildren(...matches.slice(0,limit).map(card));
      if(!matches.length)list.append(el('p','dk-newsroom-empty','No published stories to show in this desk yet.'));
      for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.newsroomFilter===active));
      if(more){more.hidden=matches.length<=limit;}
      status.textContent='Showing '+Math.min(matches.length,limit)+' of '+matches.length+' stories'+(incomplete?' · Some feeds are unavailable; published fallback entries are included.':'.');
    }
    buttons.forEach(b=>b.addEventListener('click',()=>{active=b.dataset.newsroomFilter;limit=size;render();}));
    if(more)more.addEventListener('click',()=>{limit+=size;render();if(more.hidden)status.focus();});
    const selected=sources.filter(s=>desk==='all'||s[2].includes(desk));
    const results=await Promise.allSettled(selected.map(async s=>ingest(s[1],await request(s[0]))));
    incomplete=results.some(r=>r.status==='rejected');
    stories=merge(stories,...results.filter(r=>r.status==='fulfilled').map(r=>r.value));
    if(controls)controls.hidden=false;
    render();
  }
  function revealArchive(){
    if(!location.hash)return;
    let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}
    const target=document.getElementById(id);
    if(!target)return;
    let p=target.parentElement;while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement;}
  }
  function start(){document.querySelectorAll('[data-newsroom]').forEach(init);revealArchive();window.addEventListener('hashchange',revealArchive);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();