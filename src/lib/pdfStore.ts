/** IndexedDB store for pattern PDF blobs (keeps localStorage small). */

const DB_NAME = "yarntime-pdfs";
const DB_VERSION = 1;
const STORE = "pdfs";

export type PdfRecord = {
  projectId: string;
  name: string;
  blob: Blob;
  updatedAt: string;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error ?? new Error("IDB open failed"));
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "projectId" });
      }
    };
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IDB transaction failed"));
    tx.onabort = () => reject(tx.error ?? new Error("IDB transaction aborted"));
  });
}

export async function putPdf(
  projectId: string,
  name: string,
  blob: Blob,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).put({
    projectId,
    name,
    blob,
    updatedAt: new Date().toISOString(),
  } satisfies PdfRecord);
  await txDone(tx);
  db.close();
}

export async function getPdf(projectId: string): Promise<PdfRecord | null> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readonly");
  const request = tx.objectStore(STORE).get(projectId);
  const record = await new Promise<PdfRecord | null>((resolve, reject) => {
    request.onsuccess = () => resolve((request.result as PdfRecord) ?? null);
    request.onerror = () => reject(request.error ?? new Error("IDB get failed"));
  });
  await txDone(tx);
  db.close();
  return record;
}

export async function deletePdf(projectId: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).delete(projectId);
  await txDone(tx);
  db.close();
}

export async function clearAllPdfs(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).clear();
  await txDone(tx);
  db.close();
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, data] = dataUrl.split(",");
  const mime = /data:([^;]+)/.exec(header)?.[1] ?? "application/pdf";
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Sentinel persisted in localStorage instead of embedding PDF bytes */
export const PDF_IDB_SENTINEL = "idb:v1";

export function isPdfSentinel(value: string | null | undefined): boolean {
  return value === PDF_IDB_SENTINEL;
}

export function isInlinePdfData(value: string | null | undefined): boolean {
  return !!value && value.startsWith("data:application/pdf");
}

export function isBlobUrl(value: string | null | undefined): boolean {
  return !!value && value.startsWith("blob:");
}
