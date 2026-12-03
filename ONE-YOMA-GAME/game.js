/* =====================================================================
   ONE YOMA – MATCH & DISCOVER  ·  engine (Vanilla ES6)
   NEW FLOW (being rebuilt step by step):
     welcome → instructions → CHOOSE A BUSINESS CATEGORY ⇄ TAP A BRAND
     → Discover the ONE YOMA family (recap) → game result
   The 90-second clock starts on the Choose a Business Category screen.
   v3 "low effort" journey:
     1. pick the FIRST business once (category screen)
     2. tap its brands – correct taps never interrupt, so players keep a quick rhythm
     3. business complete → ONE Discovery pop-up explaining that business
        → its button opens the NEXT business straight away (no going back, no banners)
   A game covers CONFIG.BUSINESSES_PER_ROUND (3) businesses: the player picks the first,
   the next two open automatically. Prize tier = share of those businesses' brands
   matched on the first try.
   "First try" = a brand matched with no wrong tap since the previous match.
   The "Guided Flip Wall" below (screen-game) is the previous version and is no
   longer reached from START GAME; it will be removed once the new flow is complete.

   GAMEPLAY
   0. PREVIEW  – every tile is shown face-up for a few seconds (memorize!),
                 then the wall flips over to "?" tiles.
   1. SECTORS  – the game walks through the 6 sectors one by one (random order).
                 For each sector the player must find ALL of its brands
                 (e.g. Financial Services = Yoma Bank + Wave Money + Yoma Fleet).
   2. FLIP     – right brand → match + learning pop-up (shows what's still left);
                 wrong brand → shows its real sector, flips back, counts as a miss;
                 ONE YOMA bonus tile → +5 seconds.
   3. When a sector is complete the game moves on to the next one automatically.
   Prize tier = brands found + how few wrong flips were made.
   ===================================================================== */
