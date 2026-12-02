import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  icon?: React.ReactNode;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  placeholder = 'ค้นหา...',
  className,
  icon,
}) => {
  return (
    <div className={cn('relative w-full sm:w-72 md:w-80', className)}>
      <div className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-text-secondary/75">
        {icon || <Search size={16} />}
      </div>
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'flex h-10 w-full rounded-xl border border-border bg-surface-alt/60 pl-10 pr-9 text-sm text-text-primary transition-all',
          'placeholder:text-text-secondary/65 hover:border-primary/40 hover:bg-surface',
          'focus:border-primary/60 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary/15'
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="ล้างคำค้นหา"
          className="absolute right-2.5 top-1/2 z-10 -translate-y-1/2 rounded-full p-1 text-text-secondary/70 transition-colors hover:bg-border/60 hover:text-text-primary"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
};
