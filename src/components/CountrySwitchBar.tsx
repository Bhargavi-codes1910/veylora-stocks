import { useAuth } from '../context/AuthContext';
import type { CountryCode } from '../types/veylora';

interface CountrySwitchBarProps {
  className?: string;
}

export function CountrySwitchBar({ className = '' }: CountrySwitchBarProps) {
  const { selectedCountry, setSelectedCountry } = useAuth();

  const options: { code: CountryCode; label: string }[] = [
    { code: 'IN', label: 'India (INR ₹)' },
    { code: 'US', label: 'United States (USD $)' },
  ];

  return (
    <div
      className={`inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg ${className}`}
      role="group"
      aria-label="Customer country and currency"
    >
      {options.map((opt) => {
        const active = selectedCountry === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setSelectedCountry(opt.code)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
