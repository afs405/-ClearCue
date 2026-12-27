// Everything, including the English OCR model, is served by ClearCue itself.
(() => {
  'use strict';
  const assets = new URL('vendor/', document.currentScript.src);
  const url = name => new URL(name, assets).href;
  const maxChars = 100000;
  const maxScans = 10;
  let ocrScript;

  function loadOCR() {
    if (!ocrScript) {
      ocrScript = new Promise((resolve, reject) => {
        const tag = document.createElement('script');
        tag.src = url('tesseract.min.js');
        tag.onload = resolve;
        tag.onerror = () => {
          ocrScript = null;
          reject(Error('The scanner could not load. Reopen the app while online and try again.'));
        };
        document.head.append(tag);
      });
    }
    return ocrScript;
  }

  function makeCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(width));
    canvas.height = Math.max(1, Math.ceil(height));
    return canvas;
  }

  async function photo(file) {
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const scale = Math.min(1.6, 2400 / Math.max(bitmap.width, bitmap.height));
      const canvas = makeCanvas(bitmap.width * scale, bitmap.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return canvas;
    } catch {
      throw Error('This photo could not be read. Try a clear, upright JPEG or PNG.');
    } finally {
      bitmap?.close();
    }
  }

  function getLines(items) {
    // A PDF may store each word in its own fragment, even on the same line.
    let text = '', last;
    for (const item of items) {
      if (typeof item.str !== 'string') continue;
      if (last && !last.hasEOL && !/\s$/.test(text) && !/^\s/.test(item.str)) {
        const gap = item.transform[4] - last.transform[4] - last.width;
        if (Math.abs(item.transform[5] - last.transform[5]) > Math.max(3, last.height * 0.65)) text += '\n';
        else if (gap > Math.max(0.5, last.height * 0.14)) text += ' ';
      }
      text += item.str + (item.hasEOL ? '\n' : '');
      last = item;
    }
    return text.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
  }

  async function readPDF(file, recognise, progress) {
    const pdfjs = await import(url('pdf.min.mjs'));
    pdfjs.GlobalWorkerOptions.workerSrc = url('pdf.worker.min.mjs');
    const task = pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false,
      useWasm: false, useSystemFonts: true, maxImageSize: 32000000,
      // Embedded links and document actions are never visited or executed.
      useWorkerFetch: false, verbosity: 0
    });
    try {
      const pdf = await task.promise;
      if (pdf.numPages > 100) throw Error('Please choose a PDF with 100 pages or fewer.');
      const pages = [], missing = [];
      let length = 0, scans = 0;
      for (let i = 1; i <= pdf.numPages; i++) {
        const label = 'Page ' + i + ' of ' + pdf.numPages;
        progress(label + ' · Reading text…');
        const page = await pdf.getPage(i);
        let text = getLines((await page.getTextContent()).items);
        if (!text) {
          if (++scans > maxScans) throw Error('Please split the PDF into smaller files with up to 10 scanned pages each.');
          const base = page.getViewport({scale: 1});
          const viewport = page.getViewport({scale: Math.min(3, 2400 / Math.max(base.width, base.height))});
          const canvas = makeCanvas(viewport.width, viewport.height);
          await page.render({canvas, canvasContext: canvas.getContext('2d'), viewport}).promise;
          text = await recognise(canvas, label);
        }
        page.cleanup();
        if (text) {
          length += text.length + (pages.length ? 2 : 0);
          if (length > maxChars) throw Error('Please choose a shorter extract of up to 100,000 characters.');
          pages.push(text);
        } else missing.push(i);
      }
      if (pages.length && missing.length) pages.unshift('[No readable text on PDF pages ' + missing.join(', ') + '. Check the original.]');
      return pages.join('\n\n');
    } catch (e) {
      if (e.name === 'PasswordException') throw Error('Choose an unlocked PDF or paste its text.');
      if (e.name === 'InvalidPDFException') throw Error('This PDF appears damaged. Choose another copy.');
      throw e;
    } finally {
      await task.destroy();
    }
  }

  async function read(file, progress = () => {}) {
    if (!file?.size || file.size > 10485760) throw Error('Choose a non-empty file up to 10 MB.');
    if (location.protocol === 'file:') throw Error('Open ClearCue from its live website or desktop launcher to scan documents.');
    let worker, pageLabel;
    async function recognise(canvas, label) {
      pageLabel = label;
      progress(label + ' · Preparing English text recognition…');
      try {
        if (!worker) {
          await loadOCR();
          worker = await window.Tesseract.createWorker('eng', 1, {
            workerPath: url('worker.min.js'), workerBlobURL: false,
            corePath: url('tesseract-core-lstm.wasm.js'), langPath: assets.href.slice(0,-1),
            cacheMethod: 'none', gzip: true,
            logger: event => {
              if (event.status === 'recognizing text') {
                progress(pageLabel + ' · Scanning ' + Math.round(100 * event.progress) + '%');
              }
            }
          });
        }
        const result = await worker.recognize(canvas);
        return result.data.text.trim();
      } catch {
        throw Error('Text recognition could not finish. Try a smaller, brighter image or reopen the reader while online.');
      } finally {
        canvas.width = canvas.height = 1;
      }
    }

    try {
      let text;
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        progress('Opening PDF…');
        text = await readPDF(file, recognise, progress);
      } else if (/^image\/(png|jpeg|webp)$/.test(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name)) {
        text = await recognise(await photo(file), 'Photo');
      } else throw Error('Choose a PDF, JPEG, PNG or WebP file.');
      if (!text) throw Error('No text found. Try a sharper picture with the whole page in good light.');
      if (text.length > maxChars) throw Error('Please choose a shorter extract of up to 100,000 characters.');
      return text;
    } finally {
      if (worker) await worker.terminate();
    }
  }

  window.ClearCueScan = Object.freeze({read});
})();
