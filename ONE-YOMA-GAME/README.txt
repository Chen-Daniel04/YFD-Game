ONE YOMA – MATCH & DISCOVER  ·  Prototype v2.0 (Flip Wall)
=====================================================

An offline HTML5 touchscreen game. It has no internet, server or database dependency.

HOW TO RUN (Windows 11 touch kiosk)
-----------------------------------
1. Copy the whole ONE-YOMA-GAME folder to the kiosk (e.g. C:\ONE-YOMA-GAME).
2. Quick test: double-click index.html (opens in Chrome / Edge).
3. Full-screen kiosk mode – create a desktop shortcut with this target:

   Chrome:
   "C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk --autoplay-policy=no-user-gesture-required --disable-pinch --overscroll-history-navigation=0 "file:///C:/ONE-YOMA-GAME/index.html"

   Edge:
   "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --kiosk "file:///C:/ONE-YOMA-GAME/index.html" --edge-kiosk-type=fullscreen

   Exit kiosk mode with Alt+F4.

STAFF SHORTCUTS (keyboard)
--------------------------
  Esc  – return to the Welcome screen immediately
  M    – mute / unmute sound

The game is designed for 1920x1080 and scales automatically to any screen size.

FILES
-----
  index.html          Screens: Welcome, Instructions, Game, Result, Learning pop-up
  style.css           Layout, brand colours, animations
  game.js             Game engine. All settings and content are at the TOP of this file
  assets/logos/       Yoma Strategic Holdings logo (+ brand logos when supplied)
  assets/sectors/     Six business-sector icons (SVG)
  assets/backgrounds/ ONE YOMA Family Day photos
  assets/sounds/      correct, wrong, tick, tap, win, timeup (WAV)

HOW THE GAME WORKS (v2 – Flip Wall)
-----------------------------------
  1. Choose a business sector (left column).
  2. Flip a tile on the 12-tile wall to find a brand from that sector.
     Right brand  -> match, tile + sector lock, learning pop-up (2s).
     Wrong brand  -> tile shows its real sector, then flips back. Remember it!
     ONE YOMA bonus tile -> +5 seconds.
  3. Match all 6 sectors within 60 seconds.
  At the end the whole wall flips open so every visitor sees all 10 brands.
  All 10 brands appear in every round; the tile layout is reshuffled and never
  repeats in consecutive rounds.

CHANGING SETTINGS (game.js → CONFIG)
-----------------------------------
  GAME_SECONDS              60     Game length
  POPUP_MS                  2000   Learning pop-up duration
  PAUSE_TIMER_DURING_POPUP  true   Clock pauses while the 2s pop-up shows (set false
                                   if the timer should keep running – the PRD is silent)
  RESULT_IDLE_MS            12000  Auto-return to Welcome from the Result screen
  INSTRUCTIONS_IDLE_MS      45000  Safety reset if a visitor walks away on Instructions
  BONUS_TILES / BONUS_SECONDS  2 / 5  Bonus tiles on the wall and seconds each one adds
  GOLD_MAX_WRONG_FLIPS      4      Gold needs all 6 sectors with this many wrong flips or fewer
  SILVER_MIN_SECTORS        4      Silver from this many sectors matched
  WRONG_SHOW_MS             1300   How long a wrong tile stays open before flipping back

ADDING OFFICIAL BRAND LOGOS
---------------------------
Brand cards currently show clean monograms (YL, KFC, YB …). To use real logos:
  1. Save the approved logo as PNG/SVG in assets/logos/  (e.g. yoma-land.png)
  2. In game.js → BRANDS, set  logo: 'assets/logos/yoma-land.png'
Leaving logo empty falls back to the monogram, so a missing file never breaks the game.

CONTENT TO VERIFY BEFORE DEPLOYMENT (PRD 2.1)
--------------------------------------------
Brand names, sector classifications and the one-sentence descriptions in game.js → BRANDS
are draft copy and must be checked against the approved Yoma Group brand portfolio.

SCORING (adapted for the Flip Wall)
-----------------------------------
  Gold Winner    – all 6 sectors with ≤ 4 wrong flips   – ONE YOMA Champion Gift
  Silver Winner  – 4–5 sectors, or 6 with more flips    – Silver Tier Gift
  Participation  – 1–3 sectors                          – Exhibition Souvenir
  Try Again      – 0 sectors                            – Thank You Card
The claim box shows tier, sectors, wrong flips, a game number and finish time for staff.
