ONE YOMA – MATCH & DISCOVER  ·  Yoma Family Day kiosk game
==========================================================

An offline HTML5 touchscreen game (1920 x 1080, scales to any screen).
It needs no server and no database.

HOW TO RUN
----------
  Easiest:     open the folder in VS Code and use Live Server (127.0.0.1:5500/index.html).
               This is recommended: logos are auto-trimmed so they fit their boxes evenly.
  Also works:  double-click index.html (logos are then shown as they are, untrimmed).
  On the day:  tap FULL SCREEN on the start screen, or launch Chrome in kiosk mode:
               chrome.exe --kiosk "file:///C:/ONE-YOMA-GAME/index.html"

GAME FLOW
---------
  Start → How to Play → 3 business sectors are shuffled → 3 rounds (40s / 30s / 20s)
  → Meet the ONE YOMA Family → Result (Insider / Explorer / Navigator)
  Round 1 is always Financial Services or F & B. A wrong tap costs 5 seconds.
  Titles: 100% first-try = Yoma Insider · 80%+ = Yoma Explorer · everyone else = Yoma Navigator.

STAFF SHORTCUTS
---------------
  L    Logo Studio (adjust size / position of each brand logo; Reset puts a logo back)
       (or tap the start-screen logo 5 times quickly)
  M    mute / unmute
  Esc  back to the start screen

FOLDERS
-------
  index.html, style.css, game.js   the game (all settings are at the top of game.js → CONFIG)
  assets/fonts/                    Inter fonts (work offline)
  assets/logos/                    yoma-group.png, yoma-group-light.png, yoma-wing.png
  assets/logos/brands/             ★ PUT YOUR BRAND LOGO FILES HERE (see below)
  assets/sectors/                  white line icons (start-screen hexagons)
  assets/sectors/3d-icons/         3-D style sector icons used on every other screen
  assets/medals/                   yoma-insider.png, yoma-explorer.png, yoma-navigator.png
  assets/sounds/                   tap, correct, wrong, tick, win, timeup

BRAND LOGOS (not included – copy them from your other device)
-------------------------------------------------------------
Save them in assets/logos/brands/ with exactly these names:
  Yoma Land ............ yoma-land.png
  KFC .................. kfc.jpg
  YKKO ................. YKKO-Logo.png
  Yoma Bank ............ yoma-bank.jpg
  Wave Money ........... wave-money.png
  Yoma Fleet ........... Yoma Fleet.png
  Pun Hlaing Hospitals . Pun Hlaing Hospitals.png
  Yoma Motors .......... YOMA Motors.jpg
  Memories Group ....... Memories Group.png
A missing logo shows the brand's letters instead – the game never breaks.
To use a different file name, edit that brand's  logo: '…'  line in game.js → BRANDS.
