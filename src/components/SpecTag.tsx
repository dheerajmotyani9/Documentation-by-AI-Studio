interface SpecTagProps {
  visible: boolean;
  kind: 'autofetch' | 'manual' | 'formula' | 'upload';
  label?: string;
}

const STYLES: Record<SpecTagProps['kind'], string> = {
  autofetch: 'text-sky-700 bg-sky-50 border-sky-200',
  manual: 'text-amber-800 bg-amber-50 border-amber-200',
  formula: 'text-indigo-700 bg-indigo-50 border-indigo-200',
  upload: 'text-slate-700 bg-slate-100 border-slate-300',
};

const DEFAULTS: Record<SpecTagProps['kind'], string> = {
  autofetch: 'Autofetch',
  manual: 'Manual',
  formula: 'Formula',
  upload: 'Upload',
};

export function SpecTag({ visible, kind, label }: SpecTagProps) {
  if (!visible) return null;
  return (
    <span
      className={`inline-block font-mono text-[10px] leading-tight font-medium px-1.5 py-0.5 border rounded-sm whitespace-nowrap ${STYLES[kind]}`}
    >
      {label ?? DEFAULTS[kind]}
    </span>
  );
}
