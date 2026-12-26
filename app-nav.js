(() => {
  const isStandalone = () =>
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true ||
    document.referrer.startsWith('android-app://');

  if (!isStandalone() || document.querySelector('.fourdk-app-nav')) return;

  document.documentElement.classList.add('fourdk-app-mode');

  const cleanPath = (location.pathname || '/').toLowerCase();
  const section = cleanPath.endsWith('/nba.html') || cleanPath.includes('/nba-') ||
      cleanPath.includes('/king-files') || cleanPath.includes('/mamba-files') ||
      cleanPath.includes('/mamba-file-') || cleanPath.includes('/the-answer-files') ? 'nba'
    : cleanPath.endsWith('/nfl.html') || cleanPath.includes('/nfl-') || cleanPath.includes('/afc-') || cleanPath.includes('/nfc-') ? 'nfl'
    : cleanPath.endsWith('/hiphop.html') || cleanPath.includes('hiphop') || cleanPath.includes('rap') || cleanPath.includes('album') || cleanPath.includes('music') ? 'music'
    : cleanPath === '/' || cleanPath.endsWith('/index.html') ? 'home'
    : 'more';

  const nav = document.createElement('nav');
  nav.className = 'fourdk-app-nav';
  nav.setAttribute('aria-label', '4 Da Kulture app navigation');
  nav.innerHTML = `
    <a href="/" data-fourdk-tab="home" aria-label="Home">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M9.5 20v-6h5v6"/></svg>
      <span>Home</span>
    </a>
    <a href="/nba.html" data-fourdk-tab="nba" aria-label="NBA">
      <span class="fourdk-ball" aria-hidden="true">🏀</span><span>NBA</span>
    </a>
    <a href="/nfl.html" data-fourdk-tab="nfl" aria-label="NFL">
      <span class="fourdk-ball" aria-hidden="true">🏈</span><span>NFL</span>
    </a>
    <a href="/hiphop.html" data-fourdk-tab="music" aria-label="Music">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>
      <span>Music</span>
    </a>
    <button type="button" data-fourdk-more aria-label="More sections" aria-expanded="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none"/></svg>
      <span>More</span>
    </button>`;

  const backdrop = document.createElement('div');
  backdrop.className = 'fourdk-more-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');

  const sheet = document.createElement('section');
  sheet.className = 'fourdk-more-sheet';
  sheet.setAttribute('aria-label', 'More 4 Da Kulture sections');
  sheet.innerHTML = `
    <div class="fourdk-more-handle"></div>
    <div class="fourdk-more-head">
      <div class="fourdk-more-brand">
        <img src="/4dk-icon-192.png" alt="" aria-hidden="true">
        <div><strong>4 DA KULTURE</strong><span>More from the Kulture</span></div>
      </div>
      <button class="fourdk-more-close" type="button" aria-label="Close more menu">×</button>
    </div>
    <div class="fourdk-more-grid">
      <a href="/4dk-search.html">Search 4DK <span>›</span></a>
      <a href="/4dk-hubs.html">4DK Universe <span>›</span></a>
      <a href="/magazine.html">Magazine <span>›</span></a>
      <a href="/throwback.html">Throwback <span>›</span></a>
      <a href="/classic-albums.html">Classic Albums <span>›</span></a>
      <a href="/king-files.html">The King Files <span>›</span></a>
      <a href="/podcast.html">Podcast <span>›</span></a>
      <button type="button" class="fourdk-push-control" data-fourdk-push-control>Notifications <span data-fourdk-push-state>Set up ›</span></button>
      <a href="/about.html">About 4DK <span>›</span></a>
    </div>`;

  document.body.append(backdrop, sheet, nav);

  nav.querySelector(`[data-fourdk-tab="${section}"]`)?.classList.add('active');
  if (section === 'more') nav.querySelector('[data-fourdk-more]')?.classList.add('active');

  const moreButton = nav.querySelector('[data-fourdk-more]');
  const closeButton = sheet.querySelector('.fourdk-more-close');
  const openMore = () => {
    document.documentElement.classList.add('fourdk-more-open');
    moreButton?.setAttribute('aria-expanded', 'true');
  };
  const closeMore = () => {
    document.documentElement.classList.remove('fourdk-more-open');
    moreButton?.setAttribute('aria-expanded', 'false');
  };

  moreButton?.addEventListener('click', () => {
    document.documentElement.classList.contains('fourdk-more-open') ? closeMore() : openMore();
  });
  backdrop.addEventListener('click', closeMore);
  closeButton?.addEventListener('click', closeMore);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMore(); });



  const pushControl = sheet.querySelector('[data-fourdk-push-control]');
  const pushState = sheet.querySelector('[data-fourdk-push-state]');
  const renderPushState = (state = window.FourDKPush?.status?.() || {}) => {
    if (!pushState) return;
    if (state.permission === 'denied') pushState.textContent = 'Blocked ›';
    else if (state.optedIn) pushState.textContent = 'On ✓';
    else if (state.ready) pushState.textContent = 'Off ›';
    else pushState.textContent = 'Set up ›';
  };
  renderPushState();
  window.addEventListener('fourdk:push-status', event => renderPushState(event.detail || {}));
  pushControl?.addEventListener('click', async () => {
    if (!window.FourDKPush) {
      pushState.textContent = 'Loading…';
      setTimeout(() => renderPushState(), 1200);
      return;
    }
    const state = window.FourDKPush.status();
    if (state.optedIn) {
      await window.FourDKPush.turnOff();
    } else {
      await window.FourDKPush.request();
    }
    renderPushState();
  });

  // Make taps on same-site links feel app-like and close the sheet immediately.
  sheet.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMore));
})();


/* ==========================================================
   THE KING FILES — 4DK DISCOVERY WIRING
   Add-only integration for Home, NBA and Throwback.
   This does not replace or remove any existing content.
   ========================================================== */
