import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { extractPdfText } from './documentTools.mjs';

GlobalWorkerOptions.workerSrc = workerUrl;

export function readPdfText(file, signal) {
  return extractPdfText(file, data => getDocument({ data, isEvalSupported: false }), { signal });
}
