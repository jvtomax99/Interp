pdf.js (pdfjs-dist 6.5.438, legacy build), Apache License 2.0, https://github.com/mozilla/pdf.js
Used only by features/documents.js when the Hub owner adds a PDF: it turns each page into a picture.
The .mjs files are renamed .js so every server sends them as JavaScript.
To update: npm pack pdfjs-dist, copy legacy/build/pdf.min.mjs and pdf.worker.min.mjs here under these names.
