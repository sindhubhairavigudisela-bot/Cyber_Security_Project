/**
 * EVC Cryptographic Core
 * Uses Web Crypto API — PBKDF2 → AES-GCM
 * No passwords or keys are stored anywhere.
 */

export const EVC_MAGIC = new Uint8Array([0x45, 0x56, 0x43, 0x01]); // "EVC\x01"
export const FORMAT_VERSION = 1;
export const SALT_LENGTH = 32;       // 256-bit salt
export const IV_LENGTH = 12;         // 96-bit IV for AES-GCM
export const PBKDF2_ITERATIONS = 250_000;
export const KEY_LENGTH = 256;       // AES-256

/** Derive an AES-GCM key from a password + salt via PBKDF2 */
export async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);

  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );
}

/** EVC file container format (binary):
 *
 *  Offset   Length   Field
 *  ------   ------   -----
 *  0        4        Magic bytes: 0x45 0x56 0x43 0x01
 *  4        1        Format version (uint8)
 *  5        1        Original filename length (uint8, max 255)
 *  6        N        Original filename (UTF-8)
 *  6+N      1        MIME type length (uint8)
 *  7+N      M        MIME type (UTF-8)
 *  7+N+M    32       Salt (random, 256-bit)
 *  39+N+M   12       IV  (random, 96-bit)
 *  51+N+M   rest     AES-GCM ciphertext (includes 16-byte auth tag appended by SubtleCrypto)
 */

export interface EVCMetadata {
  originalFilename: string;
  mimeType: string;
}

export type ProgressCallback = (stage: string, pct: number) => void;

export async function encryptImage(
  imageBuffer: ArrayBuffer,
  filename: string,
  mimeType: string,
  password: string,
  onProgress?: ProgressCallback
): Promise<Uint8Array> {
  onProgress?.('Preparing image…', 5);

  const salt = window.crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const iv   = window.crypto.getRandomValues(new Uint8Array(IV_LENGTH));

  onProgress?.('Generating secure key…', 20);
  const key = await deriveKey(password, salt);

  onProgress?.('Encrypting image…', 50);
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    imageBuffer
  );

  onProgress?.('Creating EVC file…', 85);

  const encoder = new TextEncoder();
  const filenameBytes = encoder.encode(filename);
  const mimeBytes     = encoder.encode(mimeType);

  const headerSize =
    4 +                   // magic
    1 +                   // version
    1 + filenameBytes.length +
    1 + mimeBytes.length +
    SALT_LENGTH +
    IV_LENGTH;

  const output = new Uint8Array(headerSize + ciphertext.byteLength);
  let offset = 0;

  // Magic
  output.set(EVC_MAGIC, offset); offset += 4;
  // Version
  output[offset++] = FORMAT_VERSION;
  // Filename
  output[offset++] = filenameBytes.length;
  output.set(filenameBytes, offset); offset += filenameBytes.length;
  // MIME
  output[offset++] = mimeBytes.length;
  output.set(mimeBytes, offset); offset += mimeBytes.length;
  // Salt
  output.set(salt, offset); offset += SALT_LENGTH;
  // IV
  output.set(iv, offset); offset += IV_LENGTH;
  // Ciphertext
  output.set(new Uint8Array(ciphertext), offset);

  onProgress?.('Encryption complete', 100);
  return output;
}

export interface DecryptResult {
  imageBuffer: ArrayBuffer;
  mimeType: string;
  originalFilename: string;
}

export async function decryptEVC(
  evcBuffer: ArrayBuffer,
  password: string,
  onProgress?: ProgressCallback
): Promise<DecryptResult> {
  onProgress?.('Reading EVC file…', 10);

  const data = new Uint8Array(evcBuffer);

  // Validate magic
  if (data.length < 10) throw new Error('invalid_format');
  for (let i = 0; i < EVC_MAGIC.length; i++) {
    if (data[i] !== EVC_MAGIC[i]) throw new Error('invalid_format');
  }

  let offset = 4;

  // Version
  const version = data[offset++];
  if (version !== FORMAT_VERSION) throw new Error('invalid_version');

  // Filename
  const filenameLen = data[offset++];
  const decoder = new TextDecoder();
  const originalFilename = decoder.decode(data.slice(offset, offset + filenameLen));
  offset += filenameLen;

  // MIME
  const mimeLen = data[offset++];
  const mimeType = decoder.decode(data.slice(offset, offset + mimeLen));
  offset += mimeLen;

  // Salt
  const salt = data.slice(offset, offset + SALT_LENGTH);
  offset += SALT_LENGTH;

  // IV
  const iv = data.slice(offset, offset + IV_LENGTH);
  offset += IV_LENGTH;

  // Ciphertext
  const ciphertext = data.slice(offset);

  onProgress?.('Deriving decryption key…', 30);
  const key = await deriveKey(password, salt);

  onProgress?.('Decrypting image…', 60);
  let imageBuffer: ArrayBuffer;
  try {
    imageBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );
  } catch {
    throw new Error('wrong_password');
  }

  onProgress?.('Verifying integrity…', 90);
  onProgress?.('Decryption complete', 100);

  return { imageBuffer, mimeType, originalFilename };
}

/** Read metadata from an EVC buffer without decrypting (shows original filename) */
export function readEVCMetadata(evcBuffer: ArrayBuffer): EVCMetadata | null {
  try {
    const data = new Uint8Array(evcBuffer);
    if (data.length < 10) return null;
    for (let i = 0; i < EVC_MAGIC.length; i++) {
      if (data[i] !== EVC_MAGIC[i]) return null;
    }
    let offset = 5; // skip magic + version
    const filenameLen = data[offset++];
    const decoder = new TextDecoder();
    const originalFilename = decoder.decode(data.slice(offset, offset + filenameLen));
    offset += filenameLen;
    const mimeLen = data[offset++];
    const mimeType = decoder.decode(data.slice(offset, offset + mimeLen));
    return { originalFilename, mimeType };
  } catch {
    return null;
  }
}

/** Download a Uint8Array as a file */
export function downloadBytes(bytes: Uint8Array, filename: string, mime = 'application/octet-stream') {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mime });  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Download an ArrayBuffer as an image file */
export function downloadImage(buffer: ArrayBuffer, filename: string, mimeType: string) {
  const blob = new Blob([buffer], { type: mimeType });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Format bytes to human readable */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
export const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
