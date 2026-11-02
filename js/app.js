/* ==========================================================================
   IAMDUSTIN.COM — TYPEWRITER ENGINE
   ========================================================================== */

(function () {
  'use strict';

  let siteData = null;
  let audioElement = new Audio();
  let isPlaying = false;
  let currentTrackIndex = 0;

  // Live date formatting (typewriter style)
  function initTypeDate() {
    const el = document.getElementById('type-date');
    if (!el) return;
    const now = new Date();
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const mo = months[now.getMonth()];
    const da = String(now.getDate()).padStart(2, '0');
    const yr = now.getFullYear();
    el.textContent = `${mo} ${da}, ${yr}`;
  }

  // Audio system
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

    // Load Suno stream
    const form = document.getElementById('form-suno');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('suno-url');
        const url = input?.value.trim();
        if (url) {
          siteData.music.tracks.unshift({
            title: "time fold static // live tape",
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

  // Smooth scroll links
  function initLinks() {
    const linkAudio = document.getElementById('link-audio');
    if (linkAudio) {
      linkAudio.addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('audio-section')?.scrollIntoView({ behavior: 'smooth' });
      });
    }
    const linkPiano = document.getElementById('link-piano');
    if (linkPiano) {
      linkPiano.addEventListener('click', (e) => {
        e.preventDefault();
        alert('the brain garden piano studio: classical counterpoint, neural technique, private pedagogy.');
      });
    }
  }

  // Bootloader
  document.addEventListener('DOMContentLoaded', async () => {
    initTypeDate();
    initCopy();
    initLinks();
    try {
      const res = await fetch('data/site-content.json');
      if (res.ok) {
        siteData = await res.json();
      }
    } catch (e) {
      console.warn('Fallback data');
    }
    initAudio();
  });
})();
