(function () {
  'use strict';

  let data = null;
  let tracks = [];
  let idx = 0;
  let playing = false;
  const audio = new Audio();

  const $ = (id) => document.getElementById(id);

  function esc(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }

  // Only http(s), relative paths, or data URLs
  function safeUrl(u) {
    if (!u) return '';
    const trimmed = String(u).trim();
    if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('assets/') || trimmed.startsWith('docs/')) {
      return trimmed;
    }
    try {
      const p = new URL(trimmed);
      return (p.protocol === 'https:' || p.protocol === 'http:') ? p.href : '';
    } catch (e) {
      return '';
    }
  }

  // Cursor glow effect
  function initGlow() {
    const glow = document.querySelector('.cursor-glow');
    if (!glow || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty;
    addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; });
    (function loop() {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      glow.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    })();
  }

  function initDate() {
    const now = new Date();
    const m = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][now.getMonth()];
    const dateEl = $('live-date');
    const yearEl = $('live-year');
    if (dateEl) dateEl.textContent = `${m} ${String(now.getDate()).padStart(2, '0')}, ${now.getFullYear()}`;
    if (yearEl) yearEl.textContent = now.getFullYear();
  }

  // Render manifest lists (Ecosystem, Elsewhere)
  function renderList(el, items, showTag) {
    if (!el) return;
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
        ? (showTag && item.tag ? `[ ${esc(item.tag)} ]` : (item.tag ? `[ ${esc(item.tag)} ]` : ''))
        : '[ soon ]';
      li.innerHTML = `
        <div class="manifest-left">
          <span class="manifest-num">${String(i + 1).padStart(2, '0')}.</span>${name}
        </div>
        <span class="manifest-tag">${right}${live ? '' : (showTag && item.tag ? ` ${esc(item.tag)}` : '')}</span>`;
      el.appendChild(li);
    });
  }

  // Render Translation Diary
  function renderDiary(items) {
    const container = $('diary-feed');
    if (!container) return;
    container.innerHTML = '';

    const activeEntries = (items || []).filter((it) => it.status !== 'draft');
    if (!activeEntries.length) {
      container.innerHTML = '<p style="color:var(--ink-dim); font-size:0.85rem; font-style:italic;">[ no entries published in this dispatch. ledger idle. ]</p>';
      return;
    }

    activeEntries.forEach((entry) => {
      const card = document.createElement('article');
      card.className = 'diary-card';
      card.id = `entry-${esc(entry.id || '')}`;

      const images = (entry.images || []).filter((img) => safeUrl(img.url));
      let galleryHtml = '';
      if (images.length > 0) {
        galleryHtml = `
          <div class="diary-gallery">
            ${images.map((img, idx) => `
              <div class="diary-thumb-wrap" data-img-url="${esc(safeUrl(img.url))}" data-img-caption="${esc(img.caption || entry.title)}">
                <img src="${esc(safeUrl(img.url))}" alt="${esc(img.caption || 'manuscript scan plate')}" class="diary-thumb-img" loading="lazy">
                <span class="diary-thumb-caption">${esc(img.caption || `plate ${String(idx + 1).padStart(2, '0')}`)}</span>
              </div>
            `).join('')}
          </div>
        `;
      }

      let pdfHtml = '';
      const pdfUrl = safeUrl(entry.pdf || '');
      if (pdfUrl) {
        pdfHtml = `
          <div class="diary-actions">
            <a href="${esc(pdfUrl)}" target="_blank" rel="noopener noreferrer" class="btn-type diary-pdf-btn">
              [ &nearr; view / download manuscript pdf ]
            </a>
          </div>
        `;
      }

      card.innerHTML = `
        <header class="diary-header">
          <div class="diary-meta">
            <span class="diary-date">[ ${esc(entry.date)} ]</span>
            <h3 class="diary-title">${esc(entry.title)}</h3>
          </div>
          ${entry.source ? `<span class="diary-source-tag">${esc(entry.source)}</span>` : ''}
        </header>

        ${entry.summary ? `<p class="diary-summary">${esc(entry.summary)}</p>` : ''}

        ${entry.original_text ? `
          <div class="diary-block-wrap">
            <div class="diary-block-label">&bull; original text / transcription:</div>
            <blockquote class="diary-transcription">${esc(entry.original_text)}</blockquote>
          </div>
        ` : ''}

        ${entry.translation ? `
          <div class="diary-block-wrap">
            <div class="diary-block-label">&bull; translation:</div>
            <blockquote class="diary-translation">${esc(entry.translation)}</blockquote>
          </div>
        ` : ''}

        ${entry.notes ? `
          <div class="diary-notes">
            <span class="diary-notes-label">&bull; field notes:</span> ${esc(entry.notes)}
          </div>
        ` : ''}

        ${galleryHtml}
        ${pdfHtml}
      `;

      // Wire up thumbnail clicks to the lightbox modal
      card.querySelectorAll('.diary-thumb-wrap').forEach((wrap) => {
        wrap.addEventListener('click', () => {
          openModal(wrap.dataset.imgUrl, wrap.dataset.imgCaption);
        });
      });

      container.appendChild(card);
    });
  }

  // Lightbox modal controls
  function openModal(imgUrl, caption) {
    const modal = $('image-modal');
    const modalImg = $('modal-img');
    const modalCaption = $('modal-caption');
    if (!modal || !modalImg) return;

    modalImg.src = imgUrl;
    if (modalCaption) modalCaption.textContent = caption || 'manuscript scan plate';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    const modal = $('image-modal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function initModal() {
    const modal = $('image-modal');
    const closeBtn = $('modal-close');
    if (!modal) return;

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
    });
  }

  // Contact section
  function renderContact() {
    const p = data.profile || {};
    const rows = [];
    if (p.email) {
      rows.push(['email', p.email, `mailto:${p.email}`]);
    }
    if (p.phone) {
      const cleanPhone = p.phone.replace(/[^0-9+]/g, '');
      rows.push(['phone', p.phone, `tel:${cleanPhone}`]);
    }
    if (!rows.length) return;

    const table = $('contact-table');
    if (!table) return;
    table.innerHTML = '';
    rows.forEach(([label, value, href]) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${esc(label)}</td>
        <td>
          <a href="${esc(href)}" class="manifest-link">${esc(value)}</a>
          <button class="comm-copy-btn" type="button" aria-label="copy ${esc(label)}">[copy]</button>
        </td>
      `;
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

  // Audio tape player
  function normalizeAudioUrl(u) {
    const m = u.match(/suno\.com\/song\/([0-9a-f-]{36})/i);
    return m ? `https://cdn1.suno.ai/${m[1]}.mp3` : u;
  }

  function setControls() {
    const has = tracks.length > 0;
    ['btn-prev', 'btn-play', 'btn-next'].forEach((id) => {
      const el = $(id);
      if (el) el.disabled = !has;
    });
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
    audio.play().then(() => {
      playing = true;
      $('btn-play').textContent = '[ pause ]';
    }).catch(() => {
      $('tape-msg').textContent = 'could not play that link. try a direct .mp3.';
    });
  }

  function pause() {
    audio.pause();
    playing = false;
    $('btn-play').textContent = '[ play ]';
  }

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
    audio.addEventListener('error', () => {
      $('tape-msg').textContent = 'that link would not load. try a direct .mp3.';
    });

    $('form-suno').addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = $('suno-url').value.trim();
      const url = safeUrl(normalizeAudioUrl(raw));
      if (!url) {
        $('tape-msg').textContent = 'not a valid link.';
        return;
      }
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
    initModal();

    try {
      const res = await fetch('data/site-content.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      data = await res.json();
    } catch (e) {
      console.warn('could not load data/site-content.json', e);
      data = {
        profile: {},
        ecosystem: [],
        diary: [],
        elsewhere: [{ title: 'github', url: 'https://github.com/iamdustins', status: 'live' }],
        tape: { tracks: [] }
      };
    }

    renderList($('ecosystem-list'), data.ecosystem || [], true);
    renderList($('elsewhere-list'), data.elsewhere || [], true);
    renderDiary(data.diary || []);
    renderContact();
    initTape();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
