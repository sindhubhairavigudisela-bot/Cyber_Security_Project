import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload, Image as ImageIcon, X, Lock, Download,
  CheckCircle, RotateCcw, Unlock, AlertCircle
} from 'lucide-react';
import PasswordInput from '../components/PasswordInput';
import PasswordStrength from '../components/PasswordStrength';
import {
  encryptImage, downloadBytes, formatBytes,
  MAX_FILE_SIZE, ALLOWED_TYPES
} from '../utils/crypto';

type Stage = 'idle' | 'encrypting' | 'done' | 'error';

interface ImageMeta {
  file: File;
  dataURL: string;
  width: number;
  height: number;
}

interface EncryptResult {
  bytes: Uint8Array;
  originalName: string;
  encryptedName: string;
}

interface ProgressState {
  stage: string;
  pct: number;
}

export default function Encrypt() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State
  const [image, setImage] = useState<ImageMeta | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fileError, setFileError] = useState('');
  const [pwError, setPwError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [stage, setStage] = useState<Stage>('idle');
  const [progress, setProgress] = useState<ProgressState>({ stage: '', pct: 0 });
  const [result, setResult] = useState<EncryptResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Validation
  const pwValid = password.length >= 8;
  const confirmValid = confirmPassword === password && confirmPassword.length > 0;
  const canEncrypt = !!image && pwValid && confirmValid && stage === 'idle';

  // Password error display (after user touches the field)
  const [pwTouched, setPwTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);

  const pwDisplayError = pwTouched && !pwValid ? 'Password must be at least 8 characters' : '';
  const confirmDisplayError = confirmTouched && !confirmValid
    ? password !== confirmPassword ? 'Passwords do not match' : 'Please confirm your password'
    : '';

  const loadImage = useCallback((file: File) => {
    setFileError('');
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFileError('Unsupported file type. Please use JPG, PNG, or WebP.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFileError('File is too large. Please choose an image below 20 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataURL = e.target!.result as string;
      const img = new window.Image();
      img.onload = () => {
        setImage({ file, dataURL, width: img.naturalWidth, height: img.naturalHeight });
      };
      img.src = dataURL;
    };
    reader.readAsDataURL(file);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadImage(file);
    e.target.value = '';
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadImage(file);
  }, [loadImage]);

  const removeImage = () => {
    setImage(null);
    setFileError('');
  };

  const handleEncrypt = async () => {
    if (!image || !canEncrypt) return;
    setStage('encrypting');
    setErrorMsg('');

    try {
      const buffer = await image.file.arrayBuffer();
      const bytes = await encryptImage(
        buffer,
        image.file.name,
        image.file.type,
        password,
        (stage, pct) => setProgress({ stage, pct })
      );

      const baseName = image.file.name.replace(/\.[^.]+$/, '');
      const encryptedName = `${baseName}.evc`;
      setResult({ bytes, originalName: image.file.name, encryptedName });
      setStage('done');
    } catch (err) {
      console.error(err);
      setErrorMsg('Encryption failed. Please try again.');
      setStage('error');
    }
  };

  const handleDownload = () => {
    if (result) downloadBytes(result.bytes, result.encryptedName);
  };

  const reset = () => {
    setImage(null);
    setPassword('');
    setConfirmPassword('');
    setFileError('');
    setPwError('');
    setConfirmError('');
    setPwTouched(false);
    setConfirmTouched(false);
    setStage('idle');
    setProgress({ stage: '', pct: 0 });
    setResult(null);
    setErrorMsg('');
  };

  // Suppress unused var warnings
  void pwError; void confirmError; void setPwError; void setConfirmError;

  if (stage === 'done' && result) {
    return <EncryptSuccess result={result} image={image!} onReset={reset} onDecrypt={() => navigate('/decrypt')} onDownload={handleDownload} />;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8 animate-fade-in-up">
        <h1 className="text-3xl font-bold text-slate-100 mb-2">Encrypt Image</h1>
        <p className="text-slate-400">Select an image, set a secret key, and generate an encrypted .evc file.</p>
      </div>

      {/* Steps indicator */}
      <div className="flex gap-3 mb-10 animate-fade-in-up animate-delay-100">
        {['Select Image', 'Secure With Key', 'Encrypt & Download'].map((s, i) => {
          const active = i === 0 ? !!image : i === 1 ? (!!image && pwValid && confirmValid) : canEncrypt;
          const done = i === 0 ? !!image : i === 1 ? (!!image && pwValid && confirmValid) : false;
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

      {/* STEP 01 — Image */}
      <section className="glass-card p-6 mb-5 animate-fade-in-up animate-delay-200">
        <div className="flex items-center gap-3 mb-5">
          <div className="step-badge">01</div>
          <div>
            <h2 className="font-semibold text-slate-200">Select Image</h2>
            <p className="text-xs text-slate-500">JPG · JPEG · PNG · WebP · Max 20 MB</p>
          </div>
        </div>

        {!image ? (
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
            <p className="text-slate-300 font-medium mb-1">Drop your image here</p>
            <p className="text-slate-500 text-sm">or click to browse</p>
            <div className="flex justify-center gap-2 mt-4">
              {['JPG', 'JPEG', 'PNG', 'WebP'].map(t => (
                <span key={t} className="text-xs px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-500 font-mono">{t}</span>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-5 p-4 rounded-xl bg-white/5 border border-white/10">
            <img
              src={image.dataURL}
              alt="Preview"
              className="w-32 h-32 object-cover rounded-lg border border-white/10 flex-shrink-0 self-start"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <span className="font-medium text-slate-200 truncate text-sm">{image.file.name}</span>
                </div>
                <button onClick={removeImage} className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 transition-colors flex-shrink-0">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ['Type', image.file.type.split('/')[1].toUpperCase()],
                  ['Size', formatBytes(image.file.size)],
                  ['Width', `${image.width}px`],
                  ['Height', `${image.height}px`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between px-2 py-1.5 rounded bg-white/5">
                    <span className="text-slate-500">{k}</span>
                    <span className="text-slate-300 font-mono">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {fileError && (
          <div className="mt-3 flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {fileError}
          </div>
        )}

        <input ref={fileInputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" className="hidden" onChange={handleFileChange} />
      </section>

      {/* STEP 02 — Password */}
      <section className="glass-card p-6 mb-5 animate-fade-in-up animate-delay-300">
        <div className="flex items-center gap-3 mb-5">
          <div className="step-badge">02</div>
          <div>
            <h2 className="font-semibold text-slate-200">Secure With Key</h2>
            <p className="text-xs text-slate-500">Your password is never stored</p>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <PasswordInput
              id="encrypt-pw"
              label="Secret Key"
              value={password}
              onChange={v => { setPassword(v); if (!pwTouched) setPwTouched(true); }}
              autoComplete="new-password"
              hint="Minimum 8 characters"
              error={pwDisplayError}
            />
            <PasswordStrength password={password} />
          </div>
          <PasswordInput
            id="encrypt-confirm"
            label="Confirm Secret Key"
            value={confirmPassword}
            onChange={v => { setConfirmPassword(v); if (!confirmTouched) setConfirmTouched(true); }}
            autoComplete="new-password"
            error={confirmDisplayError}
          />
        </div>
      </section>

      {/* STEP 03 — Encrypt */}
      <section className="glass-card p-6 animate-fade-in-up animate-delay-400">
        <div className="flex items-center gap-3 mb-5">
          <div className="step-badge">03</div>
          <div>
            <h2 className="font-semibold text-slate-200">Encrypt & Download</h2>
            <p className="text-xs text-slate-500">AES-256-GCM · PBKDF2 · 250,000 iterations</p>
          </div>
        </div>

        {stage === 'encrypting' && (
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
          <div className="mb-5 flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {errorMsg}
          </div>
        )}

        {!canEncrypt && stage === 'idle' && (
          <div className="mb-4 text-xs text-slate-500 space-y-1">
            {!image && <p className="flex items-center gap-1.5"><span className="w-1 h-1 rounded-full bg-slate-600 inline-block" /> Select an image to continue</p>}
            {!pwValid && <p className="flex items-center gap-1.5"><span className="w-1 h-1 rounded-full bg-slate-600 inline-block" /> Enter a password (min 8 chars)</p>}
            {pwValid && !confirmValid && <p className="flex items-center gap-1.5"><span className="w-1 h-1 rounded-full bg-slate-600 inline-block" /> Confirm your password</p>}
          </div>
        )}

        <button
          onClick={handleEncrypt}
          disabled={!canEncrypt || (stage as string) === 'encrypting'}
          className="btn-primary w-full py-4 text-base"
        >
          {(stage as string) === 'encrypting' ? (
            <><span className="animate-spin inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full" /> Processing…</>
          ) : (
            <><Lock className="w-5 h-5" /> Encrypt Image</>
          )}
        </button>
      </section>
    </div>
  );
}

function EncryptSuccess({ result, image, onReset, onDecrypt, onDownload }: {
  result: EncryptResult;
  image: ImageMeta;
  onReset: () => void;
  onDecrypt: () => void;
  onDownload: () => void;
}) {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
      {/* Success banner */}
      <div className="glass-card glow-border-emerald p-8 mb-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-emerald-400" />
        </div>
        <h2 className="text-2xl font-bold text-slate-100 mb-1">Image Encrypted Successfully</h2>
        <p className="text-slate-400 text-sm">Your encrypted .evc file is ready to download.</p>
      </div>

      {/* File details */}
      <div className="glass-card p-6 mb-5">
        <h3 className="font-semibold text-slate-300 mb-4 text-sm uppercase tracking-wide">Encryption Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            ['Original file', result.originalName],
            ['Encrypted file', result.encryptedName],
            ['Algorithm', 'AES-GCM 256-bit'],
            ['Key derivation', 'PBKDF2 · SHA-256'],
            ['Iterations', '250,000'],
            ['Processing', 'Local Browser'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between items-center px-3 py-2 rounded-lg bg-white/5">
              <span className="text-slate-500 text-xs">{k}</span>
              <span className="text-slate-200 text-xs font-mono truncate max-w-[140px]" title={v}>{v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Preview */}
      <div className="glass-card p-4 mb-6 flex items-center gap-4">
        <img src={image.dataURL} alt="Encrypted" className="w-20 h-20 object-cover rounded-lg border border-white/10 flex-shrink-0" />
        <div className="text-xs text-slate-400 space-y-1">
          <p><span className="text-slate-500">Original size:</span> {formatBytes(image.file.size)}</p>
          <p><span className="text-slate-500">Encrypted size:</span> {formatBytes(result.bytes.length)}</p>
          <p><span className="text-slate-500">Dimensions:</span> {image.width} × {image.height}px</p>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-3">
        <button onClick={onDownload} className="btn-primary w-full py-4 text-base">
          <Download className="w-5 h-5" /> Download .EVC File
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={onReset} className="btn-secondary py-3 text-sm">
            <RotateCcw className="w-4 h-4" /> Encrypt Another
          </button>
          <button onClick={onDecrypt} className="btn-secondary py-3 text-sm">
            <Unlock className="w-4 h-4" /> Go to Decrypt
          </button>
        </div>
      </div>
    </div>
  );
}
