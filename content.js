/*
 * TikTok Akadálymentesítő – tartalom-szkript
 * TikTok Accessibility – content script
 *
 * Fut minden tiktok.com oldalon. Három dolgot csinál:
 *  1. Billentyűparancsok (némítás, hangerő, sebesség, navigáció, like, kommentek, infó).
 *     Minden parancs egyetlen betű (NVDA fókusz módban), illetve ugyanaz
 *     Alt+Shift-tel böngészőmódból is.
 *  2. Élő régió (aria-live), amin keresztül az NVDA bejelenti a történéseket,
 *     és automatikusan felolvassa az új videó szerzőjét/leírását görgetéskor.
 *  3. Felcímkézi a TikTok címkézetlen ikongombjait (like, komment, megosztás…),
 *     és kikényszeríti a beállított hangerőt/némítást minden videón.
 *
 * A felolvasott szövegek a böngésző felületi nyelvéhez igazodnak:
 * magyar böngészőben magyarul, minden más esetben angolul szólalnak meg.
 */
(() => {
  'use strict';

  if (window.__ttA11yLoaded) return;
  window.__ttA11yLoaded = true;

  const ext = typeof browser !== 'undefined' ? browser : chrome;

  // ---------------------------------------------------------------------
  // Nyelvi szótár / language dictionary
  // ---------------------------------------------------------------------
  const LANGS = {
    hu: {
      active: 'A TikTok akadálymentesítő elindult. A súgóhoz nyomd meg a H billentyűt, böngészőmódban az Alt plusz Shift plusz H-t.',
      muted: 'Némítva',
      mutedAction: 'Elnémítottad a videót',
      unmuted: 'Visszakapcsoltad a hangot, a hangerő {pct} százalék',
      volume: 'Hangerő: {pct} százalék',
      volumeMutedSuffix: ', a videó némítva van',
      noVideo: 'Nem találok videót az oldalon',
      play: 'Elindítottad a videót',
      pause: 'Megállítottad a videót',
      noNext: 'Ez az utolsó videó, nincs következő',
      noPrev: 'Ez az első videó, nincs előző',
      likeBtnMissing: 'Nem találom a kedvelés gombot',
      liked: 'Kedvelted a videót',
      unliked: 'Levetted a kedvelést a videóról',
      likeToggled: 'Megnyomtad a kedvelés gombot',
      liveLikes: 'Kedvelés gomb megnyomva: {count} alkalommal',
      favBtnMissing: 'Nem találom a kedvencek gombot',
      favAdded: 'Hozzáadtad a videót a kedvenceidhez',
      favRemoved: 'Eltávolítottad a videót a kedvenceid közül',
      favToggled: 'Megnyomtad a kedvencek gombot',
      favAddFailed: 'A TikTok nem fogadta el, a videó nincs a kedvenceid között. Próbáld újra kicsit később.',
      favRemoveFailed: 'A TikTok nem fogadta el, a videó még a kedvenceid között van. Próbáld újra kicsit később.',
      followBtnMissing: 'Nem találom a követés gombot',
      liveNoFollowBtn: 'Itt nincs követés gomb. Valószínűleg már követed: {name}',
      followPressEnter: 'A követés gombra álltam. Nyomd meg az Entert {name} bekövetéséhez.',
      gridNextPressEnter: 'A következő találatra álltam. Nyomd meg az Entert a megnyitásához.',
      followConfirmed: 'Bekövetted: {name}',
      feedForYou: 'Neked hírfolyam',
      feedFollowing: 'Követett hírfolyam',
      feedLive: 'Élő adások',
      switchingFeed: 'Váltás: {feed}',
      alreadyOnFeed: 'Már itt vagy: {feed}',
      liveOpening: 'Megnyitom az élő adást: {name}',
      liveNotFound: 'Itt nem találok élő adást. Állj rá egy élő adásra az N vagy P billentyűvel, vagy nyisd meg az Élő adásokat a hármassal.',
      liveAlready: 'Már az élő adás oldalán vagy, a chat is itt van.',
      liveRoomEntered: 'Élő adás: {name}. Ezen az oldalon van a chat és az üzenetküldő mező is.',
      nameFallback: 'ismeretlen felhasználó',
      linkCopied: 'A videó linkjét a vágólapra másoltam, beillesztheted bárhová',
      linkCopyFailed: 'Nem sikerült a vágólapra másolni a linket',
      linkNotFound: 'Nem találom a videó linkjét',
      commentBtnMissing: 'Nem találom a komment gombot',
      commentsOpenTrap: 'Megnyitottad a kommenteket, az olvasás a panelen belül marad. A hozzászólásíró mező a panel végén van. Bezárás: C.',
      commentsOpen: 'Megnyitottad a kommenteket',
      commentsClosed: 'Bezártad a kommenteket',
      commentsCloseFailed: 'Nem sikerült bezárni a kommentpanelt',
      autoOn: 'Mostantól automatikusan bemondom az új videókat',
      autoOff: 'Kikapcsoltad az automatikus videóbemondást',
      captionsOn: 'Mostantól felolvasom a feliratokat',
      captionsOnNone: 'Mostantól felolvasom a feliratokat, de ehhez a videóhoz nem találok feliratot',
      captionsOff: 'Kikapcsoltad a feliratok felolvasását',
      speed: 'Lejátszási sebesség: {rate}',
      speedNormal: 'Normál sebesség',
      speedMax: 'Ez a leggyorsabb, {rate}',
      speedMin: 'Ez a leglassabb, {rate}',
      help:
        'A TikTok akadálymentesítő billentyűi: ' +
        'M némítás be és ki. Vessző halkítás, pont hangosítás. K lejátszás vagy megállítás. ' +
        'N a következő videó, P az előző videó. L kedvelés. F hozzáadás a kedvencekhez. ' +
        'B a fókuszt a követés gombra teszi, ott Enterrel követheted vagy kikövetheted a szerzőt. ' +
        'S a videó linkjének másolása a vágólapra. ' +
        'G gyorsítás, D lassítás, R normál lejátszási sebesség, R nyomva tartva ideiglenesen 2x sebességre gyorsít. ' +
        'Egyes a Neked hírfolyam, kettes a Követett, hármas az Élő adások. ' +
        'O az élő adás megnyitása a saját oldalán, ahol a chat is elérhető. ' +
        'Az élő adás oldalán is működik az L kedvelés, a B követés és az S linkmásolás. Ott az L többször is megnyomható egymás után, minden megnyomás egy kedvelés. ' +
        'Az Élő adások listáján az I a látható adás nevét és nézőszámát mondja. ' +
        'C a kommentek megnyitása vagy bezárása. I az aktuális videó részletes adatai. ' +
        'A az automatikus videóbemondás ki- és bekapcsolása. ' +
        'T a feliratok automatikus felolvasásának ki- és bekapcsolása. H ez a súgó. ' +
        'Böngészőmódban ugyanezek az Alt plusz Shift lenyomásával használhatók.',
      authorPrefix: 'Szerző: ',
      liveCardPrefix: 'Élő adás. ',
      authorUnknown: 'A szerzőt nem sikerült felismerni',
      descPrefix: 'Leírás: ',
      musicPrefix: 'Zene: ',
      likesPrefix: 'Kedvelések: ',
      commentsPrefix: 'Kommentek: ',
      statePlaying: 'A videó éppen megy',
      statePaused: 'A videó meg van állítva',
      newVideoNoData: 'Új videó következik, a részleteit nem sikerült felolvasni.',
      labelLike: 'Kedvelés',
      labelComments: 'Kommentek',
      labelShare: 'Megosztás',
      labelFavorite: 'Mentés a kedvencekhez',
      labelMusic: 'Zene',
      labelFollow: 'Követés',
    },
    en: {
      active: 'TikTok accessibility helper is running. For help, press H, or Alt plus Shift plus H in browse mode.',
      muted: 'Muted',
      mutedAction: 'You muted the video',
      unmuted: 'Sound is back on, volume {pct} percent',
      volume: 'Volume: {pct} percent',
      volumeMutedSuffix: ', the video is muted',
      noVideo: 'No video found on this page',
      play: 'Video playing',
      pause: 'Video paused',
      noNext: 'This is the last video, there is no next one',
      noPrev: 'This is the first video, there is no previous one',
      likeBtnMissing: 'Could not find the like button',
      liked: 'You liked this video',
      unliked: 'You removed your like from this video',
      likeToggled: 'You pressed the like button',
      liveLikes: 'Like button presses: {count}',
      favBtnMissing: 'Could not find the favorites button',
      favAdded: 'You added this video to your favorites',
      favRemoved: 'You removed this video from your favorites',
      favToggled: 'You pressed the favorites button',
      favAddFailed: 'TikTok did not accept it, the video is not in your favorites. Try again a little later.',
      favRemoveFailed: 'TikTok did not accept it, the video is still in your favorites. Try again a little later.',
      followBtnMissing: 'Could not find the follow button',
      liveNoFollowBtn: 'There is no follow button here. You probably already follow {name}',
      followPressEnter: 'Focus is on the follow button. Press Enter to follow {name}.',
      gridNextPressEnter: 'Focus is on the next result. Press Enter to open it.',
      followConfirmed: 'You are now following {name}',
      feedForYou: 'For You feed',
      feedFollowing: 'Following feed',
      feedLive: 'LIVE feed',
      switchingFeed: 'Switching to {feed}',
      alreadyOnFeed: 'You are already on {feed}',
      liveOpening: 'Opening the live stream of {name}',
      liveNotFound: 'No live stream here. Move onto a live stream with N or P first, or open the LIVE feed with 3.',
      liveAlready: 'You are already on the live page, the chat is here too.',
      liveRoomEntered: 'Live stream: {name}. The chat and the message box are on this page.',
      nameFallback: 'this user',
      linkCopied: 'Video link copied to the clipboard, you can paste it anywhere',
      linkCopyFailed: 'Could not copy the link to the clipboard',
      linkNotFound: 'Could not find the link of this video',
      commentBtnMissing: 'Could not find the comment button',
      commentsOpenTrap: 'Comments are open, reading stays inside the panel. The comment box is at the end of the panel. Close with C.',
      commentsOpen: 'Comments are open',
      commentsClosed: 'You closed the comments',
      commentsCloseFailed: 'Could not close the comment panel',
      autoOn: 'New videos will now be announced automatically',
      autoOff: 'You turned off automatic video announcements',
      captionsOn: 'Subtitles will now be read aloud',
      captionsOnNone: 'Subtitles will now be read aloud, but no subtitles were found for this video',
      captionsOff: 'You turned off subtitle reading',
      speed: 'Playback speed: {rate}',
      speedNormal: 'Normal speed',
      speedMax: 'This is the fastest, {rate}',
      speedMin: 'This is the slowest, {rate}',
      help:
        'TikTok accessibility keys: ' +
        'M mute and unmute. Comma volume down, period volume up. K play or pause. ' +
        'N next video, P previous video. L like. F add to favorites. ' +
        'B moves focus to the follow button, where Enter follows or unfollows the author. ' +
        'S copy the video link to the clipboard. ' +
        'G speed up, D slow down, R normal playback speed, hold R to temporarily speed up to 2x. ' +
        '1 For You feed, 2 Following feed, 3 LIVE. ' +
        'O open the current live stream on its own page, where the chat is available. ' +
        'On a live stream page L like, B follow and S copy link also work. There you can press L repeatedly, each press is one like. ' +
        'On the LIVE list, I reads the visible stream\'s name and viewer count. ' +
        'C open or close comments. I detailed info about the current video. ' +
        'A toggle automatic announcements. T toggle automatic subtitle reading. H this help. ' +
        'In browse mode use the same keys with Alt plus Shift.',
      authorPrefix: 'Author: ',
      liveCardPrefix: 'Live stream. ',
      authorUnknown: 'Could not identify the author',
      descPrefix: 'Description: ',
      musicPrefix: 'Music: ',
      likesPrefix: 'Likes: ',
      commentsPrefix: 'Comments: ',
      statePlaying: 'The video is playing',
      statePaused: 'The video is paused',
      newVideoNoData: 'New video, but its details could not be read.',
      labelLike: 'Like',
      labelComments: 'Comments',
      labelShare: 'Share',
      labelFavorite: 'Add to favorites',
      labelMusic: 'Music',
      labelFollow: 'Follow',
    },
  };

  // Automatikus nyelvválasztás: a böngésző nyelvi kódjához (pl. "vi-VN" -> "vi")
  // tartozó szótárat használjuk, ha létezik a LANGS-ban. Az angol a teljes alap,
  // amit a talált szótár bejegyzései felülírnak – így egy részleges fordítás is
  // működik, a hiányzó szövegek angolul szólalnak meg. Új nyelv hozzáadásához
  // elég egy új blokk a LANGS-ba, más kódot nem kell módosítani.
  const uiLang = (ext.i18n && ext.i18n.getUILanguage ? ext.i18n.getUILanguage() : navigator.language) || 'en';
  const langCode = uiLang.toLowerCase().split(/[-_]/)[0];
  const STR = { ...LANGS.en, ...(LANGS[langCode] || {}) };

  function fmt(template, values) {
    return template.replace(/\{(\w+)\}/g, (m, key) => (key in values ? values[key] : m));
  }

  // ---------------------------------------------------------------------
  // Beállítások (chrome.storage.local-ban tárolva, munkamenetek közt megmarad)
  // ---------------------------------------------------------------------
  const DEFAULTS = { volume: 0.8, muted: false, autoAnnounce: true, readCaptions: false, rate: 1 };
  let settings = { ...DEFAULTS };
  let settingsLoaded = false;

  async function loadSettings() {
    try {
      const stored = await ext.storage.local.get(DEFAULTS);
      settings = { ...DEFAULTS, ...stored };
    } catch (e) {
      /* storage nélkül is működünk, csak nem marad meg a beállítás */
    }
    settingsLoaded = true;
  }

  function saveSettings() {
    try {
      ext.storage.local.set(settings);
    } catch (e) { /* lásd fent */ }
  }

  // ---------------------------------------------------------------------
  // Élő régiók a képernyőolvasós bejelentésekhez
  // ---------------------------------------------------------------------
  let politeRegion = null;
  let assertiveRegion = null;
  // Külön régió, hogy a sűrűn váltakozó feliratok ne írják felül a bejelentéseket
  let captionRegion = null;

  function makeRegion(level) {
    const div = document.createElement('div');
    div.setAttribute('aria-live', level);
    div.setAttribute('aria-atomic', 'true');
    // Vizuálisan rejtett, de a képernyőolvasó számára létező elem
    div.style.cssText =
      'position:fixed;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;' +
      'clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0;';
    document.body.appendChild(div);
    return div;
  }

  function ensureRegions() {
    if (!politeRegion || !politeRegion.isConnected) politeRegion = makeRegion('polite');
    if (!assertiveRegion || !assertiveRegion.isConnected) assertiveRegion = makeRegion('assertive');
    if (!captionRegion || !captionRegion.isConnected) captionRegion = makeRegion('polite');
  }

  function announce(message, assertive = false) {
    ensureRegions();
    const region = assertive ? assertiveRegion : politeRegion;
    // Ürítés + késleltetett beírás, hogy azonos szöveg is újra elhangozzon
    region.textContent = '';
    setTimeout(() => { region.textContent = message; }, 60);
  }

  // ---------------------------------------------------------------------
  // Az aktív (képernyőn lévő / éppen játszott) videó megtalálása
  // ---------------------------------------------------------------------
  function getActiveVideo() {
    let best = null;
    let bestScore = -1;
    for (const v of document.querySelectorAll('video')) {
      const r = v.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const visible = Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0));
      if (visible <= 0) continue;
      let score = visible;
      if (!v.paused && !v.ended) score += 100000; // a játszó videó mindent visz
      if (score > bestScore) { bestScore = score; best = v; }
    }
    return best;
  }

  function getContainer(video) {
    if (!video) return null;
    return (
      video.closest('article') ||
      video.closest('[data-e2e="recommend-list-item-container"]') ||
      video.closest('[data-e2e="feed-video"]') ||
      video.closest('div[class*="DivItemContainer"]') ||
      video.parentElement
    );
  }

  // A TikTok data-e2e attribútumai – ha a felület változik, itt kell bővíteni.
  const SEL = {
    author: '[data-e2e="video-author-uniqueid"], [data-e2e="browse-username"], [data-e2e="browser-nickname"], [data-e2e="room-header-anchor-name"]',
    desc: '[data-e2e="video-desc"], [data-e2e="browse-video-desc"], [data-e2e="new-desc-span"]',
    music: '[data-e2e="video-music"], [data-e2e="browse-music"]',
    likeBtn: '[data-e2e="like-icon"], [data-e2e="browse-like-icon"], [data-e2e="room-chat-like-btn"]',
    liveLikeBtn: '[data-e2e="room-chat-like-btn"]',
    likeCount: '[data-e2e="like-count"], [data-e2e="browse-like-count"], [data-e2e="live-like-count"]',
    roomFollowBtn: '[data-e2e="room-header-follow-btn"]',
    roomLikeCount: '[data-e2e="room-header-like-count"]',
    liveFrame: '[data-e2e="anchoring-live-frame"]',
    commentBtn: '[data-e2e="comment-icon"], [data-e2e="browse-comment-icon"]',
    commentCount: '[data-e2e="comment-count"], [data-e2e="browse-comment-count"]',
    shareBtn: '[data-e2e="share-icon"], [data-e2e="browse-share-icon"]',
    favBtn: '[data-e2e="favorite-icon"], [data-e2e="undefined-icon"]',
    followBtn: '[data-e2e="follow-button"], [data-e2e="feed-follow"], [data-e2e="browse-follow"], [data-e2e="room-header-follow-btn"], [data-e2e="cinema-video-info-follow"]',
    infoPanel: '[data-e2e="anchoring-chrome-host"]',
    captionText: '[data-testid="video-closed-caption"]',
    captionBtn: '[data-e2e="cinema-playback-control-captions"]',
    commentPanel: '[data-e2e="comment-list"], [class*="DivCommentListContainer"], [class*="DivCommentContainer"]',
    commentInput: '[data-e2e="comment-input"], [class*="DivCommentInputContainer"], [class*="CommentInput"]',
    closeBtn: '[data-e2e="comment-close"], [data-e2e="browse-close"], [class*="CloseIcon"], button[aria-label*="close" i], button[aria-label*="bezár" i]',
  };

  // Az új hírfolyam-elrendezésben az article csak a lejátszót tartalmazza: a
  // szerző, a leírás és a gombok egyetlen közös panelben vannak a lista mellett,
  // aminek a tartalmát a TikTok mindig az éppen játszott videóéra cseréli.
  // Ha van ilyen panel, abból olvasunk, különben a videó saját konténeréből.
  function getInfoPanel(container) {
    const column = container && container.closest && container.closest('[data-e2e="anchoring-player-column"]');
    return column ? column.querySelector(SEL.infoPanel) : null;
  }

  function infoScope(container) {
    return getInfoPanel(container) || container || document;
  }

  function textOf(scope, selector) {
    const el = scope && scope.querySelector(selector);
    return el ? el.textContent.trim() : '';
  }

  // A videó saját oldalán (vagy a hírfolyamra rárakódó lejátszónézetben) a
  // leírás/szerző a videó konténerén KÍVÜL van, ilyenkor szabad az egész
  // dokumentumban keresni. A hírfolyamban viszont tilos: ott a tartalék
  // keresés egy MÁSIK videó adatait találná meg. Az élő adás saját oldalán
  // (/@valaki/live) is szabad: ott egyetlen adás van, és a szerző neve a
  // fejlécben, a lejátszó konténerén kívül található.
  function docFallback(selector) {
    if (location.pathname.includes('/video/') || location.pathname.includes('/photo/') || isLiveRoom()) {
      return textOf(document, selector);
    }
    return '';
  }

  // A szerző neve: előbb a TikTok saját jelölése, ha az nincs, akkor a
  // konténeren belüli első profillinkből ("/@felhasznalonev") olvassuk ki.
  function getAuthor(scope) {
    const direct = textOf(scope, SEL.author) || docFallback(SEL.author);
    if (direct) return direct;
    const link = (scope || document).querySelector('a[href^="/@"], a[href*="tiktok.com/@"]');
    if (link) {
      // Élő adás linkjén csak a "LIVE" jelvény a szöveg, a név a címből jön
      const live = liveRoomHref(link).match(/@([^/]+)/);
      if (live) return '@' + live[1];
      const text = link.textContent.trim();
      if (text) return text;
      const m = (link.getAttribute('href') || '').match(/@([^/?#]+)/);
      if (m) return '@' + m[1];
    }
    return '';
  }

  // A hírfolyamba ágyazott élő előnézet kerete (nem az adás saját oldala)
  function getLiveFrame(container) {
    return container && container.querySelector(SEL.liveFrame);
  }

  // Az előnézeten a megjelenített név vagy cím a keret utolsó szövege. Ha nincs
  // ilyen, az utolsó jelvény (pl. Követed) hangzik el, ami szintén igaz adat.
  function liveFrameTitle(frame) {
    const leaves = [...frame.querySelectorAll('span, div')]
      .filter((el) => !el.children.length && el.textContent.trim() && !el.closest('[data-e2e="click-tips-test-id"]'));
    return leaves.length ? leaves[leaves.length - 1].textContent.trim() : '';
  }

  function getInfo(container) {
    const scope = infoScope(container);
    const frame = getLiveFrame(container);
    // Nulla kommentnél és élő adásnál szám helyett csak a gomb felirata van ott
    const comments = textOf(scope, SEL.commentCount);
    return {
      live: !!frame || isLiveRoom(),
      author: getAuthor(frame || scope),
      desc: frame ? liveFrameTitle(frame) : textOf(scope, SEL.desc) || docFallback(SEL.desc),
      music: textOf(scope, SEL.music),
      // Az adás saját oldalán a fejlécben, a lejátszón kívül van a szám
      likes: isLiveRoom() ? textOf(document, SEL.roomLikeCount) : textOf(scope, SEL.likeCount),
      comments: /\d/.test(comments) ? comments : '',
    };
  }

  function shortInfo(container) {
    const i = getInfo(container);
    const parts = [];
    if (i.author) parts.push(i.author);
    if (i.desc) parts.push(i.desc);
    if (!parts.length) return STR.newVideoNoData;
    return (i.live ? STR.liveCardPrefix : '') + parts.join('. ');
  }

  function detailedInfo(container) {
    const i = getInfo(container);
    const parts = [];
    parts.push(i.author ? STR.authorPrefix + i.author : STR.authorUnknown);
    if (i.desc) parts.push(i.live ? i.desc : STR.descPrefix + i.desc);
    if (i.music) parts.push(STR.musicPrefix + i.music);
    if (i.likes) parts.push(STR.likesPrefix + i.likes);
    if (i.comments) parts.push(STR.commentsPrefix + i.comments);
    const v = getActiveVideo();
    if (v) {
      parts.push(v.paused ? STR.statePaused : STR.statePlaying);
      parts.push(settings.muted ? STR.muted : fmt(STR.volume, { pct: Math.round(settings.volume * 100) }));
      if (settings.rate !== 1) parts.push(fmt(STR.speed, { rate: rateText(settings.rate) }));
    }
    return (i.live ? STR.liveCardPrefix : '') + parts.join('. ');
  }

  // ---------------------------------------------------------------------
  // Hangvezérlés – a TikTok saját (hozzáférhetetlen) hangerőgombja helyett
  // közvetlenül a <video> elemet állítjuk, és minden új videón kikényszerítjük.
  // ---------------------------------------------------------------------
  function applyAudio(video) {
    // Betöltés előtt még az alapértékek (80%) élnek, azokat ne erőltessük rá.
    if (!video || !settingsLoaded) return;
    try {
      if (video.muted !== settings.muted) video.muted = settings.muted;
      if (Math.abs(video.volume - settings.volume) > 0.01) video.volume = settings.volume;
      if (Math.abs(video.playbackRate - settings.rate) > 0.01) video.playbackRate = settings.rate;
    } catch (e) { /* pl. eltávolított elem */ }
  }

  // A TikTok a saját hangerejét a localStorage-ban őrzi, és minden új videóra
  // azt teszi rá. Ezt is a mi beállításunkhoz igazítjuk, hogy a kettő ne
  // ütközzön. Ha a bejegyzés hiányzik vagy megváltozott a formátuma, nem
  // nyúlunk hozzá – ilyenkor a videók azonnali visszaállítása dolgozik tovább.
  const SITE_VOLUME_KEY = 'webapp-video-mute';

  function syncSiteVolume() {
    if (!settingsLoaded) return;
    try {
      const site = JSON.parse(localStorage.getItem(SITE_VOLUME_KEY));
      if (!site || typeof site.volume !== 'number' || typeof site.muted !== 'boolean') return;
      // A TikTok a nulla hangerőt némításként tárolja
      const muted = settings.muted || settings.volume === 0;
      if (site.volume === settings.volume && site.muted === muted) return;
      localStorage.setItem(SITE_VOLUME_KEY, JSON.stringify({ ...site, volume: settings.volume, muted }));
    } catch (e) { /* nem elérhető vagy nem JSON: marad a videónkénti beállítás */ }
  }

  document.addEventListener('play', (e) => {
    if (e.target && e.target.tagName === 'VIDEO') applyAudio(e.target);
  }, true);

  // A TikTok az indulás UTÁN még egyszer átállítja az új videó hangerejét a
  // saját értékére. Azonnal visszaállítjuk, hogy ne szóljon hangosan a
  // következő időzített ellenőrzésig. Az előtöltött, álló videókat békén hagyjuk.
  document.addEventListener('volumechange', (e) => {
    const v = e.target;
    if (v && v.tagName === 'VIDEO' && !v.paused) applyAudio(v);
  }, true);

  function toggleMute() {
    settings.muted = !settings.muted;
    applyAudio(getActiveVideo());
    syncSiteVolume();
    saveSettings();
    announce(
      settings.muted
        ? STR.mutedAction
        : fmt(STR.unmuted, { pct: Math.round(settings.volume * 100) }),
      true
    );
  }

  // 10% fölött tízes, alatta kettes lépések, mert halkan a tízes túl durva.
  function nextVolume(volume, direction) {
    const pct = Math.round(volume * 100);
    const step = (direction > 0 ? pct < 10 : pct <= 10) ? 2 : 10;
    return Math.min(100, Math.max(0, pct + direction * step)) / 100;
  }

  function changeVolume(direction) {
    settings.volume = nextVolume(settings.volume, direction);
    if (direction > 0 && settings.muted) settings.muted = false; // hangosítás némításból = feloldás
    applyAudio(getActiveVideo());
    syncSiteVolume();
    saveSettings();
    announce(
      fmt(STR.volume, { pct: Math.round(settings.volume * 100) }) + (settings.muted ? STR.volumeMutedSuffix : ''),
      true
    );
  }

  // Lejátszási sebesség: 0,25-ös lépések 0,25 és 2 között. A kimondott szám a
  // felület nyelvén formázódik (magyarul tizedesvesszővel), a normál sebesség
  // külön szöveget kap, hogy ne "egy"-et mondjon az NVDA.
  function rateText(rate) {
    return rate.toLocaleString(uiLang);
  }

  function announceRate() {
    const r = settings.rate;
    let msg;
    if (r === 1) msg = STR.speedNormal;
    else if (r >= 2) msg = fmt(STR.speedMax, { rate: rateText(r) });
    else if (r <= 0.25) msg = fmt(STR.speedMin, { rate: rateText(r) });
    else msg = fmt(STR.speed, { rate: rateText(r) });
    announce(msg, true);
  }

  function changeRate(delta) {
    settings.rate = Math.min(2, Math.max(0.25, Math.round((settings.rate + delta) * 4) / 4));
    applyAudio(getActiveVideo());
    saveSettings();
    announceRate();
  }

  function resetRate() {
    settings.rate = 1;
    applyAudio(getActiveVideo());
    saveSettings();
    announceRate();
  }

  // R nyomva tartása (mint a telefonos TikTokban): amíg tartjuk, 2x sebesség,
  // elengedve visszaáll normál sebességre. Rövid megnyomás (a HOLD_MS-nél
  // hamarabb elengedve) marad a meglévő "vissza normál sebességre" parancs.
  const R_HOLD_MS = 250;
  const R_HOLD_RATE = 2;
  let rHoldTimer = null;
  let rHolding = false;

  function armRHold() {
    rHoldTimer = setTimeout(() => {
      rHoldTimer = null;
      rHolding = true;
      settings.rate = R_HOLD_RATE;
      applyAudio(getActiveVideo());
      announceRate();
    }, R_HOLD_MS);
  }

  function releaseRHold() {
    if (rHoldTimer) {
      clearTimeout(rHoldTimer);
      rHoldTimer = null;
      resetRate(); // rövid megnyomás: a meglévő viselkedés
    } else if (rHolding) {
      rHolding = false;
      resetRate(); // elengedés: vissza normál sebességre
    }
  }

  function playPause() {
    const v = getActiveVideo();
    if (!v) { announce(STR.noVideo, true); return; }
    if (v.paused) {
      applyAudio(v);
      v.play().catch(() => {});
      announce(STR.play, true);
    } else {
      v.pause();
      announce(STR.pause, true);
    }
  }

  // ---------------------------------------------------------------------
  // Navigáció a videók között
  // ---------------------------------------------------------------------
  function isGridItem(el) {
    return !!(el && el.id && el.id.startsWith('grid-item-container-'));
  }

  function getFeedContainers(current) {
    let items = [...document.querySelectorAll('[data-e2e="recommend-list-item-container"]')];
    if (items.length < 2) items = [...document.querySelectorAll('article')];
    // Rácsos elrendezésű oldalak (keresési találatok, hashtag/tag, profil):
    // itt nincs sem article, sem recommend-list-item-container, a videók
    // "grid-item-container-N" azonosítójú dobozokban vannak. Egy oldalon
    // több, egymástól független rács is lehet (pl. kiemelt találatok és
    // videók külön blokkban, mindkettő 0-tól számozva) - ezért csak a
    // jelenlegi videó KÖZVETLEN TESTVÉREI között keresünk, nem az egész
    // dokumentumban, hogy ne keveredjünk másik rács elemeivel.
    if (items.length < 2 && current && current.parentElement) {
      items = [...current.parentElement.children].filter(isGridItem);
    }
    return items;
  }

  function nextVideo(direction) {
    const current = getContainer(getActiveVideo());
    const items = getFeedContainers(current);
    const idx = items.indexOf(current);
    const target = idx >= 0 ? items[idx + direction] : null;

    if (target) {
      if (isGridItem(target)) {
        // Rácsos oldalakon (keresés, hashtag, profil) a TikTok semmilyen
        // szkriptelt eseményre (fókusz, kattintás, Tab, hover, nyílbillentyű)
        // nem indítja el a következő találat videóját - csak valódi
        // felhasználói gesztusra. Ezért csak a fókuszt tesszük rá, és a
        // felhasználónak kell Entert nyomnia, ugyanúgy, mint a Követésnél (B).
        const opener = target.querySelector('[role="button"]') || target;
        opener.focus();
        announce(STR.gridNextPressEnter, true);
        return;
      }
      target.scrollIntoView({ behavior: 'auto', block: 'center' });
    } else {
      // Tartalék: a TikTok saját nyílbillentyű-kezelését hívjuk meg
      const key = direction > 0 ? 'ArrowDown' : 'ArrowUp';
      document.body.dispatchEvent(new KeyboardEvent('keydown', {
        key, code: key, keyCode: direction > 0 ? 40 : 38, bubbles: true, cancelable: true,
      }));
    }

    // Az új videót az automatikus figyelő mondja be (ha be van kapcsolva);
    // itt csak azt jelezzük, ha nem sikerült elmozdulni.
    setTimeout(() => {
      const after = getContainer(getActiveVideo());
      if (after === current) {
        announce(direction > 0 ? STR.noNext : STR.noPrev, true);
      }
    }, 700);
  }

  // ---------------------------------------------------------------------
  // Interakciók: like, kommentek
  // ---------------------------------------------------------------------
  function clickable(el) {
    return el ? (el.closest('button') || el) : null;
  }

  // Élő adásban a kedvelés nem kapcsoló: mint a telefonon a képernyő
  // koppintgatása, minden megnyomás egy újabb kedvelés. Hogy ne szóljon közbe
  // mindegyiknél, csak a sorozat végén mondjuk be, hány megnyomás volt.
  let liveLikeCount = 0;
  let liveLikeTimer = null;

  function likeLive() {
    const btn = document.querySelector(SEL.liveLikeBtn);
    if (!btn) { announce(STR.likeBtnMissing, true); return; }
    btn.click();
    liveLikeCount += 1;
    clearTimeout(liveLikeTimer);
    liveLikeTimer = setTimeout(() => {
      announce(fmt(STR.liveLikes, { count: liveLikeCount }), true);
      liveLikeCount = 0;
    }, 1000);
  }

  // Be van-e kapcsolva egy ikongomb (kedvelés, kedvencek)? Az új elrendezésben
  // nincs aria-pressed, csak az ikon színe jelzi: kikapcsolva semleges
  // (fehér/szürke), bekapcsolva színes. Ha egyik sem derül ki: null.
  function isToggledOn(btn) {
    const pressed = btn.getAttribute('aria-pressed');
    if (pressed !== null) return pressed === 'true';
    const svg = btn.querySelector('svg');
    const rgb = svg && getComputedStyle(svg).color.match(/^rgba?\((\d+), (\d+), (\d+)/);
    if (!rgb) return null;
    const channels = rgb.slice(1).map(Number);
    return Math.max(...channels) - Math.min(...channels) > 60;
  }

  function currentIconButton(selector) {
    const container = getContainer(getActiveVideo());
    return clickable(infoScope(container).querySelector(selector) || document.querySelector(selector));
  }

  function likeCurrent() {
    if (isLiveRoom()) { likeLive(); return; }
    const btn = currentIconButton(SEL.likeBtn);
    if (!btn) { announce(STR.likeBtnMissing, true); return; }
    const before = isToggledOn(btn);
    btn.click();
    setTimeout(() => {
      const now = isToggledOn(btn);
      if (now !== null && now !== before) {
        announce(now ? STR.liked : STR.unliked, true);
      } else {
        announce(STR.likeToggled, true);
      }
    }, 400);
  }

  let favoriteTimers = [];

  function favoriteCurrent() {
    const btn = currentIconButton(SEL.favBtn);
    if (!btn) { announce(STR.favBtnMissing, true); return; }
    favoriteTimers.forEach(clearTimeout);
    const video = getActiveVideo();
    const before = isToggledOn(btn);
    btn.click();
    const failed = before ? STR.favRemoveFailed : STR.favAddFailed;
    let changed = false;
    favoriteTimers = [
      setTimeout(() => {
        const now = isToggledOn(btn);
        if (now === null) { announce(STR.favToggled, true); return; }
        changed = now !== before;
        if (changed) announce(now ? STR.favAdded : STR.favRemoved, true);
        else announce(failed, true);
      }, 400),
      // Gyors egymásutánban a TikTok szervere elutasítja a kérést, és az oldal
      // szó nélkül visszaállítja az ikont. Ezt később ellenőrizzük és bemondjuk.
      setTimeout(() => {
        if (getActiveVideo() !== video) return; // a közös panel már másik videóé
        const later = currentIconButton(SEL.favBtn);
        if (changed && later && isToggledOn(later) === before) {
          announce(failed, true);
        }
      }, 2500),
    ];
  }

  // A szerző bekövetése/kikövetése. A dokumentum-szintű keresésnél nem az első
  // találat kell, hanem ami a
  // képernyőn van – az első gomb lehet egy korábbi, felgörgetett videóé is.
  function findFollowBtn(container) {
    // Az adás saját oldalán csak egy szerző van, a fejlécben. Ha a lapot az
    // ajánlott adásokig görgették, a gomb a képernyőn kívül van, de ez az.
    if (isLiveRoom()) {
      const btn = clickable(document.querySelector(SEL.roomFollowBtn));
      return btn && isVisible(btn) ? btn : null;
    }
    if (container && container !== document) {
      const own = clickable(container.querySelector(SEL.followBtn));
      if (own && isVisible(own)) return own;
    }
    const candidates = [...document.querySelectorAll(SEL.followBtn)]
      .map(clickable)
      .filter(isVisible);
    // Csak képernyőn lévő gombot fogadunk el: ha a szerzőt már követed, az
    // aktuális videónál nincs gomb, és egy felgörgetett videóét nyomnánk meg.
    return candidates.find((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    }) || null;
  }

  function followCurrent() {
    const container = getContainer(getActiveVideo()) || document;
    const btn = findFollowBtn(container);
    const author = getAuthor(infoScope(container));
    if (!btn) {
      announce(isLiveRoom() && author ? fmt(STR.liveNoFollowBtn, { name: author }) : STR.followBtnMissing, true);
      return;
    }
    const name = author || STR.nameFallback;

    // A kattintás utáni ellenőrzéshez ugyanazt a gombot keressük vissza; ha a
    // TikTok időközben újraépítette, csak a saját konténeren belül keresünk,
    // nehogy egy másik videó gombját nézzük meg.
    function requery() {
      if (btn.isConnected && isVisible(btn)) return btn;
      if (container !== document) {
        const el = clickable(infoScope(container).querySelector(SEL.followBtn));
        if (el && isVisible(el)) return el;
      }
      return null;
    }

    // A mesterséges (szkriptelt) kattintás a TikTok kliensén csak látszatra
    // vált követés-ikont, de a SZERVER felé nem regisztrálja a követést, mert
    // nem valódi felhasználói művelet. Az egyetlen megbízható út: a fókuszt a
    // gombra tesszük, és a felhasználó valódi Enterrel követ be – azt a TikTok
    // elfogadja. Utána figyeljük, tényleg megtörtént-e (a gomb eltűnik vagy az
    // ikonja marad átváltva), és megerősítjük.
    try { btn.focus(); } catch (e) { /* fókusz nélkül is elhangzik az útmutatás */ }

    announce(fmt(STR.followPressEnter, { name }), true);

    let waited = 0;
    const timer = setInterval(() => {
      waited += 500;
      // A közös panel közben egy másik videóra válthatott: annak a gombja
      // semmit sem mond arról, hogy ezt a szerzőt bekövették-e.
      if (getInfoPanel(container) && getAuthor(infoScope(container)) !== author) {
        clearInterval(timer);
        return;
      }
      const now = requery();
      // Valódi bekövetés után a hírfolyam gombja eltűnik – ez a biztos jel.
      if (!now) {
        clearInterval(timer);
        announce(fmt(STR.followConfirmed, { name }), true);
      } else if (waited >= 15000) {
        clearInterval(timer);
      }
    }, 500);
  }

  // ---------------------------------------------------------------------
  // A videó linkjének kimásolása a vágólapra
  // ---------------------------------------------------------------------
  function getVideoUrl(container) {
    // Videó saját oldalán maga a cím a link
    if (location.pathname.includes('/video/') || location.pathname.includes('/photo/')) {
      return location.href.split('?')[0];
    }
    // Élő adás saját oldalán (/@valaki/live) szintén maga a cím a link
    if (isLiveRoom()) {
      return location.origin + location.pathname.replace(/\/$/, '');
    }
    // Élő előnézetnél az adás oldala a link, videócíme nincs
    const frame = getLiveFrame(container);
    if (frame) return liveLinkIn(frame);
    const scope = container || document;
    // A hírfolyam-elemben lévő közvetlen videólink
    const direct = scope.querySelector('a[href*="/video/"], a[href*="/photo/"]');
    if (direct) {
      return new URL(direct.getAttribute('href'), location.origin).href.split('?')[0];
    }
    // Tartalék: a lejátszó-konténer azonosítójából (xgwrapper-...-VIDEÓAZONOSÍTÓ)
    // és a szerző nevéből rakjuk össze a szabványos linket
    const wrapper = scope.querySelector('[id*="xgwrapper"]');
    const idMatch = wrapper && wrapper.id.match(/(\d{8,})/);
    if (idMatch) {
      const author = getAuthor(infoScope(container)).replace(/^@/, '');
      if (author) return location.origin + '/@' + author + '/video/' + idMatch[1];
    }
    return '';
  }

  async function copyText(text) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (e) { /* jön a tartalék módszer */ }
    if (!ok) {
      const focused = document.activeElement;
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (e) { /* marad a hibaüzenet */ }
      if (focused && focused.focus) {
        try { focused.focus({ preventScroll: true }); } catch (e) { /* nem kritikus */ }
      }
    }
    return ok;
  }

  async function copyCurrentLink() {
    const url = getVideoUrl(getContainer(getActiveVideo()));
    if (!url) { announce(STR.linkNotFound, true); return; }
    const ok = await copyText(url);
    announce(ok ? STR.linkCopied : STR.linkCopyFailed, true);
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function findCommentPanel() {
    const matches = [...document.querySelectorAll(SEL.commentPanel)].filter(isVisible);
    if (!matches.length) return null;
    // A legkülső találatot adjuk vissza, hogy a lista ÉS a szerkesztőmező is beleférjen
    let panel = matches[0];
    for (const el of matches) {
      if (el.contains(panel)) panel = el;
    }
    return panel;
  }

  // Ha a kommentíró mező a megtalált panelen kívül van, feljebb lépünk a
  // DOM-ban addig, amíg mindkettő belefér – de csak amíg a hírfolyam nem,
  // különben a csapda értelmét vesztené.
  function expandPanelToIncludeInput(panel) {
    const input = document.querySelector(SEL.commentInput);
    if (!input || !isVisible(input) || panel.contains(input)) return panel;
    const feedItem = getContainer(getActiveVideo());
    let root = panel;
    while (root.parentElement && root.parentElement !== document.body) {
      root = root.parentElement;
      if (feedItem && root.contains(feedItem)) return panel;
      if (root.contains(input)) return root;
    }
    return panel;
  }

  // Amíg a kommentpanel nyitva van, a rajta kívüli tartalmat aria-hidden-nel
  // elrejtjük (mint egy párbeszédablaknál) – így az NVDA olvasókurzora nem tud
  // kiszaladni a panelből, és nem ugrik el a fókusz az aktuális videóról.
  let commentTrap = null; // { panel, probe, hidden: [elem...], toggleBtn }

  function trapComments(listPanel, toggleBtn) {
    const panel = expandPanelToIncludeInput(listPanel);
    const hidden = [];
    let node = panel;
    while (node && node.parentElement) {
      for (const sib of node.parentElement.children) {
        if (sib === node) continue;
        if (sib === politeRegion || sib === assertiveRegion || sib === captionRegion) continue;
        const tag = sib.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK') continue;
        if (sib.getAttribute('aria-hidden') === 'true') continue;
        sib.setAttribute('aria-hidden', 'true');
        hidden.push(sib);
      }
      if (node.parentElement === document.body) break;
      node = node.parentElement;
    }
    if (!panel.getAttribute('aria-label')) panel.setAttribute('aria-label', STR.labelComments);
    if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
    try { panel.focus({ preventScroll: true }); } catch (e) { /* nem kritikus */ }
    // A "probe" a kommentlista maga: az eltűnése jelzi, hogy a panelt bezárták,
    // akkor is, ha a kibővített gyökérelem (panel) megmaradna a DOM-ban.
    commentTrap = { panel, probe: listPanel, hidden, toggleBtn };
  }

  function releaseCommentTrap() {
    if (!commentTrap) return;
    for (const el of commentTrap.hidden) {
      if (el.isConnected) el.removeAttribute('aria-hidden');
    }
    commentTrap = null;
  }

  function toggleComments() {
    if (commentTrap || findCommentPanel()) {
      closeComments();
    } else {
      openComments();
    }
  }

  function openComments() {
    const container = getContainer(getActiveVideo()) || document;
    const btn = clickable(container.querySelector(SEL.commentBtn) || document.querySelector(SEL.commentBtn));
    if (!btn) { announce(STR.commentBtnMissing, true); return; }
    btn.click();
    setTimeout(() => {
      const panel = findCommentPanel();
      if (panel) {
        trapComments(panel, btn);
        announce(STR.commentsOpenTrap, true);
      } else {
        announce(STR.commentsOpen, true);
      }
    }, 600);
  }

  function closeComments() {
    const toggleBtn = commentTrap && commentTrap.toggleBtn;
    releaseCommentTrap();

    // Elsőnek a panel saját bezárógombja, utána a komment gomb, ami váltóként
    // is működik (ugyanaz nyit és zár).
    const close = document.querySelector(SEL.closeBtn);
    if (close && isVisible(close)) {
      clickable(close).click();
    } else if (toggleBtn && toggleBtn.isConnected) {
      toggleBtn.click();
    } else {
      const btn = clickable(document.querySelector(SEL.commentBtn));
      if (btn) btn.click();
    }

    setTimeout(() => {
      if (findCommentPanel()) {
        announce(STR.commentsCloseFailed, true);
      } else {
        announce(STR.commentsClosed, true);
      }
    }, 500);
  }

  function toggleAutoAnnounce() {
    settings.autoAnnounce = !settings.autoAnnounce;
    saveSettings();
    announce(settings.autoAnnounce ? STR.autoOn : STR.autoOff, true);
  }

  // ---------------------------------------------------------------------
  // Feliratok felolvasása (T). A TikTok a videó feliratát szövegként teszi ki a
  // lejátszó fölé, de csak akkor, ha a feliratozás be van kapcsolva – ezért azt
  // is bekapcsoljuk, videónként legfeljebb egyszer, hogy a felhasználó kézi
  // kikapcsolását ne írjuk felül.
  // ---------------------------------------------------------------------
  let captionsEnabledByUs = false;
  let captionsCheckedFor = null;
  let lastCaption = '';

  function captionButton() {
    const btn = document.querySelector(SEL.captionBtn);
    return btn && btn.getAttribute('data-caption-availability') === 'available' ? btn : null;
  }

  function enableSiteCaptions(container) {
    if (!container || container === captionsCheckedFor) return;
    const btn = captionButton();
    if (!btn) return;
    captionsCheckedFor = container;
    if (btn.getAttribute('aria-pressed') === 'false') {
      btn.click();
      captionsEnabledByUs = true;
    }
  }

  function currentCaption() {
    const el = document.querySelector(SEL.captionText);
    if (!el) return '';
    // A sorok külön elemekben vannak, szóköz nélkül összeragadnának a szavak
    const lines = el.children.length ? [...el.children].map((c) => c.textContent) : [el.textContent];
    return lines.join(' ').replace(/\s+/g, ' ').trim();
  }

  function toggleCaptions() {
    settings.readCaptions = !settings.readCaptions;
    saveSettings();
    if (settings.readCaptions) {
      const available = captionButton() || currentCaption();
      captionsCheckedFor = null;
      enableSiteCaptions(getContainer(getActiveVideo()));
      announce(available ? STR.captionsOn : STR.captionsOnNone, true);
    } else {
      const btn = captionButton();
      if (captionsEnabledByUs && btn && btn.getAttribute('aria-pressed') === 'true') btn.click();
      captionsEnabledByUs = false;
      lastCaption = '';
      if (captionRegion) captionRegion.textContent = '';
      announce(STR.captionsOff, true);
    }
  }

  // A feliratok másodpercenként is válthatnak, ezért sűrűbben nézzük, mint a
  // videóváltást. Nyitott kommentpanelnél hallgatunk, hogy ne zavarjuk az olvasást.
  setInterval(() => {
    if (!settings.readCaptions || commentTrap) return;
    const text = currentCaption();
    if (text === lastCaption) return;
    lastCaption = text;
    ensureRegions();
    captionRegion.textContent = text;
  }, 150);

  function help() {
    announce(STR.help);
  }

  // ---------------------------------------------------------------------
  // Hírfolyamváltás (1: Neked, 2: Követett, 3: Élő). Nem az oldalsáv füleire
  // kattintunk – azok fókusza NVDA alatt elugrik –, hanem közvetlenül a
  // hírfolyam címére lépünk, mintha a linket nyitottuk volna meg.
  // ---------------------------------------------------------------------
  const FEEDS = [
    { path: '/foryou', name: 'feedForYou', isCurrent: (p) => p === '/' || p.indexOf('/foryou') === 0 },
    { path: '/following', name: 'feedFollowing', isCurrent: (p) => p.indexOf('/following') === 0 },
    { path: '/live', name: 'feedLive', isCurrent: (p) => p.indexOf('/live') === 0 },
  ];

  function currentFeedName() {
    for (const f of FEEDS) {
      if (f.isCurrent(location.pathname)) return STR[f.name];
    }
    return '';
  }

  function gotoFeed(feed) {
    const name = STR[feed.name];
    if (feed.isCurrent(location.pathname)) {
      announce(fmt(STR.alreadyOnFeed, { feed: name }), true);
      return;
    }
    announce(fmt(STR.switchingFeed, { feed: name }), true);
    // Kis késleltetés, hogy a bemondás elinduljon, mielőtt az oldal elnavigál
    setTimeout(() => { location.href = location.origin + feed.path; }, 400);
  }

  // ---------------------------------------------------------------------
  // Élő adás megnyitása (O). A hírfolyamban egy élő adásra állva a TikTok csak
  // egy néma előnézetet mutat: nincs chat, és a „kattints a megtekintéshez”
  // felirat is csak egérrel használható. Ezért az adás saját oldalára
  // (/@felhasznalo/live) navigálunk, ahol a chat és az üzenetküldő mező is ott van.
  // ---------------------------------------------------------------------
  const LIVE_ROOM_PATH = /^\/@[^/]+\/live\/?$/;

  function isLiveRoom() {
    return LIVE_ROOM_PATH.test(location.pathname);
  }

  // Csak a valódi élő szoba címét fogadjuk el (/@valaki/live), a hírfolyam
  // "/live" linkjét nem – az csak az Élő adások listája.
  function liveRoomHref(el) {
    const href = (el && el.getAttribute('href')) || '';
    if (!href) return '';
    let url;
    try { url = new URL(href, location.origin); } catch (e) { return ''; }
    return LIVE_ROOM_PATH.test(url.pathname) ? url.origin + url.pathname : '';
  }

  // A <video> közvetlen konténere gyakran egy szűk doboz, a kártya linkje
  // feljebb van – ezért néhány szinttel feljebb is megnézzük.
  function liveLinkNear(el) {
    let node = el;
    for (let i = 0; node && i < 5; i++) {
      const url = liveLinkIn(node);
      if (url) return url;
      node = node.parentElement;
    }
    return '';
  }

  function liveLinkIn(scope) {
    if (!scope || scope === document) return '';
    for (const a of scope.querySelectorAll('a[href*="/live"]')) {
      const url = liveRoomHref(a);
      if (url) return url;
    }
    return '';
  }

  // Élő adáson állunk-e? A TikTok "live" jelölésű elemeket és LIVE/ÉLŐ feliratú
  // jelvényt tesz az adás kártyájára. Ezt azért ellenőrizzük, hogy egy sima
  // videónál ne vigyünk a szerző nem létező /live oldalára.
  function looksLive(scope) {
    if (!scope || scope === document) return false;
    if (scope.querySelector('[data-e2e*="live"], [class*="LiveBadge"], [class*="live-badge"]')) return true;
    for (const el of scope.querySelectorAll('span, div, p')) {
      const t = el.textContent.trim();
      if (t.length <= 5 && /^(live|élő)$/i.test(t)) return true;
    }
    return false;
  }

  // Ha a kártyából nem jön ki link (az élő előnézetben nincs mindig <video>,
  // így konténer sem), a képernyőn látható élő linkek közül a legnagyobb
  // felületűt választjuk: az a hírfolyam kártyája, nem az oldalsáv kis sora.
  function biggestVisibleLiveLink() {
    let best = '';
    let bestArea = 0;
    for (const a of document.querySelectorAll('a[href*="/live"]')) {
      const url = liveRoomHref(a);
      if (!url) continue;
      const r = a.getBoundingClientRect();
      const w = Math.min(r.right, window.innerWidth) - Math.max(r.left, 0);
      const h = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      if (w <= 0 || h <= 0) continue;
      const area = w * h;
      if (area > bestArea) { bestArea = area; best = url; }
    }
    return best;
  }

  function focusedCard() {
    const el = document.activeElement;
    if (!el || !el.closest) return null;
    return el.closest(
      '[data-e2e="recommend-list-item-container"], article, div[id^="grid-item-container-"]'
    );
  }

  // Az Élő adások listáján (/live) minden adás egy "discover-list-live-card"
  // kártya. Az I billentyűhöz ezt olvassuk fel: az éppen látható (vagy a
  // fókuszban lévő) kártya neve, felhasználóneve és nézőszáma.
  const LIVE_CARD_SEL = '[data-e2e="discover-list-live-card"], [data-e2e="discover_category-list-live-card"]';

  function currentLiveCard() {
    const focus = document.activeElement && document.activeElement.closest
      ? document.activeElement.closest(LIVE_CARD_SEL) : null;
    if (focus) return focus;
    const video = getActiveVideo();
    const byVideo = video && video.closest(LIVE_CARD_SEL);
    if (byVideo) return byVideo;
    let best = null;
    let bestVisible = 0;
    for (const c of document.querySelectorAll(LIVE_CARD_SEL)) {
      const r = c.getBoundingClientRect();
      const visible = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      if (visible > bestVisible) { bestVisible = visible; best = c; }
    }
    return best;
  }

  function liveCardInfo() {
    if (isLiveRoom() || !/^\/live(\/|$)/.test(location.pathname)) return '';
    const card = currentLiveCard();
    if (!card) return '';
    const lines = card.innerText.split('\n').map((s) => s.trim()).filter(Boolean);
    const viewersIdx = lines.findIndex((s) => /(néző|nézők|viewers?|watching)\s*$/i.test(s));
    const viewers = viewersIdx >= 0 ? lines[viewersIdx] : '';
    const name = viewersIdx > 0 ? lines[viewersIdx - 1] : '';
    // Az avatar betűje, az ÉLŐ jelvény és a kártya általános felirata nem információ.
    const extra = lines.filter((s, i) => i !== viewersIdx && i !== viewersIdx - 1 &&
      s.length > 1 && !/^(élő|live)$/i.test(s) &&
      !/koppints|tap to|nézd meg most|watch now/i.test(s));
    const url = liveLinkIn(card);
    const user = (url.match(/@([^/]+)/) || [])[1] || '';
    const parts = [];
    if (name) parts.push(STR.authorPrefix + name);
    if (user && user !== name) parts.push('@' + user);
    parts.push(...extra);
    if (viewers) parts.push(viewers);
    return parts.length ? STR.liveCardPrefix + parts.join('. ') : '';
  }

  function openLive() {
    if (isLiveRoom()) { announce(STR.liveAlready, true); return; }

    const container = getContainer(getActiveVideo());
    const card = focusedCard();
    let url = liveLinkNear(container) || liveLinkNear(card);
    let name = '';

    // Link helyett a szerző nevéből is összerakható a cím – de csak akkor,
    // ha tényleg élő adáson állunk.
    if (!url) {
      const scope = looksLive(container) ? container : (looksLive(card) ? card : null);
      if (scope) {
        const author = getAuthor(scope).replace(/^@/, '').trim();
        if (author) { url = location.origin + '/@' + author + '/live'; name = author; }
      }
    }
    // Az Élő adások hírfolyamán (/live) minden látható élő link élő szobára
    // mutat, ott nem kell külön bizonyíték.
    const onLiveFeed = location.pathname.indexOf('/live') === 0;
    if (!url && (onLiveFeed || !container || looksLive(container) || looksLive(card))) {
      url = biggestVisibleLiveLink();
    }
    if (!url) { announce(STR.liveNotFound, true); return; }

    if (!name) {
      const m = url.match(/@([^/]+)/);
      name = (m && m[1]) || getAuthor(container || document) || STR.nameFallback;
    }
    announce(fmt(STR.liveOpening, { name }), true);
    // Kis késleltetés, hogy a bemondás elinduljon, mielőtt az oldal elnavigál
    setTimeout(() => { location.href = url; }, 400);
  }

  // ---------------------------------------------------------------------
  // Billentyűkezelés
  // ---------------------------------------------------------------------
  function isTypingTarget(el) {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    const role = el.getAttribute && el.getAttribute('role');
    return role === 'textbox' || role === 'searchbox' || role === 'combobox';
  }

  const COMMANDS = {
    'm': toggleMute,
    ',': () => changeVolume(-1),
    '.': () => changeVolume(+1),
    'k': playPause,
    'n': () => nextVideo(1),
    'p': () => nextVideo(-1),
    'l': likeCurrent,
    'f': favoriteCurrent,
    'b': followCurrent,
    's': copyCurrentLink,
    'o': openLive,
    'g': () => changeRate(+0.25),
    'd': () => changeRate(-0.25),
    'c': toggleComments,
    'i': () => announce(liveCardInfo() || detailedInfo(getContainer(getActiveVideo()))),
    'a': toggleAutoAnnounce,
    't': toggleCaptions,
    'h': help,
    '1': () => gotoFeed(FEEDS[0]),
    '2': () => gotoFeed(FEEDS[1]),
    '3': () => gotoFeed(FEEDS[2]),
  };

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) return;
    const withModifier = e.altKey && e.shiftKey;
    if (e.altKey && !e.shiftKey) return; // sima Alt kombókat békén hagyjuk

    const target = (e.composedPath && e.composedPath()[0]) || e.target;
    if (!withModifier && isTypingTarget(target)) return; // gépelés közben nem nyúlunk bele

    if (e.key.toLowerCase() === 'r') {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat && rHoldTimer === null && !rHolding) armRHold();
      return;
    }

    // Magyar (és más) kiosztáson a Shift+szám írásjelet ad, ezért böngészőmódban
    // (Alt+Shift) a fizikai számbillentyűt az e.code alapján ismerjük fel.
    const digit = /^Digit(\d)$/.exec(e.code || '');
    const command = COMMANDS[e.key.toLowerCase()] || (digit && COMMANDS[digit[1]]);
    if (!command) return;

    e.preventDefault();
    e.stopPropagation();
    // Nyomva tartva a kedvelés ne ismétlődjön: egy megnyomás egy kedvelés
    if (e.repeat && command === likeCurrent) return;
    command();
  }, true);

  window.addEventListener('keyup', (e) => {
    if (e.key.toLowerCase() === 'r') releaseRHold();
  }, true);

  // Ha a lap elveszti a fókuszt R tartása közben (pl. tabváltás), ne ragadjon be 2x-en.
  window.addEventListener('blur', () => {
    if (rHoldTimer || rHolding) releaseRHold();
  });

  // ---------------------------------------------------------------------
  // Címkézetlen ikongombok felcímkézése
  // ---------------------------------------------------------------------
  const LABELS = [
    [SEL.likeBtn, STR.labelLike],
    [SEL.commentBtn, STR.labelComments],
    [SEL.shareBtn, STR.labelShare],
    [SEL.favBtn, STR.labelFavorite],
    [SEL.followBtn, STR.labelFollow],
    ['[data-e2e="video-music"]', STR.labelMusic],
  ];

  function labelPass() {
    for (const [selector, label] of LABELS) {
      for (const el of document.querySelectorAll(selector)) {
        const btn = el.closest('button') || el;
        if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', label);
      }
    }
  }

  // ---------------------------------------------------------------------
  // Figyelő: új aktív videó bejelentése + hangbeállítás kikényszerítése
  // ---------------------------------------------------------------------
  let lastContainer = null;

  setInterval(() => {
    // Ha a kommentpanelt nem a C-vel zárták be (pl. egérrel), oldjuk fel a csapdát
    if (commentTrap && !isVisible(commentTrap.probe)) {
      releaseCommentTrap();
      announce(STR.commentsClosed);
    }

    const v = getActiveVideo();
    if (v) {
      applyAudio(v);
      const container = getContainer(v);
      if (settings.readCaptions) enableSiteCaptions(container);
      if (container && container !== lastContainer) {
        lastContainer = container;
        // Nyitott kommentpanel mellett nem jelentünk be videóváltást,
        // hogy ne szakítsuk félbe az olvasást.
        if (settings.autoAnnounce && !commentTrap) {
          if (getInfoPanel(container)) {
            // A közös panel a videóváltás után egy pillanattal frissül: kicsit
            // várunk, nehogy az előző videó adatait mondjuk be.
            setTimeout(() => {
              if (container === lastContainer && settings.autoAnnounce && !commentTrap) {
                announce(shortInfo(container));
              }
            }, 500);
          } else {
            announce(shortInfo(container));
          }
        }
      }
    }
    syncSiteVolume();
    labelPass();
  }, 800);

  // ---------------------------------------------------------------------
  // Indulás
  // ---------------------------------------------------------------------
  loadSettings().then(() => {
    setTimeout(() => {
      if (isLiveRoom()) {
        const m = location.pathname.match(/@([^/]+)/);
        const name = (m && m[1]) || getAuthor(document) || STR.nameFallback;
        announce(fmt(STR.liveRoomEntered, { name }) + ' ' + STR.active);
        return;
      }
      const feed = currentFeedName();
      announce(feed ? feed + '. ' + STR.active : STR.active);
    }, 1500);
  });
})();