(() => {
  const kingUrl = 'king-files.html';
  const path = (location.pathname || '/').toLowerCase();
  const isHome = path === '/' || path.endsWith('/index.html');
  const isNBA = path.endsWith('/nba.html');
  const isThrowback = path.endsWith('/throwback.html');

  const addStyles = () => {
    if (document.getElementById('fourdk-king-files-wiring-styles')) return;
    const style = document.createElement('style');
    style.id = 'fourdk-king-files-wiring-styles';
    style.textContent = `
      .king-files-home-card{
        position:relative!important;
        overflow:hidden!important;
        border-top-color:#d7ad55!important;
        background:
          radial-gradient(circle at 88% 12%,rgba(215,173,85,.16),transparent 8rem),
          #121014!important;
        color:#fff!important
      }
      .king-files-home-card small{color:#d7ad55!important}
      .king-files-home-card span{color:#b9b1aa!important}
      .king-files-home-card:after{
        content:'23';position:absolute;right:-10px;bottom:-28px;
        font:1000 105px/.9 Arial Black,Impact,sans-serif;
        color:rgba(255,255,255,.035);pointer-events:none
      }
      @media(min-width:901px){
        .home-franchise-grid.king-files-expanded{
          grid-template-columns:repeat(4,minmax(0,1fr))!important
        }
      }

      .king-files-nba-promo{
        position:relative;overflow:hidden;
        padding:38px 0;
        background:
          radial-gradient(circle at 86% 18%,rgba(215,173,85,.15),transparent 17rem),
          radial-gradient(circle at 12% 78%,rgba(143,22,36,.18),transparent 20rem),
          linear-gradient(145deg,#151116,#08090a 74%);
        color:#fff;border-top:1px solid #2e2a30;border-bottom:1px solid #2e2a30
      }
      .king-files-nba-promo:after{
        content:'23';position:absolute;right:-14px;bottom:-44px;
        font:1000 clamp(130px,22vw,290px)/.8 Arial Black,Impact,sans-serif;
        letter-spacing:-.09em;color:#fff;opacity:.025;pointer-events:none
      }
      .king-files-nba-inner{
        position:relative;z-index:2;
        display:grid;grid-template-columns:minmax(0,1.25fr) minmax(240px,.75fr);
        gap:28px;align-items:end;
        padding:26px;border:1px solid #353039;
        background:rgba(11,11,13,.75);
        color:#fff;text-decoration:none
      }
      .king-files-nba-copy small,
      .king-files-nba-side small{
        display:block;color:#d7ad55;font-size:9px;font-weight:1000;
        letter-spacing:.15em;text-transform:uppercase
      }
      .king-files-nba-copy h2{
        margin:9px 0 10px;
        font:1000 clamp(45px,7vw,82px)/.82 Arial Black,Impact,sans-serif;
        letter-spacing:-.055em;text-transform:uppercase
      }
      .king-files-nba-copy h2 em{font-style:normal;color:#d7ad55}
      .king-files-nba-copy p{
        max-width:760px;margin:0;color:#c1bbb4;
        font:15px/1.5 Georgia,'Times New Roman',serif
      }
      .king-files-nba-cta{
        display:inline-block;margin-top:18px;padding:11px 14px;
        background:#8f1624;color:#fff;font-size:9px;font-weight:1000;
        letter-spacing:.1em;text-transform:uppercase
      }
      .king-files-nba-side{
        border-top:3px solid #d7ad55;padding-top:15px
      }
      .king-files-nba-side strong{
        display:block;margin:8px 0 8px;
        font:1000 29px/.92 Arial Black,Impact,sans-serif;
        text-transform:uppercase
      }
      .king-files-nba-side span{
        color:#96908a;font-size:11px;line-height:1.45
      }

      .king-player-archives{
        padding:38px 0 42px;
        background:#0c0c0e;color:#fff;
        border-top:1px solid #2d2b30;border-bottom:1px solid #2d2b30
      }
      .king-player-archives-head{
        display:flex;align-items:end;justify-content:space-between;gap:20px;
        margin-bottom:18px
      }
      .king-player-archives-head small{
        color:#d7ad55;font-size:9px;font-weight:1000;
        letter-spacing:.15em;text-transform:uppercase
      }
      .king-player-archives-head h2{
        margin:6px 0 0;
        font:1000 clamp(38px,6vw,66px)/.86 Arial Black,Impact,sans-serif;
        letter-spacing:-.055em;text-transform:uppercase
      }
      .king-player-archives-head p{
        max-width:520px;margin:0;color:#9e9892;font-size:12px;line-height:1.45
      }
      .king-player-archives-grid{
        display:grid;grid-template-columns:repeat(3,1fr);gap:10px
      }
      .king-player-archive-card{
        position:relative;overflow:hidden;min-height:220px;
        display:flex;flex-direction:column;justify-content:flex-end;
        padding:20px;border:1px solid #333138;
        color:#fff;text-decoration:none;background:#131316
      }
      .king-player-archive-card:after{
        position:absolute;right:-9px;top:-18px;
        font:1000 112px/.9 Arial Black,Impact,sans-serif;
        color:#fff;opacity:.035;pointer-events:none
      }
      .king-player-archive-card.mamba{
        background:radial-gradient(circle at 80% 15%,rgba(85,37,130,.33),transparent 10rem),#141017
      }
      .king-player-archive-card.mamba:after{content:'24'}
      .king-player-archive-card.answer{
        background:radial-gradient(circle at 80% 15%,rgba(23,52,103,.32),transparent 10rem),#10131a
      }
      .king-player-archive-card.answer:after{content:'3'}
      .king-player-archive-card.king{
        border-top:4px solid #d7ad55;
        background:
          radial-gradient(circle at 80% 15%,rgba(143,22,36,.24),transparent 10rem),
          #151216
      }
      .king-player-archive-card.king:after{content:'23'}
      .king-player-archive-card small{
        position:relative;z-index:2;color:#d7ad55;font-size:9px;
        font-weight:1000;letter-spacing:.13em;text-transform:uppercase
      }
      .king-player-archive-card strong{
        position:relative;z-index:2;display:block;margin:8px 0;
        font:1000 30px/.92 Arial Black,Impact,sans-serif;text-transform:uppercase
      }
      .king-player-archive-card span{
        position:relative;z-index:2;color:#a8a19b;font-size:11px;line-height:1.4
      }
      .king-player-archive-card b{
        position:relative;z-index:2;margin-top:17px;
        font-size:9px;letter-spacing:.09em;text-transform:uppercase
      }

      @media(max-width:760px){
        .king-files-nba-promo{padding:28px 0}
        .king-files-nba-inner{grid-template-columns:1fr;padding:20px}
        .king-files-nba-copy h2{font-size:54px}
        .king-player-archives{padding:30px 0 34px}
        .king-player-archives-head{align-items:flex-start;flex-direction:column}
        .king-player-archives-grid{
          display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:9px
        }
        .king-player-archive-card{
          flex:0 0 84%;scroll-snap-align:start;min-height:205px
        }
      }
    `;
    document.head.appendChild(style);
  };

  const addToSearch = () => {
    try {
      if (typeof siteSearchIndex !== 'undefined' &&
          !siteSearchIndex.some(item => item.url === kingUrl)) {
        siteSearchIndex.push({
          title:'The King Files',
          type:'4DK Basketball Archive',
          url:kingUrl,
          desc:'The evolving LeBron James timeline — nearly 25 years of moments, awards, failures, titles and the final GOAT debate.',
          terms:'lebron james king files goat michael jordan mj cleveland miami lakers archive basketball history'
        });
      }
    } catch (e) {}
  };

  const wireHome = () => {
    if (!isHome) return;
    const grid = document.querySelector('.home-franchise-grid');
    if (!grid) return;

    let card = grid.querySelector('[data-king-files-home]');
    if (!card) {
      card = document.createElement('a');
      card.className = 'home-franchise king-files-home-card';
      card.href = kingUrl;
      card.dataset.kingFilesHome = '';
      card.innerHTML = `
        <small>BASKETBALL HISTORY • IN DEVELOPMENT</small>
        <strong>The King Files</strong>
        <span>Nearly 25 years of LeBron — from Akron to the final GOAT verdict.</span>
        <b>Open the archive →</b>`;
    }

    const answer = grid.querySelector('a[href="the-answer-files.html"],a[href="/the-answer-files.html"]');
    const mamba = grid.querySelector('a[href="mamba-files.html"],a[href="/mamba-files.html"]');
    const anchor = answer || mamba;

    if (!card.isConnected) {
      if (anchor) anchor.after(card);
      else grid.prepend(card);
    } else if (anchor && card.previousElementSibling !== anchor) {
      anchor.after(card);
    }
    grid.classList.add('king-files-expanded');
  };

  const wireNBA = () => {
    if (!isNBA) return;

    const heroNav = document.querySelector('.nba-hero-nav');
    if (heroNav && !heroNav.querySelector('[data-king-files-nav]')) {
      const link = document.createElement('a');
      link.href = kingUrl;
      link.dataset.kingFilesNav = '';
      link.textContent = 'King Files';
      heroNav.appendChild(link);
    }

    if (document.querySelector('.king-files-nba-promo')) return;
    const pulse = document.querySelector('.nba-pulse');
    const season = document.querySelector('.nba-season-feature');
    const target = pulse || season;
    if (!target) return;

    const promo = document.createElement('section');
    promo.className = 'king-files-nba-promo';
    promo.setAttribute('aria-label','The King Files');
    promo.innerHTML = `
      <div class="shell">
        <a class="king-files-nba-inner" href="${kingUrl}">
          <div class="king-files-nba-copy">
            <small>4DK BASKETBALL HISTORY • ARCHIVE IN DEVELOPMENT</small>
            <h2>THE <em>KING</em> FILES.</h2>
            <p>High school hype. Cleveland. Miami. 3–1. Los Angeles. Records. Failures. Championships. Reinvention. We are building the complete LeBron James timeline while the final chapter is still being written.</p>
            <span class="king-files-nba-cta">ENTER THE ARCHIVE →</span>
          </div>
          <aside class="king-files-nba-side">
            <small>THE FINAL FILE</small>
            <strong>MICHAEL<br>OR LEBRON?</strong>
            <span>The GOAT verdict stays locked until the career is over and the evidence is complete.</span>
          </aside>
        </a>
      </div>`;
    target.after(promo);
  };

  const wireThrowback = () => {
    if (!isThrowback || document.querySelector('.king-player-archives')) return;
    const nbaFlashback = document.querySelector('#nba-flashback');
    if (!nbaFlashback) return;

    const section = document.createElement('section');
    section.className = 'king-player-archives';
    section.setAttribute('aria-label','4DK player archives');
    section.innerHTML = `
      <div class="shell">
        <div class="king-player-archives-head">
          <div><small>4DK PLAYER ARCHIVES</small><h2>THE FILE ROOM.</h2></div>
          <p>Not just nostalgia. Full player timelines built one season, moment and argument at a time.</p>
        </div>
        <div class="king-player-archives-grid">
          <a class="king-player-archive-card mamba" href="mamba-files.html">
            <small>BASKETBALL HISTORY</small>
            <strong>THE MAMBA FILES</strong>
            <span>Kobe seasons, moments, rivalries and the history around them.</span>
            <b>OPEN THE FILES →</b>
          </a>
          <a class="king-player-archive-card answer" href="the-answer-files.html">
            <small>BASKETBALL + CULTURE</small>
            <strong>THE ANSWER FILES</strong>
            <span>Allen Iverson's game, style, cultural weight and complete timeline.</span>
            <b>OPEN THE FILES →</b>
          </a>
          <a class="king-player-archive-card king" href="${kingUrl}">
            <small>IN DEVELOPMENT • CAREER ACTIVE</small>
            <strong>THE KING FILES</strong>
            <span>Nearly 25 years of LeBron James history — with the final GOAT verdict still unwritten.</span>
            <b>ENTER THE ARCHIVE →</b>
          </a>
        </div>
      </div>`;
    nbaFlashback.parentNode.insertBefore(section, nbaFlashback);
  };

  const apply = () => {
    addStyles();
    addToSearch();
    wireHome();
    wireNBA();
    wireThrowback();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply, {once:true});
  } else {
    apply();
  }

  // Some 4DK cards are added dynamically by script.js / 4dk-revamp.js.
  // Re-run safely so The King Files lands in the right place without duplicates.
  setTimeout(apply, 300);
  setTimeout(apply, 1000);
  setTimeout(apply, 2200);
})();


