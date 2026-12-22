import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';

export interface TooltipMeta {
  title: string;
  source?: 'Autofetch' | 'Manual' | 'Formula' | 'Upload' | 'Master';
  description: string;
  formula?: string;
  example?: string;
}

interface InfoTooltipProps {
  meta: TooltipMeta;
  iconClassName?: string;
  size?: 'sm' | 'md';
  tone?: 'light' | 'dark';
  label?: string;
}

const SOURCE_COLORS: Record<NonNullable<TooltipMeta['source']>, string> = {
  Autofetch: 'bg-sky-100 text-sky-900 border-sky-300',
  Manual: 'bg-amber-100 text-amber-900 border-amber-300',
  Formula: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  Upload: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Master: 'bg-slate-200 text-slate-800 border-slate-300',
};

export function InfoTooltip({
  meta,
  iconClassName = '',
  size = 'sm',
  tone = 'light',
  label,
}: InfoTooltipProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const tooltipId = useId();
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; placement: 'top' | 'bottom' }>({
    top: 0,
    left: 0,
    placement: 'bottom',
  });

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tooltipWidth = 280;
    const margin = 12;
    const spaceBelow = window.innerHeight - rect.bottom;
    const placement: 'top' | 'bottom' = spaceBelow < 170 && rect.top > 180 ? 'top' : 'bottom';
    const rawLeft = rect.left + rect.width / 2 - tooltipWidth / 2;
    const left = Math.max(margin, Math.min(window.innerWidth - tooltipWidth - margin, rawLeft));
    const top = placement === 'bottom' ? rect.bottom + 8 : rect.top - 8;
    setCoords({ top, left, placement });
  }, []);

  useEffect(() => {
    if (!open && !pinned) return;
    updatePosition();
    const handleScroll = () => updatePosition();
    const handleDocClick = (e: MouseEvent) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        setPinned(false);
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinned(false);
        setOpen(false);
      }
    };
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleScroll);
    document.addEventListener('mousedown', handleDocClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleScroll);
      document.removeEventListener('mousedown', handleDocClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, pinned, updatePosition]);

  const isVisible = open || pinned;
  const dim = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const colorCls =
    tone === 'dark'
      ? 'text-sky-200 hover:text-white'
      : 'text-[#1E6BB8] hover:text-[#0E4A86]';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label ?? `Info about ${meta.title}`}
        aria-expanded={isVisible}
        aria-describedby={isVisible ? tooltipId : undefined}
        onMouseEnter={() => {
          updatePosition();
          setOpen(true);
        }}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => {
          updatePosition();
          setOpen(true);
        }}
        onBlur={() => {
          if (!pinned) setOpen(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          updatePosition();
          setPinned((p) => !p);
        }}
        className={`inline-flex items-center justify-center align-middle rounded-full shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E6BB8] ${colorCls} ${iconClassName}`}
      >
        <Info className={dim} aria-hidden="true" />
      </button>

      {isVisible &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id={tooltipId}
            role="tooltip"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 280,
              transform: coords.placement === 'top' ? 'translateY(-100%)' : 'none',
              zIndex: 9999,
            }}
            className="pointer-events-auto rounded-md border border-[#1E3A5F]/25 bg-white text-slate-800 shadow-lg p-3 text-left text-[11px] leading-relaxed font-sans font-normal normal-case tracking-normal no-print"
          >
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <div className="font-semibold text-[#0F2C59] text-xs leading-snug">{meta.title}</div>
              {meta.source && (
                <span
                  className={`text-[10px] font-mono font-medium px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0 ${SOURCE_COLORS[meta.source]}`}
                >
                  {meta.source}
                </span>
              )}
            </div>
            <p className="text-slate-600">{meta.description}</p>
            {meta.formula && (
              <div className="mt-2 px-2 py-1.5 rounded bg-[#EFF6FC] border border-[#C6DFF3] font-mono text-[10.5px] text-[#0E4A86] break-words">
                <span className="font-semibold text-slate-500 font-sans text-[10px] block mb-0.5">
                  Formula / Logic
                </span>
                {meta.formula}
              </div>
            )}
            {meta.example && (
              <div className="mt-1.5 text-[10.5px] text-slate-500 font-mono tabular-nums">
                Ex: {meta.example}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}