(() => {
  'use strict';

  /* -------------------------------------------------------------------
     1. CONFIG – everything an organiser may want to tweak lives here
     ------------------------------------------------------------------- */
  const CONFIG = {
    GAME_SECONDS: 90,               // total shown on the start / How to Play screens (= sum of the rounds)
    ROUND_SECONDS: [40, 30, 20],    // each business is a round with its own clock – faster every round
    WRONG_PENALTY_S: 5,             // a wrong tap takes this many seconds off the round clock (0 = off)
    ROUND_SPLASH_MS: 1700,          // "ROUND 2 · 30 SECONDS · GO!" before each round (clock paused)
    BUSINESSES_PER_ROUND: 3,        // a game = 3 businesses (not all 6) – shorter and less tiring
    MANUAL_PICKS: 0,                // 0 = no manual pick: the game shuffles the businesses itself
    // ROUND 1 (40 s) is always ONE of these, picked at random; rounds 2 and 3 (30 s, 20 s)
    // are shuffled from the OTHER business sectors (Real Estate, Health Care, Automotive, Tourism).
    FIRST_ROUND_POOL: ['financial-services', 'consumer'],   // consumer = F & B
    // BRAND LOGOS come from your own folder assets/logos/brands/ – each brand's exact
    // file name is its  logo: '…'  line in BRANDS below (names must match exactly, incl. capitals).
    ONLINE_LOGOS: false,            // true = if a local file is missing, try the internet links as a backup
    SHUFFLE_MS: 2200,               // roulette-style highlight on the category screen
    REVEAL_STEP_MS: 520,            // the 3 chosen cards light up one by one
    REVEAL_HOLD_MS: 1300,           // pause on the result before the first business opens                // the player only chooses the FIRST business; every next
                                    // unfinished business then opens automatically (less effort)
    MATCH_FEEDBACK_MS: 850,         // the last matched tile pops before the Discovery pop-up opens
    DISCOVERY_MS: 15000,            // Discovery pop-up about the BRAND after every correct match (game clock paused)
    DISCOVERY_MIN_MS: 900,
    TIMEUP_POPUP_MS: 12000,         // "Time's up – you haven't found all the brands" pop-up, then the family screen          // ignore taps on the pop-up for this long (no accidental skips)
    WRONG_SHOW_TAP_MS: 1100,        // wrong brand: red shake + its real business label
    BANNER_MS: 1500,                // "F & B complete!" / "Next business" banner
    PAUSE_TIMER_DURING_BANNER: true,
    PREVIEW_SECONDS: 5,             // face-up memorize time before the wall flips
    INTRO_MS: 1600,                 // "Sector 2 of 6 · Consumer" banner
    POPUP_MS: 4000,                 // learning pop-up – long enough to read
    POPUP_MIN_MS: 1200,             // pop-up can be tapped away after this
    PAUSE_TIMER_DURING_POPUP: true, // reading time is never taken from the player
    RESULT_IDLE_MS: 12000,          // PRD 3.9 – auto-reset from result screen
    INSTRUCTIONS_IDLE_MS: 0,        // 0 = How to Play stays until START GAME is tapped (no auto-return to the start screen)
    TICK_FROM_SECONDS: 10,          // tick sound + red timer in the final seconds
    WARN_FROM_SECONDS: 20,          // orange timer

    BONUS_TILES: 2,                 // ONE YOMA bonus tiles on the wall
    BONUS_SECONDS: 5,               // time added per bonus tile
    GOLD_MAX_WRONG_FLIPS: 4,        // Gold = all 10 brands with ≤ this many wrong flips
    SILVER_MIN_BRANDS: 7,           // Silver = 7–9 brands, or all 10 with more wrong flips

    FLIP_MS: 450,                   // flip animation length (keep in sync with CSS)
    WRONG_SHOW_MS: 1300,            // how long a wrong tile stays open before flipping back
    REVEAL_ALL_MS: 1800,            // end of round: show the whole wall before the recap
    RECAP_MS: 10000,                // 'Meet the ONE YOMA Family' screen, then the result
    TAP_DEBOUNCE_MS: 140,           // PRD 5.4 – ignore multi-tap glitches
    SCREEN_GUARD_MS: 350,           // ignore taps right after a screen change
    SOUND: true,
  };

  /* -------------------------------------------------------------------
     2. CONTENT – PRD 2.1 (verify against the approved brand portfolio)
     BRAND LOGOS: see LOGOS below (links + fit settings) and the Logo Studio.
     ------------------------------------------------------------------- */
  const SECTORS = [
    // desc = the line shown on the Discovery pop-up for this business
    { id: 'real-estate',        name: 'Real Estate',        color: '#6A4C93', icon: 'assets/sectors/real-estate.svg', art: 'assets/sectors/3d/real-estate.png',
      desc: 'Building vibrant communities and spaces for a better living.' },
    { id: 'consumer',           name: 'F & B',              color: '#F58A1F', icon: 'assets/sectors/consumer.svg', art: 'assets/sectors/3d/f-and-b.png',
      desc: 'Serving well-loved food and dining brands to families across Myanmar.' },
    { id: 'financial-services', name: 'Financial Services', color: '#004E95', icon: 'assets/sectors/financial-services.svg', art: 'assets/sectors/3d/financial-services.png',
      desc: 'Banking, digital payments, lending and leasing that help people and businesses grow.' },
    { id: 'health-care',        name: 'Health Care',        color: '#D6336C', icon: 'assets/sectors/health-care.svg', art: 'assets/sectors/3d/health-care.png',
      desc: 'Caring for communities with trusted, quality healthcare.' },
    { id: 'automotive',         name: 'Automotive',         color: '#37474F', icon: 'assets/sectors/automotive.svg', art: 'assets/sectors/3d/automotive.png',
      desc: 'Vehicles, machinery and services that keep Myanmar moving.' },
    { id: 'tourism',            name: 'Tourism',            color: '#0097A7', icon: 'assets/sectors/tourism.svg', art: 'assets/sectors/3d/tourism.png',
      desc: 'Creating memorable travel and hospitality experiences across Myanmar.' },
  ];

  /* BRAND LOGOS – link + fit settings per brand.
     Load order: url  →  assets/logos/<brand id>.png  →  monogram (never breaks offline).
     Every logo sits in a fitted frame on the tile; tune it here or, easier, with the
     on-screen LOGO STUDIO (press L, or tap the welcome-screen logo 5 times).
       fit  : 'contain' = whole logo visible · 'cover' = fill the frame (crops edges)
       zoom : 1 = normal, 1.5 = 50% bigger, 0.8 = smaller
       x, y : move the logo, in % of the frame (−50 … 50)
       pad  : white space around the logo, in px
       bg   : frame background colour (match the logo's own background for a seamless look)
     Studio changes are saved on this kiosk automatically; "Copy settings" in the
     studio produces a replacement for this block to make them permanent. */
  const LOGO_DEFAULTS = { url: '', fallbacks: [], fit: 'contain', zoom: 1, x: 0, y: 0, pad: 8, bg: '#ffffff' };
  // The brand's own website icon (Google favicon service) – the last online fallback.
  const siteIcon = (domain) => `https://www.google.com/s2/favicons?domain=${domain}&sz=256`;
  /* Each brand: url = main logo link, fallbacks = tried in order if the main link fails.
     A link only counts if the picture really loads at a usable size; otherwise the next
     one is tried, then assets/logos/<id>.png, then the brand's letters (never breaks). */
  const LOGOS = {
    'yoma-land':   { url: 'https://fmi.com.mm/wp-content/uploads/2026/07/first-myanmar-investment-fmi-home-banner-yoma-land-logo.webp' },
    'kfc':         { url: 'https://upload.wikimedia.org/wikipedia/sco/thumb/b/bf/KFC_logo.svg/250px-KFC_logo.svg.png',
                     fallbacks: ['https://logotyp.us/file/kfc.svg', siteIcon('kfc.com.mm')] },
    'ykko':        { url: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSZ9KnVjv1cfgQ0qjHV9HEjkz7vhPhcP5aRtA3AQpnehwec5-9JRsGwFew&s=10',
                     fallbacks: [siteIcon('ykko.com.mm')] },
    'yoma-bank':   { url: 'https://fmi.com.mm/wp-content/uploads/2026/07/first-myanmar-investment-fmi-home-banner-yoma-bank-logo.webp',
                     fallbacks: [siteIcon('yomabank.com')], pad: 2 },   // wide wordmark – fits the full width, never cut off
    // official Wave Money wordmark (Wikimedia, 1022×350, cropped) – whole logo shown on a white plate
    'wave-money':  { url: 'https://commons.wikimedia.org/wiki/Special:FilePath/WaveMoney.png?width=800', fit: 'contain', pad: 12, bg: '#ffffff',
                     fallbacks: ['https://en.wikipedia.org/wiki/Special:FilePath/WaveMoney.png', siteIcon('wavemoney.com.mm')] },
    // LinkedIn logos are squares with their own background – shown edge-to-edge
    'yoma-fleet':  { url: 'https://media.licdn.com/dms/image/v2/D560BAQGq1S0fL2gMCQ/company-logo_200_200/B56Z2pJMh2IUAM-/0/1776659254392/yoma_fleet_logo?e=2147483647&v=beta&t=VML_ByyPSi_MlzVhj5Dc03fmJTfipkIKkFEQafIRnKQ', pad: 2 },
    'pun-hlaing':  { url: 'https://fmi.com.mm/wp-content/uploads/2026/07/first-myanmar-investment-fmi-home-banner-pun-hlaing-hospital-logo.webp',
                     fallbacks: [siteIcon('punhlainghospitals.com')] },
    'yoma-motors': { url: 'https://media.licdn.com/dms/image/v2/D560BAQG8hPzyaIvbyQ/company-logo_200_200/B56ZeG9rMsGQAQ-/0/1750316004716?e=2147483647&v=beta&t=ETl-VHLd1h1nu8s_Chb6LbGhRkL8MfplRVJ98vdhqCU', pad: 4 },
    'memories':    { url: 'https://fmi.com.mm/wp-content/uploads/2026/07/first-myanmar-investment-fmi-home-banner-memories-group-logo.webp' },
  };
  const LOGO_MIN_PX = 40;           // smaller pictures (e.g. a blank 16px site icon) are skipped

  const BRANDS = [
    { id: 'yoma-land',   name: 'Yoma Land',            mono: 'YL',   sector: 'real-estate',        logo: 'assets/logos/brands/yoma-land.png',
      desc: 'Star City ၊ Pun Hlaing Estate နဲ့ Yoma Central တို့လိုမျိုး ထင်ရှားပြီး စိတ်ချ၊ လုံခြုံမှုရှိတဲ့ မြို့ပြစီမံကိန်းတွေကို အကောင်အထည်ဖော်နေတဲ့ အိမ်ခြံမြေလုပ်ငန်းရဲ့ ဦးဆောင်ကုမ္ပဏီတစ်ခု ဖြစ်ပါတယ်။' },
    { id: 'kfc',         name: 'KFC',                  mono: 'KFC',  sector: 'consumer',           logo: 'assets/logos/brands/kfc.jpg',
      desc: '၂၀၁၅ ခုနှစ်ကတည်းက မြန်မာနိုင်ငံမှာ စတင်ဖွင့်လှစ်ခဲ့ပြီး လက်ရှိအချိန်ထိ အလျင်အမြန် တိုးတက်လျက်ရှိတဲ့ ကမ္ဘာကျော် ကြက်ကြော်စားသောက်ဆိုင်အမှတ်တံဆိပ်တစ်ခု ဖြစ်ပါတယ်။' },
    { id: 'ykko',        name: 'YKKO',                 mono: 'YKKO', sector: 'consumer',           logo: 'assets/logos/brands/YKKO-Logo.png',
      desc: '၁၉၈၈ ခုနှစ်ကတည်းက ရန်ကုန်မြို့ကနေ စတင်ခဲ့တဲ့ YKKO ဟာ အခုဆို မြန်မာနိုင်ငံရဲ့ အကြီးမားဆုံး စားသောက်ဆိုင်လုပ်ငန်းတွေထဲက တစ်ခုဖြစ်ပါတယ်။' },
    { id: 'yoma-bank',   name: 'Yoma Bank',            mono: 'YB',   sector: 'financial-services', logo: 'assets/logos/brands/yoma-bank.jpg',
      desc: 'နှစ်ပေါင်း ၃၀ ကျော်ကြာ ယုံကြည်စိတ်ချရတဲ့ ဘဏ်ဝန်ဆောင်မှုတွေ ပေးအပ်လာခဲ့ပြီး Digital Banking ဖွံ့ဖြိုးရေးအတွက် ဦးတည်လုပ်ဆောင်နေတဲ့ ပုဂ္ဂလိကဘဏ်တစ်ခု ဖြစ်ပါတယ်။' },
    { id: 'wave-money',  name: 'Wave Money',           mono: 'WM',   sector: 'financial-services', logo: 'assets/logos/brands/wave-money.png',
      desc: '၂၀၁၆ ခုနှစ်ကတည်းက မြန်မာနိုင်ငံတစ်ဝန်း ငွေလွှဲ၊ ငွေပေးချေမှုနဲ့ အခြားဘဏ္ဍာရေးဝန်ဆောင်မှုတွေကို လွယ်ကူစွာ အသုံးပြုနိုင်အောင် ဆောင်ရွက်ပေးနေတဲ့ ဝန်ဆောင်မှုတစ်ခု ဖြစ်ပါတယ်။' },
    { id: 'yoma-fleet',  name: 'Yoma Fleet',           mono: 'YF',   sector: 'financial-services', logo: 'assets/logos/brands/Yoma Fleet.png',
      desc: 'ယာဉ်ငှားရမ်းခြင်းနဲ့ Fleet Management ဝန်ဆောင်မှုဆိုင်ရာ မြန်မာနိုင်ငံရဲ့ အကြီးမားဆုံး ကုမ္ပဏီတစ်ခု ဖြစ်ပါတယ်။' },
    { id: 'pun-hlaing',  name: 'Pun Hlaing Hospitals', mono: 'PH',   sector: 'health-care',        logo: 'assets/logos/brands/Pun Hlaing Hospitals.png',
      desc: 'Pun Hlaing Estate မှာရှိတဲ့ အထင်ကရဆေးရုံကြီးဟာ မြန်မာနိုင်ငံရဲ့ ပထမဆုံးနဲ့ တစ်ခုတည်းသော JCI အသိအမှတ်ပြု ဆေးရုံ ဖြစ်ပါတယ်။' },
    { id: 'yoma-motors', name: 'Yoma Motors',          mono: 'YM',   sector: 'automotive',         logo: 'assets/logos/brands/YOMA Motors.jpg',
      desc: 'New Holland ၊ Case ၊ Hino နဲ့ FPT တို့လို ကမ္ဘာကျော်အမှတ်တံဆိပ်တွေကို တင်သွင်း၊ ဖြန့်ချိပြီး After-sales Service တွေကို နိုင်ငံတစ်ဝန်း ဘဏ်ခွဲ ၈ ခုမှတစ်ဆင့် ပံ့ပိုးပေးလျက်ရှိပါတယ်။' },
    { id: 'memories',    name: 'Memories Group',       mono: 'MG',   sector: 'tourism',            logo: 'assets/logos/brands/Memories Group.png',
      desc: 'မြန်မာနိုင်ငံအနှံ့မှာ ထူးခြားပြီး အမြဲအမှတ်ရနေစေမဲ့ ခရီးသွားအတွေ့အကြုံတွေကို ဖန်တီးပေးလျက်ရှိတဲ့ ခရီးသွားလုပ်ငန်းရဲ့ ဦးဆောင်ကုမ္ပဏီတစ်ခု ဖြစ်ပါတယ်။' },
  ];

  // PRD 3.7 – prize tiers (rule adapted for the guided flip wall, see CONFIG)
  // Result titles – by brands matched on the FIRST TRY.
  // Titles: 100% Insider · 80%+ Explorer · everyone else Navigator (Discoverer removed).
  // A game has 3 businesses (3–8 brands), so the same table is applied as a share: 100% · 80% · 60%.
  // prize = what staff hand out for each title (edit freely).
  // DRAFT prizes – replace with the final gifts. Shown on the How to Play "Rewards" panel AND the result screen.
  const TIERS = {
    insider:    { icon: '🏆', label: 'Yoma Insider',    short: '100%', rule: 'All brands on the first try',
                  prize: 'Premium Gift Box',   prizeNote: 'Power bank + tumbler + tote bag',  confetti: 120,
                  title: 'You know ONE YOMA inside out!', accent: 'inside out!', medal: 'assets/medals/yoma-insider.png' },
    explorer:   { icon: '⭐', label: 'Yoma Explorer',   short: '80%+', rule: '80% or more on the first try',
                  prize: 'Insulated Tumbler',  prizeNote: 'Stainless steel, 500 ml',      confetti: 70,
                  title: 'A great eye for our brands!', accent: 'our brands!', medal: 'assets/medals/yoma-explorer.png' },
    navigator:  { icon: '🧭', label: 'Yoma Navigator',  short: '60%+', rule: '60% or more on the first try',
                  prize: 'Canvas Tote Bag',    prizeNote: 'ONE YOMA design',    confetti: 30,
                  title: 'You found your way around the group!', accent: 'the group!', medal: 'assets/medals/yoma-navigator.png' },
    discoverer: { icon: '🌱', label: 'Yoma Discoverer', short: 'Any', rule: 'Every player',
                  prize: 'Keychain',           prizeNote: 'Souvenir for taking part',     confetti: 0,
                  title: 'Every match is a new discovery!', accent: 'discovery!', medal: 'assets/medals/yoma-discoverer.png' },
  };

  // How to Play – left "Rewards" panel, built from TIERS so it always matches the result screen
  function renderRewards() {
    const box = document.getElementById('ht-rewards-list');
    if (!box) return;
    box.innerHTML = Object.entries(TIERS).map(([id, t], i) => `
      <tr class="rw rw-${id}" style="--i:${i}">
        <td class="rw-title"><div class="rw-tc"><span class="rw-emo">${t.icon}</span>
          <span class="rw-name"><small>${esc(t.label.split(' ')[0])}</small><b>${esc(t.label.split(' ').slice(1).join(' '))}</b></span></div></td>
        <td class="rw-need"><span>${esc(t.short)}</span></td>
        <td class="rw-gift"><strong>${esc(t.prize)}</strong><small>${esc(t.prizeNote || '')}</small></td>
      </tr>`).join('');
  }

  const TOTAL_BRANDS = BRANDS.length;

  const TIER_RULES = { INSIDER: 1.0, EXPLORER: 0.8, NAVIGATOR: 0.6 };   // share of the game's brands on the first try
  function evaluateTier(firstTry, target) {
    const share = target > 0 ? firstTry / target : 0;
    if (share >= TIER_RULES.INSIDER) return 'insider';
    if (share >= TIER_RULES.EXPLORER) return 'explorer';
    return 'navigator';                     // Discoverer removed – every other player is a Yoma Navigator
  }

  function tierMessage(id, found, firstTry, target) {
    const line = `${firstTry}/${target} brands matched on the first try`;
    switch (id) {
      case 'insider':   return `${line}. A true Yoma Insider!`;
      case 'explorer':  return `${line}. Just ${target - firstTry} away from Yoma Insider!`;
      case 'navigator': return `${line}. You're getting to know the ONE YOMA family.`;
      default:          return `${line}. Thanks for discovering how our businesses come together as ONE YOMA.`;
    }
  }




  /* -------------------------------------------------------------------
     3. HELPERS & ELEMENTS
     ------------------------------------------------------------------- */
  const $ = (id) => document.getElementById(id);
  const now = () => performance.now();
  const sectorById = Object.fromEntries(SECTORS.map((s) => [s.id, s]));
  const brandsOf = (sectorId) => BRANDS.filter((b) => b.sector === sectorId);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, one, many) => (n === 1 ? one : many);
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const reflow = (node) => void node.offsetWidth;

  const el = {
    stage: $('stage'),
    screens: {
      welcome: $('screen-welcome'), instructions: $('screen-instructions'),
      category: $('screen-category'), brand: $('screen-brand'),
      game: $('screen-game'), recap: $('screen-recap'), result: $('screen-result'),
    },
    cat: {
      grid: $('cg-grid'), hint: $('cg-hint'), hintText: $('cg-hint-text'),
      // shared by the category + brand screens
      pips: document.querySelectorAll('.cg-pips'),
      matched: document.querySelectorAll('[data-matched]'),
      firstTry: document.querySelectorAll('[data-firsttry]'),
      timers: document.querySelectorAll('.cg-timer'),
    },
    tb: { root: $('tb'), fill: $('tb-fill'), secs: $('tb-secs'), minus: $('tb-minus') },
    rs: { root: $('rs'), card: $('rs-card'), no: $('rs-no'), icon: $('rs-icon'), name: $('rs-name'), secs: $('rs-secs') },
    tu: { root: $('tu'), card: $('tu-card'), found: $('tu-found'), total: $('tu-total'), fill: $('tu-fill'),
          missed: $('tu-missed'), secs: $('tu-secs'), title: $('tu-title'), sub: $('tu-sub'), tier: $('tu-tier'), hype: $('tu-hype') },
    dc: {
      root: $('dc'), card: $('dc-card'), visual: $('dc-visual'),
      logo: $('dc-logo'), sectorIcon: $('dc-sector-icon'), sectorName: $('dc-sector-name'), title: $('dc-title'), desc: $('dc-desc'),
      part: $('dc-part'), first: $('dc-first'), nextLabel: $('dc-next-label'), bar: $('dc-bar'), secs: $('dc-secs'),
    },
    br: {
      grid: $('br-grid'), cat: $('br-cat'), catIcon: $('br-cat-icon'), catName: $('br-cat-name'), catCount: $('br-cat-count'),
      find: $('br-find'), picks: $('br-picks'), pill: $('br-pill'), hint: $('br-hint'), hintText: $('br-hint-text'), slots: $('br-slots'),
      banner: $('br-banner'), bannerCard: $('br-banner-card'), bannerKicker: $('br-banner-kicker'),
      bannerIcon: $('br-banner-icon'), bannerTitle: $('br-banner-title'), bannerSub: $('br-banner-sub'),
    },
    honeycomb: $('welcome-honeycomb'),
    board: $('board'), sectorList: $('sector-grid'), wall: $('wall'), wallTitle: $('wall-title'),
    banner: $('wall-banner'), bannerCard: $('banner-card'), bannerKicker: $('banner-kicker'),
    bannerIcon: $('banner-icon'), bannerTitle: $('banner-title'), bannerSub: $('banner-sub'),
    timer: $('hud-timer'), timerValue: $('timer-value'), timerLabel: $('timer-label'), timerRing: $('timer-ring'),
    bonusFloat: $('bonus-float'),
    pips: $('progress-pips'), progress: $('progress-value'), misses: $('miss-value'), prompt: $('game-prompt'),
    modal: $('learn-modal'), learnCard: $('learn-card'), learnBrand: $('learn-brand'), learnNext: $('learn-next'), learnLogo: $('learn-logo'),
    learnSector: $('learn-sector'), learnIcon: $('learn-icon'), learnDesc: $('learn-desc'), learnTimer: $('learn-timer'),
    result: {
      eyebrow: $('result-eyebrow'), title: $('result-title'), message: $('result-message'),
      score: $('result-score'), misses: $('result-misses'), time: $('result-time'), timeLabel: $('result-time-label'),
      icon: $('result-medal-icon'), prize: $('claim-prize'), tier: $('claim-tier'), stamp: $('claim-stamp'),
      idleFill: $('idle-fill'), idleSeconds: $('idle-seconds'),
    },
    confetti: $('confetti'),
  };
  const RING_LEN = 2 * Math.PI * 52;
  const CG_RING_LEN = 2 * Math.PI * 80;   // timer ring on the category screen

  /* -------------------------------------------------------------------
     4. STAGE SCALING – fixed 1920x1080 canvas, letterboxed to any screen
     ------------------------------------------------------------------- */
  /* Full screen: hides the browser's address bar and tabs.
     Browsers only allow this straight after a tap, so it runs on the
     button's own 'click' (a touch 'pointerdown' is not enough). */
  const FullScreen = {
    isOn() { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
    supported() {
      const d = document.documentElement;
      return !!(d.requestFullscreen || d.webkitRequestFullscreen);
    },
    enter() {
      const d = document.documentElement;
      const req = d.requestFullscreen || d.webkitRequestFullscreen;
      if (!req) return;
      try { const p = req.call(d, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (_) {}
    },
    exit() {
      const ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (!ex) return;
      try { const p = ex.call(document); if (p && p.catch) p.catch(() => {}); } catch (_) {}
    },
    sync() {
      const b = document.getElementById('btn-fullscreen');
      if (!b) return;
      const on = FullScreen.isOn();
      b.classList.toggle('is-full', on);
      b.querySelector('.fs-label').textContent = on ? 'Exit full screen' : 'Full screen';
      setTimeout(fitStage, 60);                       // re-fit the 1920×1080 stage to the new size
    },
    init() {
      const b = document.getElementById('btn-fullscreen');
      if (!b) return;
      if (!FullScreen.supported()) { b.hidden = true; return; }
      b.addEventListener('click', () => {
        if (Studio.isOpen()) return;
        Sound.play('tap');
        FullScreen.isOn() ? FullScreen.exit() : FullScreen.enter();
      });
      document.addEventListener('fullscreenchange', FullScreen.sync);
      document.addEventListener('webkitfullscreenchange', FullScreen.sync);
      FullScreen.sync();
    },
  };

  function fitStage() {
    const w = window.innerWidth, h = window.innerHeight;
    const s = Math.min(w / 1920, h / 1080);
    el.stage.style.transform = `translate(${(w - 1920 * s) / 2}px, ${(h - 1080 * s) / 2}px) scale(${s})`;
  }

  /* -------------------------------------------------------------------
     5. SOUND – small pools so rapid repeats never cut each other off
     ------------------------------------------------------------------- */
  const Sound = (() => {
    const names = ['tap', 'correct', 'wrong', 'tick', 'win', 'timeup'];
    const pools = {}, cursor = {};
    names.forEach((n) => {
      pools[n] = [0, 1].map(() => { const a = new Audio(`assets/sounds/${n}.wav`); a.preload = 'auto'; return a; });
      cursor[n] = 0;
    });
    return {
      play(n, volume = 1) {
        if (!CONFIG.SOUND || !pools[n]) return;
        const a = pools[n][cursor[n] = (cursor[n] + 1) % pools[n].length];
        try { a.currentTime = 0; a.volume = volume; } catch (_) { /* not ready yet */ }
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
      },
    };
  })();

  /* -------------------------------------------------------------------
     6. STATE
     ------------------------------------------------------------------- */
  const state = {
    screen: 'welcome', screenChangedAt: 0, lastTapAt: 0, lastLayoutKey: '', roundNo: 0,
    // per round
    phase: 'idle',             // preview | intro | hunt | end
    tiles: [],                 // [{ kind: 'brand'|'bonus', brand?, open, locked }]
    order: [],                 // sector ids in the order they will be played
    sectorIdx: 0,
    found: new Set(),          // brand ids found
    wrongFlips: 0,
    bonusFound: 0,
    busy: false, ended: false, paused: false, pendingFinish: false, pendingNext: false,
    timeLeftMs: 0, elapsedMs: 0, lastFrame: 0, lastWholeSecond: null, popupOpenedAt: 0,
  };
  const activeSector = () => state.order[state.sectorIdx];
  const leftIn = (sectorId) => brandsOf(sectorId).filter((b) => !state.found.has(b.id));

  // All timer handles in one place so nothing leaks between rounds (PRD 5.1)
  const timers = { recap: null, game: null, preview: null, previewFlip: null, intro: null, introOut: null, rumble: null,
                   popup: null, popupDelay: null, flip: null, wrong: null, quake: null, idle: null,
                   instructions: null, confetti: null, deal: null, reveal: null, pick: null, hint: null, timeup: null };
  function clearTimer(key) {
    if (timers[key] == null) return;
    clearTimeout(timers[key]); clearInterval(timers[key]);
    timers[key] = null;
  }
  const clearAllTimers = () => Object.keys(timers).forEach(clearTimer);

  /* -------------------------------------------------------------------
     7. SCREEN NAVIGATION
     ------------------------------------------------------------------- */
  function show(name) {
    Object.entries(el.screens).forEach(([key, node]) => node.classList.toggle('is-active', key === name));
    state.screen = name;
    el.stage.dataset.screen = name;
    state.screenChangedAt = now();
  }

  function goWelcome() {
    clearAllTimers();
    hidePopup();
    hideBanner(true);
    hideBrandBanner();
    hideDiscovery();
    hideTimeUp();
    hideRoundSplash();
    stopConfetti();
    state.ended = true;
    state.phase = 'idle';
    show('welcome');
  }

  function goInstructions() {
    clearAllTimers();
    show('instructions');
    if (CONFIG.INSTRUCTIONS_IDLE_MS > 0) timers.instructions = setTimeout(goWelcome, CONFIG.INSTRUCTIONS_IDLE_MS);
  }

  /* -------------------------------------------------------------------
     8. ROUND GENERATION
     All 10 brands + bonus tiles, shuffled; layout never repeats back-to-back.
     Sector order is shuffled every round too.
     ------------------------------------------------------------------- */
  function buildWall() {
    const tiles = BRANDS.map((b) => ({ kind: 'brand', brand: b }));
    for (let i = 0; i < CONFIG.BONUS_TILES; i++) tiles.push({ kind: 'bonus' });
    let layout, key, tries = 0;
    do {
      layout = shuffle(tiles);
      key = layout.map((t) => (t.kind === 'bonus' ? 'B' : t.brand.id)).join('|');
      tries++;
    } while (key === state.lastLayoutKey && tries < 20);
    state.lastLayoutKey = key;
    return layout.map((t) => ({ ...t, open: false, locked: false }));
  }

  /* -------------------------------------------------------------------
     9. RENDERING
     ------------------------------------------------------------------- */
  /* Welcome screen v2: glossy, popping hexagon hive (6 sectors around "6 BUSINESS SECTORS") */
  // rounded pointy-top hexagon as a CSS clip-path, sized in stage pixels
  function hexPath(w, h, inset, radius) {
    const cx = w / 2, cy = h / 2, r = h / 2 - inset;
    const pts = [0, 1, 2, 3, 4, 5].map((k) => { const a = (-90 + 60 * k) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    const t = radius / r;                       // side length equals r for a regular hexagon
    const lerp = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    let d = '';
    pts.forEach((v, i) => {
      const prev = pts[(i + 5) % 6], next = pts[(i + 1) % 6];
      const p1 = lerp(v, prev, t), p2 = lerp(v, next, t);
      d += `${i ? 'L' : 'M'}${p1[0].toFixed(1)},${p1[1].toFixed(1)} Q${v[0].toFixed(1)},${v[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)} `;
    });
    return `path('${d}Z')`;
  }
  const HIVE = {
    'real-estate':        { c1: '#A57BEA', c2: '#5A2E9E', glow: 'rgba(160,110,255,.55)' },
    consumer:             { c1: '#FFB84A', c2: '#E2620A', glow: 'rgba(255,150,40,.6)' },
    'financial-services': { c1: '#4A97F5', c2: '#0B4AAE', glow: 'rgba(80,150,255,.6)' },
    'health-care':        { c1: '#F45F8C', c2: '#B51D51', glow: 'rgba(255,80,130,.55)' },
    automotive:           { c1: '#6B7B8E', c2: '#27323F', glow: 'rgba(150,170,200,.4)' },
    tourism:              { c1: '#2DCBD1', c2: '#067D89', glow: 'rgba(40,210,220,.55)' },
  };
  // sizes: W = sector hexagon width, R = distance from the centre, CW = centre hexagon width
  function buildHive(hive = el.honeycomb, W = 262, R = 336, CW = 272) {
    const H = Math.round(W * 2 / Math.sqrt(3));
    const small = W < 200;
    const hex = (cls, x, y, w, h, i, vars, inner) => {
      const el = document.createElement('div');
      el.className = `hx ${cls}`;
      el.style.cssText = `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px;--i:${i};${vars}`;
      const inset = cls === 'center' ? 7 : 6;
      const rad = small ? 24 : 34;
      el.innerHTML = `<div class="hx-pop"><div class="hx-rim" style="clip-path:${hexPath(w, h, 0, rad)}"></div>`
        + `<div class="hx-face" style="clip-path:${hexPath(w - inset * 2, h - inset * 2, 0, rad - 4)}">${inner}</div></div>`;
      hive.appendChild(el);
    };
    SECTORS.forEach((s, i) => {
      const a = (-90 + 60 * i) * Math.PI / 180, c = HIVE[s.id];
      hex('sector', R * Math.cos(a), R * Math.sin(a), W, H, i, `--c1:${c.c1};--c2:${c.c2};--glow:${c.glow}`,
        `<img src="${s.icon}" alt=""><span>${esc(s.name).replace('Financial ', 'Financial<br>')}</span>`);
    });
    const CH = Math.round(CW * 2 / Math.sqrt(3));
    hex('center', 0, 0, CW, CH, 6, '',
      `<span class="num">6</span><span class="big">BUSINESS</span><span class="small">SECTORS</span>`
      + `<img class="hx-wing" src="assets/logos/yoma-wing.png" alt="">`);   // Yoma wing
  }
  function renderWelcomeHoneycomb() {
    renderRewards();
    buildHive();                                                            // start screen
    const tutHive = document.getElementById('tutorial-hive');            // (removed from How to Play)
    if (tutHive) buildHive(tutHive, 150, 172, 172);
    const secs = document.getElementById('wl-seconds');
    if (secs) secs.textContent = CONFIG.GAME_SECONDS;
    document.querySelectorAll('[data-seconds]').forEach((n) => { n.textContent = CONFIG.GAME_SECONDS; });
  }

  function renderSectors() {
    el.sectorList.innerHTML = state.order.map((id, i) => {
      const s = sectorById[id];
      const n = brandsOf(id).length;
      return `
      <div class="tile sector-tile is-upcoming dealing" data-sector="${s.id}"
           style="--sector-color:${s.color};--deal:${i * 0.05}s" aria-label="${esc(s.name)}">
        <span class="sector-icon"><img src="${s.icon}" alt=""></span>
        <span>
          <span class="tile-name">${esc(s.name)}</span>
          <span class="found-dots">${'<i></i>'.repeat(n)}<b data-count>0/${n}</b></span>
        </span>
        <span class="sector-go" aria-hidden="true">▶</span>
      </div>`;
    }).join('');
  }

  function updateSectorCard(sectorId) {
    const card = sectorTile(sectorId);
    if (!card) return;
    const list = brandsOf(sectorId);
    const got = list.filter((b) => state.found.has(b.id)).length;
    card.querySelectorAll('.found-dots i').forEach((dot, i) => dot.classList.toggle('on', i < got));
    const count = card.querySelector('[data-count]');
    if (count) count.textContent = `${got}/${list.length}`;
  }

  // Effective logo settings = defaults ← LOGOS (code) ← Logo Studio overrides (saved on this kiosk)
  const LOGO_STORE_KEY = 'oneyoma.logoSettings.v1';
  let logoOverrides = {};
  try { logoOverrides = JSON.parse(localStorage.getItem(LOGO_STORE_KEY) || '{}') || {}; } catch (_) { logoOverrides = {}; }
  const saveOverrides = () => { try { localStorage.setItem(LOGO_STORE_KEY, JSON.stringify(logoOverrides)); } catch (_) { /* storage unavailable */ } };
  // one-time clean-up: Wave Money used to be a YouTube thumbnail cropped with 'cover' – forget those saved tweaks
  if (logoOverrides['wave-money'] && (String(logoOverrides['wave-money'].url || '').includes('ytimg') || logoOverrides['wave-money'].fit === 'cover')) {
    delete logoOverrides['wave-money']; saveOverrides();
  }
  const logoCfg = (id) => ({ ...LOGO_DEFAULTS, ...(LOGOS[id] || {}), ...(logoOverrides[id] || {}) });

  function logoFrameStyle(c) {
    return `--logo-bg:${c.bg};--logo-fit:${c.fit};--logo-pad:${Number(c.pad)}px;`
         + `--logo-x:${Number(c.x)}%;--logo-y:${Number(c.y)}%;--logo-zoom:${Number(c.zoom)}`;
  }
  function logoFrame(b, src) {
    const c = logoCfg(b.id);
    return `<span class="logo-frame" style="${logoFrameStyle(c)}">`
         + `<img src="${esc(src)}" alt="${esc(b.name)} logo" referrerpolicy="no-referrer"></span>`;
  }

  // brand colours for the letter badge shown while a logo loads (or if the kiosk is offline)
  const BRAND_COLORS = {
    'wave-money': ['#FFC107', '#0090C6'],              // Wave amber + blue
  };
  function brandMark(b) {
    if (b.logoReady) return logoFrame(b, b.logoSrc);
    const [m1, m2] = BRAND_COLORS[b.id] || [HIVE[b.sector].c1, HIVE[b.sector].c2];
    const size = b.mono.length >= 4 ? 'font-size:32px;' : '';
    return `<span class="monogram" style="${size}--m1:${m1};--m2:${m2}">${esc(b.mono)}</span>`;
  }

  function tileFront(t) {
    if (t.kind === 'bonus') {
      return `<div class="face face-front bonus">
          <span class="bonus-plus">+${CONFIG.BONUS_SECONDS}s</span>
          <span class="bonus-label">ONE YOMA BONUS</span>
        </div>`;
    }
    const s = sectorById[t.brand.sector];
    return `<div class="face face-front${t.brand.logoReady ? ' has-logo' : ''}" style="--sector-color:${s.color}">
        <span class="brand-mark">${brandMark(t.brand)}</span>
        <span class="brand-name">${esc(t.brand.name)}</span>
        <span class="sector-chip">${esc(s.name)}</span>
      </div>`;
  }

  function renderWall() {
    el.wall.innerHTML = state.tiles.map((t, i) => `
      <button type="button" class="flip is-open dealing" data-tile="${i}" aria-label="Tile ${i + 1}"
              style="--deal:${0.1 + i * 0.045}s;--shimmer:${((i * 0.37) % 1.8).toFixed(2)}s;
                     --wiggle-delay:${(Math.random() * 5).toFixed(2)}s;--wiggle-dur:${(4 + Math.random() * 3).toFixed(2)}s;
                     --rumble-delay:${(i * 0.03).toFixed(2)}s">
        <span class="flip-inner">
          <span class="face face-back"><span class="back-q">?</span></span>
          ${tileFront(t)}
        </span>
      </button>`).join('');
  }

  function renderPips() {
    el.pips.innerHTML = BRANDS.map(() => '<i class="pip"></i>').join('');
  }

  function updateProgress() {
    el.progress.textContent = state.found.size;
    el.misses.textContent = state.wrongFlips;
    const pips = el.pips.children;
    let i = 0;
    state.found.forEach((brandId) => {
      const pip = pips[i++];
      if (!pip) return;
      pip.classList.add('done');
      pip.style.background = sectorById[BRANDS.find((b) => b.id === brandId).sector].color;
    });
  }

  function setPrompt(html, tone = '') {
    el.prompt.innerHTML = `<span>${html}</span>`;
    el.prompt.className = `game-prompt ${tone}`;
  }

  function huntPrompt() {
    const id = activeSector();
    const s = sectorById[id];
    const total = brandsOf(id).length;
    const left = leftIn(id).length;
    if (total === 1) return setPrompt(`Find the <strong>${esc(s.name)}</strong> brand`);
    if (left === total) return setPrompt(`Find all <strong>${total} ${esc(s.name)}</strong> brands`);
    setPrompt(`<strong>${left} more ${esc(s.name)}</strong> ${plural(left, 'brand', 'brands')} to find`);
  }

  const sectorTile = (id) => el.sectorList.querySelector(`[data-sector="${id}"]`);
  const tileNode = (i) => el.wall.querySelector(`[data-tile="${i}"]`);

  /* -------------------------------------------------------------------
     10. TIMER – delta-based (accurate even if the browser throttles)
     ------------------------------------------------------------------- */
  function renderTimer() {
    const secs = Math.max(0, Math.ceil(state.timeLeftMs / 1000));
    el.timerValue.textContent = secs;
    el.timerLabel.textContent = 'sec';
    el.timer.classList.remove('preview');
    const frac = Math.min(1, Math.max(0, state.timeLeftMs) / (state.roundMs || CONFIG.GAME_SECONDS * 1000));
    el.timerRing.style.strokeDashoffset = (RING_LEN * (1 - frac)).toFixed(2);
    el.timer.classList.toggle('warn', secs <= CONFIG.WARN_FROM_SECONDS && secs > CONFIG.TICK_FROM_SECONDS);
    el.timer.classList.toggle('danger', secs <= CONFIG.TICK_FROM_SECONDS);
    // white-theme screens (category + brand) share the same timer design
    el.cat.timers.forEach((t) => {
      t.querySelector('.cg-timer-value').textContent = secs;
      t.querySelector('.cg-ring-fg').style.strokeDashoffset = (CG_RING_LEN * (1 - frac)).toFixed(2);
      t.classList.toggle('warn', secs <= CONFIG.WARN_FROM_SECONDS && secs > CONFIG.TICK_FROM_SECONDS);
      t.classList.toggle('danger', secs <= CONFIG.TICK_FROM_SECONDS);
    });
    // brand screen: big timer bar – drains and shifts green → yellow → orange → red
    if (el.tb.root) {
      el.tb.fill.style.width = `${(frac * 100).toFixed(2)}%`;
      el.tb.secs.textContent = secs;
      const stage = frac > 0.5 ? 'ok' : frac > 0.28 ? 'mid' : frac > 0.12 ? 'low' : 'end';
      if (el.tb.root.dataset.stage !== stage) el.tb.root.dataset.stage = stage;
    }
    if (secs !== state.lastWholeSecond) {
      if (secs <= CONFIG.TICK_FROM_SECONDS && secs > 0 && state.lastWholeSecond !== null && secs < state.lastWholeSecond) {
        Sound.play('tick', 0.7);
      }
      state.lastWholeSecond = secs;
    }
  }

  function renderPreviewTimer(msLeft) {
    const secs = Math.max(0, Math.ceil(msLeft / 1000));
    el.timer.classList.remove('warn', 'danger');
    el.timer.classList.add('preview');
    el.timerValue.textContent = secs;
    el.timerLabel.textContent = 'look';
    el.timerRing.style.strokeDashoffset = (RING_LEN * (1 - msLeft / (CONFIG.PREVIEW_SECONDS * 1000))).toFixed(2);
  }

  function startTimer() {
    clearTimer('game');
    state.lastFrame = now();
    timers.game = setInterval(() => {
      const t = now();
      const dt = t - state.lastFrame;
      state.lastFrame = t;
      if (state.paused || state.ended) return;
      state.timeLeftMs -= dt;
      state.elapsedMs += dt;
      if (state.timeLeftMs <= 0) {
        state.timeLeftMs = 0;
        renderTimer();
        if (state.screen === 'game') finishGame('timeup');
        else if (state.screen === 'brand') roundTimeUp();
        else endRound('timeup');
        return;
      }
      renderTimer();
    }, 100);
  }

  /* -------------------------------------------------------------------
     11a. NEW FLOW – CHOOSE A BUSINESS CATEGORY ⇄ TAP A BRAND
     ------------------------------------------------------------------- */
  const sectorDone = (id) => leftIn(id).length === 0;
  // the round's businesses: the player's pick + the next ones in order, BUSINESSES_PER_ROUND in total
  const nextOpenSector = () => (state.plan || [])[(state.roundIdx || 0) + 1];
  const roundTarget = () => (state.plan || []).reduce((n, id) => n + brandsOf(id).length, 0);
  const bizDone = () => (state.plan || []).filter(sectorDone).length;
  function makePlan(firstId) {
    // the businesses that follow the player's pick are drawn at random every game
    const rest = shuffle(SECTORS.map((x) => x.id).filter((id) => id !== firstId));
    return [firstId, ...rest].slice(0, CONFIG.BUSINESSES_PER_ROUND);
  }
  // automatic draw: the "always" businesses + random others, then the order is shuffled too
  function makeAutoPlan() {
    // round 1: Financial Services OR F & B · rounds 2–3: two of the remaining sectors
    const pool = CONFIG.FIRST_ROUND_POOL.filter((id) => sectorById[id]);
    const first = pool.length ? shuffle(pool)[0] : null;
    const others = shuffle(SECTORS.map((x) => x.id).filter((id) => !pool.includes(id)));
    return [first, ...others].filter(Boolean).slice(0, CONFIG.BUSINESSES_PER_ROUND);
  }
  // shuffle, but never repeat the previous arrangement (so positions can't be memorised)
  const lastOrder = { cats: '', brands: '' };
  function freshShuffle(items, key) {
    let out, sig, tries = 0;
    do { out = shuffle(items); sig = out.map((x) => x.id).join('|'); tries++; } while (sig === lastOrder[key] && tries < 20);
    lastOrder[key] = sig;
    return out;
  }
  const picksLeft = () => Math.max(0, CONFIG.MANUAL_PICKS - state.manualPicks);

  function renderCategoryPips() {
    const pips = Array.from({ length: CONFIG.BUSINESSES_PER_ROUND }, () => '<i class="biz"></i>').join('');
    el.cat.pips.forEach((p) => { p.innerHTML = pips; });
    document.querySelectorAll('[data-bizmax]').forEach((n) => { n.textContent = CONFIG.BUSINESSES_PER_ROUND; });
  }

  function updateCategoryProgress() {
    const done = bizDone(), target = roundTarget(), n = state.found.size;
    document.querySelectorAll('[data-bizdone]').forEach((node) => { node.textContent = done; });
    document.querySelectorAll('[data-stats]').forEach((node) => {
      node.innerHTML = target
        ? `<b>${n}</b>/${target} brands matched · <b>${state.firstTry || 0}</b> first try`
        : `Shuffling your businesses…`;
    });
    el.cat.pips.forEach((p) => [...p.children].forEach((pip, i) => pip.classList.toggle('on', i < done)));
  }

  function renderCategories() {
    el.cat.grid.innerHTML = (state.catOrder || SECTORS).map((s, i) => {
      const c = HIVE[s.id];
      const total = brandsOf(s.id).length;
      const got = total - leftIn(s.id).length;
      const done = got === total;
      return `<button class="cg-card${done ? ' is-done' : ''}" type="button" data-cat="${s.id}"
          style="--i:${i};--c1:${c.c1};--c2:${c.c2};--glow:${c.glow}" aria-label="${esc(s.name)}, ${got} of ${total} brands matched">
          <span class="cg-face">
            ${s.art ? `<img class="cg-art" src="${s.art}" alt="" onerror="this.remove()">` : ''}
            <span class="cg-icon"><img src="${s.icon}" alt=""></span>
            <span class="cg-text">
              <span class="cg-name">${esc(s.name)}</span>
              <span class="cg-count">${total} ${total === 1 ? 'brand' : 'brands'}</span>
            </span>
          </span>
          <span class="cg-done" aria-hidden="true">✓</span>
          <span class="cg-order" aria-hidden="true"></span>
        </button>`;
    }).join('');
    updateCategoryProgress();
  }

  function setHint(node, html) {
    const text = node.querySelector('span');
    text.innerHTML = html;
    node.classList.remove('flash'); reflow(node); node.classList.add('flash');
  }
  const setCategoryHint = (html) => setHint(el.cat.hint, html);
  const setBrandHint = (html) => setHint(el.br.hint, html);

  function categoryHint() {
    return picksLeft() > 1
      ? `<b>Tap</b> a <b>business</b> category to see its brands · pick <b>${state.manualPicks + 1}</b> of ${CONFIG.MANUAL_PICKS}.`
      : '<b>Tap</b> a <b>business</b> to start · the others follow automatically.';
  }


  // START GAME → a fresh round begins here and the 90-second clock starts
  function startRound() {
    clearAllTimers();
    hidePopup();
    hideBanner(true);
    hideBrandBanner();
    hideDiscovery();
    hideTimeUp();
    stopConfetti();
    state.roundNo++;
    loadLogos(true);                                  // retry any logo that failed earlier (e.g. Wi-Fi came back)
    Object.assign(state, {
      phase: 'choose', currentSector: null, manualPicks: 0, auto: false, plan: [], roundIdx: 0, roundMs: CONFIG.ROUND_SECONDS[0] * 1000,
      catOrder: freshShuffle(SECTORS, 'cats'),      // business cards: new positions every game
      brandOrder: freshShuffle(BRANDS, 'brands'),
      tiles: [], order: [], sectorIdx: 0,
      found: new Set(),
      wrongFlips: 0, firstTry: 0, missSince: 0, bonusFound: 0,
      busy: false, ended: false, paused: false, pendingFinish: false, pendingNext: false,
      timeLeftMs: CONFIG.ROUND_SECONDS[0] * 1000, elapsedMs: 0, lastWholeSecond: null,
    });
    hideRoundSplash();
    renderCategories();
    renderTimer();
    show('category');
    if (CONFIG.MANUAL_PICKS > 0) { setCategoryHint(categoryHint()); startTimer(); return; }
    // automatic: shuffle the businesses for the player (clock starts when the first business opens)
    state.plan = makeAutoPlan();
    state.busy = true;
    updateCategoryProgress();
    setCategoryHint('<b>Shuffling</b> your <b>3 businesses</b>…');
    clearTimer('pick');
    timers.pick = setTimeout(runShuffle, 1500);       // let the cards pop in first
  }

  function runShuffle() {
    const cards = [...el.cat.grid.querySelectorAll('.cg-card')];
    const byId = (id) => el.cat.grid.querySelector(`[data-cat="${id}"]`);
    const t0 = now();
    let last = null;
    const tick = () => {
      const p = (now() - t0) / CONFIG.SHUFFLE_MS;
      if (last) last.classList.remove('is-roll');
      if (p >= 1) { reveal(0); return; }
      let next; do { next = cards[Math.floor(Math.random() * cards.length)]; } while (next === last);
      next.classList.add('is-roll'); last = next;
      Sound.play('tap', 0.25);
      timers.pick = setTimeout(tick, 70 + 260 * p * p);   // fast, then slowing down like a roulette
    };
    const reveal = (k) => {
      if (k >= state.plan.length) {
        cards.forEach((c) => { if (!state.plan.includes(c.dataset.cat)) c.classList.add('is-out'); });
        const names = state.plan.map((id) => `<b>${esc(sectorById[id].name)}</b>`).join(' → ');
        setCategoryHint(`Your businesses: ${names}`);
        Sound.play('win', 0.4);
        timers.pick = setTimeout(() => {
          timers.pick = null;
          beginRound(0);                                  // ROUND 1 splash → its clock starts at GO!
        }, CONFIG.REVEAL_HOLD_MS);
        return;
      }
      const card = byId(state.plan[k]);
      card.querySelector('.cg-order').textContent = k + 1;
      card.classList.add('is-chosen');
      Sound.play('correct', 0.5);
      timers.pick = setTimeout(() => reveal(k + 1), CONFIG.REVEAL_STEP_MS);
    };
    tick();
  }

  // back to the category screen (only while manual picks are left)
  function goCategory() {
    state.currentSector = null;
    state.phase = 'choose';
    state.busy = false;
    renderCategories();
    setCategoryHint(categoryHint());
    show('category');
  }

  function selectCategory(sectorId) {
    const card = el.cat.grid.querySelector(`[data-cat="${sectorId}"]`);
    if (!card || card.classList.contains('is-done') || state.busy || state.ended) return;
    state.busy = true;
    state.manualPicks++;
    if (!state.plan.length) state.plan = makePlan(sectorId);   // first pick fixes the round's 3 businesses
    Sound.play('tap');
    card.classList.add('is-picked');
    clearTimer('pick');
    timers.pick = setTimeout(() => { timers.pick = null; openBrands(sectorId); }, 420);
  }

  /* ---------- TAP A BRAND ---------- */
  // round tracker: 1 · 40s   2 · 30s   3 · 20s  (done ✓ / now / next)
  function renderPicks() {
    const k = state.roundIdx || 0;
    el.br.picks.innerHTML = (state.plan.length ? state.plan : [state.currentSector]).map((id, i) => {
      const cls = i < k ? 'done' : i === k ? 'now' : '';
      const mark = i < k ? (sectorDone(id) ? '✓' : '✕') : i + 1;
      return `<span class="br-round ${cls}${i < k && !sectorDone(id) ? ' missed' : ''}"><b>${mark}</b><em>${CONFIG.ROUND_SECONDS[i] || ''}s</em></span>`;
    }).join('<i class="br-round-line"></i>');
  }
  // brand slots: one per brand of this business; found brands show their logo
  function renderSlots(popId) {
    const list = brandsOf(state.currentSector);
    el.br.slots.innerHTML = list.map((b) => state.found.has(b.id)
      ? `<span class="br-slot got${b.id === popId ? ' pop' : ''}">${brandMark(b)}</span>`
      : '<span class="br-slot"><i>?</i></span>').join('');
    el.br.slots.dataset.n = list.length;
  }




  // 3-D pictures: cut away empty transparent space around the picture so it always sits centred
  // (works when the game runs from a local server such as Live Server; otherwise the picture is used as is)
  const trimmed = {};
  const artMissing = new Set();
  function trimArt(img) {
    const src = img.getAttribute('src');
    if (!src || img.dataset.trimmed === src) return;
    if (trimmed[src]) { img.dataset.trimmed = trimmed[src]; img.src = trimmed[src]; return; }
    try {
      const w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) return;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
      const d = cx.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
        if (d[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 < 0 || (x0 < 4 && y0 < 4 && x1 > w - 6 && y1 > h - 6)) { trimmed[src] = src; img.dataset.trimmed = src; return; }
      const out = document.createElement('canvas'); out.width = x1 - x0 + 2; out.height = y1 - y0 + 2;
      out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
      const url = out.toDataURL('image/png');
      trimmed[src] = url; img.dataset.trimmed = url; img.src = url;
    } catch (_) { /* opened as a file:// page – keep the picture as it is */ }
  }
  document.addEventListener('load', (e) => {
    const t = e.target;
    if (t && t.classList && (t.classList.contains('br-cat-art') || t.classList.contains('cg-art') || t.classList.contains('rs-art'))) trimArt(t);
  }, true);

  function renderBrandSide() {
    const s = sectorById[state.currentSector];
    const c = HIVE[s.id];
    const total = brandsOf(s.id).length;
    const left = leftIn(s.id).length;
    el.br.cat.style.cssText = `--c1:${c.c1};--c2:${c.c2};--glow:${c.glow}`;
    el.br.catIcon.src = s.icon;
    el.br.catName.textContent = s.name;
    el.br.catName.classList.toggle('long', s.name.length > 12);   // e.g. Financial Services → a bit smaller so it fits on one line
    el.br.cat.dataset.cat = s.id;                     // flat card colour (style.css)
    const art = document.getElementById('br-cat-art');  // 3-D picture of the business (assets/sectors/3d/)
    if (art) {
      art.hidden = !s.art || artMissing.has(s.art);           // no picture file → the card just shows its colour
      art.onerror = () => { artMissing.add(s.art); art.hidden = true; };
      const want = s.art ? (trimmed[s.art] || s.art) : '';
      if (want && art.getAttribute('src') !== want) art.src = want;
    }
    el.br.catCount.textContent = `${total - left}/${total}`;
    el.br.pill.textContent = `ROUND ${(state.roundIdx || 0) + 1} · FIND ITS BRANDS`;
    renderSlots();
    el.br.find.innerHTML = left === 0 ? '<b>✓</b> All brands found!'
      : total === 1 ? 'Find the <b>1</b> brand'
      : left === total ? `Find all <b>${total}</b> brands` : `<b>${left}</b> more ${plural(left, 'brand', 'brands')} to find`;
    renderPicks();
  }

  function brandTile(b, i) {
    // Brands found in EARLIER rounds go back to their normal look, so players
    // can't rule them out – only this round's matches keep the ✓.
    const matched = state.found.has(b.id) && b.sector === state.currentSector;
    return `<button class="br-tile${matched ? ' is-matched' : ''}" type="button" data-brand="${b.id}" style="--i:${i}">
        <span class="br-logo">${brandMark(b)}</span>
        <span class="br-name">${esc(b.name)}</span>
        <span class="br-check" aria-hidden="true">✓</span>
        <span class="br-tag"></span>
      </button>`;
  }

  function renderBrandGrid() {
    state.brandOrder = freshShuffle(BRANDS, 'brands');  // brand tiles: reshuffled for every new business
    // two rows, as even as possible (10 brands → 5 + 5, 11 → 6 + 5)
    el.br.grid.style.setProperty('--cols', Math.ceil(BRANDS.length / 2));
    el.br.grid.classList.remove('ready');
    el.br.grid.innerHTML = state.brandOrder.map(brandTile).join('');
    clearTimer('deal');
    timers.deal = setTimeout(() => { timers.deal = null; el.br.grid.classList.add('ready'); }, 900);
  }

  /* ---------- ROUNDS: each business has its own clock (40s → 30s → 20s) ---------- */
  function beginRound(k) {
    state.roundIdx = k;
    const id = state.plan[k];
    state.roundMs = (CONFIG.ROUND_SECONDS[k] || CONFIG.ROUND_SECONDS[CONFIG.ROUND_SECONDS.length - 1]) * 1000;
    state.timeLeftMs = state.roundMs;
    state.lastWholeSecond = null;
    state.missSince = 0;
    state.auto = true;
    openBrands(id, k > 0);
    renderTimer();
    // splash, clock paused until GO!
    state.paused = true;
    state.busy = true;
    const r = el.rs, sct = sectorById[id], c = HIVE[id];
    r.card.style.cssText = `--c1:${c.c1};--c2:${c.c2};--glow:${c.glow}`;
    r.no.textContent = k + 1;
    r.icon.src = sct.icon;
    r.name.textContent = sct.name;
    r.card.dataset.cat = id;                                        // flat sector colour
    const art = document.getElementById('rs-art');                  // the business's 3-D picture
    if (art) {
      art.hidden = !sct.art || artMissing.has(sct.art);
      art.onerror = () => { artMissing.add(sct.art); art.hidden = true; };
      const want = sct.art ? (trimmed[sct.art] || sct.art) : '';
      if (want && art.getAttribute('src') !== want) art.src = want;
    }
    r.secs.textContent = state.roundMs / 1000;
    r.root.hidden = false;
    r.card.style.animation = 'none'; reflow(r.card); r.card.style.animation = '';
    Sound.play('tap', 0.6);
    setBrandHint(`Round <b>${k + 1}</b>: <b>${esc(sct.name)}</b> · <b>tap</b> its ${plural(brandsOf(id).length, 'brand', 'brands')}!`);
    clearTimer('intro');
    timers.intro = setTimeout(() => {
      timers.intro = null;
      r.root.hidden = true;
      if (state.ended) return;
      state.paused = false;
      state.busy = false;
      state.lastFrame = now();
      if (!timers.game) startTimer();
    }, CONFIG.ROUND_SPLASH_MS);
  }
  function hideRoundSplash() { if (el.rs.root) el.rs.root.hidden = true; }

  // the round clock hit 0 → next round (missed brands are shown at the end), or the end of the game
  function roundTimeUp() {
    if (state.ended) return;
    const next = nextOpenSector();
    if (!next) { endRound('timeup'); return; }
    state.paused = true;
    state.busy = true;
    Sound.play('timeup', 0.7);
    const s = sectorById[state.currentSector];
    const missed = leftIn(s.id).length;
    showBrandBanner({ kicker: "TIME'S UP", title: s.name,
      sub: `${missed} ${plural(missed, 'brand', 'brands')} still to discover · next round!`, sectorId: s.id });
    clearTimer('intro');
    timers.intro = setTimeout(() => {
      timers.intro = null;
      hideBrandBanner();
      if (!state.ended) beginRound((state.roundIdx || 0) + 1);
    }, CONFIG.BANNER_MS);
  }

  function openBrands(sectorId, animateSwap = false) {
    state.currentSector = sectorId;
    state.phase = 'brand';
    state.busy = false;
    renderBrandSide();
    renderBrandGrid();
    updateCategoryProgress();
    setBrandHint('<b>Tap</b> a <b>brand</b> to match it with the selected business.');
    if (state.screen !== 'brand') show('brand');
    if (animateSwap) { el.br.cat.classList.remove('swap'); reflow(el.br.cat); el.br.cat.classList.add('swap'); }
  }

  function tapBrand(brandId) {
    if (state.busy || state.ended || state.phase !== 'brand') return;
    const b = BRANDS.find((x) => x.id === brandId);
    const tile = el.br.grid.querySelector(`[data-brand="${brandId}"]`);
    if (!b || !tile) return;
    // already matched THIS round → ignore. A brand from an earlier round is a
    // normal tile again: tapping it is a wrong answer (−5 s), like any other.
    if (state.found.has(b.id) && b.sector === state.currentSector) return;

    if (b.sector === state.currentSector) {          // ✓ correct
      state.found.add(b.id);
      const first = state.missSince === 0;
      if (first) state.firstTry++;
      state.missSince = 0;
      Sound.play('correct');
      tile.classList.remove('is-wrong');
      tile.classList.add('is-matched', 'is-hit');
      const plus = document.createElement('span');
      plus.className = 'br-plus'; plus.textContent = first ? 'First try!' : '+1';
      tile.appendChild(plus);
      el.br.catCount.classList.remove('bump'); reflow(el.br.catCount); el.br.catCount.classList.add('bump');
      const art = document.getElementById('br-cat-art');          // the business's 3-D picture swings for joy
      if (art) { art.classList.remove('swing'); reflow(art); art.classList.add('swing'); }
      el.br.cat.classList.remove('swing'); reflow(el.br.cat); el.br.cat.classList.add('swing');   // the big icon swings too
      renderBrandSide();
      renderSlots(b.id);
      updateCategoryProgress();
      // every correct brand → Discovery pop-up about that BRAND (clock paused while it is open)
      setBrandHint(`<b>✓ ${esc(b.name)}</b> is part of <b>${esc(sectorById[b.sector].name)}</b>!`);
      state.busy = true;
      state.paused = true;
      clearTimer('flip');
      timers.flip = setTimeout(() => { timers.flip = null; openDiscovery(b, first); }, CONFIG.MATCH_FEEDBACK_MS);
    } else {                                         // ✗ wrong – show where it really belongs
      state.wrongFlips++;
      state.missSince++;
      Sound.play('wrong', 0.7);
      tile.querySelector('.br-tag').textContent = `That's ${sectorById[b.sector].name}`;
      tile.classList.remove('is-wrong'); reflow(tile); tile.classList.add('is-wrong');
      const pen = CONFIG.WRONG_PENALTY_S;
      if (pen > 0) {
        state.timeLeftMs = Math.max(0, state.timeLeftMs - pen * 1000);
        renderTimer();
        const m = el.tb.minus, bar = el.tb.root;
        m.textContent = `−${pen}s`;
        m.classList.remove('show'); bar.classList.remove('hit'); reflow(m);
        m.classList.add('show'); bar.classList.add('hit');
      }
      setBrandHint(`Not quite! <b>${esc(b.name)}</b> belongs to <b>${esc(sectorById[b.sector].name)}</b>${pen > 0 ? ` · <b>−${pen} sec</b>` : ''}. Try another brand.`);
      clearTimer('wrong');
      timers.wrong = setTimeout(() => { timers.wrong = null; tile.classList.remove('is-wrong'); }, CONFIG.WRONG_SHOW_TAP_MS);
    }
  }

  /* ---------- DISCOVERY POP-UP ---------- */
  function openDiscovery(b, first) {
    const s = sectorById[b.sector], c = HIVE[b.sector], d = el.dc;
    d.card.style.cssText = `--c1:${c.c1};--c2:${c.c2};--glow:${c.glow}`;
    // the pop-up explains the BRAND that was just matched (one short sentence)
    d.logo.innerHTML = brandMark(b);
    d.sectorIcon.src = s.icon;
    d.sectorName.textContent = s.name;
    d.title.textContent = b.name;
    d.desc.textContent = b.desc;
    d.desc.lang = /[\u1000-\u109F]/.test(b.desc) ? 'my' : 'en';   // Myanmar text → Myanmar fonts + line breaking
    const total = brandsOf(s.id).length, got = total - leftIn(s.id).length;
    d.part.textContent = `${got} of ${total} found`;
    d.first.hidden = !first;
    const next = nextOpenSector();
    d.nextLabel.textContent = !sectorDone(s.id) ? 'Next brand'
      : !next ? 'Meet the ONE YOMA Family'
      : picksLeft() > 0 ? 'Choose next business' : `Next: ${sectorById[next].name}`;
    d.card.dataset.cat = s.id;                                     // sector colour for the pill
    d.card.classList.remove('out');
    d.root.hidden = false;
    d.card.style.animation = 'none'; reflow(d.card); d.card.style.animation = '';
    state.popupOpenedAt = now();
    state.discoveryOpen = true;
    Sound.play('win', 0.35);
    // 15-second auto-continue: draining bar + seconds left
    const bar = d.bar;
    bar.style.transition = 'none'; bar.style.transform = 'scaleX(1)'; reflow(bar);
    bar.style.transition = `transform ${CONFIG.DISCOVERY_MS}ms linear`; bar.style.transform = 'scaleX(0)';
    const end = now() + CONFIG.DISCOVERY_MS;
    d.secs.textContent = Math.ceil(CONFIG.DISCOVERY_MS / 1000);
    clearTimer('popup');
    timers.popup = setInterval(() => {
      const left = end - now();
      d.secs.textContent = Math.max(0, Math.ceil(left / 1000));
      if (left <= 0) closeDiscovery();
    }, 200);
  }

  function hideDiscovery() {
    clearTimer('popup');
    state.discoveryOpen = false;
    if (el.dc) el.dc.root.hidden = true;
  }

  function closeDiscovery() {
    if (!state.discoveryOpen) return;
    clearTimer('popup');
    state.discoveryOpen = false;
    el.dc.card.classList.add('out');
    clearTimer('popupDelay');
    timers.popupDelay = setTimeout(() => {
      timers.popupDelay = null;
      el.dc.root.hidden = true;
      if (state.ended) return;
      state.paused = false;
      if (!sectorDone(state.currentSector)) {                            // more brands in this business
        state.busy = false;
        const left = leftIn(state.currentSector).length;
        setBrandHint(`<b>Tap</b> the next <b>${esc(sectorById[state.currentSector].name)}</b> brand · <b>${left}</b> more to find!`);
        return;
      }
      const next = nextOpenSector();
      if (!next) { endRound('done'); return; }                           // all 10 → meet the family
      if (picksLeft() > 0) { goCategory(); return; }                     // only if MANUAL_PICKS > 1
      beginRound((state.roundIdx || 0) + 1);                             // next round: splash, then its own clock
    }, 280);
  }

  function showBrandBanner({ kicker, title, sub, sectorId }) {
    const s = sectorById[sectorId], c = HIVE[sectorId];
    el.br.bannerCard.style.cssText = `--c1:${c.c1};--c2:${c.c2};--glow:${c.glow}`;
    el.br.bannerCard.dataset.cat = sectorId;                        // blue-gradient icon (style.css)
    el.br.bannerKicker.textContent = kicker;
    el.br.bannerIcon.src = s.icon;
    el.br.bannerTitle.textContent = title;
    el.br.bannerSub.textContent = sub;
    el.br.banner.hidden = false;
    el.br.bannerCard.style.animation = 'none'; reflow(el.br.bannerCard); el.br.bannerCard.style.animation = '';
  }
  function hideBrandBanner() { if (el.br) el.br.banner.hidden = true; }

  // a whole business is matched → result banner → back to categories, or auto-open the next one
  function completeSector() {
    const s = sectorById[state.currentSector];
    const total = brandsOf(s.id).length;
    if (!nextOpenSector()) { endRound('done'); return; }
    if (CONFIG.PAUSE_TIMER_DURING_BANNER) state.paused = true;
    Sound.play('win', 0.5);
    showBrandBanner({ kicker: 'BUSINESS COMPLETE', title: `${s.name}`, sub: `${total}/${total} ${plural(total, 'brand', 'brands')} matched!`, sectorId: s.id });
    clearTimer('intro');
    timers.intro = setTimeout(() => {
      timers.intro = null;
      if (picksLeft() > 0) {                          // player still chooses the next business
        hideBrandBanner();
        state.paused = false;
        goCategory();
        return;
      }
      // reduce manual effort: open the next unfinished business automatically
      state.auto = true;
      const next = nextOpenSector();
      const n = brandsOf(next).length;
      showBrandBanner({ kicker: 'NEXT BUSINESS', title: sectorById[next].name,
        sub: n === 1 ? 'Find its brand' : `Find all ${n} brands`, sectorId: next });
      timers.intro = setTimeout(() => {
        timers.intro = null;
        hideBrandBanner();
        state.paused = false;
        openBrands(next, true);
      }, CONFIG.BANNER_MS);
    }, CONFIG.BANNER_MS);
  }

  // Clock ran out (or every brand matched) → Discover the ONE YOMA family → result
  function endRound(reason) {
    if (state.ended) return;
    state.ended = true;
    state.busy = true;
    state.phase = 'end';
    ['game', 'pick', 'flip', 'wrong', 'intro'].forEach(clearTimer);
    const timeUp = reason === 'timeup';
    const onBrand = state.screen === 'brand';
    // ANY brand of this game left unfound (even one, in any round) → the "Try again" pop-up
    const anyMissed = (state.plan || []).some((id) => leftIn(id).length > 0);
    if (onBrand && (timeUp || anyMissed)) {
      Sound.play('timeup', 0.8);
      hideBrandBanner();
      hideDiscovery();
      setBrandHint(timeUp ? "<b>Time's up!</b>" : '<b>Game over!</b>');
      showTimeUp(timeUp);
      return;
    }
    if (timeUp) {
      Sound.play('timeup', 0.8);
      hideBrandBanner();
      setCategoryHint("<b>Time's up!</b> Let's meet the ONE YOMA family.");
    } else {
      Sound.play('win', 0.8);                         // the last Discovery pop-up already celebrated – go straight on
    }
    timers.timeup = setTimeout(() => { timers.timeup = null; hideBrandBanner(); showRecap(timeUp); }, timeUp ? 1600 : 400);
  }

  /* ---------- TIME'S UP pop-up ---------- */
  function showTimeUp(timeUp = true) {
    const t = el.tu;
    document.getElementById('tu-pill').textContent = timeUp ? "TIME'S UP" : 'GAME OVER';
    const brands = (state.plan || []).flatMap((id) => brandsOf(id));
    const found = brands.filter((b) => state.found.has(b.id)).length;
    const missed = brands.filter((b) => !state.found.has(b.id));
    t.found.textContent = found;
    t.total.textContent = brands.length;
    // headline reacts to how close the player was
    const n = missed.length, share = brands.length ? found / brands.length : 0;
    if (n === 1)           { t.title.textContent = 'So close!';     t.sub.textContent = 'Just 1 brand away from finding them all.'; }
    else if (share >= 0.5) { t.title.textContent = 'Almost there!'; t.sub.textContent = `Only ${n} brands slipped away this time.`; }
    else                   { t.title.textContent = 'Nice try!';     t.sub.textContent = 'The ONE YOMA family is bigger than you think!'; }
    // title so far + the challenge
    const tier = TIERS[evaluateTier(state.firstTry || 0, brands.length)];
    t.tier.innerHTML = `On track for <b>${tier.icon} ${esc(tier.label)}</b>`;
    t.hype.innerHTML = tier === TIERS.insider ? 'Play again and find <b>every</b> brand!'
      : `Play again to become <b>${TIERS.insider.icon} ${esc(TIERS.insider.label)}</b>!`;
    t.missed.innerHTML = missed.map((b) => `
      <div class="tz-brand" data-cat="${b.sector}"><span class="tz-logo">${brandMark(b)}</span><span class="tz-name">${esc(b.name)}</span>
        <span class="tz-sec"><i></i>${esc(sectorById[b.sector].name)}</span></div>`).join('');
    t.missed.dataset.count = missed.length;                       // fewer brands → bigger tiles (style.css)
    t.fill.style.width = '0%';
    t.root.hidden = false;
    t.card.style.animation = 'none'; reflow(t.card); t.card.style.animation = '';
    requestAnimationFrame(() => { t.fill.style.width = `${brands.length ? (found / brands.length) * 100 : 0}%`; });
    state.timeUpOpen = true;
    state.popupOpenedAt = now();
    const end = now() + CONFIG.TIMEUP_POPUP_MS;
    t.secs.textContent = Math.ceil(CONFIG.TIMEUP_POPUP_MS / 1000);
    clearTimer('timeup');
    timers.timeup = setInterval(() => {
      const left = end - now();
      t.secs.textContent = Math.max(0, Math.ceil(left / 1000));
      if (left <= 0) closeTimeUp();
    }, 200);
  }
  function hideTimeUp() {
    clearTimer('timeup');
    state.timeUpOpen = false;
    if (el.tu.root) el.tu.root.hidden = true;
  }
  function closeTimeUp() {
    if (!state.timeUpOpen) return;
    hideTimeUp();
    showRecap(true);
  }

  /* -------------------------------------------------------------------
     11. GAME FLOW (previous "flip wall" version – not used by START GAME)
     ------------------------------------------------------------------- */
  function startGame() {
    clearAllTimers();
    hidePopup();
    hideBanner(true);
    stopConfetti();
    state.roundNo++;
    Object.assign(state, {
      phase: 'preview',
      tiles: buildWall(),
      order: shuffle(SECTORS.map((s) => s.id)),
      sectorIdx: 0,
      found: new Set(),
      wrongFlips: 0, bonusFound: 0,
      busy: true, ended: false, paused: true, pendingFinish: false, pendingNext: false,
      timeLeftMs: CONFIG.GAME_SECONDS * 1000, elapsedMs: 0, lastWholeSecond: null,
    });

    el.board.classList.remove('sector-picked');
    renderSectors();
    renderWall();
    renderPips();
    updateProgress();
    el.wall.className = 'wall preview';
    el.wallTitle.textContent = 'Memorize the wall!';
    setPrompt(`<strong>Memorize where each brand is!</strong> The tiles flip in ${CONFIG.PREVIEW_SECONDS} seconds`);
    show('game');
    timers.deal = setTimeout(() => {
      el.stage.querySelectorAll('.dealing').forEach((n) => n.classList.remove('dealing'));
      timers.deal = null;
    }, 1200);
    runPreview();
  }

  // PHASE 0 – show every tile face-up, count down, then flip the wall in a wave
  function runPreview() {
    const end = now() + CONFIG.PREVIEW_SECONDS * 1000;
    let lastSec = null;
    const tick = () => {
      const left = Math.max(0, end - now());
      renderPreviewTimer(left);
      const secs = Math.ceil(left / 1000);
      if (secs !== lastSec) {
        if (lastSec !== null && secs > 0 && secs <= 3) Sound.play('tick', 0.6);
        lastSec = secs;
        setPrompt(`<strong>Memorize where each brand is!</strong> The tiles flip in ${secs}s`);
      }
      if (left <= 0) {
        clearTimer('preview');
        flipWallDown();
      }
    };
    tick();
    timers.preview = setInterval(tick, 100);
  }

  function flipWallDown() {
    el.wall.classList.remove('preview');
    setPrompt("<strong>Here we go!</strong> Can you remember them?");
    state.tiles.forEach((t, i) => {
      const node = tileNode(i);
      if (node) setTimeout(() => node.classList.remove('is-open', 'dealing'), i * 55);   // short-lived, bounded
    });
    Sound.play('tap', 0.6);
    timers.previewFlip = setTimeout(() => {
      timers.previewFlip = null;
      state.lastWholeSecond = null;
      renderTimer();
      startTimer();                 // the 60-second clock starts now (paused during the intro)
      beginSector(0);
    }, state.tiles.length * 55 + CONFIG.FLIP_MS + 200);
  }

  // PHASE 1 – introduce the next sector, rumble the wall, then hunt
  function beginSector(idx) {
    state.sectorIdx = idx;
    state.phase = 'intro';
    state.busy = true;
    state.paused = true;
    const id = activeSector();
    const s = sectorById[id];
    const total = brandsOf(id).length;

    el.sectorList.querySelectorAll('.sector-tile').forEach((card) => {
      const cid = card.dataset.sector;
      card.classList.remove('dealing', 'is-active');
      card.classList.toggle('is-upcoming', !card.classList.contains('is-locked') && cid !== id);
      if (cid === id) card.classList.add('is-active');
    });

    el.wallTitle.textContent = total === 1 ? `Find the ${s.name} brand` : `Find all ${total} ${s.name} brands`;
    showBanner({
      kicker: `SECTOR ${idx + 1} OF ${state.order.length}`,
      title: s.name, icon: s.icon, color: s.color,
      sub: total === 1 ? 'Find 1 brand' : `Find ${total} brands`,
    });
    el.board.classList.add('sector-picked');
    el.wall.classList.remove('hunting');
    el.wall.classList.remove('rumble'); reflow(el.wall); el.wall.classList.add('rumble');
    clearTimer('rumble');
    timers.rumble = setTimeout(() => { el.wall.classList.remove('rumble'); timers.rumble = null; }, 1200);
    Sound.play('tap', 0.7);
    huntPrompt();

    clearTimer('intro');
    timers.intro = setTimeout(() => {
      timers.intro = null;
      hideBanner();
      state.phase = 'hunt';
      state.busy = false;
      state.paused = false;
      state.lastFrame = now();
      el.wall.classList.add('hunting');
    }, CONFIG.INTRO_MS);
  }

  function showBanner({ kicker, title, sub, icon, color }) {
    clearTimer('introOut');
    el.bannerKicker.textContent = kicker;
    el.bannerTitle.textContent = title;
    el.bannerSub.textContent = sub;
    el.bannerIcon.src = icon;
    el.bannerCard.style.setProperty('--sector-color', color);
    el.bannerCard.classList.remove('out');
    el.banner.hidden = false;
    reflow(el.bannerCard);
  }

  function hideBanner(instant = false) {
    clearTimer('introOut');
    if (instant) { el.banner.hidden = true; return; }
    el.bannerCard.classList.add('out');
    timers.introOut = setTimeout(() => { el.banner.hidden = true; timers.introOut = null; }, 300);
  }

  // PHASE 2 – flip a tile
  function flipTile(index) {
    const t = state.tiles[index];
    const node = tileNode(index);
    if (state.phase !== 'hunt' || !t || !node || t.open || t.locked) return;

    state.busy = true;
    t.open = true;
    node.classList.add('is-open');
    Sound.play('tap', 0.5);

    clearTimer('flip');
    timers.flip = setTimeout(() => {
      timers.flip = null;
      if (state.ended) return;
      if (t.kind === 'bonus') return onBonus(t, node);
      if (t.brand.sector === activeSector()) return onMatch(t, node);
      return onWrong(t, node);
    }, CONFIG.FLIP_MS);
  }

  function onBonus(t, node) {
    t.locked = true;
    state.bonusFound++;
    node.classList.add('is-bonus');
    state.timeLeftMs += CONFIG.BONUS_SECONDS * 1000;
    renderTimer();
    el.bonusFloat.textContent = `+${CONFIG.BONUS_SECONDS}s`;
    el.bonusFloat.classList.remove('go'); reflow(el.bonusFloat); el.bonusFloat.classList.add('go');
    Sound.play('correct', 0.7);
    setPrompt(`<strong>ONE YOMA bonus!</strong> +${CONFIG.BONUS_SECONDS} seconds. Keep going!`, 'ok');
    state.busy = false;
  }

  function onMatch(t, node) {
    const sectorId = activeSector();
    const s = sectorById[sectorId];
    t.locked = true;
    state.found.add(t.brand.id);
    node.classList.add('is-matched');
    node.setAttribute('aria-label', t.brand.name);
    updateSectorCard(sectorId);
    updateProgress();
    Sound.play('correct');

    const left = leftIn(sectorId);
    let nextLine;
    if (left.length) {
      // the sector still has brands to find – tell the player which ones
      nextLine = `<strong>${left.length} more ${esc(s.name)} ${plural(left.length, 'brand', 'brands')} to find!</strong>`
               + `<span class="left-list">${left.map((b) => esc(b.name)).join(' · ')}</span>`;
      setPrompt(`<strong>Found it!</strong> ${left.length} more ${esc(s.name)} ${plural(left.length, 'brand', 'brands')} to go`, 'ok');
    } else {
      const card = sectorTile(sectorId);
      card?.classList.remove('is-active');
      card?.classList.add('is-locked', 'just-locked');
      el.wall.classList.remove('hunting');
      const next = state.order[state.sectorIdx + 1];
      if (next) {
        state.pendingNext = true;
        nextLine = `✓ ${esc(s.name)} complete! Next up: <strong>${esc(sectorById[next].name)}</strong>`;
      } else {
        state.ended = true;                      // PRD 3.4 – clock stops on the final match
        clearTimer('game');
        state.pendingFinish = true;
        nextLine = `★ <strong>All ${TOTAL_BRANDS} brands found!</strong>`;
      }
      setPrompt(`<strong>${esc(s.name)} complete!</strong>`, 'ok');
    }
    clearTimer('popupDelay');
    timers.popupDelay = setTimeout(() => { timers.popupDelay = null; showPopup(t.brand, nextLine); }, 500);
  }

  function onWrong(t, node) {
    state.wrongFlips++;
    updateProgress();
    node.classList.add('is-wrong');
    el.wall.classList.remove('quake'); reflow(el.wall); el.wall.classList.add('quake');
    clearTimer('quake');
    timers.quake = setTimeout(() => { el.wall.classList.remove('quake'); timers.quake = null; }, 500);
    Sound.play('wrong', 0.8);
    const real = sectorById[t.brand.sector];
    setPrompt(`<strong>Not this one!</strong> ${esc(t.brand.name)} belongs to ${esc(real.name)}. Remember it!`, 'bad');

    clearTimer('wrong');
    timers.wrong = setTimeout(() => {
      timers.wrong = null;
      t.open = false;
      node.classList.remove('is-open', 'is-wrong');
      state.busy = false;
      if (!state.ended) huntPrompt();
    }, CONFIG.WRONG_SHOW_MS);
  }

  /* -------------------------------------------------------------------
     12. LEARNING POP-UP – PRD 3.6 (longer read + what's left)
     ------------------------------------------------------------------- */
  function showPopup(brand, nextLine) {
    const sector = sectorById[brand.sector];
    el.learnCard.style.setProperty('--sector-color', sector.color);
    el.learnCard.style.setProperty('--popup-ms', `${CONFIG.POPUP_MS}ms`);
    el.learnIcon.src = sector.icon;
    el.learnSector.textContent = sector.name;
    el.learnBrand.textContent = brand.name;
    el.learnDesc.textContent = brand.desc;
    if (brand.logoReady) { el.learnLogo.innerHTML = logoFrame(brand, brand.logoSrc); el.learnLogo.hidden = false; }
    else { el.learnLogo.innerHTML = ''; el.learnLogo.hidden = true; }
    el.learnNext.innerHTML = nextLine || '';
    el.learnTimer.classList.remove('run'); reflow(el.learnTimer); el.learnTimer.classList.add('run');
    el.modal.hidden = false;
    state.popupOpenedAt = now();
    if (CONFIG.PAUSE_TIMER_DURING_POPUP) state.paused = true;
    clearTimer('popup');
    timers.popup = setTimeout(closePopup, CONFIG.POPUP_MS);
  }

  function hidePopup() {
    el.modal.hidden = true;
    el.learnTimer.classList.remove('run');
  }

  function closePopup() {
    clearTimer('popup');
    if (el.modal.hidden) return;
    hidePopup();
    state.paused = false;
    state.lastFrame = now();
    if (state.pendingFinish) { finishGame('complete'); return; }
    if (state.pendingNext) { state.pendingNext = false; beginSector(state.sectorIdx + 1); return; }
    state.busy = false;
    if (state.screen === 'game' && !state.ended) huntPrompt();
  }

  /* -------------------------------------------------------------------
     13. FINISH → reveal the whole wall → RESULT (PRD 3.7 / 3.8 / 3.9)
     ------------------------------------------------------------------- */
  function finishGame(reason) {
    if (state.screen !== 'game' || timers.reveal) return;
    state.ended = true;
    state.busy = true;
    state.phase = 'end';
    state.pendingFinish = false;
    ['game', 'popup', 'popupDelay', 'flip', 'wrong', 'deal', 'intro', 'rumble', 'quake'].forEach(clearTimer);
    hidePopup();
    hideBanner(true);
    el.wall.classList.remove('hunting', 'rumble', 'quake');

    const timeUp = reason === 'timeup';
    if (timeUp) Sound.play('timeup', 0.8);
    el.wallTitle.textContent = 'The whole ONE YOMA family';
    setPrompt(timeUp ? "<strong>Time's up!</strong> Here's where every brand was hiding"
                     : "<strong>All brands found!</strong> Here's the full ONE YOMA family", timeUp ? 'bad' : 'ok');

    state.tiles.forEach((t, i) => {
      const node = tileNode(i);
      if (!node) return;
      node.classList.remove('is-wrong', 'dealing');
      if (!t.locked) node.classList.add('is-open', 'is-revealed');
    });

    timers.reveal = setTimeout(() => { timers.reveal = null; showRecap(timeUp); }, CONFIG.REVEAL_ALL_MS);
  }

  /* FAMILY RECAP – every sector with all of its brands, found ones ticked */
  function showRecap(timeUp) {
    state.recapTimeUp = timeUp;
    $('recap-found').textContent = state.found.size;
    $('recap-total').textContent = roundTarget() || TOTAL_BRANDS;
    $('recap-grid').innerHTML = SECTORS.map((sec, i) => {
      const items = brandsOf(sec.id).map((b) => {
        const got = state.found.has(b.id);
        const mark = b.logoReady ? logoFrame(b, b.logoSrc)
          : `<span class="logo-frame recap-mono"><span class="monogram">${esc(b.mono)}</span></span>`;
        return `<li class="recap-brand ${got ? 'found' : 'missed'}">
            <span class="recap-logo">${mark}${got ? '<i class="recap-badge">✓</i>' : ''}</span>
            <span class="recap-name">${esc(b.name)}</span>${got ? '' : '<small class="recap-todo">Still to discover</small>'}
          </li>`;
      }).join('');
      const n = brandsOf(sec.id).length;
      return `<article class="recap-card" data-cat="${sec.id}" style="--sector-color:${sec.color};--i:${i}">
          <div class="recap-band"><span class="recap-icon"><img src="${sec.icon}" alt=""></span>
            <span class="recap-sector">${esc(sec.name)}</span><span class="recap-count">${n} ${plural(n, 'brand', 'brands')}</span></div>
          <ul class="recap-brands n${n}">${items}</ul>
        </article>`;
    }).join('');

    show('recap');
    Sound.play('correct', 0.5);
    const fill = $('recap-fill');
    fill.style.transition = 'none'; fill.style.transform = 'scaleX(1)'; reflow(fill);
    fill.style.transition = `transform ${CONFIG.RECAP_MS}ms linear`; fill.style.transform = 'scaleX(0)';
    clearTimer('recap');
    timers.recap = setTimeout(() => { timers.recap = null; goResult(); }, CONFIG.RECAP_MS);
  }



  function goResult() {
    if (state.screen !== 'recap') return;
    clearTimer('recap');
    showResult(state.recapTimeUp);
  }

  function showResult(timeUp) {
    const found = state.found.size;
    const wrong = state.wrongFlips;
    const target = roundTarget() || TOTAL_BRANDS;
    const tierId = evaluateTier(state.firstTry || 0, target);
    const tier = TIERS[tierId];
    const r = el.result;

    el.screens.result.dataset.tier = tierId;
    // "Congratulations!" (orange) · "You are a Yoma Navigator" · the scoring ladder with this player's title lit up
    r.eyebrow.textContent = '';
    r.title.innerHTML = `<span class="rz-congrats">Congratulations!</span>`
      + `<span class="rz-status">You are a <b>${esc(tier.label)}</b></span>`;
    $('screen-result').dataset.tier = tierId;
    // medal picture for the title (Discoverer falls back to the Navigator medal if its file is missing)
    const medal = $('result-medal-img');
    if (medal) {
      medal.hidden = false;
      medal.onerror = () => {
        if (!medal.dataset.fallback && tierId === 'discoverer') { medal.dataset.fallback = '1'; medal.src = TIERS.navigator.medal; }
        else medal.hidden = true;
      };
      delete medal.dataset.fallback;
      medal.src = tier.medal;
      medal.classList.remove('pop'); reflow(medal); medal.classList.add('pop');
    }
    const SCORE = { insider: '100%', explorer: '80%+', navigator: 'Under 80%' };
    r.message.innerHTML = ['insider', 'explorer', 'navigator'].map((id) => {
      const t = TIERS[id];
      return `<span class="rz-step${id === tierId ? ' on' : ''}"><i>${t.icon}</i><b>${esc(t.label.replace('Yoma ', ''))}</b><small>${SCORE[id]}</small></span>`;
    }).join('');
    $('result-total').textContent = target;
    r.icon.textContent = tier.icon;
    r.score.textContent = found;
    r.misses.textContent = wrong;
    r.time.textContent = (Math.min(state.elapsedMs, 999000) / 1000).toFixed(1);
    r.timeLabel.textContent = timeUp ? "Time's up" : 'Time';
    r.prize.textContent = `ONE YOMA ${tier.prize}`;
    r.tier.textContent = `${tier.label.toUpperCase()} · ${found}/${target} · ${wrong} MISS${wrong === 1 ? '' : 'ES'}`;
    const d = new Date();
    r.stamp.textContent = `GAME #${String(state.roundNo).padStart(3, '0')} · ${d.toTimeString().slice(0, 8)}`;

    show('result');
    Sound.play('win', tierId === 'insider' ? 1 : 0.7);
    launchConfetti(tier.confetti || 40);                       // everyone gets a celebration
    if (tierId === 'insider') setTimeout(() => { if (state.screen === 'result') launchConfetti(90); }, 1400);   // second burst for the top title
    startIdleCountdown();
  }

  function startIdleCountdown() {
    clearTimer('idle');
    let deadline = now() + CONFIG.RESULT_IDLE_MS;
    const tick = () => {
      const left = Math.max(0, deadline - now());
      el.result.idleSeconds.textContent = Math.ceil(left / 1000);
      el.result.idleFill.style.transform = `scaleX(${left / CONFIG.RESULT_IDLE_MS})`;
      if (left <= 0) goWelcome();
    };
    startIdleCountdown.bump = () => { deadline = now() + CONFIG.RESULT_IDLE_MS; tick(); };
    tick();
    timers.idle = setInterval(tick, 200);
  }
  startIdleCountdown.bump = () => {};

  /* -------------------------------------------------------------------
     14. CONFETTI – fixed pool of nodes, reused (no DOM growth over 10h+)
     ------------------------------------------------------------------- */
  const CONFETTI_COLORS = ['#FFC100', '#FF7300', '#02C2E6', '#235EBD', '#FFD86B', '#0A2A5E', '#FF9A2E'];
  const confettiPool = [];
  (function buildConfetti() {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 110; i++) {
      const c = document.createElement('i');
      c.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      frag.appendChild(c); confettiPool.push(c);
    }
    el.confetti.appendChild(frag);
  })();

  function launchConfetti(count) {
    stopConfetti();
    confettiPool.forEach((c, i) => {
      if (i >= count) { c.style.display = 'none'; return; }
      c.style.display = '';
      c.style.left = `${Math.random() * 1920}px`;
      c.style.setProperty('--dx', `${(Math.random() - 0.5) * 500}px`);
      c.style.setProperty('--rot', `${(Math.random() - 0.5) * 1440}deg`);
      c.style.setProperty('--dur', `${2.4 + Math.random() * 2}s`);
      c.style.setProperty('--delay', `${Math.random() * 0.8}s`);
      c.style.width = `${10 + Math.random() * 10}px`;
    });
    reflow(el.confetti);
    el.confetti.classList.add('go');
    timers.confetti = setTimeout(stopConfetti, 5500);
  }
  function stopConfetti() {
    clearTimer('confetti');
    el.confetti.classList.remove('go');
  }

  /* -------------------------------------------------------------------
     15. INPUT – one delegated, debounced pointer handler for the kiosk
     ------------------------------------------------------------------- */
  function onPointerDown(e) {
    if (Studio.isOpen()) return;                     // staff tool has its own controls
    if (e.isPrimary === false) return;               // ignore extra fingers
    const t = now();
    if (t - state.lastTapAt < CONFIG.TAP_DEBOUNCE_MS) return;
    if (t - state.screenChangedAt < CONFIG.SCREEN_GUARD_MS) return;
    state.lastTapAt = t;
    const target = e.target;

    switch (state.screen) {
      case 'welcome':
        if (target.closest('.wl-logos')) { countLogoTap(); break; }
        if (target.closest('.sound-btn')) {
          CONFIG.SOUND = !CONFIG.SOUND;
          target.closest('.sound-btn').classList.toggle('off', !CONFIG.SOUND);
          if (CONFIG.SOUND) Sound.play('tap');
          break;
        }
        if (target.closest('#btn-fullscreen')) break;  // handled by its own click listener (see FullScreen)
        if (target.closest('#btn-start')) { press('#btn-start'); Sound.play('tap'); goInstructions(); }
        break;

      case 'instructions':
        if (target.closest('#btn-play')) { press('#btn-play'); Sound.play('tap'); startRound(); }
        break;

      case 'category': {
        const card = target.closest('[data-cat]');
        if (card && CONFIG.MANUAL_PICKS > 0) selectCategory(card.dataset.cat);
        break;
      }

      case 'brand': {
        if (state.timeUpOpen) {                       // Time's up pop-up: TRY AGAIN or see the result
          if (t - state.popupOpenedAt < CONFIG.DISCOVERY_MIN_MS) return;
          if (target.closest('#tu-retry')) { press('#tu-retry'); Sound.play('tap'); hideTimeUp(); startRound(); return; }
          if (target.closest('#tu-next'))  { press('#tu-next');  Sound.play('tap'); closeTimeUp(); }
          return;
        }
        if (state.discoveryOpen) {                    // NEXT BRAND, or a tap anywhere once it has been read a moment
          if (t - state.popupOpenedAt < CONFIG.DISCOVERY_MIN_MS) return;
          if (target.closest('#dc-next')) press('#dc-next');
          Sound.play('tap');
          closeDiscovery();
          return;
        }
        const tile = target.closest('[data-brand]');
        if (tile) tapBrand(tile.dataset.brand);
        break;
      }

      case 'game': {
        if (!el.modal.hidden) {                       // tap anywhere to close the pop-up early
          if (t - state.popupOpenedAt > CONFIG.POPUP_MIN_MS) closePopup();
          return;
        }
        if (state.busy || state.ended) return;
        const tile = target.closest('[data-tile]');
        if (tile) flipTile(Number(tile.dataset.tile));
        break;
      }

      case 'recap':
        if (target.closest('#btn-result')) { press('#btn-result'); Sound.play('tap'); goResult(); }
        break;

      case 'result':
        if (target.closest('#btn-restart')) { press('#btn-restart'); Sound.play('tap'); goWelcome(); }
        else startIdleCountdown.bump();               // any touch keeps the result on screen
        break;
    }
  }

  function press(selector) {
    const b = el.stage.querySelector(selector);
    if (!b) return;
    b.classList.add('is-pressed');
    setTimeout(() => b.classList.remove('is-pressed'), 150);
  }

  /* -------------------------------------------------------------------
     16. BOOT
     ------------------------------------------------------------------- */
  // Brand logos: the LOCAL file first (assets/logos/brands/<id>.png / .webp / .jpg / .svg).
  // Internet links are only tried when CONFIG.ONLINE_LOGOS is true. No file → the brand shows its letters.
  const LOCAL_LOGO_DIR = 'assets/logos/brands/';
  const LOCAL_LOGO_TYPES = ['png', 'webp', 'jpg', 'jpeg', 'svg'];
  // Cut the empty white / transparent margin off a logo so every logo fills its box the same way
  // (big margins made Yoma Bank and Yoma Fleet look tiny). Needs a local server such as Live Server;
  // opened straight from the folder the logo is used as it is.
  function trimLogo(img) {
    try {
      const w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) return '';
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
      const d = cx.getImageData(0, 0, w, h).data;
      const ink = (i) => d[i + 3] > 24 && !(d[i] > 236 && d[i + 1] > 236 && d[i + 2] > 236);   // not white, not see-through
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (ink((y * w + x) * 4)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 < 0) return '';
      const m = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04);            // keep a thin breathing space
      x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
      if (x0 === 0 && y0 === 0 && x1 === w - 1 && y1 === h - 1) return '';
      const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
      out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
      return out.toDataURL('image/png');
    } catch (_) { return ''; }
  }

  function loadLogo(b, done) {
    b.logoReady = false;
    b.logoSrc = '';
    b.logoLoading = true;
    const c = logoCfg(b.id);
    // 1st: the exact file named in BRANDS (logo: '…'); then <brand-id>.png/.webp/.jpg/.svg as a backup
    const local = [b.logo, ...LOCAL_LOGO_TYPES.map((ext) => `${LOCAL_LOGO_DIR}${b.id}.${ext}`)]
      .filter(Boolean).map((f) => encodeURI(f));          // file names may contain spaces
    const studioUrl = (logoOverrides[b.id] || {}).url;          // a link typed in the Logo Studio
    const online = CONFIG.ONLINE_LOGOS ? [c.url, ...(c.fallbacks || [])] : (studioUrl ? [studioUrl] : []);
    const sources = [...local, ...online].filter(Boolean);
    const finish = () => { b.logoLoading = false; refreshBrandLogo(b); if (done) done(); };
    const tryNext = (i) => {
      if (i >= sources.length) { finish(); return; }
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      let settled = false;
      const fail = () => { if (settled) return; settled = true; tryNext(i + 1); };
      const t = setTimeout(fail, 8000);                     // a slow link never blocks the next one
      img.onload = () => {
        if (settled) return;
        clearTimeout(t);
        const isSvg = /\.svg(\?|#|$)/i.test(sources[i]);   // SVG logos may report no natural size
        if (isSvg || (img.naturalWidth >= LOGO_MIN_PX && img.naturalHeight >= LOGO_MIN_PX * 0.5)) {
          settled = true; b.logoSrc = trimLogo(img) || sources[i]; b.logoReady = true; finish();
        } else fail();
      };
      img.onerror = () => { clearTimeout(t); fail(); };
      img.src = sources[i];
    };
    tryNext(0);
  }
  function loadLogos(onlyMissing = false) {
    BRANDS.forEach((b) => { if (!onlyMissing || (!b.logoReady && !b.logoLoading)) loadLogo(b); });
  }
  // a logo that arrives late replaces the letters on the brand tile straight away
  function refreshBrandLogo(b) {
    const box = el.br && el.br.grid.querySelector(`[data-brand="${b.id}"] .br-logo`);
    if (box) box.innerHTML = brandMark(b);
  }

  /* -------------------------------------------------------------------
     17. LOGO STUDIO – staff tool to fit every logo without editing code
     Open: press L, or tap the welcome-screen logo 5 times quickly.
     ------------------------------------------------------------------- */
  const Studio = (() => {
    let root = null;
    let open = false;
    const FIELDS = [
      { key: 'zoom', label: 'Size',       min: 0.3, max: 3,  step: 0.05, fmt: (v) => `${Math.round(v * 100)}%` },
      { key: 'x',    label: 'Left/Right', min: -50, max: 50, step: 1,    fmt: (v) => `${v}` },
      { key: 'y',    label: 'Up/Down',    min: -50, max: 50, step: 1,    fmt: (v) => `${v}` },
      { key: 'pad',  label: 'Padding',    min: 0,   max: 40, step: 1,    fmt: (v) => `${v}px` },
    ];

    function setOverride(id, key, value) {
      const base = { ...LOGO_DEFAULTS, ...(LOGOS[id] || {}) };
      logoOverrides[id] = { ...(logoOverrides[id] || {}) };
      if (String(base[key]) === String(value)) delete logoOverrides[id][key];
      else logoOverrides[id][key] = value;
      if (!Object.keys(logoOverrides[id]).length) delete logoOverrides[id];
      saveOverrides();
    }

    function previewHTML(b) {
      const c = logoCfg(b.id);
      const inner = b.logoReady
        ? logoFrame(b, b.logoSrc)
        : `<span class="logo-frame studio-missing" style="${logoFrameStyle(c)}"><span>No logo file yet<br><small>assets/logos/brands/${esc(b.id)}.png</small><br><b>${esc(b.mono)}</b></span></span>`;
      return `<div class="studio-tile"><span class="brand-mark">${inner}</span><span class="brand-name">${esc(b.name)}</span></div>`;
    }

    function rowHTML(b) {
      const c = logoCfg(b.id);
      const sliders = FIELDS.map((f) => `
        <label class="studio-field"><span>${f.label}</span>
          <input type="range" data-id="${b.id}" data-key="${f.key}" min="${f.min}" max="${f.max}" step="${f.step}" value="${c[f.key]}">
          <output>${f.fmt(Number(c[f.key]))}</output></label>`).join('');
      return `<section class="studio-row" data-row="${b.id}">
          <div class="studio-preview" data-preview="${b.id}">${previewHTML(b)}</div>
          <div class="studio-controls">
            ${sliders}
            <div class="studio-line">
              <div class="studio-seg" role="group" aria-label="Fit">
                <button type="button" data-id="${b.id}" data-fit="contain" class="${c.fit === 'contain' ? 'on' : ''}">Fit whole logo</button>
                <button type="button" data-id="${b.id}" data-fit="cover" class="${c.fit === 'cover' ? 'on' : ''}">Fill frame</button>
              </div>
              <label class="studio-color">Background <input type="color" data-id="${b.id}" data-key="bg" value="${c.bg}"></label>
              <button type="button" class="studio-reset" data-reset="${b.id}">Reset</button>
            </div>
            <input class="studio-url" type="text" data-id="${b.id}" data-key="url" value="${esc(c.url)}" placeholder="Paste logo image link (https://…)">
          </div>
        </section>`;
    }

    function build() {
      root = document.createElement('div');
      root.className = 'studio';
      root.innerHTML = `
        <div class="studio-panel">
          <header class="studio-head">
            <div><h2>Logo Studio</h2><p>Adjust how each logo sits on its tile. Changes save on this kiosk automatically.</p></div>
            <div class="studio-actions">
              <button type="button" data-act="copy">Copy settings</button>
              <button type="button" data-act="resetall">Reset all</button>
              <button type="button" data-act="close" class="primary">Done</button>
            </div>
          </header>
          <div class="studio-grid"></div>
          <div class="studio-export" hidden>
            <p>Paste this over the <b>const LOGOS = { … };</b> block in game.js to make the settings permanent:</p>
            <textarea readonly></textarea>
            <button type="button" data-act="closeexport">Close</button>
          </div>
        </div>`;
      el.stage.appendChild(root);
      root.addEventListener('input', onInput);
      root.addEventListener('change', onChange);
      root.addEventListener('click', onClick);
    }

    function renderRows() {
      root.querySelector('.studio-grid').innerHTML = BRANDS.map(rowHTML).join('');
    }
    function refreshPreview(id) {
      const b = BRANDS.find((x) => x.id === id);
      const box = root.querySelector(`[data-preview="${id}"]`);
      if (b && box) box.innerHTML = previewHTML(b);
    }
    function refreshRow(id) {
      const b = BRANDS.find((x) => x.id === id);
      const row = root.querySelector(`[data-row="${id}"]`);
      if (b && row) row.outerHTML = rowHTML(b);
    }

    function onInput(e) {
      const t = e.target;
      if (!t.dataset.id || t.type === 'text') return;
      const { id, key } = t.dataset;
      const value = key === 'bg' ? t.value : Number(t.value);
      setOverride(id, key, value);
      const f = FIELDS.find((x) => x.key === key);
      if (f) t.nextElementSibling.textContent = f.fmt(value);
      refreshPreview(id);
    }
    function onChange(e) {
      const t = e.target;
      if (t.dataset.key !== 'url') return;
      const id = t.dataset.id;
      setOverride(id, 'url', t.value.trim());
      const b = BRANDS.find((x) => x.id === id);
      loadLogo(b, () => refreshPreview(id));
      refreshPreview(id);
    }
    function onClick(e) {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.fit) {
        setOverride(t.dataset.id, 'fit', t.dataset.fit);
        t.parentElement.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === t));
        refreshPreview(t.dataset.id);
      } else if (t.dataset.reset) {
        const id = t.dataset.reset;
        const urlChanged = logoOverrides[id] && 'url' in logoOverrides[id];
        delete logoOverrides[id]; saveOverrides();
        if (urlChanged) loadLogo(BRANDS.find((x) => x.id === id), () => refreshRow(id));
        refreshRow(id);
      } else if (t.dataset.act === 'resetall') {
        const urlChanged = Object.values(logoOverrides).some((o) => 'url' in o);
        logoOverrides = {}; saveOverrides();
        if (urlChanged) BRANDS.forEach((b) => loadLogo(b, () => refreshRow(b.id)));
        renderRows();
      } else if (t.dataset.act === 'copy') {
        exportSettings();
      } else if (t.dataset.act === 'closeexport') {
        root.querySelector('.studio-export').hidden = true;
      } else if (t.dataset.act === 'close') {
        hide();
      }
    }

    function exportSettings() {
      const keys = ['url', 'fit', 'zoom', 'x', 'y', 'pad', 'bg'];
      const lines = BRANDS.map((b) => {
        const c = logoCfg(b.id);
        const parts = keys.filter((k) => k === 'url' || String(c[k]) !== String(LOGO_DEFAULTS[k]))
          .map((k) => `${k}: ${typeof c[k] === 'number' ? c[k] : `'${String(c[k]).replace(/'/g, "\\'")}'`}`);
        if (c.fallbacks && c.fallbacks.length) parts.push(`fallbacks: ${JSON.stringify(c.fallbacks).replace(/"/g, "'")}`);
        return `    '${b.id}': { ${parts.join(', ')} },`;
      });
      const text = `  const LOGOS = {\n${lines.join('\n')}\n  };`;
      const box = root.querySelector('.studio-export');
      const ta = box.querySelector('textarea');
      ta.value = text;
      box.hidden = false;
      ta.focus(); ta.select();
      try { navigator.clipboard && navigator.clipboard.writeText(text).catch(() => {}); } catch (_) { /* manual copy */ }
    }

    function show() {
      if (!root) build();
      renderRows();
      root.classList.add('open');
      open = true;
    }
    function hide() {
      if (!root) return;
      root.classList.remove('open');
      root.querySelector('.studio-export').hidden = true;
      open = false;
      // apply the new settings to anything already on screen
      if (state.screen === 'game' && el.wall.children.length) {
        state.tiles.forEach((t, i) => {
          if (t.kind !== 'brand') return;
          const mark = tileNode(i)?.querySelector('.brand-mark');
          if (mark) mark.innerHTML = brandMark(t.brand);
        });
      }
    }
    return { show, hide, isOpen: () => open };
  })();

  // 5 quick taps on the welcome logo opens the studio (touch kiosks have no keyboard)
  let logoTaps = [];
  function countLogoTap() {
    const t = now();
    logoTaps = logoTaps.filter((x) => t - x < 3000);
    logoTaps.push(t);
    if (logoTaps.length >= 5) { logoTaps = []; Studio.show(); }
  }

  function boot() {
    loadLogos();
    renderWelcomeHoneycomb();
    renderPips();
    renderCategoryPips();
    document.querySelectorAll('[data-brandcount]').forEach((n) => { n.textContent = TOTAL_BRANDS; });
    el.timerRing.style.strokeDasharray = RING_LEN.toFixed(2);
    el.cat.timers.forEach((t) => { t.querySelector('.cg-ring-fg').style.strokeDasharray = CG_RING_LEN.toFixed(2); });
    fitStage();
    window.addEventListener('resize', fitStage);
    FullScreen.init();
    document.addEventListener('pointerdown', onPointerDown, { passive: true });

    // Kiosk hardening
    ['contextmenu', 'dragstart', 'selectstart', 'gesturestart', 'dblclick'].forEach((ev) =>
      document.addEventListener(ev, (e) => { if (!(e.target.closest && e.target.closest('.studio'))) e.preventDefault(); }));
    document.addEventListener('keydown', (e) => {
      const typing = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
      if (e.key === 'Escape') { if (Studio.isOpen()) Studio.hide(); else goWelcome(); return; }   // staff shortcut
      if (typing) return;
      if (e.key === 'm' || e.key === 'M') CONFIG.SOUND = !CONFIG.SOUND;  // mute toggle
      if (e.key === 'l' || e.key === 'L') { if (Studio.isOpen()) Studio.hide(); else Studio.show(); } // logo studio
    });

    // Small debug hook for testing (harmless in production)
    window.__ONE_YOMA__ = { CONFIG, state, BRANDS, SECTORS, finishGame, endRound, goCategory, renderCategories, tapBrand, goWelcome, evaluateTier, Studio, logoCfg };
    show('welcome');
  }

  boot();
})();
