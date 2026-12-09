(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const dialog = $('materialQrDialog'), video = $('materialQrVideo'), input = $('materialQrInput');
  const status = $('materialQrStatus');
  let stream = null, running = false, frameHandle = null, detector = null, previousFocus = null, lastCode = '';
  const message = text => { status.textContent = text; };
  function parse(raw) {
    if (typeof raw !== 'string' || raw.length > 512) return { error: 'Código inválido ou muito longo.' };
    let text = raw.trim(), kind = 'material';
    if (text.startsWith('{')) {
      let payload;
      try { payload = JSON.parse(text); } catch { return { error: 'QR JSON inválido.' }; }
      if (!payload || payload.v !== 1 || !['material','bin'].includes(payload.type) || payload.warehouse !== 'W4') return { error: 'Formato ou almoxarifado não suportado.' };
      kind = payload.type;
      text = kind === 'material' ? payload.code : payload.location;
    }
    if (typeof text !== 'string') return { error: 'Código ausente.' };
    text = text.trim().toUpperCase();
    if (kind === 'material' && /^C\d+P\d+N\d+(?:B\d+)?$/.test(text)) kind = 'bin';
    if (kind === 'material') {
      if (!/^(?:Z-)?[A-Z0-9][A-Z0-9-]{0,63}$/.test(text)) return { error: 'Formato de material inválido. Não utilize links no QR.' };
      return { kind, code: text.replace(/^Z-/, '') };
    }
    if (!/^C\d+P\d+N\d+(?:B\d+)?$/.test(text)) return { error: 'Formato de BIN não reconhecido.' };
    return { kind, code: text };
  }
  function identify(raw) {
    const result = parse(raw);
    if (result.error) { lastCode = ''; message(result.error); return; }
    lastCode = result.code;
    input.value = result.code;
    message(result.kind === 'bin' ? `Localização identificada: ${result.code}. Não é confirmação de material ou saldo.` : `Código identificado: ${result.code}. Copie o código e pesquise no Infraspeak. Nenhum saldo foi consultado.`);
  }
  function stop() {
    running = false;
    if (frameHandle !== null) cancelAnimationFrame(frameHandle);
    frameHandle = null;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null; video.srcObject = null; video.classList.remove('active');
  }
  async function scanLoop() {
    if (!running || !detector) return;
    try {
      const results = await detector.detect(video);
      if (!running) return;
      if (results.length && results[0].rawValue) { identify(results[0].rawValue); stop(); return; }
    } catch { /* frame ainda nao pronto */ }
    if (running) frameHandle = requestAnimationFrame(() => { setTimeout(() => { if (running) scanLoop(); }, 160); });
  }
  async function start() {
    stop();
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) { message('Câmera indisponível. Use HTTPS, imagem ou digitação manual.'); return; }
    if (!('BarcodeDetector' in window)) { message('Leitura automática não suportada neste navegador. Use imagem em navegador compatível ou digite o código.'); return; }
    try {
      detector = new BarcodeDetector({ formats: ['qr_code'] });
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      video.srcObject = stream; video.classList.add('active');
      await video.play(); running = true; message('Aponte a câmera para o QR Code.'); scanLoop();
    } catch { stop(); message('Não foi possível abrir a câmera. Confira a permissão ou digite o código.'); }
  }
  async function readFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) { message('Selecione uma imagem de até 8 MB.'); return; }
    if (!('BarcodeDetector' in window)) { message('Leitura de imagem indisponível neste navegador. Digite o código.'); return; }
    try {
      const bitmap = await createImageBitmap(file);
      const reader = new BarcodeDetector({ formats: ['qr_code'] });
      const results = await reader.detect(bitmap); bitmap.close();
      if (results.length) identify(results[0].rawValue);
      else message('Nenhum QR Code encontrado na imagem.');
    } catch { message('Não foi possível ler a imagem.'); }
  }
  $('materialQrLaunch').addEventListener('click', () => { previousFocus = document.activeElement; dialog.showModal(); $('materialQrStart').focus(); });
  $('materialQrClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { stop(); previousFocus?.focus(); });
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  $('materialQrStart').addEventListener('click', start);
  $('materialQrStop').addEventListener('click', () => { stop(); message('Câmera desligada.'); });
  $('materialQrCheck').addEventListener('click', () => identify(input.value));
  input.addEventListener('input', () => { lastCode = ''; });
  $('materialQrFile').addEventListener('change', e => readFile(e.target.files?.[0]));
  $('materialQrCopy').addEventListener('click', async () => {
    if (!lastCode) { message('Identifique um código antes de copiar.'); return; }
    try { await navigator.clipboard.writeText(lastCode); message(`Código ${lastCode} copiado. Cole no campo Procurar do Infraspeak.`); }
    catch { input.select(); message('Selecione e copie o código manualmente.'); }
  });
})();