/* ==========================================================
   THE VICK FILES — 4DK DISCOVERY WIRING
   Add-only integration for NFL, Throwback, Search and App More.
   Existing content is preserved.
   ========================================================== */
(() => {
  const vickUrl = 'vick-files.html';
  const file001Url = 'vick-file-001-virginia-tech.html';
  const path = (location.pathname || '/').toLowerCase();
  const isNFL = path.endsWith('/nfl.html');
  const isThrowback = path.endsWith('/throwback.html');
  const isVickPage = path.includes('/vick-files') || path.includes('/vick-file-');

  const addStyles = () => {
    if (document.getElementById('fourdk-vick-files-wiring-styles')) return;
    const style = document.createElement('style');
    style.id = 'fourdk-vick-files-wiring-styles';
    style.textContent = `
      .vick-files-nfl-promo{
        position:relative;overflow:hidden;
        padding:38px 0;
        background:
          radial-gradient(circle at 84% 18%,rgba(217,107,43,.18),transparent 17rem),
          radial-gradient(circle at 12% 78%,rgba(178,31,45,.22),transparent 20rem),
          repeating-linear-gradient(90deg,transparent 0 76px,rgba(255,255,255,.025) 77px 78px),
          linear-gradient(145deg,#141816,#080a09 74%);
        color:#fff;
        border-top:1px solid #2c332e;
        border-bottom:1px solid #2c332e
      }
      .vick-files-nfl-promo:after{
        content:'7';
        position:absolute;right:-18px;bottom:-58px;
        font:1000 clamp(180px,28vw,390px)/.8 Arial Black,Impact,sans-serif;
        color:#fff;opacity:.035;letter-spacing:-.08em;pointer-events:none
      }
      .vick-files-nfl-inner{
        position:relative;z-index:2;
        display:grid;
        grid-template-columns:minmax(0,1.25fr) minmax(240px,.75fr);
        gap:28px;align-items:end;
        padding:26px;
        border:1px solid #343b36;
        background:rgba(9,12,10,.82);
        color:#fff;text-decoration:none
      }
      .vick-files-nfl-copy small,
      .vick-files-nfl-side small{
        display:block;color:#ef624d;
        font-size:9px;font-weight:1000;
        letter-spacing:.15em;text-transform:uppercase
      }
      .vick-files-nfl-copy h2{
        margin:9px 0 10px;
        font:1000 clamp(47px,7vw,84px)/.81 Arial Black,Impact,sans-serif;
        letter-spacing:-.055em;text-transform:uppercase
      }
      .vick-files-nfl-copy h2 em{
        font-style:normal;color:#fff;
        -webkit-text-stroke:1px #d96b2b
      }
      .vick-files-nfl-copy p{
        max-width:760px;margin:0;color:#b9beb9;
        font:15px/1.5 Georgia,'Times New Roman',serif
      }
      .vick-files-nfl-cta{
        display:inline-block;margin-top:18px;
        padding:11px 14px;
        background:#b21f2d;color:#fff;
        font-size:9px;font-weight:1000;
        letter-spacing:.1em;text-transform:uppercase
      }
      .vick-files-nfl-side{
        border-top:3px solid #d96b2b;
        padding-top:15px
      }
      .vick-files-nfl-side strong{
        display:block;margin:8px 0;
        font:1000 31px/.9 Arial Black,Impact,sans-serif;
        text-transform:uppercase
      }
      .vick-files-nfl-side span{
        color:#919891;font-size:11px;line-height:1.45
      }

      .king-player-archives-grid.vick-files-added{
        grid-template-columns:repeat(4,1fr)!important
      }
      .king-player-archive-card.vick{
        border-top:4px solid #d96b2b!important;
        background:
          radial-gradient(circle at 82% 16%,rgba(217,107,43,.25),transparent 10rem),
          radial-gradient(circle at 20% 84%,rgba(178,31,45,.18),transparent 10rem),
          #101411!important
      }
      .king-player-archive-card.vick:after{content:'7'!important}
      .king-player-archive-card.vick small{color:#ef7b55!important}

      @media(max-width:760px){
        .vick-files-nfl-promo{padding:28px 0}
        .vick-files-nfl-inner{grid-template-columns:1fr;padding:20px}
        .vick-files-nfl-copy h2{font-size:55px}
        .king-player-archives-grid.vick-files-added{
          display:flex!important;
          overflow-x:auto;
          scroll-snap-type:x mandatory;
          gap:9px!important
        }
      }
    `;
    document.head.appendChild(style);
  };

  const addToSearch = () => {
    try {
      if (typeof siteSearchIndex === 'undefined') return;

      if (!siteSearchIndex.some(item => item.url === vickUrl)) {
        siteSearchIndex.push({
          title:'The Vick Files',
          type:'4DK NFL Archive',
          url:vickUrl,
          desc:'Michael Vick from Virginia Tech to Atlanta, Philadelphia, the comeback and the final legacy debate.',
          terms:'michael vick vick files virginia tech hokies atlanta falcons philadelphia eagles number 7 nfl football archive madden'
        });
      }

      if (!siteSearchIndex.some(item => item.url === file001Url)) {
        siteSearchIndex.push({
          title:'Vick Files 001 — Virginia Tech',
          type:'4DK Football History',
          url:file001Url,
          desc:'Before the NFL knew what was coming: Vick’s 1999 redshirt-freshman rise, Heisman run and national championship stage.',
          terms:'michael vick virginia tech 1999 heisman sugar bowl florida state file 001 hokies'
        });
      }
    } catch (e) {}
  };

  const wireAppMore = () => {
    const grid = document.querySelector('.fourdk-more-grid');
    if (!grid || grid.querySelector('[data-vick-files-more]')) return;

    const link = document.createElement('a');
    link.href = '/vick-files.html';
    link.dataset.vickFilesMore = '';
    link.innerHTML = 'The Vick Files <span>›</span>';

    const king = grid.querySelector('a[href="/king-files.html"]');
    const podcast = grid.querySelector('a[href="/podcast.html"]');

    if (king) king.after(link);
    else if (podcast) grid.insertBefore(link, podcast);
    else grid.appendChild(link);
  };

  const setVickAppTab = () => {
    if (!isVickPage) return;
    const nav = document.querySelector('.fourdk-app-nav');
    if (!nav) return;

    nav.querySelectorAll('.active').forEach(el => el.classList.remove('active'));
    nav.querySelector('[data-fourdk-tab="nfl"]')?.classList.add('active');
  };

  const wireNFL = () => {
    if (!isNFL) return;

    const quickNav = document.querySelector('.nfl-v2-nav');
    if (quickNav && !quickNav.querySelector('[data-vick-files-nfl-nav]')) {
      const navLink = document.createElement('a');
      navLink.href = vickUrl;
      navLink.dataset.vickFilesNflNav = '';
      navLink.textContent = 'Vick Files';
      quickNav.appendChild(navLink);
    }

    if (document.querySelector('.vick-files-nfl-promo')) return;

    const mvp = document.querySelector('#mvp-watch');
    const scoreboard = document.querySelector('#scoreboard');
    const target = mvp || scoreboard;
    if (!target) return;

    const promo = document.createElement('section');
    promo.className = 'vick-files-nfl-promo';
    promo.setAttribute('aria-label','The Vick Files');
    promo.innerHTML = `
      <div class="shell">
        <a class="vick-files-nfl-inner" href="${vickUrl}">
          <div class="vick-files-nfl-copy">
            <small>4DK NFL HISTORY • NEW ARCHIVE</small>
            <h2>THE <em>VICK</em> FILES.</h2>
            <p>Virginia Tech. Atlanta. Lambeau. Madden. The lost years. Philadelphia. The comeback. The legacy. Michael Vick's full football story now has a permanent home inside 4DK.</p>
            <span class="vick-files-nfl-cta">ENTER THE ARCHIVE →</span>
          </div>
          <aside class="vick-files-nfl-side">
            <small>FILE 001 • NOW OPEN</small>
            <strong>BEFORE THE NFL<br>KNEW WHAT<br>WAS COMING.</strong>
            <span>Redshirt freshman. Heisman finalist. National championship stage. The Virginia Tech beginning.</span>
          </aside>
        </a>
      </div>`;

    if (mvp) mvp.parentNode.insertBefore(promo, mvp);
    else scoreboard.after(promo);
  };

  const wireThrowback = () => {
    if (!isThrowback) return;

    const grid = document.querySelector('.king-player-archives-grid');
    if (!grid) return;

    if (!grid.querySelector('[data-vick-files-archive]')) {
      const card = document.createElement('a');
      card.className = 'king-player-archive-card vick';
      card.href = vickUrl;
      card.dataset.vickFilesArchive = '';
      card.innerHTML = `
        <small>NFL HISTORY • FILE 001 OPEN</small>
        <strong>THE VICK FILES</strong>
        <span>Michael Vick from Virginia Tech to Atlanta, Philadelphia, reinvention and the final legacy argument.</span>
        <b>OPEN THE FILES →</b>`;
      grid.appendChild(card);
    }

    grid.classList.add('vick-files-added');
  };

  const apply = () => {
    addStyles();
    addToSearch();
    wireAppMore();
    setVickAppTab();
    wireNFL();
    wireThrowback();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply, {once:true});
  } else {
    apply();
  }

  // 4DK's existing archive and app blocks can be injected after page load.
  // Safe repeat passes make the Vick wiring land without duplicates.
  setTimeout(apply, 300);
  setTimeout(apply, 1000);
  setTimeout(apply, 2200);
})();


