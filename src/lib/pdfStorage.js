const DB_NAME = 'pitchconnect_pdf_db';
const STORE_NAME = 'pdfs';
const DB_VERSION = 1;

function openPdfDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open PDF storage'));
  });
}

export async function savePdfBlob(key, fileOrBlob) {
  const db = await openPdfDb();
  const buffer = await fileOrBlob.arrayBuffer();
  const blob = new Blob([buffer], { type: 'application/pdf' });
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, key);
    tx.oncomplete = () => {
      db.close();
      resolve(key);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Failed to store PDF file'));
    };
  });
}

export async function getPdfBlob(key) {
  const db = await openPdfDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => {
      db.close();
      resolve(req.result || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error('Failed to read PDF file'));
    };
  });
}

export function dataUrlToBlob(dataUrl) {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/pdf';
  const base64 = parts[1] || '';
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function resolveDeckPdfUrl(fileUrl) {
  if (!fileUrl) {
    return { url: '', revoke: false, blob: null };
  }

  if (fileUrl.startsWith('idb://')) {
    const key = fileUrl.slice('idb://'.length);
    const blob = await getPdfBlob(key);
    if (!blob || blob.size === 0) {
      throw new Error('Stored PDF file could not be found. Please re-upload the PDF.');
    }
    return {
      url: URL.createObjectURL(blob),
      revoke: true,
      blob,
    };
  }

  if (fileUrl.startsWith('data:')) {
    const blob = dataUrlToBlob(fileUrl);
    return {
      url: URL.createObjectURL(blob),
      revoke: true,
      blob,
    };
  }

  return { url: fileUrl, revoke: false, blob: null };
}
