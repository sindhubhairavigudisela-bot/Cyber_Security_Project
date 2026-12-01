import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload, FileText, X, Unlock, Download,
  CheckCircle, RotateCcw, Lock, AlertCircle, ShieldAlert
} from 'lucide-react';
import PasswordInput from '../components/PasswordInput';
import {
  decryptEVC, downloadImage, readEVCMetadata,
  formatBytes
} from '../utils/crypto';

type Stage = 'idle' | 'decrypting' | 'done' | 'error';

interface EVCFile {
  file: File;
  originalFilename: string | null;
}

interface DecryptedResult {
  buffer: ArrayBuffer;
  mimeType: string;
  originalFilename: string;
  blobUrl: string;
  width: number;
  height: number;
}

interface ProgressState {
  stage: string;
  pct: number;
}

export default function Decrypt() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [evcFile, setEvcFile] = useState<EVCFile | null>(null);
  const [password, setPassword] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState('');
  const [stage, setStage] = useState<Stage>('idle');
  const [progress, setProgress] = useState<ProgressState>({ stage: '', pct: 0 });
  const [result, setResult] = useState<DecryptedResult | null>(null);
  const [errorType, setErrorType] = useState<'wrong_password' | 'invalid_format' | 'generic'>('generic');
  const [pwTouched, setPwTouched] = useState(false);

  const canDecrypt = !!evcFile && password.length >= 1 && stage === 'idle';

  const loadEVC = useCallback(async (file: File) => {
    setFileError('');
    if (!file.name.toLowerCase().endsWith('.evc')) {
      setFileError('Please upload a valid .evc file.');
      return;
    }
    if (file.size < 60) {
      setFileError('This file appears to be invalid or corrupted.');
      return;
    }
    // Try reading metadata
    const buf = await file.arrayBuffer();
    const meta = readEVCMetadata(buf);
    if (!meta) {
      setFileError('This file does not appear to be a valid EVC encrypted file.');
      return;
    }
    setEvcFile({ file, originalFilename: meta.originalFilename });
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadEVC(file);
    e.target.value = '';
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadEVC(file);
  }, [loadEVC]);

  const removeFile = () => {
    setEvcFile(null);
    setFileError('');
    setStage('idle');
    setResult(null);
  };

  const handleDecrypt = async () => {
    if (!evcFile || !canDecrypt) return;
    setStage('decrypting');

    try {
      const buffer = await evcFile.file.arrayBuffer();
      const { imageBuffer, mimeType, originalFilename } = await decryptEVC(
        buffer,
        password,
        (stage, pct) => setProgress({ stage, pct })
      );

      // Load image to get dimensions + create blob URL
      const blob = new Blob([imageBuffer], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      const img = new window.Image();
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('image_load'));
        img.src = blobUrl;
      });

      setResult({
        buffer: imageBuffer,
        mimeType,
        originalFilename,
        blobUrl,
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
      setStage('done');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'generic';
      if (msg === 'wrong_password') setErrorType('wrong_password');
      else if (msg === 'invalid_format' || msg === 'invalid_version') setErrorType('invalid_format');
      else setErrorType('generic');
      setStage('error');
    }
  };

  const handleDownload = () => {
    if (result) downloadImage(result.buffer, result.originalFilename, result.mimeType);
  };

  const reset = () => {
    setEvcFile(null);
    setPassword('');
    setFileError('');
    setPwTouched(false);
    setStage('idle');
    setProgress({ stage: '', pct: 0 });
    setResult(null);
  };

  if (stage === 'done' && result) {
    return (
      <DecryptSuccess
        result={result}
        onDownload={handleDownload}
        onEncrypt={() => navigate('/encrypt')}
        onReset={reset}
      />
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8 animate-fade-in-up">
        <h1 className="text-3xl font-bold text-slate-100 mb-2">Decrypt Image</h1>
        <p className="text-slate-400">Upload a .evc file and enter the secret key to recover the original image.</p>
      </div>

      {/* Steps indicator */}
      <div className="flex gap-3 mb-10 animate-fade-in-up animate-delay-100">
        {['Upload .EVC', 'Enter Secret Key', 'Decrypt'].map((s, i) => {
          const done = i === 0 ? !!evcFile : i === 1 ? password.length >= 1 : false;
          const active = i === 0 ? !!evcFile : i === 1 ? !!evcFile : canDecrypt;
          return (
            <div key={i} className="flex items-center gap-2">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                done ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                : active ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-400'
                : 'border-white/10 bg-white/5 text-slate-500'
              }`}>
                <span className="font-mono">0{i + 1}</span>
                <span className="hidden sm:inline">{s}</span>
              </div>
              {i < 2 && <div className="w-4 h-px bg-white/10" />}
            </div>
          );
        })}
      </div>

      {/* STEP 01 — EVC Upload */}
      <section className="glass-card p-6 mb-5 animate-fade-in-up animate-delay-200">
        <div className="flex items-center gap-3 mb-5">
          <div className="step-badge">01</div>
          <div>
            <h2 className="font-semibold text-slate-200">Upload .EVC File</h2>
            <p className="text-xs text-slate-500">The encrypted image container</p>
          </div>
        </div>

        {!evcFile ? (
          <div
            className={`upload-zone ${isDragging ? 'upload-zone-active' : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            role="button"
            tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && fileInputRef.current?.click()}
          >
            <Upload className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-300 font-medium mb-1">Drop your .evc file here</p>
            <p className="text-slate-500 text-sm">or click to browse</p>
            <div className="mt-4">
              <span className="text-xs px-3 py-1 rounded bg-white/5 border border-white/10 text-slate-500 font-mono">.EVC</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center flex-shrink-0">
              <FileText className="w-6 h-6 text-cyan-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-slate-200 text-sm truncate">{evcFile.file.name}</p>
              <p className="text-xs text-slate-500 mt-0.5">{formatBytes(evcFile.file.size)}</p>
              {evcFile.originalFilename && (
                <p className="text-xs text-cyan-400/70 mt-0.5">Original: {evcFile.originalFilename}</p>
              )}
              <div className="mt-1.5 inline-flex items-center gap-1 text-xs text-emerald-400">
                <CheckCircle className="w-3 h-3" />
                Valid EVC format
              </div>
            </div>
            <button onClick={removeFile} className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 transition-colors flex-shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {fileError && (
          <div className="mt-3 flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" /> {fileError}
          </div>
        )}

        <input ref={fileInputRef} type="file" accept=".evc" className="hidden" onChange={handleFileChange} />
      </section>

      {/* STEP 02 — Password */}
      <section className="glass-card p-6 mb-5 animate-fade-in-up animate-delay-300">
        <div className="flex items-center gap-3 mb-5">
          <div className="step-badge">02</div>
          <div>
            <h2 className="font-semibold text-slate-200">Enter Secret Key</h2>
            <p className="text-xs text-slate-500">The same key used to encrypt the file</p>
          </div>
        </div>
        <PasswordInput
          id="decrypt-pw"
          label="Secret Key"
          value={password}
          onChange={v => { setPassword(v); if (!pwTouched) setPwTouched(true); }}
          autoComplete="current-password"
          hint="Enter the key that was used to encrypt this file"
          error={pwTouched && password.length === 0 ? 'Secret key is required' : ''}
        />
      </section>

      {/* STEP 03 — Decrypt */}
      <section className="glass-card p-6 animate-fade-in-up animate-delay-400">
        <div className="flex items-center gap-3 mb-5">
          <div className="step-badge">03</div>
          <div>
            <h2 className="font-semibold text-slate-200">Decrypt</h2>
            <p className="text-xs text-slate-500">AES-GCM authentication verifies the key</p>
          </div>
        </div>

        {stage === 'decrypting' && (
          <div className="mb-5">
            <div className="flex justify-between text-xs mb-2">
              <span className="text-slate-400">{progress.stage}</span>
              <span className="text-cyan-400 font-mono">{progress.pct}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="progress-bar-fill h-full" style={{ width: `${progress.pct}%` }} />
            </div>
          </div>
        )}

        {stage === 'error' && (
          <div className="mb-5 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
            <div className="flex items-center gap-2 mb-2">
              <ShieldAlert className="w-5 h-5 text-rose-400" />
              <span className="font-semibold text-rose-400">Unable to Decrypt</span>
            </div>
            <p className="text-rose-300/80 text-sm">
              {errorType === 'wrong_password'
                ? 'The secret key is incorrect. Please check your key and try again.'
                : errorType === 'invalid_format'
                ? 'This file is not a valid EVC file or the format is unrecognised.'
                : 'The encrypted file has been corrupted or is invalid.'}
            </p>
            <button onClick={() => setStage('idle')} className="mt-3 btn-ghost text-xs text-rose-400 hover:text-rose-300">
              Try Again
            </button>
          </div>
        )}

        <button
          onClick={handleDecrypt}
          disabled={!canDecrypt || (stage as string) === 'decrypting'}
          className="btn-primary w-full py-4 text-base"
        >
          {(stage as string) === 'decrypting' ? (
            <><span className="animate-spin inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full" /> Decrypting…</>
          ) : (
            <><Unlock className="w-5 h-5" /> Decrypt Image</>
          )}
        </button>
      </section>
    </div>
  );
}

function DecryptSuccess({ result, onDownload, onEncrypt, onReset }: {
  result: DecryptedResult;
  onDownload: () => void;
  onEncrypt: () => void;
  onReset: () => void;
}) {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      <div className="glass-card glow-border-emerald p-8 mb-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-emerald-400" />
        </div>
        <h2 className="text-2xl font-bold text-slate-100 mb-1">Image Successfully Decrypted</h2>
        <p className="text-slate-400 text-sm">The original image has been recovered and verified.</p>
      </div>

      {/* Recovered image */}
      <div className="glass-card p-4 mb-5">
        <h3 className="text-xs uppercase tracking-wide text-slate-500 font-semibold mb-3">Recovered Image</h3>
        <img
          src={result.blobUrl}
          alt={result.originalFilename}
          className="w-full max-h-80 object-contain rounded-xl border border-white/10 bg-black/20"
        />
      </div>

      {/* File details */}
      <div className="glass-card p-6 mb-5">
        <h3 className="font-semibold text-slate-300 mb-4 text-sm uppercase tracking-wide">File Details</h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            ['Filename', result.originalFilename],
            ['Type', result.mimeType.split('/')[1].toUpperCase()],
            ['Size', formatBytes(result.buffer.byteLength)],
            ['Dimensions', `${result.width} × ${result.height}px`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between items-center px-3 py-2 rounded-lg bg-white/5">
              <span className="text-slate-500 text-xs">{k}</span>
              <span className="text-slate-200 text-xs font-mono truncate max-w-[130px]" title={v}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-3">
        <button onClick={onDownload} className="btn-primary w-full py-4 text-base">
          <Download className="w-5 h-5" /> Download Image
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={onEncrypt} className="btn-secondary py-3 text-sm">
            <Lock className="w-4 h-4" /> Encrypt Another
          </button>
          <button onClick={onReset} className="btn-secondary py-3 text-sm">
            <RotateCcw className="w-4 h-4" /> Decrypt Another
          </button>
        </div>
      </div>
    </div>
  );
}
