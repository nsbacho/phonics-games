/* Sound Twins Practice: choose a group and tap words to hear them. No scoring.
   Audio is the owner's own recordings only (audio/words/<word>.mp3); no computer speech. */
(function () {
'use strict';

const SETS = window.SOUND_TWINS_SETS;
const clipUrl = w => '../audio/words/' + encodeURIComponent(w) + '.mp3';
const store = {
  get(k, d) { try { const v = localStorage.getItem('st.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('st.' + k, JSON.stringify(v)); } catch (e) {} }
};
let groupId = store.get('practiceGroup', SETS[0].id);
if (!SETS.some(s => s.id === groupId)) groupId = SETS[0].id;

/* audio: one reused element, so iPhone keeps it unlocked after the first tap */
const player = new Audio(); player.preload = 'auto';
let playingBtn = null;
function setPlaying(btn) {
  if (playingBtn) playingBtn.classList.remove('playing');
  playingBtn = btn;
  if (btn) btn.classList.add('playing');
}
player.addEventListener('ended', () => setPlaying(null));
player.addEventListener('error', () => setPlaying(null));
function play(btn) {
  try { player.pause(); } catch (e) {}
  player.src = clipUrl(btn.dataset.w);
  try { player.currentTime = 0; } catch (e) {}
  setPlaying(btn);
  const pr = player.play(); if (pr && pr.catch) pr.catch(() => setPlaying(null));
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
// wrap the part of word w that differs from its partner o
function mark(w, o) {
  let i = 0; while (i < w.length && i < o.length && w[i] === o[i]) i++;
  let j = 0; while (j < w.length - i && j < o.length - i && w[w.length - 1 - j] === o[o.length - 1 - j]) j++;
  return esc(w.slice(0, i)) + '<span class="hl">' + esc(w.slice(i, w.length - j)) + '</span>' + esc(w.slice(w.length - j));
}

const app = document.getElementById('app');
function render() {
  const set = SETS.find(s => s.id === groupId);
  app.innerHTML = `
  <a class="back" href="../">← All games</a>
  <div class="title">
    <h1>Sound Twins Practice</h1>
    <p>Tap a word to hear it.</p>
  </div>
  <div class="groups" role="group" aria-label="Sound groups">
    ${SETS.map(s => `<button class="group" data-act="group" data-id="${s.id}" aria-pressed="${s.id === groupId}">${esc(s.pair)}</button>`).join('')}
  </div>
  <div class="pairs">
    ${set.pairs.map(([a, b]) => `
      <div class="pair">
        <button class="word" data-act="hear" data-w="${esc(a)}"><span>${mark(a, b)}</span><span class="ico" aria-hidden="true">🔊</span></button>
        <span class="vs" aria-hidden="true">/</span>
        <button class="word" data-act="hear" data-w="${esc(b)}"><span>${mark(b, a)}</span><span class="ico" aria-hidden="true">🔊</span></button>
      </div>`).join('')}
  </div>`;
}

app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  if (b.dataset.act === 'hear') play(b);
  else if (b.dataset.act === 'group') {
    try { player.pause(); } catch (err) {}
    playingBtn = null;
    groupId = b.dataset.id; store.set('practiceGroup', groupId); render();
  }
});
render();
})();
