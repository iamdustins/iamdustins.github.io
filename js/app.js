(function () {
  'use strict';

  let data = null;
  let tracks = [];
  let idx = 0;
  let playing = false;
  const audio = new Audio();

  const $ = (id) => document.getElementById(id);

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Only http(s) URLs are ever linked.
  function safeUrl(u) {
    try {
      const p = new URL(u);
      return (p.protocol === 'https:' || p.protocol === 'http:') ? p.href : '';
    } catch (e) { return ''; }
  }

  // Cursor glow
  function initGlow() {
    const glow = document.querySelector('.cursor-glow');
    if (!glow || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty;
    addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; });
    (function loop() {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      glow.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    })();
  }

  function initDate() {
    const now = new Date();
    const m = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][now.getMonth()];
    $('live-date').textContent = `${m} ${String(now.getDate()).padStart(2, '0')}, ${now.getFullYear()}`;
    $('live-year').textContent = now.getFullYear();
  }

  // One renderer for every list on the page: live = link, soon = dim text.
  function renderList(el, items, showTag) {
    el.innerHTML = '';
    items.forEach((item, i) => {
      const url = safeUrl(item.url || '');
      const live = item.status === 'live' && url;
      const li = document.createElement('li');
      li.className = 'manifest-entry' + (live ? '' : ' is-soon');
      const name = live
        ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="manifest-link">${esc(item.title)}</a>`
        : `<span class="manifest-link-off">${esc(item.title)}</span>`;
      const right = live
        ? (showTag && item.tag ? `[ ${esc(item.tag)} ]` : '')
        : '[ soon ]';
      li.innerHTML = `
        <div class="manifest-left">
          <span class="manifest-num">${String(i + 1).padStart(2, '0')}.</span>${name}
        </div>
        <span class="manifest-tag">${right}${live ? '' : (showTag && item.tag ? ` ${esc(item.tag)}` : '')}</span>`;
      el.appendChild(li);
    });
  }

  function renderContact() {
    const p = data.profile || {};
    const rows = [];
    if (p.email) rows.push(['email', p.email, 'email']);
    if (p.phone) rows.push(['phone', p.phone, 'phone']);
    if (!rows.length) return;
    const table = $('contact-table');
    table.innerHTML = '';
    rows.forEach(([label, value]) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${label}</td><td><span>${esc(value)}</span> <button class="comm-copy-btn" type="button">[copy]</button></td>`;
      tr.querySelector('button').addEventListener('click', (e) => {
        navigator.clipboard.writeText(value).then(() => {
          e.target.textContent = '[copied]';
          setTimeout(() => (e.target.textContent = '[copy]'), 1400);
        });
      });
      table.appendChild(tr);
    });
    $('contact-section').hidden = false;
  }

  // Tape player
  function normalizeAudioUrl(u) {
    // suno.com/song/<uuid> -> direct mp3 (common Suno CDN pattern; not guaranteed)
    const m = u.match(/suno\.com\/song\/([0-9a-f-]{36})/i);
    return m ? `https://cdn1.suno.ai/${m[1]}.mp3` : u;
  }

  function setControls() {
    const has = tracks.length > 0;
    ['btn-prev', 'btn-play', 'btn-next'].forEach((id) => ($(id).disabled = !has));
  }

  function loadTrack(i) {
    const t = tracks[i];
    if (!t) return;
    idx = i;
    $('track-name').textContent = t.title;
    $('track-artist').textContent = t.artist ? ` — ${t.artist}` : '';
    audio.src = t.url;
    setControls();
  }

  function play() {
    audio.play().then(() => { playing = true; $('btn-play').textContent = '[ pause ]'; })
      .catch(() => { $('tape-msg').textContent = 'could not play that link. try a direct .mp3.'; });
  }
  function pause() { audio.pause(); playing = false; $('btn-play').textContent = '[ play ]'; }

  function step(d) {
    if (!tracks.length) return;
    loadTrack((idx + d + tracks.length) % tracks.length);
    if (playing) play();
  }

  function initTape() {
    tracks = ((data.tape && data.tape.tracks) || []).filter((t) => safeUrl(t.url));
    if (tracks.length) loadTrack(0);
    setControls();

    $('btn-play').addEventListener('click', () => (playing ? pause() : play()));
    $('btn-prev').addEventListener('click', () => step(-1));
    $('btn-next').addEventListener('click', () => step(1));

    audio.addEventListener('timeupdate', () => {
      if (!audio.duration) return;
      const f = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
      $('track-time').textContent = `${f(audio.currentTime)} / ${f(audio.duration)}`;
    });
    audio.addEventListener('ended', () => step(1));
    audio.addEventListener('error', () => { $('tape-msg').textContent = 'that link would not load. try a direct .mp3.'; });

    $('form-suno').addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = $('suno-url').value.trim();
      const url = safeUrl(normalizeAudioUrl(raw));
      if (!url) { $('tape-msg').textContent = 'not a valid link.'; return; }
      $('tape-msg').textContent = '';
      tracks.unshift({ title: 'loaded tape', artist: '', url });
      loadTrack(0);
      play();
      $('suno-url').value = '';
    });
  }

  async function boot() {
    initGlow();
    initDate();
    try {
      const res = await fetch('data/site-content.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
    } catch (e) {
      console.warn('could not load data/site-content.json', e);
      data = { profile: {}, ecosystem: [], elsewhere: [{ title: 'github', url: 'https://github.com/iamdustins', status: 'live' }], tape: { tracks: [] } };
    }
    renderList($('ecosystem-list'), data.ecosystem || [], true);
    renderList($('elsewhere-list'), data.elsewhere || [], false);
    renderContact();
    initTape();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
