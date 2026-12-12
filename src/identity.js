// Stories use their original shelf keys. Source numbers are labels, never storage
// keys. The optional review adapter has no access to the shelf or to storage.
// TVmaze data selected and reformatted under CC BY-SA 4.0. Source records:
// https://www.tvmaze.com/episodes/{tvmazeId} (episode) and
// https://www.tvmaze.com/shows/{showId}/episodes (run and part order).
(() => {
  'use strict';
  const freeze = Object.freeze, empty = freeze([]);
  const bySource = new Map(), byStory = new Map();
  // Explicit run bindings only. An unbound run cannot inherit a built-in show.
  const builtIn = new Map([[526,'the-office'], [530,'seinfeld'], [523,'the-west-wing'],
    [1119,'the-nanny'], [517,'psych'], [80,'modern-family']]);

  function register(showId, storyId, rows, kind='episode', classification='christmas') {
    const entries = rows.map(([tvmazeId,s,e,title,airdate,part]) => {
      const row = freeze({showId, tvmazeId, storyId, targetShowId:builtIn.get(showId) ?? null,
        s,e,title,airdate,kind,classification,part:part ?? null,partCount:rows.length});
      bySource.set(tvmazeId,row);
      return row;
    });
    byStory.set(storyId,freeze(entries));
  }
  register(526,'the-office-3-10',[
    [47677,3,10,'A Benihana Christmas (1)','2006-12-14',1],
    [47678,3,11,'A Benihana Christmas (2)','2006-12-14',2]
  ]);
  register(526,'the-office-7-11',[
    [47776,7,11,'Classy Christmas (1)','2010-12-09',1],
    [47777,7,12,'Classy Christmas (2)','2010-12-09',2]
  ]);
  register(530,'seinfeld-4-12',[[48119,4,13,'The Pick','1992-12-16']]);
  register(530,'seinfeld-9-10',[[48232,9,10,'The Strike','1997-12-18']],'episode','festivus');
  register(523,'the-west-wing-3-9',[[47334,3,9,'Bartlet for America','2001-12-12']]);
  register(1119,'the-nanny-1-8',[[103530,1,8,'Christmas Episode','1993-12-22']]);
  register(1119,'the-nanny-3-14',[[103584,3,14,'Oy to the World','1995-12-18']],'animated_episode');
  register(517,'psych-5-14',[[46612,5,14,'The Polarizing Express','2010-12-15']]);

  // Reviewed examples for future imports. These do not add picks, alter bonus
  // rows, or assign synthetic episode numbers to specials.
  register(1292,'office-uk-christmas-2003',[
    [110285,2,null,'Christmas Special: Part 1','2003-12-26',1],
    [110286,2,null,'Christmas Special: Part 2','2003-12-27',2]
  ],'special');
  register(517,'psych-movie-2017',[[1327417,8,null,'Psych: The Movie','2017-12-07']],'movie','christmas_season');
  register(540,'frasier-high-holidays',[[49691,11,11,'High Holidays','2003-12-09']]);
  register(1119,'the-nanny-hanukkah',[[103656,6,10,'The Hanukkah Story','1998-12-16']],'episode','hanukkah');
  register(80,'modern-family-snow-ball',[[995845,8,9,'Snow Ball','2016-12-14']],'episode','winter');
  register(1072,'blackadder-carol',[[102314,3,null,"Blackadder's Christmas Carol",'1988-12-23']],'special');
  register(1072,'blackadder-reunion',[[2633246,4,null,'Blackadder Rides Again','2008-12-25']],'documentary','exclude_nonfiction');
  register(2094,'only-fools-christmas-trees',[[165800,2,null,'Christmas Trees','1982-12-27']],'minisode');

  // Apple TV US episode pages in data.js, checked by title and run. An alias
  // is searchable within its story only, never a global number translation.
  const apple = (s,e,title) => freeze([freeze({source:'Apple TV',s,e,title})]);
  const aliases = new Map([
    ['the-west-wing-3-9',apple(3,10,'Bartlet for America')],
    ['the-nanny-1-8',apple(1,8,'The Christmas Show')]
  ]);
  const displayNotes = new Map([
    ['seinfeld-4-12','TVmaze and Apple TV list this as episode 13.'],
    ['the-west-wing-3-9','Apple TV lists this as episode 10.'],
    ['the-nanny-1-8','Apple TV calls this “The Christmas Show.”'],
    ['the-nanny-3-14','Look for the animated special by title. Some guides list “Fashion Show” as episode 14.'],
    ['psych-5-14','TVmaze and Apple TV list this as episode 14.']
  ]);

  function decorate(ep) {
    const rows = byStory.get(ep.id);
    const matches = !ep.show.custom && rows && rows[0].targetShowId === ep.show.id;
    const first = matches ? rows[0] : null;
    const parts = first?.partCount > 1 ? rows : empty;
    const s = first ? first.s : ep.s, e = first ? first.e : ep.e;
    const season = s == null ? '' : 'Season '+s;
    const kind = first?.kind ?? ep.kind ?? (e == null ? 'special' : 'episode');
    const label = parts.length && parts.every(p=>p.e != null)
      ? 'Episodes '+parts.map(p=>p.e).join(' & ')
      : e != null ? 'Episode '+e : kind === 'movie' ? 'Movie' : kind === 'minisode' ? 'Minisode' : 'Special';
    const display = [season,label,ep.year].filter(Boolean).join(' · ');
    const se = (season ? season+', ' : '')+label.toLowerCase().replace(' & ',' and ');
    return freeze({...ep,storyId:ep.id,numbering:freeze({s,e}),parts,
      aliases:first ? aliases.get(ep.id) ?? empty : empty,
      kind,classification:first?.classification ?? 'review',
      tvmazeShowId:first?.showId ?? null,tvmazeId:parts.length ? null : first?.tvmazeId ?? null,
      displayNote:first ? displayNotes.get(ep.id) ?? ep.note : ep.note,
      display,se,when:se+(ep.year ? ', '+ep.year : '')});
  }

  // Read-only review of raw TVmaze rows. Never infer identity from a keyword,
  // title, neighboring episode or airdate. A disagreement needs human review.
  function review(showId, rows) {
    if (!Array.isArray(rows)) throw new TypeError('Expected an episode list.');
    const candidates=[], excluded=[], seen=new Set();
    let unreviewed=0;
    for (const raw of rows) {
      const entry=bySource.get(raw?.id);
      if (!entry || entry.showId !== showId || entry.s !== raw.season ||
          entry.e !== raw.number || entry.title !== raw.name || entry.airdate !== raw.airdate) {
        unreviewed++;
        continue;
      }
      if (seen.has(entry.tvmazeId)) continue;
      seen.add(entry.tvmazeId);
      if (entry.classification === 'exclude_nonfiction') excluded.push(entry);
      else candidates.push(entry);
    }
    return {candidates,excluded,unreviewed};
  }
  window.episodeIdentity = freeze({decorate,review});
})();
