/* ==========================================================================
   IAMDUSTIN.COM — CORE MINIMAL SCRIPT
   ========================================================================== */

(function () {
  'use strict';

  let siteData = null;
  let audioElement = new Audio();
  let isPlaying = false;
  let currentTrackIndex = 0;

  // Flashlight mouse reflection tracking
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
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      glow.style.transform = `translate(${curX}px, ${curY}px) translate(-50%, -50%)`;
      requestAnimationFrame(update);
    }
    update();
  }

  // Live minimal clock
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

  // Load site data
  async function loadData() {
    try {
      const res = await fetch('data/site-content.json');
      if (res.ok) {
        siteData = await res.json();
      }
    } catch (e) {
      console.warn('Using fallback data');
    }
    renderEcosystem();
    renderNetwork();
    initAudio();
  }

  // Render ecosystem items (Etsy plant shop, Fuck What They Told You, Piano Studio)
  function renderEcosystem() {
    const container = document.getElementById('ecosystem-list');
    if (!container || !siteData || !siteData.ecosystem) return;
    container.innerHTML = '';

    const items = siteData.ecosystem.filter(item => 
      ['philosophy', 'living art', 'pedagogy', 'sound'].includes(item.category)
    );

    items.forEach(item => {
      const row = document.createElement('a');
      row.className = 'portal-entry';
      row.href = item.url;
      if (item.url.startsWith('http')) {
        row.target = '_blank';
        row.rel = 'noopener';
      }

      row.innerHTML = `
        <div class="entry-info">
          <div class="entry-title">
            <span>${item.title.toLowerCase()}</span>
            <span class="entry-badge">${item.tag.toLowerCase()}</span>
          </div>
          <span class="entry-desc">${item.sub.toLowerCase()}</span>
        </div>
        <span class="entry-action">enter →</span>
      `;
      container.appendChild(row);
    });
  }

  // Render Network (GitHub, Vercel, LinkedIn)
  function renderNetwork() {
    const container = document.getElementById('network-list');
    if (!container || !siteData || !siteData.ecosystem) return;
    container.innerHTML = '';

    const items = siteData.ecosystem.filter(item => 
      ['engineering', 'cloud', 'network'].includes(item.category)
    );

    items.forEach(item => {
      const row = document.createElement('a');
      row.className = 'portal-entry';
      row.href = item.url;
      row.target = '_blank';
      row.rel = 'noopener';

      row.innerHTML = `
        <div class="entry-info">
          <div class="entry-title">
            <span>${item.title.toLowerCase()}</span>
            <span class="entry-badge">${item.tag.toLowerCase()}</span>
          </div>
          <span class="entry-desc">${item.sub.toLowerCase()}</span>
        </div>
        <span class="entry-action">connect →</span>
      `;
      container.appendChild(row);
    });
  }

  // Audio Player (Time Fold Static)
  function initAudio() {
    if (!siteData || !siteData.music || !siteData.music.tracks.length) return;
    loadTrack(0);

    const playBtn = document.getElementById('btn-play-audio');
    const prevBtn = document.getElementById('btn-prev-audio');
    const nextBtn = document.getElementById('btn-next-audio');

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
      const timeEl = document.getElementById('track-time');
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

    // Suno stream injector
    const form = document.getElementById('form-suno-inject');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('suno-direct-url');
        const url = input?.value.trim();
        if (url) {
          siteData.music.tracks.unshift({
            title: "time fold static // live stream",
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
    document.getElementById('track-name').textContent = t.title.toLowerCase();
    document.getElementById('track-sub').textContent = `${t.artist.toLowerCase()} // [ 0${idx + 1} / 0${siteData.music.tracks.length} ]`;
    audioElement.src = t.url;
  }

  function toggleAudio() {
    isPlaying ? pauseAudio() : playAudio();
  }

  function playAudio() {
    audioElement.play().then(() => {
      isPlaying = true;
      document.getElementById('btn-play-audio').innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <rect x="6" y="4" width="4" height="16"></rect>
          <rect x="14" y="4" width="4" height="16"></rect>
        </svg>
      `;
    }).catch(err => console.log('Audio playback waiting for interaction', err));
  }

  function pauseAudio() {
    audioElement.pause();
    isPlaying = false;
    document.getElementById('btn-play-audio').innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <polygon points="5 3 19 12 5 21 5 3"></polygon>
      </svg>
    `;
  }

  // Drawer
  function initDrawer() {
    const drawer = document.getElementById('street-vault-drawer');
    const openBtns = document.querySelectorAll('[data-open-vault]');
    const closeBtn = document.getElementById('btn-close-vault');

    openBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = btn.getAttribute('data-tab') || 'ecosystem';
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
      if (e.key === 'Escape') drawer?.classList.remove('active');
    });

    // Tab buttons
    document.querySelectorAll('.tab-item').forEach(b => {
      b.addEventListener('click', () => {
        switchTab(b.getAttribute('data-target'));
      });
    });

    // Clipboard copies
    document.querySelectorAll('[data-copy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-copy');
        const text = type === 'phone' ? '+1 (555) 019-2834' : 'dustin@iamdustin.com';
        navigator.clipboard.writeText(text).then(() => {
          btn.textContent = 'copied';
          setTimeout(() => {
            btn.textContent = type === 'phone' ? 'copy number' : 'copy email';
          }, 1800);
        });
      });
    });
  }

  function switchTab(target) {
    document.querySelectorAll('.tab-item').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-target') === target);
    });
    document.querySelectorAll('.vault-pane').forEach(v => {
      v.classList.toggle('active', v.id === `v-${target}`);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initFlashlight();
    initClock();
    initDrawer();
    loadData();
  });
})();
