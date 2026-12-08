/* 4DK current season numbers; editorial snapshots are never overwritten. */
(() => {
  'use strict';
  const normalize = s => String(s || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
  const alias = {camboozer:'cameronboozer'};
  let pending;
  function load() {
    if (!pending) pending = fetch('data/4dk-nba-league-stats-2026-27.json', {cache:'no-store'})
      .then(r => { if (!r.ok) throw Error('Stats unavailable'); return r.json(); })
      .then(d => {
        if (d.status !== 'verified' || d.season !== '2026-27' || !d.players ||
            Object.keys(d.players).length < 200 || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC$/.test(d.checked_utc))
          throw Error('Stats not verified');
        const date = Date.parse(d.checked_utc.replace(' UTC','Z').replace(' ','T'));
        if (!Number.isFinite(date) || date > Date.now()+300000) throw Error('Invalid update time');
        const age = (Date.now()-date)/3600000;
        return {players:d.players, stamp:d.checked_utc, label:(age>36?'Last verified averages (refresh delayed)':'Latest verified season averages')+' · '+d.checked_utc};
      });
    return pending;
  }
  function find(data,name) {
    const key=normalize(name), p=data.players[alias[key]||key];
    if (!p || !Number.isInteger(p.games) || p.games<1 ||
        !['ppg','rpg','apg'].every(k=>Number.isFinite(p[k]))) return null;
    return p;
  }
  function line(p) {
    return p.games+' GP · '+p.ppg.toFixed(1)+' PPG · '+p.rpg.toFixed(1)+' RPG · '+p.apg.toFixed(1)+' APG'+(Number.isFinite(p.fg_pct)?' · '+p.fg_pct.toFixed(1)+' FG%':'');
  }
  window.FourDKSeasonStats={load,find,line};
  async function show() {
    const cards=[...document.querySelectorAll('section.rank-entry[id^="rank-"], article.hm-profile, section.ranking-card[aria-labelledby^="mvp-"], section.ranking-card[aria-labelledby^="rookie-"]')];
    if (!cards.length) return;
    const note=document.querySelector('[data-4dk-current-stat-status]');
    let data;
    try { data=await load(); } catch (_) {
      if(note)note.textContent='Latest season averages unavailable. Original edition numbers remain below.';
      return;
    }
    if(note)note.textContent=data.label+'. Original edition statistics and editorial evaluations are preserved.';
    for(const card of cards) {
      const name=card.querySelector('h3 span, h2, h3')?.textContent.trim();
      const snapshot=card.querySelector('.entry-stats, .hm-statline, dl');
      if(!name||!snapshot)continue;
      const p=find(data,name);
      if(!p)continue;
      const block=document.createElement('div');
      block.className='fourdk-current-season-line';
      block.style.cssText='border-left:3px solid #d6ac54;padding:10px 12px;margin:8px 0 12px;font:inherit;overflow-wrap:anywhere';
      const label=document.createElement('small');
      label.textContent=data.label;
      label.style.cssText='display:block;font-size:12px;margin-bottom:4px';
      const value=document.createElement('strong'); value.textContent=line(p);
      block.append(label,value);
      snapshot.after(block);
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',show,{once:true});
  else show();
})();