/* ==========================================================
   THURSDAY NIGHT RECAPS — 4DK NFL DISCOVERY WIRING
   Add-only integration. Existing NFL content stays intact.
   ========================================================== */
(() => {
  const archiveUrl = 'nfl-thursday-recaps.html';
  const recapUrl = 'nfl-thursday-recap-week2-bills-lions.html';
  const path = (location.pathname || '/').toLowerCase();
  const isNFL = path.endsWith('/nfl.html');
  const isThursday = path.includes('/nfl-thursday-recap');

  const addStyles = () => {
    if (document.getElementById('fourdk-thursday-recaps-wiring-styles')) return;
    const style = document.createElement('style');
    style.id = 'fourdk-thursday-recaps-wiring-styles';
    style.textContent = `
      .fourdk-thursday-recaps{
        position:relative;overflow:hidden;
        padding:30px 0 34px;
        background:
          radial-gradient(circle at 86% 18%,rgba(58,123,224,.18),transparent 16rem),
          linear-gradient(145deg,#0d1727,#080b09 72%);
        color:#fff;border-top:1px solid #26354c;border-bottom:1px solid #26354c
      }
      .fourdk-thursday-recaps:after{
        content:'TNF';position:absolute;right:-12px;bottom:-26px;
        font:1000 clamp(110px,18vw,220px)/.8 Arial Black,Impact,sans-serif;
        color:#fff;opacity:.025;pointer-events:none
      }
      .fourdk-thursday-recaps-inner{
        position:relative;z-index:2;
        display:grid;grid-template-columns:140px minmax(0,1fr) auto;
        gap:20px;align-items:center
      }
      .fourdk-thursday-recaps-mark{
        border-right:1px solid #30425f;padding-right:18px
      }
      .fourdk-thursday-recaps-mark small{
        display:block;color:#82b1ff;font-size:9px;font-weight:1000;
        letter-spacing:.13em;text-transform:uppercase
      }
      .fourdk-thursday-recaps-mark strong{
        display:block;margin-top:6px;font:1000 31px/.9 Arial Black,Impact,sans-serif
      }
      .fourdk-thursday-recaps-copy small{
        color:#82b1ff;font-size:9px;font-weight:1000;
        letter-spacing:.12em;text-transform:uppercase
      }
      .fourdk-thursday-recaps-copy h3{
        margin:5px 0 6px;
        font:1000 clamp(27px,4.3vw,44px)/.9 Arial Black,Impact,sans-serif;
        text-transform:uppercase;letter-spacing:-.035em
      }
      .fourdk-thursday-recaps-copy p{
        margin:0;color:#aeb9c9;font-size:12px;line-height:1.45
      }
      .fourdk-thursday-recaps-links{
        display:flex;flex-direction:column;gap:8px;align-items:stretch
      }
      .fourdk-thursday-recaps-links a{
        display:block;padding:10px 12px;border:1px solid #3a4f70;
        color:#fff;text-decoration:none;font-size:9px;font-weight:1000;
        letter-spacing:.09em;text-transform:uppercase;white-space:nowrap
      }
      .fourdk-thursday-recaps-links a:first-child{
        background:#245fae;border-color:#245fae
      }
      @media(max-width:760px){
        .fourdk-thursday-recaps-inner{grid-template-columns:82px minmax(0,1fr)}
        .fourdk-thursday-recaps-links{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr}
        .fourdk-thursday-recaps-mark strong{font-size:23px}
      }
    `;
    document.head.appendChild(style);
  };

  const addToSearch = () => {
    try {
      if (typeof siteSearchIndex === 'undefined') return;

      if (!siteSearchIndex.some(item => item.url === archiveUrl)) {
        siteSearchIndex.push({
          title:'Thursday Night NFL Recaps',
          type:'4DK NFL Weekly Series',
          url:archiveUrl,
          desc:'Every 4DK Thursday Night Football recap from the 2026 season.',
          terms:'thursday night football tnf recap nfl weekly 4dk'
        });
      }

      if (!siteSearchIndex.some(item => item.url === recapUrl)) {
        siteSearchIndex.push({
          title:'The House That Allen Built',
          type:'Thursday Night Recap • Week 2',
          url:recapUrl,
          desc:'Josh Allen scores five total touchdowns as Buffalo beats Detroit 41-31 at new Highmark Stadium.',
          terms:'bills lions josh allen detroit buffalo highmark thursday recap week 2 41 31'
        });
      }
    } catch (e) {}
  };

  const wireNFL = () => {
    if (!isNFL) return;

    const quickNav = document.querySelector('.nfl-v2-nav');
    if (quickNav && !quickNav.querySelector('[data-thursday-recaps-nav]')) {
      const link = document.createElement('a');
      link.href = archiveUrl;
      link.dataset.thursdayRecapsNav = '';
      link.textContent = 'Thursday Recaps';
      quickNav.appendChild(link);
    }

    if (document.querySelector('.fourdk-thursday-recaps')) return;

    const nav = document.querySelector('.nfl-v2-nav');
    const scoreboard = document.querySelector('#scoreboard');
    const target = nav || scoreboard;
    if (!target) return;

    const section = document.createElement('section');
    section.className = 'fourdk-thursday-recaps';
    section.setAttribute('aria-label','Thursday Night NFL Recaps');
    section.innerHTML = `
      <div class="shell fourdk-thursday-recaps-inner">
        <div class="fourdk-thursday-recaps-mark">
          <small>WEEK 2</small>
          <strong>THU<br>NIGHT</strong>
        </div>
        <div class="fourdk-thursday-recaps-copy">
          <small>4DK THURSDAY NIGHT RECAP • FINAL</small>
          <h3>THE HOUSE THAT ALLEN BUILT.</h3>
          <p>Josh Allen accounts for five touchdowns as Buffalo beats Detroit 41–31 in the first regular-season game at new Highmark Stadium.</p>
        </div>
        <div class="fourdk-thursday-recaps-links">
          <a href="${recapUrl}">Read Week 2 →</a>
          <a href="${archiveUrl}">All Thursday Recaps →</a>
        </div>
      </div>`;

    if (nav) nav.after(section);
    else scoreboard.parentNode.insertBefore(section, scoreboard);
  };

  const wireAppMore = () => {
    const grid = document.querySelector('.fourdk-more-grid');
    if (!grid || grid.querySelector('[data-thursday-recaps-more]')) return;
    const link = document.createElement('a');
    link.href = '/nfl-thursday-recaps.html';
    link.dataset.thursdayRecapsMore = '';
    link.innerHTML = 'Thursday NFL Recaps <span>›</span>';

    const vick = grid.querySelector('[data-vick-files-more],a[href="/vick-files.html"]');
    if (vick) vick.after(link);
    else grid.appendChild(link);
  };

  const setNFLTab = () => {
    if (!isThursday) return;
    const nav = document.querySelector('.fourdk-app-nav');
    if (!nav) return;
    nav.querySelectorAll('.active').forEach(el => el.classList.remove('active'));
    nav.querySelector('[data-fourdk-tab="nfl"]')?.classList.add('active');
  };

  const apply = () => {
    addStyles();
    addToSearch();
    wireNFL();
    wireAppMore();
    setNFLTab();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply, {once:true});
  } else {
    apply();
  }

  setTimeout(apply, 300);
  setTimeout(apply, 1000);
  setTimeout(apply, 2200);
})();


