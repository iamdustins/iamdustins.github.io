/* ==========================================================================
   IAMDUSTIN.COM — CORE APPLICATION SCRIPT
   Interactive Audio Player, Suno AI Connector, Stoic Engine & Hermes Sync
   ========================================================================== */

(function () {
  'use strict';

  // --- State Management ---
  let siteData = null;
  let currentQuoteIndex = 0;
  let currentTrackIndex = 0;
  let isPlaying = false;
  let audioElement = new Audio();
  let audioContext = null;
  let analyser = null;
  let sourceNode = null;
  let animFrameId = null;

  // --- Ambient Canvas Particles ---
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
    const count = 45;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.5 + 0.5,
        speedX: (Math.random() - 0.5) * 0.25,
        speedY: (Math.random() - 0.5) * 0.25,
        alpha: Math.random() * 0.5 + 0.1,
        color: Math.random() > 0.6 ? '#d4af37' : '#94a3b8'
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

  // --- Cursor Ambient Glow Spotlight ---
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
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      glow.style.transform = `translate(${currentX}px, ${currentY}px) translate(-50%, -50%)`;
      requestAnimationFrame(updateCursor);
    }
    updateCursor();
  }

  // --- Fetch / Initialize Site Content ---
  async function loadSiteContent() {
    try {
      const res = await fetch('data/site-content.json');
      if (res.ok) {
        siteData = await res.json();
      } else {
        throw new Error('Fallback to local embed');
      }
    } catch (err) {
      console.warn('Using embedded state for site content:', err);
      // Fallback defaults
      siteData = getFallbackData();
    }
    renderSite();
  }

  function getFallbackData() {
    return {
      profile: {
        name: "Dustin",
        domain: "iamdustin.com",
        phone: "+1 (555) 019-2834",
        email: "dustin@iamdustin.com",
        github: "https://github.com/iamdustins",
        tagline: "Stoic Discipline. Master's Craft. Uncompromising Vision.",
        bio: "Creator, pianist, botanist, and builder. Rooted in classical pre-1920 philosophies, architectural aesthetics, and autonomous artificial intelligence."
      },
      stoicWisdom: [
        {
          quote: "You have power over your mind — not outside events. Realize this, and you will find strength.",
          author: "Marcus Aurelius",
          source: "Meditations, Book VI",
          period: "c. 175 AD"
        },
        {
          quote: "We suffer more often in imagination than in reality.",
          author: "Lucius Annaeus Seneca",
          source: "Letters from a Stoic",
          period: "c. 65 AD"
        },
        {
          quote: "The main thing is to be moved, to love, to hope, to tremble, to live.",
          author: "Auguste Rodin",
          source: "Reflections on Art",
          period: "1911"
        }
      ],
      music: {
        tracks: [
          {
            title: "Nocturne in Obsidian & Marble",
            artist: "The Brain Garden x Suno AI",
            duration: "3:42",
            url: "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=piano-moment-9835.mp3"
          },
          {
            title: "Stoic Chiaroscuro",
            artist: "Dustin Studio",
            duration: "2:55",
            url: "https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=reflected-light-14797.mp3"
          }
        ]
      }
    };
  }

  function renderSite() {
    // Populate profile details
    if (siteData.profile) {
      const p = siteData.profile;
      document.querySelectorAll('[data-bind="phone"]').forEach(el => el.textContent = p.phone || '');
      document.querySelectorAll('[data-bind="email"]').forEach(el => el.textContent = p.email || '');
      document.querySelectorAll('[data-bind="github"]').forEach(el => el.href = p.github || '#');
      document.querySelectorAll('[data-bind="tagline"]').forEach(el => el.textContent = p.tagline || '');
      document.querySelectorAll('[data-bind="bio"]').forEach(el => el.textContent = p.bio || '');

      // Populate Quick Edit Inputs
      const inputPhone = document.getElementById('edit-phone');
      const inputEmail = document.getElementById('edit-email');
      const inputTagline = document.getElementById('edit-tagline');
      const inputBio = document.getElementById('edit-bio');
      if (inputPhone) inputPhone.value = p.phone || '';
      if (inputEmail) inputEmail.value = p.email || '';
      if (inputTagline) inputTagline.value = p.tagline || '';
      if (inputBio) inputBio.value = p.bio || '';
    }

    renderQuote(0);
    initAudioSystem();
  }

  // --- Stoic Quotes Carousel ---
  function renderQuote(index) {
    if (!siteData || !siteData.stoicWisdom || !siteData.stoicWisdom.length) return;
    const quotes = siteData.stoicWisdom;
    currentQuoteIndex = (index + quotes.length) % quotes.length;
    const item = quotes[currentQuoteIndex];

    const textEl = document.getElementById('stoic-quote-text');
    const authorEl = document.getElementById('stoic-quote-author');
    const sourceEl = document.getElementById('stoic-quote-source');

    if (textEl) {
      textEl.style.opacity = '0';
      setTimeout(() => {
        textEl.textContent = `“${item.quote}”`;
        if (authorEl) authorEl.textContent = item.author;
        if (sourceEl) sourceEl.textContent = `${item.source} (${item.period})`;
        textEl.style.opacity = '1';
      }, 250);
    }
  }

  // --- Audio Player & Suno Connector Engine ---
  function initAudioSystem() {
    if (!siteData || !siteData.music || !siteData.music.tracks.length) return;
    loadTrack(0);

    const playBtn = document.getElementById('btn-play');
    const prevBtn = document.getElementById('btn-prev');
    const nextBtn = document.getElementById('btn-next');
    const progressTrack = document.getElementById('progress-track');

    if (playBtn) {
      playBtn.addEventListener('click', togglePlay);
    }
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

    if (progressTrack) {
      progressTrack.addEventListener('click', (e) => {
        if (!audioElement.duration) return;
        const rect = progressTrack.getBoundingClientRect();
        const percent = (e.clientX - rect.left) / rect.width;
        audioElement.currentTime = percent * audioElement.duration;
      });
    }

    audioElement.addEventListener('timeupdate', updateProgress);
    audioElement.addEventListener('ended', () => {
      const len = siteData.music.tracks.length;
      currentTrackIndex = (currentTrackIndex + 1) % len;
      loadTrack(currentTrackIndex);
      playAudio();
    });

    renderPlaylistChips();
    initWaveformBars();
  }

  function loadTrack(index) {
    const track = siteData.music.tracks[index];
    if (!track) return;
    currentTrackIndex = index;

    const titleEl = document.getElementById('track-title');
    const artistEl = document.getElementById('track-artist');
    if (titleEl) titleEl.textContent = track.title;
    if (artistEl) artistEl.textContent = track.artist;

    audioElement.src = track.url;
    audioElement.load();
    updateProgressFill(0);

    // Highlight active chip
    document.querySelectorAll('.playlist-chip').forEach((chip, i) => {
      chip.classList.toggle('active', i === index);
    });
  }

  function togglePlay() {
    if (isPlaying) {
      pauseAudio();
    } else {
      playAudio();
    }
  }

  function playAudio() {
    setupWebAudio();
    audioElement.play().then(() => {
      isPlaying = true;
      updatePlayButtonUI(true);
      document.querySelector('.vinyl-disc')?.classList.add('playing');
      document.querySelector('.turntable-tonearm')?.classList.add('active');
      animateWaveform();
    }).catch(err => {
      console.log('Audio playback waiting for interaction or source:', err);
    });
  }

  function pauseAudio() {
    audioElement.pause();
    isPlaying = false;
    updatePlayButtonUI(false);
    document.querySelector('.vinyl-disc')?.classList.remove('playing');
    document.querySelector('.turntable-tonearm')?.classList.remove('active');
    cancelAnimationFrame(animFrameId);
  }

  function updatePlayButtonUI(playing) {
    const playBtn = document.getElementById('btn-play');
    if (!playBtn) return;
    if (playing) {
      playBtn.innerHTML = `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <rect x="6" y="4" width="4" height="16" rx="1"></rect>
          <rect x="14" y="4" width="4" height="16" rx="1"></rect>
        </svg>
      `;
    } else {
      playBtn.innerHTML = `
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
          <polygon points="5 3 19 12 5 21 5 3"></polygon>
        </svg>
      `;
    }
  }

  function updateProgress() {
    if (!audioElement.duration) return;
    const current = audioElement.currentTime;
    const duration = audioElement.duration;
    const percent = (current / duration) * 100;
    updateProgressFill(percent);

    const timeCurrentEl = document.getElementById('time-current');
    const timeTotalEl = document.getElementById('time-total');
    if (timeCurrentEl) timeCurrentEl.textContent = formatTime(current);
    if (timeTotalEl) timeTotalEl.textContent = formatTime(duration);
  }

  function updateProgressFill(percent) {
    const fill = document.getElementById('progress-fill');
    if (fill) fill.style.width = `${percent}%`;
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60) || 0;
    const secs = Math.floor(seconds % 60) || 0;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  function renderPlaylistChips() {
    const container = document.getElementById('playlist-chips');
    if (!container || !siteData.music) return;
    container.innerHTML = '';

    siteData.music.tracks.forEach((track, i) => {
      const chip = document.createElement('button');
      chip.className = `playlist-chip ${i === currentTrackIndex ? 'active' : ''}`;
      chip.textContent = track.title;
      chip.addEventListener('click', () => {
        loadTrack(i);
        playAudio();
      });
      container.appendChild(chip);
    });
  }

  // Visualizer Waveform setup
  function initWaveformBars() {
    const waveWrap = document.getElementById('waveform');
    if (!waveWrap) return;
    waveWrap.innerHTML = '';
    const barCount = 36;
    for (let i = 0; i < barCount; i++) {
      const bar = document.createElement('div');
      bar.className = 'wave-bar';
      waveWrap.appendChild(bar);
    }
  }

  function setupWebAudio() {
    if (audioContext) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioContext = new AudioCtx();
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 64;
      sourceNode = audioContext.createMediaElementSource(audioElement);
      sourceNode.connect(analyser);
      analyser.connect(audioContext.destination);
    } catch (e) {
      console.warn('Web Audio not fully supported or restricted:', e);
    }
  }

  function animateWaveform() {
    const bars = document.querySelectorAll('.wave-bar');
    if (!bars.length) return;

    if (analyser) {
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(dataArray);

      bars.forEach((bar, index) => {
        const val = dataArray[index % dataArray.length] || 0;
        const height = Math.max(6, (val / 255) * 44);
        bar.style.height = `${height}px`;
        bar.classList.toggle('active', val > 80);
      });
    } else {
      // Procedural fallback rhythm when cross-origin audio blocks audio analyser
      const time = Date.now() * 0.005;
      bars.forEach((bar, index) => {
        const wave = Math.sin(time + index * 0.3) * 0.5 + 0.5;
        const height = 6 + wave * 32;
        bar.style.height = `${height}px`;
        bar.classList.toggle('active', wave > 0.45);
      });
    }

    if (isPlaying) {
      animFrameId = requestAnimationFrame(animateWaveform);
    }
  }

  // --- Suno Modal & Custom Audio Link Injection ---
  function initSunoModal() {
    const openBtn = document.getElementById('btn-open-suno');
    const modal = document.getElementById('modal-suno');
    const closeBtn = document.getElementById('btn-close-suno');
    const form = document.getElementById('form-suno');

    if (openBtn && modal) {
      openBtn.addEventListener('click', () => {
        modal.classList.add('open');
      });
    }
    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => {
        modal.classList.remove('open');
      });
    }
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('open');
      });
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('suno-title').value.trim() || 'Custom Suno Generation';
        const artist = document.getElementById('suno-artist').value.trim() || 'Suno AI x Dustin';
        const url = document.getElementById('suno-url').value.trim();

        if (!url) return;

        const newTrack = {
          id: `suno-${Date.now()}`,
          title: title,
          artist: artist,
          duration: "3:00",
          url: url
        };

        siteData.music.tracks.unshift(newTrack);
        renderPlaylistChips();
        loadTrack(0);
        playAudio();
        modal.classList.remove('open');
        showToast(`Loaded track: "${title}"`);
        form.reset();
      });
    }
  }

  // --- Quick Edit / Hermes Agent Studio Drawer ---
  function initHermesStudio() {
    const openBtn = document.getElementById('btn-open-studio');
    const modal = document.getElementById('modal-studio');
    const closeBtn = document.getElementById('btn-close-studio');
    const form = document.getElementById('form-studio');
    const downloadBtn = document.getElementById('btn-download-json');
    const copyJsonBtn = document.getElementById('btn-copy-json');

    if (openBtn && modal) {
      openBtn.addEventListener('click', () => {
        modal.classList.add('open');
      });
    }
    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => {
        modal.classList.remove('open');
      });
    }
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('open');
      });
    }

    // Keyboard shortcut: Ctrl + E or Cmd + E opens Studio
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        modal?.classList.toggle('open');
      }
    });

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!siteData) return;

        siteData.profile.phone = document.getElementById('edit-phone').value.trim();
        siteData.profile.email = document.getElementById('edit-email').value.trim();
        siteData.profile.tagline = document.getElementById('edit-tagline').value.trim();
        siteData.profile.bio = document.getElementById('edit-bio').value.trim();
        siteData.profile.hermesAgent.lastSync = new Date().toISOString();

        renderSite();
        modal.classList.remove('open');
        showToast('Site settings updated live & Hermes timestamp logged!');
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        const jsonStr = JSON.stringify(siteData, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'site-content.json';
        a.click();
        URL.revokeObjectURL(url);
        showToast('site-content.json downloaded for Git push!');
      });
    }

    if (copyJsonBtn) {
      copyJsonBtn.addEventListener('click', () => {
        const jsonStr = JSON.stringify(siteData, null, 2);
        navigator.clipboard.writeText(jsonStr).then(() => {
          showToast('Full JSON payload copied to clipboard!');
        });
      });
    }
  }

  // --- Copy To Clipboard Helpers ---
  function initCopyButtons() {
    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-copy');
        let val = '';
        if (type === 'phone') {
          val = siteData?.profile?.phone || document.getElementById('contact-phone')?.textContent;
        } else if (type === 'email') {
          val = siteData?.profile?.email || document.getElementById('contact-email')?.textContent;
        } else {
          val = btn.getAttribute('data-value') || '';
        }

        if (val) {
          navigator.clipboard.writeText(val.trim()).then(() => {
            showToast(`Copied ${val} to clipboard!`);
          });
        }
      });
    });
  }

  // --- Toast Notification ---
  function showToast(message) {
    let toast = document.getElementById('site-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'site-toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.display = 'block';

    setTimeout(() => {
      toast.style.display = 'none';
    }, 3200);
  }

  // --- Quote Button Listeners ---
  function initQuoteControls() {
    const prevBtn = document.getElementById('btn-prev-quote');
    const nextBtn = document.getElementById('btn-next-quote');

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        renderQuote(currentQuoteIndex - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        renderQuote(currentQuoteIndex + 1);
      });
    }

    // Auto rotate quotes every 14 seconds
    setInterval(() => {
      renderQuote(currentQuoteIndex + 1);
    }, 14000);
  }

  // --- Bootloader on DOM Ready ---
  document.addEventListener('DOMContentLoaded', () => {
    initAmbientCanvas();
    initCursorGlow();
    initQuoteControls();
    initSunoModal();
    initHermesStudio();
    initCopyButtons();
    loadSiteContent();
  });
})();
