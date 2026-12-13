# Phonics Games

Listening and phonics games that help young Mandarin speakers in Taiwan learn American English sounds. The games are aimed at 1st graders and also work for K–6.

**Play:** https://nsbacho.github.io/phonics-games/

## Games

### Sound Twins Practice
The child picks a sound group and sees its word pairs, with the differing letter highlighted. Tapping a word plays it. There is no scoring.

### Sound Twins Quiz
The child hears one word and taps which of two look-alike words it was, such as man/men, pin/bin or sin/sing. There are 9 sound groups plus an all-mixed option. Each round has 10 questions. A right answer plays a chime and moves on automatically. A wrong answer shows the correct word with the differing letter highlighted, and the child can tap both words to hear the difference.

All audio is recordings of a real voice, not computer speech.
### Hungry Frog
The child hears a word and taps one of two flies. The frog's tongue grabs it: the right word gets a happy burp and the streak grows, the wrong word makes the frog fall into the water and ends the run. The longest streak is saved on the device. Word pairs come from all Sound Twins groups.

## Project layout

```
index.html            Home page linking to each game
sound-twins-practice/ Sound Twins Practice (index.html, styles.css, app.js)
sound-twins/          Sound Twins Quiz (index.html, styles.css, app.js)
frog/                 Hungry Frog (index.html, styles.css, app.js)
data/pairs.js         Word pairs used by both Sound Twins pages
audio/words/          One recording per word: <word>.mp3
tools/                Scripts for processing new recordings
```

Everything is plain HTML, CSS and JavaScript with no build step. GitHub Pages serves the files as they are.

## Running it locally

Browsers block audio loading from `file://` pages in some cases, so serve the folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Recording words

1. Record each take in a quiet room with soft surroundings. Use iPhone Voice Memos with Settings → Apps → Voice Memos → Audio Quality set to **Lossless**, and don't use "Enhance Recording".
2. Hold the phone about 15 cm from your mouth, slightly to the side.
3. Read the words of one take in order (see `tools/takes.json`), one at a time, with at least a 1-second pause between words.
4. Say final consonants clearly without adding a vowel ("mad", not "mad-uh"). Don't add a hard g after ng ("sing", not "sing-g").
5. If you make a mistake, redo the whole take.

Name the files `take1`, `take2`, … in recording order and process them:

```
python3 tools/process_takes.py path/to/takes
```

The script checks that each take has the right number of words, cleans and levels the audio, and writes `audio/words/<word>.mp3`. Use `--only 3,5` to redo just some takes. It needs `ffmpeg` and `numpy`.

To add words, add their pairs to `data/pairs.js` and add the words to a new take in `tools/takes.json`.
