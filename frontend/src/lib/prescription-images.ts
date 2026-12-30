/**
 * Lưu ảnh đơn thuốc do người dùng tải lên.
 *
 * Ảnh đơn là dữ liệu sức khỏe nên không nằm trong mã nguồn hay thư mục công khai, và
 * trạng thái ứng dụng chỉ giữ mã ảnh. Bản minh họa cất ảnh trong IndexedDB của trình duyệt.
 * Khi có backend, đổi phần thân các hàm sang kho lưu trữ riêng tư (S3, MinIO):
 *   savePrescriptionImage  -> xin URL tải lên có chữ ký, rồi PUT ảnh
 *   loadPrescriptionImage  -> xin URL xem có hạn, máy chủ kiểm tra quyền trước khi cấp
 */
const DB = "self-care-health";
const STORE = "prescription-images";
const MAX_SIDE = 1600;

export const MAX_UPLOAD_MB = 15;
export const ACCEPTED_IMAGES = ["image/jpeg", "image/png", "image/webp"];

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      tx.onabort = tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}

/** Downscale and compress locally in the browser; redrawing on canvas also strips EXIF GPS. */
export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Trình duyệt không hỗ trợ canvas");
  // Transparent PNGs need a white background so prescription text remains legible
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // Browsers without WebP encoding return PNG, so fall back to JPEG for smaller size
  const encode = (type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.82));
  let blob = await encode("image/webp");
  if (blob?.type !== "image/webp") blob = await encode("image/jpeg");
  if (!blob) throw new Error("Không nén được ảnh");
  return blob;
}

export async function savePrescriptionImage(blob: Blob): Promise<string> {
  const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await run("readwrite", (store) => store.put(blob, id));
  return id;
}

export const loadPrescriptionImage = (id: string) =>
  run<Blob | undefined>("readonly", (store) => store.get(id));

export async function clearPrescriptionImages() {
  try {
    await run("readwrite", (store) => store.clear());
  } catch {
    /* IndexedDB blocked; nothing to clear */
  }
}