/* ==========================================================
   4DK HOMEPAGE LEAD — THURSDAY NIGHT WEEK 2
   Add-only runtime override. Keeps the Monday recap discoverable.
   ========================================================== */
(() => {
  const path = (location.pathname || '/').toLowerCase();
  const isHome = path === '/' || path.endsWith('/index.html');
  if (!isHome) return;

  const marker = 'thursday-week2';

  const updateLead = () => {
    const primary = document.querySelector('.home-v2-primary');
    if (!primary || primary.dataset.homeLead === marker) return false;

    primary.dataset.homeLead = marker;
    primary.innerHTML = `
      <span class="home-v2-lead-kicker">4DK NFL • THURSDAY NIGHT RECAP • WEEK 2</span>
      <h1>THE HOUSE<br>THAT <em>ALLEN</em><br>BUILT.</h1>
      <p>Five touchdowns. 41 points. Josh Allen and Buffalo opened the first regular-season game at new Highmark Stadium with a statement, beating Detroit 41–31 to move to 2–0.</p>
      <div class="home-v2-primary-meta">
        <span>Bills 41 • Lions 31</span>
        <span>Allen: 5 total TD</span>
        <span>Buffalo: 2–0</span>
      </div>
      <div class="home-v2-primary-actions">
        <a class="home-v2-button" href="nfl-thursday-recap-week2-bills-lions.html">Read the Thursday Night Recap →</a>
        <a class="home-v2-button alt" href="nfl-thursday-recaps.html">Thursday Recaps Archive</a>
      </div>`;

    return true;
  };

  const keepMondayVisible = () => {
    const side = document.querySelector('.home-v2-side');
    if (!side || side.querySelector('[data-monday-week1-previous]')) return;

    const card = document.createElement('a');
    card.className = 'home-v2-side-card';
    card.href = 'nfl-mnf-recap-week1.html';
    card.dataset.mondayWeek1Previous = '';
    card.innerHTML = `
      <small>NFL • PREVIOUS HEADLINE</small>
      <b>The King Is Back</b>
      <span>Patrick Mahomes, Kenneth Walker and Kansas City flattened Denver 31–10 on Monday night.</span>
      <strong>Read the MNF Breakdown →</strong>`;

    side.prepend(card);
  };

  const updateSportsDesk = () => {
    const nflDesk = document.querySelector('.home-v2-desk.nfl');
    if (!nflDesk || nflDesk.dataset.thursdayWeek2 === marker) return;

    nflDesk.dataset.thursdayWeek2 = marker;

    const kicker = nflDesk.querySelector('.home-v2-desk-kicker');
    const heading = nflDesk.querySelector('h3');
    const copy = nflDesk.querySelector('p');
    const list = nflDesk.querySelector('.home-v2-desk-list');

    if (kicker) kicker.textContent = '4DK NFL • WEEK 2';
    if (heading) heading.innerHTML = 'Thursday<br>Changed the Board.';
    if (copy) copy.textContent = 'Buffalo moved to 2–0 behind five Josh Allen touchdowns, while Detroit left Thursday night with a real defensive problem to solve.';

    if (list && !list.querySelector('[data-thursday-week2-desk]')) {
      const thursday = document.createElement('a');
      thursday.href = 'nfl-thursday-recap-week2-bills-lions.html';
      thursday.dataset.thursdayWeek2Desk = '';
      thursday.innerHTML = '<small>THURSDAY</small><b>Bills 41, Lions 31 — The House That Allen Built</b><span>→</span>';
      list.prepend(thursday);
    }
  };

  const updateTicker = () => {
    const ticker = document.querySelector('.ticker-track');
    if (!ticker || ticker.dataset.thursdayWeek2 === marker) return;

    const items = [
      '4DK NBA Nightcap • Opening-week breakdowns',
      'NFL Week 7 • Unbeaten No More • Full Sunday recap',
      'The Drop • Episode 7 • Blood In, Blood Out',
      'Album Files • Only Built 4 Cuban Linx…',
      'Explore the 4DK archive • 68 stories'
    ];

    ticker.innerHTML = items.map(x => `<span><span class="dot">●</span> ${x}</span>`).join('');
    ticker.dataset.thursdayWeek2 = marker;
  };

  const apply = () => {
    updateLead();
    keepMondayVisible();
    updateSportsDesk();
    updateTicker();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply, {once:true});
  } else {
    apply();
  }

  setTimeout(apply, 300);
  setTimeout(apply, 900);
  setTimeout(apply, 1800);
  setTimeout(apply, 3200);
})();



