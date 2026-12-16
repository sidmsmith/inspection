/* look=mobile (see css/look-mobile.css): the base mobile title bar, footer, scan field and windows around the same app.
   Loaded after the app's own script, before the page's load event. Everything that inspects, uploads or locks is untouched:
   this file only moves two buttons into the footer and shows the status messages the base mobile way. */
(() => {
  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const card = document.getElementById('inspectionCaptureCard');
  const fromMenu = !!document.referrer;                       // opened from a menu: there is a screen to go back to
  const inForm = () => document.body.classList.contains('inspection-layout-active');

  // the theme picked in the normal app is neither used nor changed
  loadTheme = () => { activeThemeKey = 'default'; };
  themeLogo.remove();                                         // an image without a source stops the picture of the form

  const bar = el('<header id="lmBar"><button type="button" aria-label="Menu">u</button><h1>Inspection</h1><i></i></header>');
  const foot = el('<footer id="lmFoot"><button type="button" class="back" aria-label="Previous">p</button></footer>');
  const over = el('<div id="lmOver"></div>');
  card.before(bar); card.after(foot, over);
  foot.append(cameraBtn, checkinBtn);
  bar.firstChild.hidden = !fromMenu;

  // ---------- windows ----------
  let onKey = null;
  const clear = () => { over.innerHTML = ''; over.className = ''; over.onclick = null; onKey = null; criteriaInput.classList.remove('lm-bad'); };
  const wait = () => { clear(); over.innerHTML = '<div class="wait"><i></i>Loading....</div>'; };
  const ask = (title, text, yes, no) => new Promise((done) => {
    clear(); over.innerHTML = `<div class="box" role="alertdialog" aria-label="${title}"><h2>${title}</h2><p>${escapeHtml(text)}</p><div>${no ? `<button type="button" class="no">${no}</button>` : ''}<button type="button" class="yes">${yes}</button></div></div>`;
    const end = (v) => { clear(); done(v); };
    over.querySelector('.yes').onclick = () => end(true); if (no) over.querySelector('.no').onclick = () => end(false);
    onKey = (e) => { if (e.key === 'Escape') end(!no); };
    over.querySelector(no ? '.no' : '.yes').focus();
  });
  document.addEventListener('keydown', (e) => { if (onKey) onKey(e); });
  function fieldError(text) {
    clear(); criteriaInput.classList.add('lm-bad'); criteriaInput.focus(); criteriaInput.select();
    const r = criteriaInput.getBoundingClientRect(); over.className = 'light';
    over.append(el(`<div class="tip" role="alert" style="left:${r.x + r.width / 2 - 115}px;top:${r.bottom + 10}px">${escapeHtml(text)}</div>`));
    const close = () => { clear(); criteriaInput.focus(); };
    over.onclick = close; onKey = (e) => { if (e.key.length === 1 || e.key === 'Escape') close(); };
  }

  // ---------- the app's status line ----------
  const appStatus = status;
  status = (text, type = 'info') => {
    appStatus(text, type);
    if (type === 'error') { if (token && !inForm()) fieldError(text); else ask('Error', text, 'OK'); return; }
    if (/\.\.\.$/.test(text)) wait(); else clear();
    if (/ Loaded$/.test(text)) window.scrollTo(0, 0); else if (token && !inForm()) criteriaInput.focus();
  };

  // ---------- scan field ----------
  criteriaInput.closest('.mb-3').querySelector('.form-label').textContent = 'Object ID';
  criteriaInput.placeholder = 'Trailer, PO, ASN, LPN, Shipment...';
  const go = el('<button type="button" id="lmGo">GO</button>'); criteriaInput.after(go);
  const submit = () => {
    if (!criteriaInput.value.trim()) { criteriaInput.focus(); return; }
    if (findBtn.disabled) fieldError('Not a valid trailer, PO, ASN, LPN, shipment, or location'); else findBtn.click();
  };
  go.onclick = submit;
  criteriaInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' && findBtn.disabled) { e.preventDefault(); e.stopPropagation(); submit(); } });

  // ---------- leaving ----------
  const toMenu = () => { if (fromMenu) history.back(); };
  bar.firstChild.onclick = async () => { if (await ask('Warning', 'Are you sure you want to exit?', 'Confirm', 'Cancel')) toMenu(); };
  foot.firstChild.onclick = async () => {
    if (!inForm()) { toMenu(); return; }
    if (!await ask('Warning', 'Leave this inspection? Your answers will not be saved.', 'Confirm', 'Cancel')) return;
    resetForm(); criteriaInput.value = ''; updateFindButton(''); window.scrollTo(0, 0); criteriaInput.focus();
  };
})();
