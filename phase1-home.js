/* Universal Search is now a native GET form; retain homepage navigation and live feeds. */
const menuButton = document.getElementById('menuBtn');
const mobileMenu = document.getElementById('mobileNav');
function setMenu(open) {
  mobileMenu.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}
menuButton.addEventListener('click', () => setMenu(!mobileMenu.classList.contains('open')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobileMenu.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});
function published(item) {
  return item && typeof item.title === 'string' && item.title.trim()
    && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    && /^[a-z0-9][a-z0-9-]*\.html$/.test(item.url);
}
function newest(items) {
  return (Array.isArray(items) ? items : []).filter(published).sort((a,b) => b.date.localeCompare(a.date));
}
function updateLink(link, item, prefix = '') {
  link.href = item.url;
  link.textContent = prefix + item.title;
}
async function readFeed(path, render) {
  try {
    const response = await fetch(path, {cache:'no-store'});
    if (response.ok) render(await response.json());
  } catch { /* Retain the last published HTML edition. */ }
}
readFeed('/nfl-weekly-index.json', data => {
  const articles = newest(data.articles).filter(item => item.week === data.current_week);
  if (!articles.length) return;
  updateLink(document.querySelector('[data-headline-nfl]'), articles[0], 'NFL · ');
  const links = articles.map(item => {
    const link = document.createElement('a');
    updateLink(link, item);
    return link;
  });
  const list = document.querySelector('[data-nfl-list]');
  list.replaceChildren(...links);
  const featured = articles[0];
  const summary = document.createElement('p');
  summary.className = 'nfl-feature-summary';
  summary.textContent = featured.summary || '';
  if (featured.summary) {
    const readMore = document.createElement('a');
    readMore.className = 'nfl-feature-cta';
    readMore.href = featured.url;
    readMore.textContent = 'READ FULL 4DK BREAKDOWN →';
    summary.append(readMore);
    links[0].after(summary);
  }
});
readFeed('/4dk-culture-headlines.json', data => {
  for (const category of ['music','tv']) {
    const [story] = newest(data[category]);
    if (story) updateLink(document.querySelector('[data-' + category + ']'), story);
  }
});

// Keep links into former front-page modules usable from bookmarks and other desks.
function resolveLegacySection() {
  const fragment = location.hash.slice(1);
  if (fragment && /^[\w-]+$/.test(fragment) && !document.getElementById(fragment)) {
    location.replace('homepage-classic.html#' + fragment);
  }
}
resolveLegacySection();
window.addEventListener('hashchange', resolveLegacySection);
