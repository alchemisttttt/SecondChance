export interface PreparedImage {
  base64: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  dataUrl: string;
  isSample?: boolean;
}

const MAX_DIMENSION = 1024;
const JPEG_QUALITY = 0.82;
const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB pre-compression safety cap

/**
 * Resizes and compresses a user-selected image file strictly in browser memory.
 * Photos are never written to disk, localStorage, or cloud storage.
 */
export async function prepareImageFile(file: File): Promise<PreparedImage> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select an image file (JPG, PNG, or WebP).");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("That photo is too large. Please pick an image under 15 MB.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    return compressImageElement(img, false);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Loads the bundled sample glass jar photo into the exact same in-memory format
 * as a user photo so judges can test the full AI flow in one tap.
 */
export async function loadSampleImage(): Promise<PreparedImage> {
  const res = await fetch("/sample-glass-jar.jpg");
  if (!res.ok) {
    throw new Error("Couldn't load the sample photo. Please try uploading a photo instead.");
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await loadHtmlImage(objectUrl);
    return compressImageElement(img, true);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read that image. Try a JPG or PNG photo."));
    img.src = src;
  });
}

function compressImageElement(img: HTMLImageElement, isSample: boolean): PreparedImage {
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width <= 0 || height <= 0) {
    throw new Error("That image appears to be empty or corrupted.");
  }

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Your browser could not process this image.");
  }

  // Paint a clean background for transparent PNGs/WebPs before JPEG encoding
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) {
    throw new Error("Failed to encode image.");
  }

  return {
    base64: dataUrl.slice(commaIdx + 1),
    mimeType: "image/jpeg",
    dataUrl,
    isSample,
  };
}