/* ==========================================================
   THE ME7O FILES — 4DK DISCOVERY WIRING
   Add-only integration for NBA, Throwback, Search and App More.
   Existing content is preserved.
   ========================================================== */
(() => {
  const me7oUrl = 'me7o-files.html';
  const path = (location.pathname || '/').toLowerCase();
  const isNBA = path.endsWith('/nba.html');
  const isThrowback = path.endsWith('/throwback.html');
  const isMe7oPage = path.includes('/me7o-files') || path.includes('/me7o-file-');

  const addStyles = () => {
    if (document.getElementById('fourdk-me7o-files-wiring-styles')) return;
    const style = document.createElement('style');
    style.id = 'fourdk-me7o-files-wiring-styles';
    style.textContent = `
      .me7o-files-nba-promo{
        position:relative;overflow:hidden;
        padding:34px 0;
        background:
          radial-gradient(circle at 84% 16%,rgba(35,101,196,.20),transparent 18rem),
          radial-gradient(circle at 14% 82%,rgba(232,108,36,.20),transparent 18rem),
          linear-gradient(145deg,#15151a,#09090b 72%);
        color:#fff;
        border-top:1px solid #303038;
        border-bottom:1px solid #303038
      }
      .me7o-files-nba-promo:after{
        content:'7';
        position:absolute;right:-18px;bottom:-52px;
        font:1000 clamp(160px,25vw,330px)/.8 Arial Black,Impact,sans-serif;
        color:#fff;opacity:.028;letter-spacing:-.08em;pointer-events:none
      }
      .me7o-files-nba-inner{
        position:relative;z-index:2;
        display:grid;grid-template-columns:minmax(0,1.2fr) minmax(220px,.8fr);
        gap:24px;align-items:center;
        padding:22px;border:1px solid #34343b;
        background:rgba(10,10,13,.78);
        color:#fff;text-decoration:none
      }
      .me7o-files-nba-copy small{
        display:block;color:#ff7a42;
        font-size:9px;font-weight:1000;
        letter-spacing:.14em;text-transform:uppercase
      }
      .me7o-files-nba-copy h2{
        margin:8px 0 9px;
        font:1000 clamp(44px,6vw,76px)/.82 Arial Black,Impact,sans-serif;
        letter-spacing:-.055em;text-transform:uppercase
      }
      .me7o-files-nba-copy h2 em{font-style:normal;color:#2f73ce}
      .me7o-files-nba-copy p{
        margin:0;max-width:760px;color:#b6b0ac;
        font:14px/1.5 Georgia,'Times New Roman',serif
      }
      .me7o-files-nba-cta{
        display:inline-block;margin-top:16px;padding:10px 13px;
        background:#e86c24;color:#fff;
        font-size:9px;font-weight:1000;
        letter-spacing:.09em;text-transform:uppercase
      }
      .me7o-files-nba-art{
        position:relative;overflow:hidden;
        min-height:210px;border:1px solid #3a3940;background:#0d0d10
      }
      .me7o-files-nba-art img{
        display:block;width:100%;height:100%;object-fit:cover
      }
      .me7o-files-nba-art span{
        position:absolute;left:10px;bottom:10px;
        padding:7px 9px;background:rgba(8,8,10,.86);
        color:#fff;font-size:8px;font-weight:1000;
        letter-spacing:.09em;text-transform:uppercase
      }

      .king-player-archives-grid.me7o-files-added{
        grid-template-columns:repeat(5,1fr)!important
      }
      .king-player-archive-card.me7o{
        border-top:4px solid #e86c24!important;
        background:
          radial-gradient(circle at 82% 16%,rgba(35,101,196,.27),transparent 10rem),
          radial-gradient(circle at 18% 84%,rgba(232,108,36,.20),transparent 10rem),
          #121217!important
      }
      .king-player-archive-card.me7o:after{content:'7'!important}
      .king-player-archive-card.me7o small{color:#ff7a42!important}

      @media(max-width:980px){
        .king-player-archives-grid.me7o-files-added{
          grid-template-columns:repeat(3,1fr)!important
        }
      }
      @media(max-width:760px){
        .me7o-files-nba-promo{padding:28px 0}
        .me7o-files-nba-inner{grid-template-columns:1fr;padding:18px}
        .me7o-files-nba-copy h2{font-size:52px}
        .me7o-files-nba-art{min-height:190px}
        .king-player-archives-grid.me7o-files-added{
          display:flex!important;
          overflow-x:auto;
          scroll-snap-type:x mandatory;
          gap:9px!important
        }
      }
    `;
    document.head.appendChild(style);
  };

  const addToSearch = () => {
    try {
      if (typeof siteSearchIndex !== 'undefined' &&
          !siteSearchIndex.some(item => item.url === me7oUrl)) {
        siteSearchIndex.push({
          title:"The ME7O Files: Carmelo's Way",
          type:'4DK Basketball Archive',
          url:me7oUrl,
          desc:"Carmelo Anthony from Oak Hill and Syracuse through Denver, New York, Team USA and the full legacy conversation.",
          terms:'carmelo anthony melo me7o files syracuse denver nuggets new york knicks team usa olympics basketball archive throwback'
        });
      }
    } catch (e) {}
  };

  const wireAppMore = () => {
    const grid = document.querySelector('.fourdk-more-grid');
    if (!grid || grid.querySelector('[data-me7o-files-more]')) return;

    const link = document.createElement('a');
    link.href = '/me7o-files.html';
    link.dataset.me7oFilesMore = '';
    link.innerHTML = 'The ME7O Files <span>›</span>';

    const king = grid.querySelector('a[href="/king-files.html"]');
    const vick = grid.querySelector('[data-vick-files-more],a[href="/vick-files.html"]');

    if (vick) vick.after(link);
    else if (king) king.after(link);
    else grid.appendChild(link);
  };

  const setMe7oAppTab = () => {
    if (!isMe7oPage) return;
    const nav = document.querySelector('.fourdk-app-nav');
    if (!nav) return;

    nav.querySelectorAll('.active').forEach(el => el.classList.remove('active'));
    nav.querySelector('[data-fourdk-tab="nba"]')?.classList.add('active');
  };

  const wireNBA = () => {
    if (!isNBA) return;

    const heroNav = document.querySelector('.nba-hero-nav');
    if (heroNav && !heroNav.querySelector('[data-me7o-files-nav]')) {
      const link = document.createElement('a');
      link.href = me7oUrl;
      link.dataset.me7oFilesNav = '';
      link.textContent = 'ME7O Files';
      heroNav.appendChild(link);
    }

    if (document.querySelector('.me7o-files-nba-promo')) return;

    const kingPromo = document.querySelector('.king-files-nba-promo');
    const pulse = document.querySelector('.nba-pulse');
    const season = document.querySelector('.nba-season-feature');
    const target = kingPromo || pulse || season;
    if (!target) return;

    const promo = document.createElement('section');
    promo.className = 'me7o-files-nba-promo';
    promo.setAttribute('aria-label','The ME7O Files');
    promo.innerHTML = `
      <div class="shell">
        <a class="me7o-files-nba-inner" href="${me7oUrl}">
          <div class="me7o-files-nba-copy">
            <small>4DK BASKETBALL HISTORY • NEW ARCHIVE</small>
            <h2>THE <em>ME7O</em> FILES.</h2>
            <p>Oak Hill. Syracuse. Denver. New York. Team USA. The scoring, the style, the pressure, the criticism and the respect — all in one permanent Carmelo Anthony archive.</p>
            <span class="me7o-files-nba-cta">ENTER CARMELO'S WAY →</span>
          </div>
          <div class="me7o-files-nba-art">
            <img src="me7o-cover-legacy.png" alt="The ME7O Files: Carmelo's Way">
            <span>FILE 001 • SYRACUSE • IN DEVELOPMENT</span>
          </div>
        </a>
      </div>`;

    target.after(promo);
  };

  const wireThrowback = () => {
    if (!isThrowback) return;

    const grid = document.querySelector('.king-player-archives-grid');
    if (!grid) return;

    if (!grid.querySelector('[data-me7o-files-archive]')) {
      const card = document.createElement('a');
      card.className = 'king-player-archive-card me7o';
      card.href = me7oUrl;
      card.dataset.me7oFilesArchive = '';
      card.innerHTML = `
        <small>BASKETBALL HISTORY • FILE 001 IN DEVELOPMENT</small>
        <strong>THE ME7O FILES</strong>
        <span>Carmelo's Way — Syracuse, Denver, New York, Team USA and the full legacy conversation.</span>
        <b>OPEN THE FILES →</b>`;
      grid.appendChild(card);
    }

    grid.classList.add('me7o-files-added');
  };

  const apply = () => {
    addStyles();
    addToSearch();
    wireAppMore();
    setMe7oAppTab();
    wireNBA();
    wireThrowback();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply, {once:true});
  } else {
    apply();
  }

  // Existing 4DK archive blocks are injected dynamically.
  // Repeat safely so ME7O lands after those blocks appear.
  setTimeout(apply, 300);
  setTimeout(apply, 1000);
  setTimeout(apply, 2200);
})();


