/* Hungry Frog: the child hears a word and taps one of two flies. The frog's tongue grabs it.
   Right word: the frog gulps it down, smiles and burps, and the streak grows.
   Wrong word: the frog wobbles and falls off its lily pad into the water, and the run is over. The longest streak is saved.
   Audio is the owner's own recordings only (audio/words/<word>.mp3); no computer speech.
   The burp, gulp and splash are simple sound effects made with Web Audio, not speech. */
(function () {
'use strict';

const SETS = window.SOUND_TWINS_SETS;
// every distinct pair from every group
const PAIRS = (() => {
  const seen = new Set(), out = [];
  SETS.forEach(s => s.pairs.forEach(p => { const k = p.slice().sort().join('/'); if (!seen.has(k)) { seen.add(k); out.push(p); } }));
  return out;
})();

const store = {
  get(k, d) { try { const v = localStorage.getItem('st.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('st.' + k, JSON.stringify(v)); } catch (e) {} }
};
let best = store.get('frogBest', 0);

/* ---------- audio: recordings ---------- */
const clipUrl = w => '../audio/words/' + encodeURIComponent(w) + '.mp3';
const player = new Audio(); player.preload = 'auto';   // one reused element, so iPhone keeps it unlocked after the first tap
let seq = 0;
function stopWord() { seq++; try { player.pause(); } catch (e) {} talking(false); }
function playWord(w) {
  stopWord(); const my = seq;
  return new Promise(res => {
    let done = false; const fin = () => { if (!done) { done = true; if (my === seq) talking(false); res(); } };
    player.onended = fin; player.onerror = fin; setTimeout(fin, 4000);
    player.src = clipUrl(w);
    try { player.currentTime = 0; } catch (e) {}
    talking(true);
    const pr = player.play(); if (pr && pr.catch) pr.catch(fin);
  });
}
function talking(on) { const s = document.querySelector('.speaker'); if (s) s.classList.toggle('talking', on); }

/* ---------- audio: sound effects ---------- */
let actx = null;
function ctx() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {}
  return actx;
}
function gulp() {
  const c = ctx(); if (!c) return;
  const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(140, t + .16);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .18);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + .2);
}
function burp() {
  const c = ctx(); if (!c) return;
  const t = c.currentTime + .05, d = .55;
  const o = c.createOscillator(), lfo = c.createOscillator(), lfoGain = c.createGain(), g = c.createGain(), f = c.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(105, t); o.frequency.linearRampToValueAtTime(70, t + d);
  lfo.frequency.value = 28; lfoGain.gain.value = .12;            // the rattle
  f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 6;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .04); g.gain.setValueAtTime(.3, t + d * .6); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  lfo.connect(lfoGain).connect(g.gain);
  o.connect(f).connect(g).connect(c.destination);
  o.start(t); lfo.start(t); o.stop(t + d + .05); lfo.stop(t + d + .05);
}
function splash() {
  const c = ctx(); if (!c) return;
  const t = c.currentTime, n = Math.floor(c.sampleRate * .7), buf = c.createBuffer(1, n, c.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(3500, t); f.frequency.exponentialRampToValueAtTime(300, t + .6);
  g.gain.value = .6;
  s.connect(f).connect(g).connect(c.destination); s.start(t);
  const o = c.createOscillator(), og = c.createGain();      // "bloop"
  o.type = 'sine'; o.frequency.setValueAtTime(180, t + .05); o.frequency.exponentialRampToValueAtTime(520, t + .2);
  og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.25, t + .07); og.gain.exponentialRampToValueAtTime(.0001, t + .25);
  o.connect(og).connect(c.destination); o.start(t); o.stop(t + .3);
}

/* ---------- helpers ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const wait = ms => new Promise(r => setTimeout(r, ms));
const anim = (el, frames, opts) => new Promise(res => {
  if (!el.animate) { res(); return; }
  const a = el.animate(frames, Object.assign({ fill: 'forwards' }, opts)); a.onfinish = () => res(); a.oncancel = () => res();
});

// Frog drawing. The mouth sits at (100, 100) in the 200 x 150 drawing.
const FROG = `
<svg class="frog" viewBox="0 0 200 150" aria-hidden="true">
  <circle cx="62" cy="50" r="30" fill="#4ADE80"/><circle cx="138" cy="50" r="30" fill="#4ADE80"/>
  <ellipse cx="100" cy="104" rx="90" ry="44" fill="#4ADE80"/>
  <ellipse cx="100" cy="122" rx="56" ry="24" fill="#BBF7D0"/>
  <g class="eyes-open">
    <circle cx="62" cy="48" r="19" fill="#fff"/><circle cx="138" cy="48" r="19" fill="#fff"/>
    <circle cx="65" cy="51" r="9" fill="#1E1B4B"/><circle cx="141" cy="51" r="9" fill="#1E1B4B"/>
    <circle cx="68" cy="47" r="3" fill="#fff"/><circle cx="144" cy="47" r="3" fill="#fff"/>
  </g>
  <g class="happy" fill="none" stroke="#1E1B4B" stroke-width="5" stroke-linecap="round">
    <path d="M47 54 Q62 36 77 54"/><path d="M123 54 Q138 36 153 54"/>
  </g>
  <circle cx="44" cy="92" r="10" fill="#FDA4AF"/><circle cx="156" cy="92" r="10" fill="#FDA4AF"/>
  <circle cx="92" cy="78" r="2.5" fill="#15803D"/><circle cx="108" cy="78" r="2.5" fill="#15803D"/>
  <path class="normal" d="M64 92 Q100 114 136 92" fill="none" stroke="#14532D" stroke-width="5" stroke-linecap="round"/>
  <path class="happy" d="M60 90 Q100 132 140 90 Q100 104 60 90 Z" fill="#9F1239" stroke="#14532D" stroke-width="4" stroke-linejoin="round"/>
  <path class="sad" d="M70 104 Q100 86 130 104" fill="none" stroke="#14532D" stroke-width="5" stroke-linecap="round"/>
  <ellipse class="open" cx="100" cy="99" rx="22" ry="15" fill="#7F1D1D"/>
</svg>`;

/* ---------- state ---------- */
const app = document.getElementById('app');
let game = null;   // { streak, pair, target, last, busy, over }

function frogEl() { return app.querySelector('.stage .frog'); }
function setFrog(state) { const f = frogEl(); if (f) f.setAttribute('class', 'frog' + (state ? ' is-' + state : '')); }

function renderIntro() {
  game = null;
  app.innerHTML = `
  <a class="back" href="../">← All games</a>
  <div class="intro">
    ${FROG}
    <h1>Hungry Frog</h1>
    <p>Listen, then tap the word you hear.<br>Feed the frog the right words!</p>
    ${best ? `<p class="bestline">Longest streak: ${best}</p>` : ''}
    <button class="primary" data-act="start">Play</button>
  </div>`;
}

function renderPlay() {
  app.innerHTML = `
  <div class="top">
    <button class="card icon" data-act="home" aria-label="Home">✕</button>
    <div class="score">
      <span><b class="streak">${game.streak}</b>Streak</span>
      <span><b class="best">${best}</b>Best</span>
    </div>
    <button class="speaker" data-act="replay" aria-label="Listen again">🔊</button>
  </div>
  <div class="stage">
    <div class="pad"></div>
    ${FROG}
  </div>`;
}

function updateScore() {
  const s = app.querySelector('.streak'), b = app.querySelector('.best');
  if (s) s.textContent = game.streak; if (b) b.textContent = best;
}

function start() {
  ctx();                                   // unlock sound effects on this tap
  game = { streak: 0, last: null, busy: false, over: false, startBest: best };
  renderPlay();
  nextQuestion(true);
}

function nextQuestion(first) {
  let p; do { p = PAIRS[Math.floor(Math.random() * PAIRS.length)]; } while (PAIRS.length > 1 && p === game.last);
  game.last = p;
  game.pair = Math.random() < .5 ? [p[0], p[1]] : [p[1], p[0]];
  game.target = p[Math.random() < .5 ? 0 : 1];
  game.busy = false;
  const stage = app.querySelector('.stage');
  stage.querySelectorAll('.fly, .burp, .tongue, .drop, .ripple').forEach(e => e.remove());
  setFrog('');
  game.pair.forEach((w, k) => {
    const b = document.createElement('button');
    b.className = 'fly enter ' + (k ? 'b' : 'a');
    b.dataset.act = 'pick'; b.dataset.w = w;
    b.innerHTML = `<span class="bob"><span class="wings" aria-hidden="true">🪰</span><span class="bubble">${esc(w)}</span></span>`;
    stage.appendChild(b);
  });
  if (first) playWord(game.target);         // inside the Play tap, so iPhone allows it
  else { const my = seq; setTimeout(() => { if (my === seq && game && !game.busy) playWord(game.target); }, 350); }
}

// geometry, relative to the stage
function mouthPoint() {
  const st = app.querySelector('.stage').getBoundingClientRect(), f = frogEl().getBoundingClientRect();
  return { x: f.left - st.left + f.width * .5, y: f.top - st.top + f.height * (99 / 150) };
}
function centerOf(el) {
  const st = app.querySelector('.stage').getBoundingClientRect(), r = el.getBoundingClientRect();
  return { x: r.left - st.left + r.width / 2, y: r.top - st.top + r.height / 2 };
}

async function pick(btn) {
  if (!game || game.busy || game.over) return;
  game.busy = true;
  stopWord();
  const w = btn.dataset.w, right = w === game.target;
  const stage = app.querySelector('.stage');
  const m = mouthPoint(), c = centerOf(btn.querySelector('.bubble'));
  const dx = c.x - m.x, dy = c.y - m.y, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;

  setFrog('open');
  const tongue = document.createElement('div');
  tongue.className = 'tongue';
  Object.assign(tongue.style, { left: m.x + 'px', top: m.y + 'px', width: len + 'px', transform: `rotate(${ang}deg) scaleX(0)` });
  stage.appendChild(tongue);

  // out
  await anim(tongue, [{ transform: `rotate(${ang}deg) scaleX(0)` }, { transform: `rotate(${ang}deg) scaleX(1)` }], { duration: 170, easing: 'ease-out' });
  // back, pulling the word into the mouth
  btn.querySelector('.bob').style.animation = 'none';
  await Promise.all([
    anim(tongue, [{ transform: `rotate(${ang}deg) scaleX(1)` }, { transform: `rotate(${ang}deg) scaleX(0)` }], { duration: 260, easing: 'ease-in' }),
    anim(btn, [{ transform: 'translateX(-50%)', opacity: 1 }, { transform: `translate(calc(-50% + ${-dx}px), ${-dy}px) scale(.15)`, opacity: 0 }], { duration: 260, easing: 'ease-in' })
  ]);
  tongue.remove(); btn.style.visibility = 'hidden';
  setFrog('');
  gulp();
  await wait(220);

  if (right) {
    game.streak++;
    if (game.streak > best) { best = game.streak; store.set('frogBest', best); }
    updateScore();
    setFrog('happy');
    burp();
    const b = document.createElement('div'); b.className = 'burp'; b.textContent = 'BURP!'; stage.appendChild(b);
    await wait(1100);
    if (!game || game.over) return;
    nextQuestion(false);
  } else {
    game.over = true;
    setFrog('sad');
    const frog = frogEl(), dir = dx < 0 ? 1 : -1;      // fall away from the word it tried to eat
    await wait(250);
    // wobble, then tip off the lily pad and drop into the water
    await anim(frog, [
      { transform: 'rotate(0deg)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(0deg)' }
    ], { duration: 500, easing: 'ease-in-out', fill: 'none' });
    const f = centerOf(frog);
    const fall = anim(frog, [
      { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dir * 60}px, -50px) rotate(${dir * 30}deg)`, opacity: 1, offset: .35 },
      { transform: `translate(${dir * 110}px, 70px) rotate(${dir * 100}deg)`, opacity: 1, offset: .75 },
      { transform: `translate(${dir * 115}px, 160px) rotate(${dir * 110}deg)`, opacity: 0 }
    ], { duration: 800, easing: 'ease-in' });
    await wait(560);
    makeSplash(stage, f.x + dir * 110, f.y + 40);
    splash();
    await fall;
    await wait(700);
    showOver(w);
    return;
  }
}

// water drops flying up and ripples spreading where the frog lands
function makeSplash(stage, x, y) {
  for (let i = 0; i < 2; i++) {
    const r = document.createElement('div'); r.className = 'ripple';
    Object.assign(r.style, { left: x + 'px', top: y + 'px' }); stage.appendChild(r);
    anim(r, [{ transform: 'translate(-50%, -50%) scale(.2)', opacity: .9 }, { transform: 'translate(-50%, -50%) scale(1.6)', opacity: 0 }],
      { duration: 900, delay: i * 250, easing: 'ease-out' }).then(() => r.remove());
  }
  for (let i = 0; i < 10; i++) {
    const d = document.createElement('div'); d.className = 'drop';
    Object.assign(d.style, { left: x + 'px', top: y + 'px' }); stage.appendChild(d);
    const ang = (-160 + i * 140 / 9) * Math.PI / 180, dist = 50 + Math.random() * 50;
    const ex = Math.cos(ang) * dist, ey = Math.sin(ang) * dist;
    anim(d, [
      { transform: 'translate(-50%, -50%) scale(.6)', opacity: 1 },
      { transform: `translate(calc(-50% + ${ex}px), calc(-50% + ${ey}px)) scale(1)`, opacity: 1, offset: .55 },
      { transform: `translate(calc(-50% + ${ex * 1.3}px), calc(-50% + ${ey * .2 + 40}px)) scale(.7)`, opacity: 0 }
    ], { duration: 750, easing: 'ease-out' }).then(() => d.remove());
  }
}

function showOver(tapped) {
  const stage = app.querySelector('.stage'); if (!stage) return;
  const isBest = game.streak > 0 && game.streak === best && game.streak > game.startBest;
  const o = document.createElement('div'); o.className = 'over';
  o.innerHTML = `
    <h2>Oops!</h2>
    <p>The word was <b>${esc(game.target)}</b>. Tap to hear them:</p>
    <div class="hear">${game.pair.map(w => `<button class="card ${w === game.target ? 'target' : ''}" data-act="hear" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div>
    <p>Your streak</p>
    <div class="big">${game.streak}</div>
    ${isBest ? '<p class="newbest">New longest streak!</p>' : `<p>Longest streak: ${best}</p>`}
    <div class="row">
      <button class="primary" data-act="start">Play again</button>
      <button class="secondary" data-act="home">Home</button>
    </div>`;
  stage.appendChild(o);
}

app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  switch (b.dataset.act) {
    case 'start': start(); break;
    case 'home': stopWord(); renderIntro(); break;
    case 'replay': if (game && !game.busy && !game.over) playWord(game.target); break;
    case 'pick': pick(b); break;
    case 'hear': playWord(b.dataset.w); break;
  }
});
renderIntro();
})();
