import { Shield, AlertTriangle, Cpu, Lock, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const TECH_STACK = [
  { name: 'React 18', role: 'UI framework' },
  { name: 'TypeScript', role: 'Type-safe development' },
  { name: 'Vite', role: 'Build tooling' },
  { name: 'Tailwind CSS', role: 'Utility-first styling' },
  { name: 'Web Crypto API', role: 'Browser cryptography' },
  { name: 'AES-256-GCM', role: 'Authenticated encryption' },
  { name: 'PBKDF2', role: 'Key derivation function' },
  { name: 'React Router v6', role: 'Client-side routing' },
];

export default function About() {
  const navigate = useNavigate();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="animate-fade-in-up">
        <h1 className="text-3xl font-bold text-slate-100 mb-2">About EVC</h1>
        <p className="text-slate-400">Encrypted Visual Communication — design principles and technical context.</p>
      </div>

      {/* Problem */}
      <section className="glass-card p-7 animate-fade-in-up animate-delay-100">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-rose-400" />
          </div>
          <h2 className="text-lg font-semibold text-slate-200">The Problem</h2>
        </div>
        <p className="text-slate-400 leading-relaxed">
          Traditional image sharing can expose sensitive visual information if the communication channel or the
          recipient's environment is compromised. Even encrypted messaging services store images in a form that
          the platform itself can read. When the image travels as a recognisable file — JPEG, PNG — anyone who
          intercepts it can open it immediately.
        </p>
      </section>

      {/* Solution */}
      <section className="glass-card p-7 animate-fade-in-up animate-delay-200">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center">
            <Shield className="w-5 h-5 text-cyan-400" />
          </div>
          <h2 className="text-lg font-semibold text-slate-200">Proposed Solution</h2>
        </div>
        <p className="text-slate-400 leading-relaxed">
          EVC encrypts the image <em className="text-slate-300">before</em> it is shared, so the shared file does not
          directly contain a viewable image. The encrypted container (.evc) can be transmitted over any channel —
          including untrusted ones — because the data is ciphertext. Only the holder of the correct secret key
          can recover the original image, and that decryption happens entirely within their own browser.
        </p>
      </section>

      {/* Privacy */}
      <section className="glass-card p-7 animate-fade-in-up animate-delay-300">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
            <Eye className="w-5 h-5 text-purple-400" />
          </div>
          <h2 className="text-lg font-semibold text-slate-200">Privacy Model</h2>
        </div>
        <ul className="space-y-2 text-slate-400 text-sm leading-relaxed">
          <li className="flex items-start gap-2"><span className="text-cyan-400 mt-0.5">→</span> Images are processed entirely in your browser using the Web Crypto API.</li>
          <li className="flex items-start gap-2"><span className="text-cyan-400 mt-0.5">→</span> No image data, password, or derived key is ever transmitted to a server.</li>
          <li className="flex items-start gap-2"><span className="text-cyan-400 mt-0.5">→</span> No data is written to localStorage, sessionStorage, or cookies.</li>
          <li className="flex items-start gap-2"><span className="text-cyan-400 mt-0.5">→</span> The derived CryptoKey is marked non-extractable and exists only in memory during the operation.</li>
          <li className="flex items-start gap-2"><span className="text-cyan-400 mt-0.5">→</span> This application has no analytics, tracking, or telemetry.</li>
        </ul>
      </section>

      {/* Technologies */}
      <section className="glass-card p-7 animate-fade-in-up animate-delay-400">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
            <Cpu className="w-5 h-5 text-blue-400" />
          </div>
          <h2 className="text-lg font-semibold text-slate-200">Technologies</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {TECH_STACK.map(t => (
            <div key={t.name} className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10">
              <p className="text-sm font-semibold text-slate-200">{t.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">{t.role}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Limitations */}
      <section className="glass-card border border-amber-500/20 bg-amber-500/5 p-7 animate-fade-in-up">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
            <Lock className="w-5 h-5 text-amber-400" />
          </div>
          <h2 className="text-lg font-semibold text-slate-200">Honest Limitations</h2>
        </div>
        <ul className="space-y-2 text-slate-400 text-sm leading-relaxed">
          <li className="flex items-start gap-2"><span className="text-amber-400 mt-0.5">!</span>
            <span>EVC does <strong className="text-slate-300">not</strong> protect the secret key. If you share the key insecurely, the encryption offers no benefit.</span>
          </li>
          <li className="flex items-start gap-2"><span className="text-amber-400 mt-0.5">!</span>
            <span>Security depends on the strength of your password. Weak passwords can be brute-forced even against PBKDF2.</span>
          </li>
          <li className="flex items-start gap-2"><span className="text-amber-400 mt-0.5">!</span>
            <span>This prototype does not implement key exchange. You must share the secret key through a separate secure channel.</span>
          </li>
          <li className="flex items-start gap-2"><span className="text-amber-400 mt-0.5">!</span>
            <span>The original filename and MIME type are stored in plaintext in the .evc header. Only the image data is encrypted.</span>
          </li>
          <li className="flex items-start gap-2"><span className="text-amber-400 mt-0.5">!</span>
            <span>Browser-based cryptography is subject to the security of the browser environment itself.</span>
          </li>
        </ul>
      </section>

      {/* CTA */}
      <div className="text-center pt-4">
        <button onClick={() => navigate('/encrypt')} className="btn-primary px-8 py-3">
          <Lock className="w-4 h-4" /> Try Encrypting an Image
        </button>
      </div>
    </div>
  );
}
