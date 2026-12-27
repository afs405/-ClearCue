# ClearCue document reader dependencies

All files below are served from the app's own origin. No third-party CDNs,
remote OCR services or external API keys are involved. The files were copied
unmodified after comparing each npm archive with its SHA-512 integrity value.

| Package | Files | Terms |
| --- | --- | --- |
| [pdfjs-dist 6.5.438](https://www.npmjs.com/package/pdfjs-dist/v/6.5.438) | legacy/build/pdf.min.mjs and legacy/build/pdf.worker.min.mjs | Mozilla Foundation, [Apache 2.0](PDF-LICENSE.txt) |
| [tesseract.js 6.0.1](https://www.npmjs.com/package/tesseract.js/v/6.0.1) | dist/tesseract.min.js and dist/worker.min.js | [Apache 2.0](TESSERACT-LICENSE.txt) plus the adjacent .LICENSE.txt notices |
| [tesseract.js-core 6.1.2](https://www.npmjs.com/package/tesseract.js-core/v/6.1.2) | tesseract-core-lstm.wasm.js | [Apache 2.0](CORE-LICENSE.txt) |
| [@tesseract.js-data/eng 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/eng/v/1.0.0) | 4.0.0_best_int/eng.traineddata.gz | MIT package metadata, see below. [Tesseract language data](https://github.com/tesseract-ocr/tessdata_fast) is distributed under [Apache 2.0](CORE-LICENSE.txt). |

The English model is supplied by [naptha/tessdata](https://github.com/naptha/tessdata).
The npm package identifies Balearica as its author and MIT as its package licence.

## MIT licence

Copyright (c) Balearica and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
