# Notes for working on this project

## Audience and purpose
- Learners: young Mandarin speakers in Taiwan, mainly 1st grade (K–6 also). They learn 注音, not pinyin.
- Goal: American English phonics, especially the sound contrasts Mandarin speakers confuse.
- Used at home, by the child alone, on a phone, tablet or laptop browser.

## Conventions
- Plain HTML, CSS and JavaScript. No build step, no framework, no npm dependencies. GitHub Pages serves the repo root.
- Each game lives in its own folder with `index.html`, `styles.css`, `app.js`. Shared data goes in `data/`.
- All text is in English, kept short and simple for young learners (the owner asked for no Chinese in the app).
- English words are set in the Andika font (single-story a and g, made for early readers). UI text uses Lexend.
- Theme "Calm and clean" with "Gradient glow": white cards with soft indigo shadows on a faintly tinted page, indigo-to-violet gradients (#4F46E5 to #A855F7) on titles and main buttons, no heavy outlines.
- Audio is the owner's own recordings only, one file per word at `audio/words/<word>.mp3`. Do not add computer speech (Web Speech API or TTS). Every word used in a game must have a recording.
- Use one reused `Audio` element for playback, so iPhone keeps it unlocked after the first tap.
- Progress is stored in `localStorage` under `st.*` keys. There is no backend.
- Big tap targets, no typing, no reading needed to navigate. Rounds are short (about 10 items).

## Audio pipeline
`tools/process_takes.py` splits takes on silence, checks word counts against `tools/takes.json`, filters rumble (80 Hz high-pass, light `afftdn`), trims, levels to -18 LUFS and writes 80 kbps mono MP3s. The original takes are not stored in the repo.

## Current state (December 2026)
- Sound Twins Practice (`sound-twins-practice/`): pick a group, tap words to hear them; no scoring.
- Sound Twins Quiz (`sound-twins/`): 9 groups, 53 pairs, 74 recorded words.
- Hungry Frog (`frog/`): endless streak game on all Sound Twins pairs; tap the heard word, wrong word ends the run; best streak in `st.frogBest`. Wrong answer: frog falls into the water. Right answer shows the word "BURP!" with no burp sound (owner's request). Gulp and splash are Web Audio sound effects (not speech).
- Groups: a/e, e/i, a/u, o/u (short vowels); b/p, b/d, l/n (first sound); d/t, n/ng (last sound).
- Recordings are from the second session (Nov 2, 2026), made in Voice Memos at 64 kbps compressed rather than Lossless.

## Next
- Gamified practice is the next feature; its plan is still to be worked out.

## Planned ideas (not approved yet)
### More word pairs (75 pairs, 115 new words)
Possibly unfamiliar for kids: lad, kin, wit, hem, pug, cob, rot, mass, lice.
- a/e: bat/bet, mat/met, lad/led, lag/leg, sand/send, band/bend
- e/i: led/lid, bet/bit, wet/wit, hem/him, bell/bill, well/will, fell/fill
- a/u: mad/mud, rag/rug, cab/cub, tab/tub, ham/hum, bad/bud
- o/u: cop/cup, hog/hug, lock/luck, dock/duck, cob/cub, doll/dull
- b/p: bug/pug, bath/path, bear/pear, beach/peach, bush/push
- b/d: bark/dark, bash/dash, bump/dump, bent/dent
- d/t: pad/pat, kid/kit, rod/rot, seed/seat, feed/feet, need/neat
- n/ng: thin/thing, fan/fang, run/rung, kin/king
- l/n: light/night, low/no, lice/nice
- New, short i / long ee: ship/sheep, sit/seat, fit/feet, bit/beat, hit/heat, chip/cheap, fill/feel
- New, final g/k: bag/back, pig/pick, dog/dock, tag/tack, rag/rack, log/lock
- New, v/w: vet/wet, vest/west, vent/went
- New, r/l: rock/lock, red/led, rip/lip, right/light, rake/lake, road/load
- New, th/s: thin/sin, think/sink, thick/sick, math/mass, path/pass, mouth/mouse

### Three sections for Sound Twins
A home screen with three choices, each opening its own group picker:
1. Short vowels and consonants: the current game.
2. Long vowels (long–long pairs). Mandarin has similar sounds (ei, ai, ou), so this mostly trains reading the spellings.
   - long a/i: bake/bike, lake/like, tame/time, lane/line, pale/pile, wade/wide
   - long a/e: sail/seal, mail/meal, fail/feel, pail/peel, wait/wheat
   - long i/o: ride/rode, mile/mole, dime/dome, pile/pole
   - long o/oo: boat/boot, coal/cool, rode/rude, pole/pool, tone/tune
3. Short vs long, likely the most valuable section for these learners.
   - Silent e: cap/cape, tap/tape, man/mane, kit/kite, pin/pine, bit/bite, hop/hope, not/note, rob/robe, cub/cube, cut/cute, tub/tube
   - short i / long ee: ship/sheep, sit/seat, fit/feet, hit/heat, chip/cheap
   - short e / long a: wet/wait, let/late, get/gate, pen/pain, men/main
   - short oo / long oo: full/fool, pull/pool (needs more pairs)

Open questions: which new groups to add to section 1; silent-e only or also vowel teams in section 2; whether to wait for one full recording session before building.

### Parked
An earlier, larger app (letter sounds, blending, word building, parent settings) was judged too complicated. Also parked: parent dashboard, adaptive review of missed contrasts, spoken Mandarin instructions, speech recognition.
