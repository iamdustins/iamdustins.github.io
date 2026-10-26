/* ==========================================================================
   IAMDUSTIN.COM — CORE MINIMALIST CONTROLLER
   Ecosystem Matrix, Athenaeum PDF Library, Suno Audio & Ambient Canvas
   ========================================================================== */

(function () {
  'use strict';

  let siteData = null;
  let currentFilter = 'all';
  let searchQuery = '';
  let audioElement = new Audio();
  let isPlaying = false;
  let currentTrackIndex = 0;
  let audioContext = null;
  let analyser = null;
  let animFrameId = null;

  // --- Ambient Canvas Particles (Starlight / Stone Motes) ---
  function initAmbientCanvas() {
    const canvas = document.getElementById('canvas-ambient');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const particles = [];
    const count = 38;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.4 + 0.4,
        speedX: (Math.random() - 0.5) * 0.18,
        speedY: (Math.random() - 0.5) * 0.18,
        alpha: Math.random() * 0.45 + 0.1,
        color: '#ffffff'
      });
    }

    function render() {
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p) => {
        p.x += p.speedX;
        p.y += p.speedY;

        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
      });
      requestAnimationFrame(render);
    }
    render();
  }

  // --- Mouse Cursor Reflection Glow ---
  function initCursorGlow() {
    const glow = document.querySelector('.cursor-glow');
    if (!glow) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let currentX = targetX;
    let currentY = targetY;

    window.addEventListener('mousemove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
    });

    function updateCursor() {
      currentX += (targetX - currentX) * 0.085;
      currentY += (targetY - currentY) * 0.085;
      glow.style.transform = `translate(${currentX}px, ${currentY}px) translate(-50%, -50%)`;
      requestAnimationFrame(updateCursor);
    }
    updateCursor();
  }

  // --- Live Architectural Clock ---
  function initClock() {
    const clockEl = document.getElementById('live-clock');
    if (!clockEl) return;

    function tick() {
      const now = new Date();
      const yr = now.getFullYear();
      const mo = String(now.getMonth() + 1).padStart(2, '0');
      const da = String(now.getDate()).padStart(2, '0');
      const hr = String(now.getHours()).padStart(2, '0');
      const mi = String(now.getMinutes()).padStart(2, '0');
      const se = String(now.getSeconds()).padStart(2, '0');
      clockEl.textContent = `${yr}.${mo}.${da} // ${hr}:${mi}:${se}`;
    }
    tick();
    setInterval(tick, 1000);
  }

  // --- Load Site Configuration & Content ---
  async function loadData() {
    try {
      const res = await fetch('data/site-content.json');
      if (res.ok) {
        siteData = await res.json();
      } else {
        throw new Error('Default fallback');
      }
    } catch (e) {
      console.warn('Loading fallback dataset', e);
      siteData = getFallbackData();
    }
    renderApplications();
    renderLibrary();
    initAudioEngine();
    updateContactBinds();
  }

  function getFallbackData() {
    return {
      profile: {
        phone: "+1 (555) 019-2834",
        email: "dustin@iamdustin.com",
        github: "https://github.com/iamdustins"
      },
      applications: [],
      library: [],
      music: { tracks: [] }
    };
  }

  // --- Render Applications Matrix ---
  function renderApplications() {
    const container = document.getElementById('apps-table-body');
    if (!container || !siteData || !siteData.applications) return;
    container.innerHTML = '';

    siteData.applications.forEach((app, idx) => {
      const row = document.createElement('a');
      row.className = 'editorial-row';
      row.href = app.url;
      if (app.url.startsWith('http')) {
        row.target = '_blank';
        row.rel = 'noopener';
      } else {
        row.addEventListener('click', (e) => {
          e.preventDefault();
          showToast(`Portal: ${app.title}`);
        });
      }

      row.innerHTML = `
        <span class="row-index">[ 0${idx + 1} ]</span>
        <div class="row-main-title">
          <span>${app.title}</span>
          <span class="row-sub">${app.summary}</span>
        </div>
        <span class="row-category">${app.category}</span>
        <span class="row-action">${app.status} →</span>
      `;
      container.appendChild(row);
    });
  }

  // --- Render The Athenaeum (PDF Library & Sheets) ---
  function renderLibrary() {
    const container = document.getElementById('library-table-body');
    if (!container || !siteData || !siteData.library) return;
    container.innerHTML = '';

    const filtered = siteData.library.filter((item) => {
      const matchesCategory = currentFilter === 'all' || item.category === currentFilter;
      const q = searchQuery.toLowerCase();
      const matchesSearch = !q ||
        item.title.toLowerCase().includes(q) ||
        item.creator.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div style="padding: 3rem 1rem; text-align: center; color: var(--text-muted); font-family: var(--font-mono); font-size: 0.85rem;">
          NO ARCHIVED ENTRIES MATCH CRITERIA
        </div>
      `;
      return;
    }

    filtered.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'editorial-row';
      row.style.cursor = 'pointer';

      row.innerHTML = `
        <span class="row-index">[ ${String(idx + 1).padStart(2, '0')} ]</span>
        <div class="row-main-title">
          <span>${item.title}</span>
          <span class="row-sub">${item.creator} • ${item.year}</span>
        </div>
        <span class="row-category">${item.tag}</span>
        <span class="row-action">${item.format} →</span>
      `;

      row.addEventListener('click', () => openPreviewModal(item));
      container.appendChild(row);
    });
  }

  // --- Preview Modal for Art / PDFs / Scores ---
  function openPreviewModal(item) {
    const modal = document.getElementById('modal-preview');
    const titleEl = document.getElementById('preview-title');
    const metaEl = document.getElementById('preview-meta');
    const descEl = document.getElementById('preview-desc');
    const actionEl = document.getElementById('preview-action-btn');
    const imageContainer = document.getElementById('preview-media-container');

    if (!modal) return;

    if (titleEl) titleEl.textContent = item.title;
    if (metaEl) metaEl.textContent = `${item.creator} // ${item.tag} // ${item.year}`;
    if (descEl) descEl.textContent = item.summary;

    if (imageContainer) {
      if (item.category === 'art' && item.fileUrl.startsWith('http')) {
        imageContainer.innerHTML = `
          <img src="${item.fileUrl}" alt="${item.title}" style="width: 100%; max-height: 400px; object-fit: cover; border-radius: 8px; margin-bottom: 1.5rem; filter: grayscale(100%) contrast(120%);">
        `;
      } else {
        imageContainer.innerHTML = '';
      }
    }

    if (actionEl) {
      if (item.fileUrl && item.fileUrl.startsWith('http')) {
        actionEl.href = item.fileUrl;
        actionEl.target = '_blank';
        actionEl.rel = 'noopener';
        actionEl.textContent = `Open ${item.format}`;
      } else {
        actionEl.href = '#';
        actionEl.textContent = 'Archived in Studio';
        actionEl.onclick = (e) => {
          e.preventDefault();
          showToast(`Accessing local vault: ${item.title}`);
        };
      }
    }

    modal.classList.add('open');
  }

  // --- Sanctum Drawer & Tabs ---
  function initSanctumDrawer() {
    const drawer = document.getElementById('sanctum-drawer');
    const openBtns = document.querySelectorAll('[data-open-sanctum]');
    const closeBtn = document.getElementById('btn-close-sanctum');

    openBtns.forEach((btn) => {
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
        if (e.target === drawer) {
          drawer.classList.remove('active');
        }
      });
    }

    // Escape key closes drawer
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        drawer?.classList.remove('active');
        document.getElementById('modal-preview')?.classList.remove('open');
      }
    });

    // Tab buttons
    document.querySelectorAll('.tab-btn').forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-target');
        switchTab(target);
      });
    });

    // Library category filters
    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.getAttribute('data-filter') || 'all';
        renderLibrary();
      });
    });

    // Search input
    const searchInput = document.getElementById('library-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim();
        renderLibrary();
      });
    }

    // Modal preview close
    document.getElementById('btn-close-preview')?.addEventListener('click', () => {
      document.getElementById('modal-preview')?.classList.remove('open');
    });
  }

  function switchTab(tabId) {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-target') === tabId);
    });
    document.querySelectorAll('.tab-view').forEach((view) => {
      view.classList.toggle('active', view.id === `view-${tabId}`);
    });
  }

  // --- Minimalist Audio Engine & Suno Streamer ---
  function initAudioEngine() {
    if (!siteData || !siteData.music || !siteData.music.tracks.length) return;
    loadTrack(0);

    const playBtn = document.getElementById('btn-play-min');
    if (playBtn) {
      playBtn.addEventListener('click', toggleAudio);
    }

    const prevBtn = document.getElementById('btn-prev-min');
    const nextBtn = document.getElementById('btn-next-min');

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

    audioElement.addEventListener('timeupdate', updateAudioProgress);
    audioElement.addEventListener('ended', () => {
      const len = siteData.music.tracks.length;
      currentTrackIndex = (currentTrackIndex + 1) % len;
      loadTrack(currentTrackIndex);
      playAudio();
    });

    initWaveformBars();

    // Suno Quick Link Loader
    const sunoForm = document.getElementById('form-suno-quick');
    if (sunoForm) {
      sunoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const urlInput = document.getElementById('suno-url-input');
        const url = urlInput?.value.trim();
        if (!url) return;

        const track = {
          title: "Suno AI Generation // Custom",
          artist: "Dustin AI Pipeline",
          duration: "3:00",
          url: url
        };
        siteData.music.tracks.unshift(track);
        loadTrack(0);
        playAudio();
        showToast("Suno stream loaded into player");
        urlInput.value = '';
      });
    }
  }

  function loadTrack(index) {
    const track = siteData.music.tracks[index];
    if (!track) return;
    currentTrackIndex = index;

    const titleEl = document.getElementById('audio-title-min');
    const subEl = document.getElementById('audio-sub-min');
    if (titleEl) titleEl.textContent = track.title;
    if (subEl) subEl.textContent = `${track.artist} // [ 0${index + 1} / 0${siteData.music.tracks.length} ]`;

    audioElement.src = track.url;
    audioElement.load();
  }

  function toggleAudio() {
    if (isPlaying) {
      pauseAudio();
    } else {
      playAudio();
    }
  }

  function playAudio() {
    setupWebAudioContext();
    audioElement.play().then(() => {
      isPlaying = true;
      updatePlayBtnUI(true);
      animateWaveform();
    }).catch(err => {
      console.log('Audio playback interaction needed:', err);
    });
  }

  function pauseAudio() {
    audioElement.pause();
    isPlaying = false;
    updatePlayBtnUI(false);
    cancelAnimationFrame(animFrameId);
  }

  function updatePlayBtnUI(playing) {
    const btn = document.getElementById('btn-play-min');
    if (!btn) return;
    btn.innerHTML = playing ? `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <rect x="6" y="4" width="4" height="16"></rect>
        <rect x="14" y="4" width="4" height="16"></rect>
      </svg>
    ` : `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <polygon points="5 3 19 12 5 21 5 3"></polygon>
      </svg>
    `;
  }

  function initWaveformBars() {
    const wrap = document.getElementById('wave-bars-min');
    if (!wrap) return;
    wrap.innerHTML = '';
    for (let i = 0; i < 32; i++) {
      const b = document.createElement('div');
      b.className = 'w-bar';
      wrap.appendChild(b);
    }
  }

  function setupWebAudioContext() {
    if (audioContext) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioContext = new AudioCtx();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 64;
      const src = audioContext.createMediaElementSource(audioElement);
      src.connect(analyser);
      analyser.connect(audioContext.destination);
    } catch (e) {
      console.warn('Web Audio initialized in simulation mode:', e);
    }
  }

  function animateWaveform() {
    const bars = document.querySelectorAll('.w-bar');
    if (!bars.length) return;

    if (analyser) {
      const arr = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(arr);
      bars.forEach((bar, idx) => {
        const val = arr[idx % arr.length] || 0;
        const h = Math.max(4, (val / 255) * 34);
        bar.style.height = `${h}px`;
        bar.classList.toggle('active', val > 80);
      });
    } else {
      const t = Date.now() * 0.006;
      bars.forEach((bar, idx) => {
        const wave = Math.sin(t + idx * 0.35) * 0.5 + 0.5;
        bar.style.height = `${4 + wave * 28}px`;
        bar.classList.toggle('active', wave > 0.5);
      });
    }

    if (isPlaying) {
      animFrameId = requestAnimationFrame(animateWaveform);
    }
  }

  function updateAudioProgress() {
    const timeEl = document.getElementById('audio-time-stamp');
    if (!timeEl || !audioElement.duration) return;
    const cur = formatTime(audioElement.currentTime);
    const tot = formatTime(audioElement.duration);
    timeEl.textContent = `${cur} / ${tot}`;
  }

  function formatTime(s) {
    const m = Math.floor(s / 60) || 0;
    const sec = Math.floor(s % 60) || 0;
    return `${m}:${sec < 10 ? '0' : ''}${sec}`;
  }

  // --- Contact & Clipboard Binds ---
  function updateContactBinds() {
    const p = siteData?.profile;
    if (!p) return;

    const phoneEl = document.getElementById('bind-phone');
    const emailEl = document.getElementById('bind-email');
    const githubEl = document.getElementById('bind-github');

    if (phoneEl) phoneEl.textContent = p.phone || '';
    if (emailEl) emailEl.textContent = p.email || '';
    if (githubEl) {
      githubEl.textContent = 'iamdustins';
      githubEl.href = p.github || '#';
    }

    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-copy');
        let text = '';
        if (type === 'phone') text = p.phone;
        if (type === 'email') text = p.email;
        if (text) {
          navigator.clipboard.writeText(text).then(() => {
            showToast(`Copied ${text}`);
          });
        }
      });
    });
  }

  // --- Toast Notification ---
  function showToast(msg) {
    let t = document.getElementById('toast-min');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast-min';
      t.className = 'toast-minimal';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.display = 'block';
    setTimeout(() => {
      t.style.display = 'none';
    }, 2800);
  }

  // --- Bootloader ---
  document.addEventListener('DOMContentLoaded', () => {
    initAmbientCanvas();
    initCursorGlow();
    initClock();
    initSanctumDrawer();
    loadData();
  });
})();
