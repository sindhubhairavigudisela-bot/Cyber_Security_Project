interface Props {
  password: string;
}

function getStrength(pw: string): { level: 0 | 1 | 2 | 3; label: string; color: string; barColor: string } {
  if (!pw) return { level: 0, label: '', color: '', barColor: '' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 2) return { level: 1, label: 'Weak', color: 'text-rose-400', barColor: 'bg-rose-500' };
  if (score <= 3) return { level: 2, label: 'Medium', color: 'text-amber-400', barColor: 'bg-amber-500' };
  return { level: 3, label: 'Strong', color: 'text-emerald-400', barColor: 'bg-emerald-500' };
}

export default function PasswordStrength({ password }: Props) {
  const { level, label, color, barColor } = getStrength(password);

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[1, 2, 3].map(i => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              i <= level ? barColor : 'bg-white/10'
            }`}
          />
        ))}
      </div>
      <p className={`text-xs font-medium ${color}`}>
        Password strength: {label}
      </p>
    </div>
  );
}
