/* ==========================================================================
   IAMDUSTIN.COM — APPLICATION SCRIPT
   ========================================================================== */

(function () {
  'use strict';

  let siteData = null;
  let audioElement = new Audio();
  let isPlaying = false;
  let currentTrackIndex = 0;

  // Flashlight Mouse Reflection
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

  // Typewriter Live Date
  function initLiveDate() {
    const el = document.getElementById('live-date');
    if (!el) return;
    const now = new Date();
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const mo = months[now.getMonth()];
    const da = String(now.getDate()).padStart(2, '0');
    const yr = now.getFullYear();
    el.textContent = `${mo} ${da}, ${yr}`;
  }

  // Audio Machine (Time Fold Static)
  function initAudio() {
    if (!siteData || !siteData.music || !siteData.music.tracks.length) return;
    loadTrack(0);

    const playBtn = document.getElementById('btn-play');
    const prevBtn = document.getElementById('btn-prev');
    const nextBtn = document.getElementById('btn-next');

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

    // Suno stream injection
    const form = document.getElementById('form-suno');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('suno-url');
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
    const nameEl = document.getElementById('track-name');
    const artistEl = document.getElementById('track-artist');
    if (nameEl) nameEl.textContent = t.title.toLowerCase();
    if (artistEl) artistEl.textContent = t.artist.toLowerCase();
    audioElement.src = t.url;
  }

  function toggleAudio() {
    isPlaying ? pauseAudio() : playAudio();
  }

  function playAudio() {
    audioElement.play().then(() => {
      isPlaying = true;
      const btn = document.getElementById('btn-play');
      if (btn) btn.textContent = '[ pause ]';
    }).catch(e => console.log('Audio playback interaction needed', e));
  }

  function pauseAudio() {
    audioElement.pause();
    isPlaying = false;
    const btn = document.getElementById('btn-play');
    if (btn) btn.textContent = '[ play ]';
  }

  // Interactive Modals for AI Drip, Pitch Axis & Piano Studio
  function initModals() {
    const modal = document.getElementById('info-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    const modalClose = document.getElementById('modal-close');
    const modalAction = document.getElementById('modal-action-btn');

    function openModal(title, text) {
      if (!modal) return;
      modalTitle.textContent = title;
      modalBody.innerHTML = text;
      modal.classList.add('open');
    }

    function closeModal() {
      modal?.classList.remove('open');
    }

    modalClose?.addEventListener('click', closeModal);
    modalAction?.addEventListener('click', closeModal);
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });

    // AI Drip Trigger
    document.getElementById('link-aidrip')?.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(
        'ai drip // suno prompt studio',
        `<p><strong>Acoustic drip pipelines & generative sound synthesis.</strong></p>
         <p style="margin-top:0.75rem;">A precision prompt matrix designed for Suno AI audio pipelines, combining tactile pre-1920 polyphonic harmonics with modern synthetic saturation.</p>
         <p style="margin-top:0.75rem;">Status: <span style="color:#10b981; font-weight:700;">active pipeline</span> // integrated with Time Fold Static below.</p>`
      );
    });

    // Pitch Axis Theory Trigger
    document.getElementById('link-pitchaxis')?.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(
        'pitch axis theory // modal crucible',
        `<p><strong>Harmonic theory & modal interchange pedagogy.</strong></p>
         <p style="margin-top:0.75rem;">Pitch Axis theory establishes an unwavering tonal center (pedal-point axis) across which parallel modes shift (Ionian, Dorian, Phrygian, Lydian, Mixolydian, Aeolian, Locrian). Used by classical and modern harmonic architects to generate controlled dissonance and emotional weight.</p>
         <p style="margin-top:0.75rem;">Curriculum materials archived at The Brain Garden Piano Studio.</p>`
      );
    });

    // Piano Studio Trigger
    document.getElementById('link-piano')?.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(
        'the brain garden piano studio // braingarden.iamdustin.com',
        `<p><strong>Pre-1920 classical piano pedagogy & tactile touch.</strong></p>
         <p style="margin-top:0.75rem;">Private atelier dedicated to Bach polyphony, Chopin cantabile rubato, and neural keyboard technique. Focus on physical weight transfer and acoustic depth.</p>
         <p style="margin-top:0.75rem;">Subdomain configured: <span style="font-family:var(--font-typewriter); font-weight:700;">braingarden.iamdustin.com</span></p>
         <p style="margin-top:0.75rem;">Direct enquiries via telephone or Zoho email below.</p>`
      );
    });

    // Magic Walnut Trigger
    document.getElementById('link-magicwalnut')?.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(
        'the magic walnut // magicwalnut.iamdustin.com',
        `<p><strong>Woodcraft, organic botanical curiosities & natural sculptures.</strong></p>
         <p style="margin-top:0.75rem;">Tactile physical craft, carved hardwood forms, rare specimens, and botanical explorations.</p>
         <p style="margin-top:0.75rem;">Subdomain configured: <span style="font-family:var(--font-typewriter); font-weight:700;">magicwalnut.iamdustin.com</span></p>`
      );
    });

    // Time Fold Static Trigger
    document.getElementById('link-audio')?.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('audio-section')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  // Copy helper
  function initCopy() {
    document.querySelectorAll('[data-copy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-copy');
        const val = type === 'phone' ? '+1 (555) 019-2834' : 'dustin@iamdustin.com';
        navigator.clipboard.writeText(val).then(() => {
          btn.textContent = '[copied]';
          setTimeout(() => {
            btn.textContent = '[copy]';
          }, 1500);
        });
      });
    });
  }

  // Bootloader
  document.addEventListener('DOMContentLoaded', async () => {
    initFlashlight();
    initLiveDate();
    initCopy();
    initModals();
    try {
      const res = await fetch('data/site-content.json');
      if (res.ok) {
        siteData = await res.json();
      }
    } catch (e) {
      console.warn('Fallback data loaded');
    }
    initAudio();
  });
})();
