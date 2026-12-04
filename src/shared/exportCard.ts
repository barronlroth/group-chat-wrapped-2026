import { toBlob, toPng } from 'html-to-image';
import JSZip from 'jszip';

export interface ExportCardItem {
  filename: string;
  element: HTMLElement;
}

const EXPORT_OPTIONS = {
  pixelRatio: 2,
  cacheBust: true,
  width: 540,
  height: 960,
  style: {
    transform: 'scale(1)',
    transformOrigin: 'top left',
    width: '540px',
    height: '960px',
  },
};

export async function renderCardToPngDataUrl(node: HTMLElement): Promise<string> {
  return toPng(node, EXPORT_OPTIONS);
}

export async function renderCardToBlob(node: HTMLElement): Promise<Blob> {
  const blob = await toBlob(node, EXPORT_OPTIONS);
  if (!blob) throw new Error('Failed to render 9:16 card image');
  return blob;
}

export async function copyCardToClipboard(node: HTMLElement): Promise<'copied' | 'downloaded'> {
  const blob = await renderCardToBlob(node);
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return 'copied';
    } catch {
      // Fallback to download when browser blocks clipboard write
    }
  }
  triggerBlobDownload(blob, 'group-chat-wrapped-2026.png');
  return 'downloaded';
}

export async function downloadCardPng(node: HTMLElement, filename: string): Promise<void> {
  const blob = await renderCardToBlob(node);
  const safeName = filename.endsWith('.png') ? filename : `${filename}.png`;
  triggerBlobDownload(blob, safeName);
}

export async function downloadCardsZip(
  items: ExportCardItem[],
  zipName = 'group-chat-wrapped-2026.zip',
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  const zip = new JSZip();
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const blob = await renderCardToBlob(item.element);
    const safeName = item.filename.endsWith('.png') ? item.filename : `${item.filename}.png`;
    zip.file(safeName, blob);
    onProgress?.(i + 1, items.length);
  }
  const archive = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(archive, zipName);
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