/* 4DK current-edition headline ticker: override stale Week 2 promotion.
   Headline ticker only; the independent live scoreboard is untouched. */
(() => {
  'use strict';
  const page = location.pathname.split('/').pop().toLowerCase();
  if (page && page !== 'index.html') return;
  const headlines = [
    '4DK • OCTOBER 26 • THE KULTURE DOESN\'T CLOCK OUT',
    'NBA NIGHTCAP • 29 DOWN. ZERO PANIC.',
    'NFL WEEK 7 • FULL SUNDAY RECAP',
    'THE DROP • EPISODE 7',
    'ALBUM FILES • ONLY BUILT 4 CUBAN LINX…',
    '4DK ARCHIVE • 68 STORIES'
  ];
  const html = headlines.map(h => '<span><span class="dot">●</span> ' + h + '</span>').join('');
  function refresh() {
    const ticker = document.querySelector('.ticker-track');
    if (ticker && ticker.innerHTML !== html) ticker.innerHTML = html;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh);
  else refresh();
  window.addEventListener('load', refresh);
  [250, 1000, 2000, 3500].forEach(ms => setTimeout(refresh, ms));
  // Other legacy scripts can update the ticker later; correct only if it changes.
  const observer = new MutationObserver(() => {
    if (document.querySelector('.ticker-track')?.innerHTML !== html) refresh();
  });
  function observe() {
    const ticker = document.querySelector('.ticker-track');
    if (ticker) observer.observe(ticker, {childList:true,subtree:true,characterData:true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe);
  else observe();
})();
