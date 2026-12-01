import { useNavigate } from 'react-router-dom';
import {
  Lock, Unlock, Shield, Cpu, Key, EyeOff,
  ArrowDown, Image, FileText, Share2, ChevronRight
} from 'lucide-react';

const FEATURES = [
  {
    icon: Cpu,
    title: 'Client-Side Processing',
    desc: 'Images are processed entirely within your browser. No data is transmitted to any server.',
    color: 'text-cyan-400',
    bg: 'from-cyan-500/10 to-blue-600/5',
    border: 'border-cyan-500/20',
  },
  {
    icon: Shield,
    title: 'AES-GCM Encryption',
    desc: 'Uses authenticated encryption — AES-256 in Galois/Counter Mode via the browser\'s Web Crypto API.',
    color: 'text-blue-400',
    bg: 'from-blue-500/10 to-indigo-600/5',
    border: 'border-blue-500/20',
  },
  {
    icon: Key,
    title: 'Password-Based Key',
    desc: 'Your secret key is transformed into a cryptographic key using PBKDF2 with 250,000 iterations.',
    color: 'text-purple-400',
    bg: 'from-purple-500/10 to-pink-600/5',
    border: 'border-purple-500/20',
  },
  {
    icon: EyeOff,
    title: 'No Password Storage',
    desc: 'Your password is never stored, logged, or transmitted. Only you hold the key.',
    color: 'text-emerald-400',
    bg: 'from-emerald-500/10 to-teal-600/5',
    border: 'border-emerald-500/20',
  },
];

const WORKFLOW = [
  { icon: Image, label: 'IMAGE', color: 'text-slate-300' },
  { icon: Lock, label: 'ENCRYPT', color: 'text-cyan-400' },
  { icon: FileText, label: '.EVC FILE', color: 'text-blue-400' },
  { icon: Share2, label: 'SHARE', color: 'text-purple-400' },
  { icon: Key, label: 'SECRET KEY', color: 'text-amber-400' },
  { icon: Unlock, label: 'DECRYPT', color: 'text-emerald-400' },
  { icon: Image, label: 'IMAGE', color: 'text-slate-300' },
];

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="hero-gradient">
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16 text-center">
        <div className="animate-fade-in-up">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium mb-6">
            <span className="status-dot w-1.5 h-1.5" />
            AES-256-GCM · PBKDF2 · Web Crypto API
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-100 leading-tight mb-6">
            Secure Your{' '}
            <span className="gradient-text">Visual Communication</span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto mb-4">
            Encrypt your images before they leave your device.
          </p>
          <p className="text-base text-slate-500 max-w-2xl mx-auto mb-10">
            EVC protects visual information by encrypting images locally in your browser before they are shared.
            Only someone with the correct secret key can recover the original image.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate('/encrypt')}
              className="btn-primary text-base px-8 py-4"
            >
              <Lock className="w-5 h-5" />
              Encrypt Image
            </button>
            <button
              onClick={() => navigate('/decrypt')}
              className="btn-secondary text-base px-8 py-4"
            >
              <Unlock className="w-5 h-5" />
              Decrypt Image
            </button>
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-center text-sm font-semibold text-slate-500 uppercase tracking-widest mb-10">
          How the Workflow Works
        </h2>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-0 flex-wrap">
          {WORKFLOW.map((step, i) => {
            const Icon = step.icon;
            return (
              <div key={i} className="flex flex-col sm:flex-row items-center">
                <div className={`flex flex-col items-center gap-2 px-4 py-3 animate-fade-in-up animate-delay-${Math.min(i * 100, 400)}`}>
                  <div className="w-14 h-14 rounded-2xl glass-card flex items-center justify-center">
                    <Icon className={`w-6 h-6 ${step.color}`} />
                  </div>
                  <span className={`text-xs font-mono font-semibold ${step.color}`}>{step.label}</span>
                </div>
                {i < WORKFLOW.length - 1 && (
                  <div className="flex sm:flex-row flex-col items-center">
                    <ArrowDown className="w-4 h-4 text-slate-700 sm:hidden" />
                    <ChevronRight className="w-4 h-4 text-slate-700 hidden sm:block" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-center text-2xl font-bold text-slate-200 mb-2">Built on Strong Foundations</h2>
        <p className="text-center text-slate-500 text-sm mb-10">Every component designed around security and privacy.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className={`glass-card bg-gradient-to-br ${f.bg} border ${f.border} p-6 animate-fade-in-up animate-delay-${i * 100}`}
              >
                <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center mb-4`}>
                  <Icon className={`w-5 h-5 ${f.color}`} />
                </div>
                <h3 className="font-semibold text-slate-200 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="glass-card glow-border-blue p-10 text-center">
          <h2 className="text-2xl font-bold text-slate-100 mb-3">Ready to protect your images?</h2>
          <p className="text-slate-400 mb-7 text-sm max-w-md mx-auto">
            Select an image, set a secret key, and generate an encrypted .evc file in seconds — entirely in your browser.
          </p>
          <button onClick={() => navigate('/encrypt')} className="btn-primary px-10 py-4 text-base">
            <Lock className="w-5 h-5" />
            Get Started — Encrypt an Image
          </button>
        </div>
      </section>
    </div>
  );
}
