(function () {
  'use strict';

  // State
  let currentFile = null; // { name, type, dataUrl, base64, mimeType, isPdf }
  let currentTranslation = null;
  let savedTranslations = []; // Merged from site-content.json + localStorage
  let siteDiaryEntries = [];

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

  // Cursor glow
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

  // API Key Management
  const STORAGE_KEY_API = 'fwtt_gemini_key';
  const STORAGE_KEY_MODEL = 'fwtt_gemini_model';
  const STORAGE_KEY_TRANSLATIONS = 'fwtt_saved_translations_v1';

  function getApiKey() {
    return localStorage.getItem(STORAGE_KEY_API) || '';
  }

  function getModel() {
    return localStorage.getItem(STORAGE_KEY_MODEL) || 'gemini-2.5-flash';
  }

  function updateKeyStatusUI() {
    const key = getApiKey();
    const btn = $('btn-toggle-key');
    const label = $('key-status-label');
    if (key) {
      label.textContent = 'active';
      btn.classList.add('configured');
    } else {
      label.textContent = 'configure';
      btn.classList.remove('configured');
    }
  }

  function initKeyDrawer() {
    const drawer = $('key-drawer');
    const toggleBtn = $('btn-toggle-key');
    const saveBtn = $('btn-save-key');
    const clearBtn = $('btn-clear-key');
    const keyInput = $('api-key-input');
    const modelSelect = $('model-select');

    keyInput.value = getApiKey();
    modelSelect.value = getModel();
    updateKeyStatusUI();

    toggleBtn.addEventListener('click', () => {
      drawer.hidden = !drawer.hidden;
      if (!drawer.hidden) keyInput.focus();
    });

    saveBtn.addEventListener('click', () => {
      const val = keyInput.value.trim();
      const model = modelSelect.value;
      if (val) {
        localStorage.setItem(STORAGE_KEY_API, val);
        localStorage.setItem(STORAGE_KEY_MODEL, model);
        updateKeyStatusUI();
        drawer.hidden = true;
      } else {
        alert('please paste a valid Gemini API key.');
      }
    });

    clearBtn.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY_API);
      keyInput.value = '';
      updateKeyStatusUI();
    });
  }

  // File Handling (Drag/Drop, File Picker, Clipboard Paste)
  function initIntake() {
    const dropZone = $('drop-zone');
    const fileInput = $('file-input');
    const previewPanel = $('preview-panel');
    const imagePreview = $('image-preview');
    const pdfBadge = $('pdf-badge');
    const fileNameDisplay = $('file-name-display');
    const removeBtn = $('btn-remove-file');

    dropZone.addEventListener('click', () => fileInput.click());

    ['dragenter', 'dragover'].forEach((ev) => {
      dropZone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
      });
    });

    ['dragleave', 'drop'].forEach((ev) => {
      dropZone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
      });
    });

    dropZone.addEventListener('drop', (e) => {
      const files = e.dataTransfer.files;
      if (files && files.length > 0) processFile(files[0]);
    });

    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files.length > 0) {
        processFile(fileInput.files[0]);
      }
    });

    // Clipboard Screenshot Paste (Ctrl + V)
    window.addEventListener('paste', (e) => {
      const items = (e.clipboardData || e.originalEvent.clipboardData).items;
      for (const item of items) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          processFile(blob, `screenshot-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`);
          break;
        }
      }
    });

    removeBtn.addEventListener('click', () => {
      currentFile = null;
      fileInput.value = '';
      previewPanel.hidden = true;
      dropZone.hidden = false;
    });

    async function processFile(file, fallbackName) {
      const name = file.name || fallbackName || 'manuscript-scan.png';
      const type = file.type || 'image/png';
      fileNameDisplay.textContent = name;

      if (type === 'application/pdf') {
        // PDF Processing via PDF.js
        pdfBadge.hidden = false;
        const reader = new FileReader();
        reader.onload = async function (ev) {
          const typedarray = new Uint8Array(ev.target.result);
          try {
            if (window.pdfjsLib) {
              const loadingTask = window.pdfjsLib.getDocument({ data: typedarray });
              const pdf = await loadingTask.promise;
              const page = await pdf.getPage(1);
              const scale = 1.5;
              const viewport = page.getViewport({ scale });
              const canvas = document.createElement('canvas');
              const context = canvas.getContext('2d');
              canvas.height = viewport.height;
              canvas.width = viewport.width;
              await page.render({ canvasContext: context, viewport }).promise;

              const canvasDataUrl = canvas.toDataURL('image/jpeg', 0.85);
              imagePreview.src = canvasDataUrl;
              currentFile = {
                name,
                type: 'image/jpeg', // Rendered first page image for multimodal LLM
                originalType: 'application/pdf',
                dataUrl: canvasDataUrl,
                base64: canvasDataUrl.split(',')[1],
                mimeType: 'image/jpeg',
                isPdf: true,
                rawPdfDataUrl: `data:application/pdf;base64,${btoa(String.fromCharCode.apply(null, typedarray.subarray(0, 500000)))}`
              };
            }
          } catch (err) {
            console.error('PDF render error:', err);
            imagePreview.src = '../assets/matte-card-hires.jpg';
          }
          dropZone.hidden = true;
          previewPanel.hidden = false;
        };
        reader.readAsArrayBuffer(file);
      } else {
        // Standard Image (PNG, JPG, WEBP)
        pdfBadge.hidden = true;
        const reader = new FileReader();
        reader.onload = function (ev) {
          const dataUrl = ev.target.result;
          imagePreview.src = dataUrl;
          currentFile = {
            name,
            type,
            dataUrl,
            base64: dataUrl.split(',')[1],
            mimeType: type,
            isPdf: false
          };
          dropZone.hidden = true;
          previewPanel.hidden = false;
        };
        reader.readAsDataURL(file);
      }
    }
  }

  // LLM Translation Engine
  function initTranslator() {
    const btnTranslate = $('btn-translate');
    const workbenchSection = $('workbench-section');
    const workbenchLoading = $('workbench-loading');
    const workbenchResult = $('workbench-result');
    const loadingMessage = $('loading-message');
    const workbenchStatus = $('workbench-status');

    btnTranslate.addEventListener('click', async () => {
      if (!currentFile) {
        alert('please select or paste an image or PDF first.');
        return;
      }

      const apiKey = getApiKey();
      if (!apiKey) {
        $('key-drawer').hidden = false;
        $('api-key-input').focus();
        alert('please configure your Gemini API key in the drawer first.');
        return;
      }

      workbenchSection.hidden = false;
      workbenchLoading.hidden = false;
      workbenchResult.hidden = true;
      workbenchStatus.textContent = 'processing';
      workbenchSection.scrollIntoView({ behavior: 'smooth' });

      const messages = [
        'inspecting paleography & script...',
        'transcribing original language text verbatim...',
        'synthesizing philological vocabulary...',
        'translating into english prose with marginalia...'
      ];
      let msgIdx = 0;
      const interval = setInterval(() => {
        msgIdx = (msgIdx + 1) % messages.length;
        loadingMessage.textContent = messages[msgIdx];
      }, 1500);

      try {
        const titleHint = $('meta-title').value.trim();
        const sourceHint = $('meta-source').value.trim();
        const tone = $('trans-tone').value;

        const systemPrompt = `You are a world-class paleographer, philologist, and ancient text translator for an unfiltered manuscript ledger called "fuck what they told you".
Your duty is to examine the provided manuscript scan, screenshot, or archival plate, decipher its text, transcribe it with rigorous historical fidelity in its original language, and render an impactful, clear, and nuanced translation into English.

Tone instructions: ${
  tone === 'scholarly'
    ? 'Rigorous, scholarly, preserving ancient technical and philosophical vocabulary and exact syntax.'
    : tone === 'literary'
    ? 'Philosophical, evocative, literary resonance with poetic gravitas.'
    : 'Demystified, direct, modern plain English stripping away archaic pomp.'
}

${titleHint ? `Suggested title by user: "${titleHint}"` : ''}
${sourceHint ? `User source context: "${sourceHint}"` : ''}

You MUST return a VALID JSON object adhering strictly to this schema:
{
  "title": "A short, evocative title for this translated fragment (lowercase)",
  "source": "Original language, script dialect, estimated era, codex/fragment classification",
  "summary": "1-2 sentence overview of the subject matter",
  "original_text": "Verbatim transcription in original script/alphabet (Latin, Greek, archaic German/French/English, etc.) preserving line breaks",
  "translation": "Complete, beautifully rendered English translation",
  "notes": "Historical, linguistic, philosophical commentary explaining key terms, physical marginalia, and nuances"
}
Output pure JSON only. Do not wrap in markdown backticks.`;

        const model = getModel();
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

        const payload = {
          contents: [
            {
              parts: [
                { text: systemPrompt },
                {
                  inline_data: {
                    mime_type: currentFile.mimeType,
                    data: currentFile.base64
                  }
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.2,
            response_mime_type: "application/json"
          }
        };

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Gemini API error (${res.status}): ${errText}`);
        }

        const data = await res.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) throw new Error('No translation returned from model.');

        let parsed;
        try {
          parsed = JSON.parse(rawText.replace(/```json/g, '').replace(/```/g, '').trim());
        } catch (jsonErr) {
          console.warn('JSON parse error, attempting extraction:', jsonErr);
          parsed = {
            title: titleHint || 'fragment translation',
            source: sourceHint || 'archival document',
            summary: 'translated document',
            original_text: rawText,
            translation: rawText,
            notes: 'transcribed from plate.'
          };
        }

        clearInterval(interval);
        workbenchLoading.hidden = true;
        workbenchStatus.textContent = 'transcribed';

        // Prepare current translation object
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10);
        currentTranslation = {
          id: `fwtt-${Date.now().toString(36)}`,
          date: dateStr,
          title: parsed.title || titleHint || 'untitled translation',
          source: parsed.source || sourceHint || 'archival scan',
          summary: parsed.summary || '',
          original_text: parsed.original_text || '',
          translation: parsed.translation || '',
          notes: parsed.notes || '',
          imageDataUrl: currentFile.dataUrl,
          fileName: currentFile.name,
          isPdf: currentFile.isPdf,
          status: 'live'
        };

        renderWorkbenchResult(currentTranslation);

      } catch (err) {
        clearInterval(interval);
        workbenchLoading.hidden = true;
        workbenchStatus.textContent = 'error';
        alert(`translation failed: ${err.message}`);
        console.error(err);
      }
    });
  }

  function renderWorkbenchResult(t) {
    $('res-date').textContent = `[ ${t.date} ]`;
    $('res-title').textContent = t.title;
    $('res-source').textContent = t.source;
    $('res-summary').textContent = t.summary;
    $('res-orig-text').textContent = t.original_text;
    $('res-trans-text').textContent = t.translation;
    $('res-notes-body').textContent = t.notes;
    $('save-feedback').textContent = '';

    $('workbench-result').hidden = false;
  }

  // Save to Gallery & Local Storage
  function initSaveActions() {
    const btnSave = $('btn-save-to-gallery');
    const feedback = $('save-feedback');
    const btnCopyOrig = $('btn-copy-orig');
    const btnCopyTrans = $('btn-copy-trans');
    const btnCopyMarkdown = $('btn-copy-markdown');
    const btnPrint = $('btn-print-view');

    btnCopyOrig.addEventListener('click', () => {
      navigator.clipboard.writeText($('res-orig-text').textContent).then(() => {
        btnCopyOrig.textContent = '[copied]';
        setTimeout(() => (btnCopyOrig.textContent = '[copy]'), 1400);
      });
    });

    btnCopyTrans.addEventListener('click', () => {
      navigator.clipboard.writeText($('res-trans-text').textContent).then(() => {
        btnCopyTrans.textContent = '[copied]';
        setTimeout(() => (btnCopyTrans.textContent = '[copy]'), 1400);
      });
    });

    btnCopyMarkdown.addEventListener('click', () => {
      if (!currentTranslation) return;
      const t = currentTranslation;
      const md = `# ${t.title}
**Date:** ${t.date}  
**Source:** ${t.source}  

> ${t.summary}

### Original Transcription
\`\`\`
${t.original_text}
\`\`\`

### English Translation
${t.translation}

### Notes
${t.notes}
`;
      navigator.clipboard.writeText(md).then(() => {
        btnCopyMarkdown.textContent = '[copied markdown!]';
        setTimeout(() => (btnCopyMarkdown.textContent = '[ copy markdown ]'), 1600);
      });
    });

    btnPrint.addEventListener('click', () => window.print());

    btnSave.addEventListener('click', async () => {
      if (!currentTranslation) return;

      // 1. Try sending to local translate_server if available
      try {
        const localServerRes = await fetch('/api/save-entry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(currentTranslation)
        });
        if (localServerRes.ok) {
          const resp = await localServerRes.json();
          feedback.textContent = `[ saved directly to disk: assets/manuscripts/ and data/site-content.json! ]`;
        } else {
          saveToLocalStorage(currentTranslation);
          feedback.textContent = `[ saved to your browser gallery archive! click 'sync to site-content.json' to export. ]`;
        }
      } catch (e) {
        // Fallback to localStorage
        saveToLocalStorage(currentTranslation);
        feedback.textContent = `[ saved to your browser gallery archive! click 'sync to site-content.json' to export. ]`;
      }

      loadGallery();
    });
  }

  function saveToLocalStorage(entry) {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY_TRANSLATIONS) || '[]');
    // Prepend new entry
    existing.unshift(entry);
    localStorage.setItem(STORAGE_KEY_TRANSLATIONS, JSON.stringify(existing));
  }

  // Gallery Feed Loading
  async function loadGallery() {
    const feed = $('gallery-feed');
    if (!feed) return;

    // Load static entries from data/site-content.json if not yet fetched
    if (siteDiaryEntries.length === 0) {
      try {
        const res = await fetch('../data/site-content.json', { cache: 'no-cache' });
        if (res.ok) {
          const data = await res.json();
          siteDiaryEntries = (data.diary || []).map((d) => ({
            ...d,
            fromSiteContent: true,
            imageDataUrl: d.images?.[0]?.url ? `../${d.images[0].url}` : '../assets/brand-stencil-hires.jpg'
          }));
        }
      } catch (err) {
        console.warn('Could not load site-content.json:', err);
      }
    }

    const localEntries = JSON.parse(localStorage.getItem(STORAGE_KEY_TRANSLATIONS) || '[]');
    // Combine local entries with site-content entries, avoiding ID duplicates
    const seenIds = new Set();
    const combined = [];

    [...localEntries, ...siteDiaryEntries].forEach((item) => {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        combined.push(item);
      }
    });

    savedTranslations = combined;
    renderGalleryList(savedTranslations);
  }

  function renderGalleryList(entries) {
    const feed = $('gallery-feed');
    feed.innerHTML = '';

    if (!entries.length) {
      feed.innerHTML = '<p style="color:var(--ink-dim); font-style:italic;">[ archive empty. upload a manuscript scan above to begin the ledger. ]</p>';
      return;
    }

    entries.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'gallery-card';
      card.id = `gallery-card-${esc(item.id)}`;

      const thumbSrc = esc(item.imageDataUrl || (item.images?.[0]?.url ? `../${item.images[0].url}` : '../assets/brand-stencil-hires.jpg'));

      card.innerHTML = `
        <div class="gallery-card-main">
          <div class="gallery-card-thumb-wrap" data-img-url="${thumbSrc}" data-img-caption="${esc(item.title)}">
            <img src="${thumbSrc}" alt="${esc(item.title)}" class="gallery-card-thumb" loading="lazy">
            <span class="gallery-card-thumb-caption">[ inspect plate &nearr; ]</span>
          </div>

          <div class="gallery-card-body">
            <div class="gallery-card-header">
              <div>
                <span class="diary-date">[ ${esc(item.date)} ]</span>
                <h3 class="gallery-card-title">${esc(item.title)}</h3>
              </div>
              <span class="diary-source-tag">${esc(item.source || 'manuscript')}</span>
            </div>

            <p class="gallery-card-excerpt">${esc(item.summary || item.translation?.slice(0, 160) + '...')}</p>

            <div class="gallery-card-details" hidden>
              ${item.original_text ? `
                <div class="diary-block-wrap" style="margin-bottom:0.75rem;">
                  <span class="diary-block-label">&bull; transcription:</span>
                  <blockquote class="diary-transcription">${esc(item.original_text)}</blockquote>
                </div>
              ` : ''}

              <div class="diary-block-wrap" style="margin-bottom:0.75rem;">
                <span class="diary-block-label">&bull; translation:</span>
                <blockquote class="diary-translation">${esc(item.translation)}</blockquote>
              </div>

              ${item.notes ? `
                <div class="diary-notes" style="margin-top:0.75rem;">
                  <span class="diary-notes-label">&bull; notes:</span> ${esc(item.notes)}
                </div>
              ` : ''}
            </div>

            <div class="gallery-card-actions">
              <button class="btn-type-subtle btn-toggle-details" type="button">[ read full translation &darr; ]</button>
              <span style="color:var(--ink-dim); font-size:0.72rem;">${item.fromSiteContent ? 'ledger: site-content.json' : 'ledger: browser store'}</span>
            </div>
          </div>
        </div>
      `;

      // Expand / collapse details
      const toggleBtn = card.querySelector('.btn-toggle-details');
      const details = card.querySelector('.gallery-card-details');
      toggleBtn.addEventListener('click', () => {
        const isHidden = details.hidden;
        details.hidden = !isHidden;
        toggleBtn.textContent = isHidden ? '[ collapse translation &uarr; ]' : '[ read full translation &darr; ]';
      });

      // Lightbox click
      const thumbWrap = card.querySelector('.gallery-card-thumb-wrap');
      thumbWrap.addEventListener('click', () => {
        openModal(thumbWrap.dataset.imgUrl, thumbWrap.dataset.imgCaption);
      });

      feed.appendChild(card);
    });
  }

  // Filter gallery
  function initGalleryFilter() {
    const searchInput = $('gallery-search');
    searchInput.addEventListener('input', () => {
      const q = searchInput.value.toLowerCase().trim();
      if (!q) {
        renderGalleryList(savedTranslations);
        return;
      }
      const filtered = savedTranslations.filter((t) => {
        return (
          (t.title && t.title.toLowerCase().includes(q)) ||
          (t.source && t.source.toLowerCase().includes(q)) ||
          (t.summary && t.summary.toLowerCase().includes(q)) ||
          (t.translation && t.translation.toLowerCase().includes(q)) ||
          (t.original_text && t.original_text.toLowerCase().includes(q))
        );
      });
      renderGalleryList(filtered);
    });
  }

  // Lightbox Modal
  function openModal(src, caption) {
    const modal = $('image-modal');
    const img = $('modal-img');
    const cap = $('modal-caption');
    if (!modal || !img) return;
    img.src = src;
    if (cap) cap.textContent = caption || 'manuscript inspection';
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
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal?.classList.contains('open')) closeModal();
    });
  }

  // Export to site-content.json Modal
  function initExportModal() {
    const btnOpen = $('btn-export-json');
    const modal = $('export-modal');
    const btnClose = $('export-modal-close');
    const textarea = $('export-textarea');
    const btnCopy = $('btn-copy-export-json');
    const btnDownload = $('btn-download-export-json');

    btnOpen.addEventListener('click', () => {
      // Build clean JSON format for data/site-content.json
      const diaryFormat = savedTranslations.map((t, idx) => ({
        id: t.id || `folio-${String(idx + 1).padStart(3, '0')}`,
        date: t.date || new Date().toISOString().slice(0, 10),
        title: t.title || 'untitled manuscript',
        source: t.source || 'archival scan',
        summary: t.summary || '',
        original_text: t.original_text || '',
        translation: t.translation || '',
        notes: t.notes || '',
        images: t.images || [
          {
            url: t.imagePath || 'assets/brand-stencil-hires.jpg',
            caption: `plate: ${t.title || 'manuscript capture'}`
          }
        ],
        pdf: t.pdf || '',
        status: 'live'
      }));

      textarea.value = JSON.stringify(diaryFormat, null, 2);
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
    });

    btnClose.addEventListener('click', () => {
      modal.classList.remove('open');
      document.body.style.overflow = '';
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.remove('open');
        document.body.style.overflow = '';
      }
    });

    btnCopy.addEventListener('click', () => {
      navigator.clipboard.writeText(textarea.value).then(() => {
        btnCopy.textContent = '[ copied to clipboard! ]';
        setTimeout(() => (btnCopy.textContent = '[ copy json to clipboard ]'), 1600);
      });
    });

    btnDownload.addEventListener('click', () => {
      const blob = new Blob([textarea.value], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'site-content-diary.json';
      a.click();
    });
  }

  // Boot
  function boot() {
    initGlow();
    initKeyDrawer();
    initIntake();
    initTranslator();
    initSaveActions();
    initModal();
    initExportModal();
    initGalleryFilter();
    loadGallery();

    const yearEl = $('live-year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
