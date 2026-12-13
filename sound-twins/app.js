/* Sound Twins. Audio is the owner's own recordings only (audio/words/<word>.mp3); no computer speech. */
(function () {
'use strict';

const SETS = window.SOUND_TWINS_SETS;
const ROUND = 10;
const clipUrl = w => '../audio/words/' + encodeURIComponent(w) + '.mp3';
/* storage (optional) */
const store = {
  get(k, d) { try { const v = localStorage.getItem('st.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('st.' + k, JSON.stringify(v)); } catch (e) {} }
};
const best = store.get('best', {});

/* audio: your recordings only */
let seq = 0, curAudio = null;
const player = new Audio(); player.preload = 'auto';
function stop() { seq++; if (curAudio) { try { curAudio.pause(); } catch (e) {} curAudio = null; } talking(false); }
function playClip(w) {
  return new Promise(res => {
    const a = player; a.src = clipUrl(w); curAudio = a;   // one reused element, so iPhone keeps it unlocked after the first tap
    let done = false; const fin = ok => { if (!done) { done = true; a.onended = a.onerror = null; res(ok); } };
    a.onended = () => fin(true); a.onerror = () => fin(false); setTimeout(() => fin(true), 4000);
    try { a.currentTime = 0; } catch (e) {}
    const pr = a.play(); if (pr && pr.catch) pr.catch(() => fin(false));
  });
}
function say(text) { return playClip(text); }
async function sayWord(w) { stop(); const my = seq; talking(true); await say(w); if (my === seq) { talking(false); return true; } return false; }
// after a correct answer: play a word, then move on. Any replay tap restarts this, so the game never gets stuck.
async function hearThenAdvance(w) {
  const g = game, qi = game.i;
  if (!(await sayWord(w))) return;          // interrupted by another tap; that tap takes over
  const my = seq;
  await wait(700);
  if (my !== seq || game !== g || game.i !== qi || view.screen !== 'play') return;
  next();
}
function talking(on) { const s = document.querySelector('.speaker'); if (s) s.classList.toggle('talking', on); }

let actx = null;
function tone(notes, type, vol) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    let t = actx.currentTime;
    notes.forEach(([f, d]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.8;
    });
  } catch (e) {}
}
const ding = () => tone([[784, .13], [1175, .22]], 'sine', .22);
const buzz = () => tone([[196, .18], [165, .2]], 'triangle', .18);
const wait = ms => new Promise(r => setTimeout(r, ms));

/* helpers */
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
// wrap the part of word w that differs from its partner o
function mark(w, o) {
  let i = 0; while (i < w.length && i < o.length && w[i] === o[i]) i++;
  let j = 0; while (j < w.length - i && j < o.length - i && w[w.length - 1 - j] === o[o.length - 1 - j]) j++;
  return esc(w.slice(0, i)) + '<span class="hl">' + esc(w.slice(i, w.length - j)) + '</span>' + esc(w.slice(w.length - j));
}
// Five-star rating: half a star for every correct answer (10 correct = 5 stars).
const starText = score => (score / 2) + ' of 5 stars';
// best result as stars on a group button; faded stars if the group hasn't been played
const bestStars = id => `<span class="best" aria-label="${best[id] != null ? 'Best: ' + starText(best[id]) : 'Not played yet'}">${stars(best[id] || 0)}</span>`;
// score = number of correct answers; each star is full, half or empty
function stars(score) {
  let h = '';
  for (let i = 0; i < 5; i++) {
    const halves = Math.max(0, Math.min(2, score - i * 2));
    h += halves === 2 ? '<span class="star">⭐</span>'
       : halves === 1 ? '<span class="star half"><span class="off">⭐</span><span class="fill">⭐</span></span>'
       : '<span class="star off">⭐</span>';
  }
  return h;
}

function makeRound(setId) {
  const pool = setId === 'mix' ? [].concat(...SETS.map(s => s.pairs)) : SETS.find(s => s.id === setId).pairs;
  let list = [];
  while (list.length < ROUND) list = list.concat(shuffle(pool));
  list = list.slice(0, ROUND);
  for (let i = 1; i < list.length; i++) if (list[i] === list[i - 1]) { const k = (i + 1) % list.length; [list[i], list[k]] = [list[k], list[i]]; }
  return list.map(p => ({ pair: shuffle(p), target: p[Math.random() < .5 ? 0 : 1], result: null }));
}

/* state */
const view = { screen:'home' };
let game = null;
const app = document.getElementById('app');

function render() {
  app.innerHTML = view.screen === 'home' ? homeHtml() : view.screen === 'play' ? playHtml() : resultHtml();
}

function homeHtml() {
  return `
  <a class="back" href="../">← All games</a>
  <div class="title">
    <h1><span class="en">Sound Twins</span></h1>
    <p>Listen and choose the word you hear.</p>
  </div>
  <div class="sets">
    <button class="stk set mix" data-act="start" data-id="mix">
      <span class="pair">Mix them all</span>
      <span class="sub">Practice every sound together</span>
      ${bestStars('mix')}
    </button>
    ${SETS.map(s => `
      <button class="stk set" data-act="start" data-id="${s.id}">
        <span class="pair">${esc(s.pair)}</span>
        <span class="sub">${s.sub}</span>
        <span class="ex">${s.pairs.slice(0, 2).map(p => esc(p.join('/'))).join(', ')}</span>
        ${bestStars(s.id)}
      </button>`).join('')}
  </div>`;
}

function playHtml() {
  const q = game.items[game.i];
  const answered = q.result != null;
  const label = game.setId === 'mix' ? 'Mix' : SETS.find(s => s.id === game.setId).pair;
  const cls = w => {
    if (!answered) return '';
    if (w === q.target) return q.result === 'ok' ? 'right' : 'right reveal';
    if (w === q.tapped) return 'wrong';
    return '';
  };
  return `
  <div class="top">
    <button class="stk icon" data-act="home" aria-label="Home">✕</button>
    <div class="dots" aria-label="Question ${game.i + 1} of ${ROUND}">${game.items.map((it, k) => `<i class="${it.result || (k === game.i ? 'now' : '')}"></i>`).join('')}</div>
    <span class="tag en">${esc(label)}</span>
  </div>
  <div class="play">
    <button class="stk speaker" data-act="replay" aria-label="Listen again">🔊</button>
    <div class="hint">${answered ? 'Tap a word to hear it' : 'Tap to listen again'}</div>
    <div class="words">
      ${q.pair.map((w, k) => `<button class="stk word ${cls(w)}" data-act="pick" data-w="${esc(w)}"><span>${answered ? mark(w, q.pair[1 - k]) : esc(w)}</span></button>`).join('')}
    </div>
    <div class="feedback">
      ${answered && q.result === 'no' ? `<p>The word was <span class="en">${esc(q.target)}</span></p><button class="stk go" data-act="next">Next →</button>` : ''}
      ${answered && q.result === 'ok' ? '<p>Correct!</p>' : ''}
    </div>
  </div>`;
}

function resultHtml() {
  const n = game.score;
  const missed = game.items.filter(it => it.result === 'no');
  const seen = new Set(); const uniq = missed.filter(it => { const k = it.pair.slice().sort().join('/'); if (seen.has(k)) return false; seen.add(k); return true; });
  return `
  <div class="result">
    <div class="stars" aria-label="${starText(n)}">${stars(n)}</div>
    <h2>${n >= 9 ? 'Amazing!' : n >= 7 ? 'Great job!' : 'Try again!'}</h2>
    <p>${n} / ${ROUND} correct</p>
    ${uniq.length ? `<p>Tap to hear these words again:</p>
      <div class="missed">${uniq.map(it => it.pair.map(w => `<button class="stk" data-act="hear" data-w="${esc(w)}">${esc(w)}</button>`).join('')).join('<span style="align-self:center">·</span>')}</div>` : ''}
    <div class="row">
      <button class="stk btn go" data-act="again">Play again</button>
      <button class="stk btn" data-act="home">Pick another</button>
    </div>
  </div>`;
}

/* flow */
function start(setId) {
  stop();
  game = { setId, items: makeRound(setId), i: 0, score: 0, busy: false };
  view.screen = 'play'; render(); window.scrollTo(0, 0);
  ask(true);
}
async function ask(immediate) {
  stop(); const my = seq;
  if (!immediate) { await wait(350); if (my !== seq) return; }
  talking(true);
  await say(game.items[game.i].target);
  if (my === seq) talking(false);
}
async function pick(w) {
  const q = game.items[game.i];
  if (q.result === 'ok') { hearThenAdvance(w); return; }
  if (q.result != null) { sayWord(w); return; }      // after a wrong answer: tap to compare
  if (game.busy) return;
  q.tapped = w;
  if (w === q.target) {
    q.result = 'ok'; game.score++;
    ding(); render();
    stop(); const my = seq;
    await wait(300); if (my !== seq) return;
    hearThenAdvance(q.target);
  } else {
    q.result = 'no';
    buzz(); render();
    stop(); const my = seq;
    await wait(500); if (my !== seq) return;
    talking(true); await say(q.target); if (my === seq) talking(false);
  }
}
function next() {
  game.busy = false;
  if (game.i < ROUND - 1) { game.i++; render(); ask(false); }
  else {
    stop();
    if (best[game.setId] == null || game.score > best[game.setId]) { best[game.setId] = game.score; store.set('best', best); }
    view.screen = 'result'; render();
    tone([[659, .12], [784, .12], [1047, .3]], 'sine', .2);
  }
}

app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  switch (b.dataset.act) {
    case 'start': start(b.dataset.id); break;
    case 'again': start(game.setId); break;
    case 'home': stop(); view.screen = 'home'; render(); break;
    case 'replay': { const q = game.items[game.i]; if (q.result === 'ok') hearThenAdvance(q.target); else sayWord(q.target); break; }
    case 'pick': pick(b.dataset.w); break;
    case 'next': next(); break;
    case 'hear': sayWord(b.dataset.w); break;
  }
});
render();
})();
