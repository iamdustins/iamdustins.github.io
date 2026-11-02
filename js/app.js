/* ==========================================================================
   IAMDUSTIN.COM — STREET ENGINE SCRIPT
   ========================================================================== */

(function () {
  'use strict';

  let siteData = null;
  let audioElement = new Audio();
  let isPlaying = false;
  let currentTrackIndex = 0;

  // --- Flashlight Mouse Reflection ---
  function initFlashlight() {
    const glow = document.querySelector('.cursor-glow');
    if (!glow) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let curX = targetX;
    let curY = targetY;

    window.addEventListener('mousemove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
    });

    function update() {
      curX += (targetX - curX) * 0.085;
      curY += (targetY - curY) * 0.085;
      glow.style.transform = `translate(${curX}px, ${curY}px) translate(-50%, -50%)`;
      requestAnimationFrame(update);
    }
    update();
  }

  // --- Live Clock ---
  function initClock() {
    const clockEl = document.getElementById('live-clock');
    if (!clockEl) return;

    function tick() {
      const d = new Date();
      const yr = d.getFullYear();
      const mo = String(d.getMonth() + 1).padStart(2, '0');
      const da = String(d.getDate()).padStart(2, '0');
      const hr = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      const se = String(d.getSeconds()).padStart(2, '0');
      clockEl.textContent = `${yr}.${mo}.${da} // ${hr}:${mi}:${se}`;
    }
    tick();
    setInterval(tick, 1000);
  }

  // --- Load Data ---
  async function loadData() {
    try {
      const res = await fetch('data/site-content.json');
      if (res.ok) {
        siteData = await res.json();
      }
    } catch (e) {
      console.warn('Fallback data');
    }
    renderApps();
    renderLibrary();
    initAudio();
  }

  // --- Render Ecosystem ---
  function renderApps() {
    const wrap = document.getElementById('apps-list-container');
    if (!wrap || !siteData || !siteData.applications) return;
    wrap.innerHTML = '';

    siteData.applications.forEach((app, idx) => {
      const row = document.createElement('a');
      row.className = 'street-item';
      row.href = app.url;
      if (app.url.startsWith('http')) {
        row.target = '_blank';
        row.rel = 'noopener';
      }

      row.innerHTML = `
        <span class="s-idx">[ 0${idx + 1} ]</span>
        <div class="s-title">
          <span>${app.title}</span>
          <span class="s-sub">${app.summary}</span>
        </div>
        <span class="s-tag">${app.category}</span>
        <span class="s-action">${app.status} →</span>
      `;
      wrap.appendChild(row);
    });
  }

  // --- Render Scores & Prints Library ---
  function renderLibrary() {
    const wrap = document.getElementById('library-list-container');
    if (!wrap || !siteData || !siteData.library) return;
    wrap.innerHTML = '';

    const searchInput = document.getElementById('vault-search');
    const q = (searchInput?.value || '').toLowerCase().trim();

    const items = siteData.library.filter(item => {
      return !q || item.title.toLowerCase().includes(q) || item.creator.toLowerCase().includes(q);
    });

    items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'street-item';
      row.style.cursor = 'pointer';

      row.innerHTML = `
        <span class="s-idx">[ ${String(idx + 1).padStart(2, '0')} ]</span>
        <div class="s-title">
          <span>${item.title}</span>
          <span class="s-sub">${item.creator} • ${item.year}</span>
        </div>
        <span class="s-tag">${item.tag}</span>
        <span class="s-action">${item.format} →</span>
      `;

      row.addEventListener('click', () => {
        openDocModal(item);
      });
      wrap.appendChild(row);
    });
  }

  function openDocModal(item) {
    const modal = document.getElementById('doc-modal');
    const title = document.getElementById('doc-title');
    const summary = document.getElementById('doc-summary');
    const link = document.getElementById('doc-link');
    if (!modal) return;

    title.textContent = item.title;
    summary.textContent = `${item.creator} (${item.year}) — ${item.summary}`;
    link.href = item.fileUrl;
    modal.style.display = 'flex';
  }

  // --- Audio ---
  function initAudio() {
    if (!siteData || !siteData.music || !siteData.music.tracks.length) return;
    loadTrack(0);

    const playBtn = document.getElementById('btn-play-pause');
    const prevBtn = document.getElementById('btn-prev-track');
    const nextBtn = document.getElementById('btn-next-track');

    if (playBtn) playBtn.addEventListener('click', toggleAudio);
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        const len = siteData.music.tracks.length;
        currentTrackIndex = (currentTrackIndex - 1 + len) % len;
        loadTrack(currentTrackIndex);
        if (isPlaying) playAudio();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const len = siteData.music.tracks.length;
        currentTrackIndex = (currentTrackIndex + 1) % len;
        loadTrack(currentTrackIndex);
        if (isPlaying) playAudio();
      });
    }

    audioElement.addEventListener('timeupdate', () => {
      const timeEl = document.getElementById('audio-time');
      if (timeEl && audioElement.duration) {
        const c = Math.floor(audioElement.currentTime);
        const d = Math.floor(audioElement.duration);
        timeEl.textContent = `${Math.floor(c/60)}:${String(c%60).padStart(2,'0')} / ${Math.floor(d/60)}:${String(d%60).padStart(2,'0')}`;
      }
    });

    audioElement.addEventListener('ended', () => {
      const len = siteData.music.tracks.length;
      currentTrackIndex = (currentTrackIndex + 1) % len;
      loadTrack(currentTrackIndex);
      playAudio();
    });

    // Suno stream load
    const sunoForm = document.getElementById('form-suno');
    if (sunoForm) {
      sunoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('suno-link');
        const url = input?.value.trim();
        if (url) {
          siteData.music.tracks.unshift({
            title: "suno stream // custom",
            artist: "dustin studio",
            url: url
          });
          loadTrack(0);
          playAudio();
          input.value = '';
        }
      });
    }
  }

  function loadTrack(idx) {
    const t = siteData.music.tracks[idx];
    if (!t) return;
    currentTrackIndex = idx;
    document.getElementById('audio-title').textContent = t.title;
    document.getElementById('audio-artist').textContent = t.artist;
    audioElement.src = t.url;
  }

  function toggleAudio() {
    isPlaying ? pauseAudio() : playAudio();
  }

  function playAudio() {
    audioElement.play().then(() => {
      isPlaying = true;
      document.getElementById('btn-play-pause').innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <rect x="6" y="4" width="4" height="16"></rect>
          <rect x="14" y="4" width="4" height="16"></rect>
        </svg>
      `;
    }).catch(err => console.log('Audio playback interaction needed', err));
  }

  function pauseAudio() {
    audioElement.pause();
    isPlaying = false;
    document.getElementById('btn-play-pause').innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <polygon points="5 3 19 12 5 21 5 3"></polygon>
      </svg>
    `;
  }

  // --- Drawer Interactions ---
  function initDrawer() {
    const drawer = document.getElementById('vault-drawer');
    const openBtns = document.querySelectorAll('[data-open-vault]');
    const closeBtn = document.getElementById('btn-close-vault');

    openBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = btn.getAttribute('data-tab') || 'apps';
        switchTab(tab);
        drawer?.classList.add('active');
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        drawer?.classList.remove('active');
      });
    }

    if (drawer) {
      drawer.addEventListener('click', (e) => {
        if (e.target === drawer) drawer.classList.remove('active');
      });
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        drawer?.classList.remove('active');
        document.getElementById('doc-modal').style.display = 'none';
      }
    });

    // Tab buttons
    document.querySelectorAll('.v-tab-btn').forEach(b => {
      b.addEventListener('click', () => {
        switchTab(b.getAttribute('data-target'));
      });
    });

    // Search filter
    document.getElementById('vault-search')?.addEventListener('input', renderLibrary);

    // Doc modal close
    document.getElementById('doc-close')?.addEventListener('click', () => {
      document.getElementById('doc-modal').style.display = 'none';
    });

    // Clipboard copies
    document.querySelectorAll('[data-copy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.getAttribute('data-copy');
        const val = t === 'phone' ? '+1 (555) 019-2834' : 'dustin@iamdustin.com';
        navigator.clipboard.writeText(val).then(() => {
          btn.textContent = 'copied!';
          setTimeout(() => {
            btn.textContent = t === 'phone' ? 'copy number' : 'copy email';
          }, 1800);
        });
      });
    });
  }

  function switchTab(target) {
    document.querySelectorAll('.v-tab-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-target') === target);
    });
    document.querySelectorAll('.v-section').forEach(s => {
      s.classList.toggle('active', s.id === `v-${target}`);
    });
  }

  // --- Bootloader ---
  document.addEventListener('DOMContentLoaded', () => {
    initFlashlight();
    initClock();
    initDrawer();
    loadData();
  });
})();
