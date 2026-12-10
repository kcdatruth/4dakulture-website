/* Reuse the feeds and hubs already maintained by 4DK's publication workflow. */
(() => {
  const editionDate = /^20\d{2}-\d{2}-\d{2}$/;
  const albumUrl = /^album-files-[a-z0-9-]+\.html$/;
  const siteImage = /^[a-z0-9][a-z0-9-]*\.(?:jpg|jpeg|png|webp|avif)$/i;
  const nflEdition = /^\/nfl-rankings-week(\d{1,2})-(20\d{2})\.html$/;
  const dateFormat = new Intl.DateTimeFormat('en-US', {month:'long', day:'numeric', timeZone:'UTC'});
  async function source(path, decode) {
    const response = await fetch(path, {cache:'no-store'});
    if (!response.ok) throw new Error('Edition unavailable');
    return response[decode]();
  }
  function replaceText(root, selector, value) {
    const node = root.querySelector(selector);
    if (node && typeof value === 'string' && value.trim()) node.textContent = value;
  }
  async function nba(card) {
    const d = await source('/nba-power30-current-display.json','json');
    if (!editionDate.test(d.edition) || !Array.isArray(d.teams) || d.teams.length !== 30) return;
    const date = new Date(d.edition+'T00:00:00Z');
    if (!Number.isFinite(+date) || date.toISOString().slice(0,10)!==d.edition) return;
    const link = card.querySelector('[data-desk-link]');
    const target = 'nba-weekly-boards-'+d.edition+'.html';
    if (link.getAttribute('href') > target) return; // Don't downgrade the published HTML if CDN has an older feed.
    link.href = target;
    replaceText(card,'[data-desk-label]','Rankings HQ · '+dateFormat.format(date));
  }
  async function nfl(card) {
    const html = await source('/nfl-rankings-hq.html','text');
    const end = html.search(/<\/head\s*>/i);
    if (end < 0 || end > 100000) return;
    // Parse metadata only, not the full article or any of its media.
    const doc = new DOMParser().parseFromString(html.slice(0,end)+'</head>','text/html');
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    if (!canonical) return;
    const url = new URL(canonical, location.origin);
    const slug = url.pathname.match(nflEdition);
    if (url.origin !== location.origin || !slug || url.search || url.hash) return;
    const link = card.querySelector('[data-desk-link]');
    const previous = ('/'+link.getAttribute('href')).match(nflEdition);
    if (previous && Number(slug[2])*100+Number(slug[1]) < Number(previous[2])*100+Number(previous[1])) return;
    const dated = /(?:^|\|)\s*([^|]*?NFL Rankings HQ)(?: Deluxe)?\s*(?:\||$)/i.exec(doc.title);
    link.href = url.pathname.slice(1);
    link.textContent = dated ? dated[1].trim() : 'NFL Rankings HQ';
    replaceText(card,'[data-desk-label]','NFL · Week '+slug[1]);
  }
  async function music(card) {
    const data = await source('/4dk-culture-headlines.json','json');
    const [story] = (Array.isArray(data.music) ? data.music : [])
      .filter(item => item && editionDate.test(item.date) && albumUrl.test(item.url)
        && typeof item.title==='string' && item.title.trim())
      .sort((a,b) => b.date.localeCompare(a.date));
    if (!story || story.date < (card.dataset.deskEdition || '')) return;
    const link = card.querySelector('[data-desk-link]');
    link.href = story.url;
    link.textContent = story.title;
    replaceText(card,'[data-desk-label]',story.label || 'Album Files');
    replaceText(card,'[data-desk-summary]',story.summary || 'Read our track-by-track review from The Album Files.');
    const image = card.querySelector('[data-desk-image]');
    if (!image) return;
    if (siteImage.test(story.image) && typeof story.imageAlt==='string' && story.imageAlt.trim()) {
      image.src = story.image;
      image.alt = story.imageAlt;
      image.hidden = false;
    } else {
      image.hidden = true;
      image.removeAttribute('src');
      image.alt = '';
    }
  }
  const sources = {nba,nfl,music};
  for (const card of document.querySelectorAll('[data-desk-feed]')) {
    sources[card.dataset.deskFeed]?.(card).catch(() => { /* Keep the verified static feature. */ });
  }
  function revealFragment() {
    let id;
    try { id=decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target=document.getElementById(id);
    if (!target) return;
    let parent=target.parentElement;
    let opened=false;
    while(parent) {
      if (parent.tagName==='DETAILS' && !parent.open) {parent.open=true;opened=true;}
      parent=parent.parentElement;
    }
    if (opened) requestAnimationFrame(() => target.scrollIntoView());
  }
  revealFragment();
  addEventListener('hashchange',revealFragment);
})();
