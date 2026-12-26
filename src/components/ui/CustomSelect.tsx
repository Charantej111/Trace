import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  options: SelectOption[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  direction?: 'up' | 'down' | 'auto';
  disabled?: boolean;
}

export function CustomSelect({
  options,
  value,
  onChange,
  placeholder = 'Select...',
  className = '',
  direction = 'auto',
  disabled = false,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    minWidth: number;
  }>({ top: 0, left: 0, minWidth: 150 });

  const selectedOption = options.find((opt) => opt.value === value);

  const updatePosition = useCallback(() => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const dropdownHeight = Math.min(options.length * 38 + 14, 260);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    const openUp =
      direction === 'up' || (direction === 'auto' && spaceBelow < dropdownHeight && spaceAbove > spaceBelow);

    const minWidth = Math.max(rect.width, 156);
    let left = rect.left;
    if (left + minWidth > window.innerWidth - 12) {
      left = Math.max(12, rect.right - minWidth);
    }
    if (left < 12) left = 12;

    let top = openUp ? rect.top - dropdownHeight - 8 : rect.bottom + 8;
    if (top < 8) top = 8;
    if (top + dropdownHeight > window.innerHeight - 8) {
      top = window.innerHeight - dropdownHeight - 8;
    }

    setCoords({ top, left, minWidth });
  }, [direction, options.length]);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        buttonRef.current &&
        !buttonRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    const handleScrollOrResize = () => updatePosition();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside, true);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside, true);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, updatePosition]);

  return (
    <div className={`relative inline-block ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={`w-full h-9 flex items-center justify-between gap-2 px-3.5 rounded-full text-xs font-medium transition-all cursor-pointer disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#0071E3]/25 active:scale-[0.98] ${
          isOpen
            ? 'bg-white dark:bg-white/15 border border-[#0071E3]/45 text-slate-900 dark:text-white shadow-sm'
            : 'bg-white/75 dark:bg-white/8 hover:bg-white dark:hover:bg-white/14 border border-white/90 dark:border-white/12 text-slate-800 dark:text-slate-100 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.10)] backdrop-blur-xl'
        }`}
      >
        <span className="truncate text-left">{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#0071E3]' : ''
          }`}
        />
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              minWidth: `${coords.minWidth}px`,
              zIndex: 99999,
            }}
            className="p-1.5 rounded-2xl bg-white/88 dark:bg-[#131924]/90 backdrop-blur-2xl border border-white/90 dark:border-white/12 shadow-[0_22px_48px_-14px_rgba(15,23,42,0.28),inset_0_1px_0_rgba(255,255,255,0.9)] max-h-64 overflow-y-auto trace-page-enter"
            onClick={(e) => e.stopPropagation()}
          >
            {options.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0071E3]/10 text-[#0071E3] dark:text-sky-300 font-semibold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {active && <Check className="w-3.5 h-3.5 text-[#0071E3] dark:text-sky-300 shrink-0" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
