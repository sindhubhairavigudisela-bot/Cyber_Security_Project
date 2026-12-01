import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const STEPS = [
  {
    num: '01',
    title: 'Select Image',
    summary: 'Choose a JPG, PNG, or WebP image from your device.',
    detail: `The image is loaded entirely in your browser using the FileReader API. The file never leaves your device at this stage — no upload occurs. The application validates the file type and size (maximum 20 MB) before proceeding. A preview is displayed from an in-memory data URL.`,
    color: 'text-cyan-400',
    border: 'border-cyan-500/30',
    bg: 'bg-cyan-500/5',
  },
  {
    num: '02',
    title: 'Enter Secret Key',
    summary: 'You choose a password. This is the only key that can unlock the encrypted file.',
    detail: `Your password is entered in a local input field and is never transmitted, logged, or stored in browser storage. It exists only as a JavaScript string in memory for the duration of the encryption operation. The strength indicator evaluates entropy heuristics locally.`,
    color: 'text-blue-400',
    border: 'border-blue-500/30',
    bg: 'bg-blue-500/5',
  },
  {
    num: '03',
    title: 'Derive Encryption Key',
    summary: 'Your password is transformed into a cryptographic key using PBKDF2.',
    detail: `The application calls window.crypto.subtle.importKey() and window.crypto.subtle.deriveKey() using PBKDF2 (Password-Based Key Derivation Function 2) with SHA-256, 250,000 iterations, and a 256-bit random salt. This makes brute-force attacks computationally expensive. The resulting CryptoKey object is non-extractable — it cannot be read from memory or exported.`,
    color: 'text-purple-400',
    border: 'border-purple-500/30',
    bg: 'bg-purple-500/5',
  },
  {
    num: '04',
    title: 'AES-GCM Encryption',
    summary: 'The image bytes are encrypted using AES-256 in Galois/Counter Mode.',
    detail: `The image is read as an ArrayBuffer and passed to window.crypto.subtle.encrypt() with { name: "AES-GCM", iv }. AES-GCM provides both confidentiality and authenticity — the ciphertext includes a 128-bit authentication tag that will fail verification if the wrong key is used or if the ciphertext is tampered with. A fresh 96-bit random IV is generated for every encryption using crypto.getRandomValues().`,
    color: 'text-indigo-400',
    border: 'border-indigo-500/30',
    bg: 'bg-indigo-500/5',
  },
  {
    num: '05',
    title: 'Create .EVC File',
    summary: 'All components are assembled into a structured binary container.',
    detail: `The EVC binary format stores: a 4-byte magic header (0x45 0x56 0x43 0x01), a format version byte, the original filename, the MIME type, the 32-byte random salt, the 12-byte random IV, and finally the AES-GCM ciphertext (which includes the authentication tag). The password and derived key are NOT included. This container is downloaded as a .evc file.`,
    color: 'text-sky-400',
    border: 'border-sky-500/30',
    bg: 'bg-sky-500/5',
  },
  {
    num: '06',
    title: 'Share Encrypted File',
    summary: 'The .evc file can be shared through any channel safely.',
    detail: `Because the image data is fully encrypted, sharing the .evc file through email, cloud storage, or messaging applications does not expose the visual content. Only someone who has both the .evc file AND the correct secret key can recover the original image. The file format contains no plaintext image data.`,
    color: 'text-teal-400',
    border: 'border-teal-500/30',
    bg: 'bg-teal-500/5',
  },
  {
    num: '07',
    title: 'Enter Secret Key (Receiver)',
    summary: 'The receiver enters the same secret key that was used to encrypt.',
    detail: `The receiver uploads the .evc file and enters the secret key. The application reads the metadata from the file header (original filename, MIME type) and extracts the salt and IV from the binary container. The same PBKDF2 derivation process is repeated with the entered password and the stored salt to produce the decryption key.`,
    color: 'text-amber-400',
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/5',
  },
  {
    num: '08',
    title: 'Recover Original Image',
    summary: 'AES-GCM decryption recovers the original image bytes exactly.',
    detail: `The application calls window.crypto.subtle.decrypt() with the derived key, the stored IV, and the ciphertext. If the key is correct, AES-GCM authentication passes and the original image bytes are returned. The image is reconstructed as a Blob using the original MIME type, displayed in the browser, and made available for download. If the key is wrong or the file is corrupted, the authentication tag fails and decryption is rejected — no partial image is ever revealed.`,
    color: 'text-emerald-400',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-500/5',
  },
];

export default function HowItWorks() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10 animate-fade-in-up">
        <h1 className="text-3xl font-bold text-slate-100 mb-2">How It Works</h1>
        <p className="text-slate-400">A step-by-step explanation of the EVC encryption and decryption process.</p>
      </div>

      <div className="space-y-3">
        {STEPS.map((step, i) => {
          const isOpen = open === i;
          return (
            <div
              key={i}
              className={`glass-card border transition-all duration-300 overflow-hidden ${
                isOpen ? `${step.border} ${step.bg}` : 'border-white/10'
              } animate-fade-in-up animate-delay-${Math.min(i * 100, 400)}`}
            >
              <button
                className="w-full flex items-center gap-4 p-5 text-left"
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span className={`font-mono font-bold text-lg ${step.color} flex-shrink-0`}>{step.num}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-200">{step.title}</p>
                  <p className="text-sm text-slate-500 mt-0.5">{step.summary}</p>
                </div>
                {isOpen
                  ? <ChevronUp className="w-4 h-4 text-slate-500 flex-shrink-0" />
                  : <ChevronDown className="w-4 h-4 text-slate-500 flex-shrink-0" />}
              </button>
              {isOpen && (
                <div className="px-5 pb-5 animate-fade-in">
                  <div className="border-t border-white/10 pt-4">
                    <p className="text-sm text-slate-300 leading-relaxed">{step.detail}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Technical summary */}
      <div className="mt-10 glass-card p-6 animate-fade-in-up">
        <h2 className="font-semibold text-slate-200 mb-4">Cryptographic Parameters</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            ['Cipher', 'AES-256-GCM'],
            ['Key size', '256 bits'],
            ['IV size', '96 bits'],
            ['Auth tag', '128 bits'],
            ['KDF', 'PBKDF2'],
            ['KDF hash', 'SHA-256'],
            ['Iterations', '250,000'],
            ['Salt size', '256 bits'],
            ['API', 'Web Crypto (SubtleCrypto)'],
          ].map(([k, v]) => (
            <div key={k} className="px-3 py-2 rounded-lg bg-white/5 border border-white/10">
              <p className="text-xs text-slate-500">{k}</p>
              <p className="text-sm text-slate-200 font-mono mt-0.5">{v}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
