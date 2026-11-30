'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { Search, MapPin, Check, ChevronDown, X, Loader2 } from 'lucide-react';
import { searchCities } from '@/lib/nominatim';
import { WORLD_LANGUAGES } from '@/lib/constants/languages';

// ── 1. City + Country Selection-Only Picker ──────────────────────────────────
interface CityCountrySelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function CityCountrySelect({
  value,
  onChange,
  placeholder = 'Search your city...',
}: CityCountrySelectProps) {
  const [query, setQuery] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync displayed input with external value when dropdown is closed
  useEffect(() => {
    if (!isOpen) {
      setQuery(value);
    }
  }, [value, isOpen]);

  // Close on outside click or Escape and revert any unconfirmed typed text
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setQuery(value);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setQuery(value);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, value]);

  // Debounced city autocomplete
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2 || trimmed === value) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      const results = await searchCities(trimmed, 8, controller.signal);
      if (!controller.signal.aborted) {
        setSuggestions(results);
        setLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOpen, value]);

  const handleSelect = (selected: string) => {
    onChange(selected);
    setQuery(selected);
    setSuggestions([]);
    setIsOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setQuery('');
    setSuggestions([]);
    setIsOpen(true);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy text-sm bg-white"
        />
        {(query || value) && (
          <button
            type="button"
            onClick={handleClear}
            title="Clear location"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-charcoal transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white border border-stone-200 rounded-2xl shadow-xl overflow-hidden">
          {query.trim().length < 2 ? (
            <div className="px-4 py-3 text-xs text-stone-500">
              Type at least 2 letters to search cities (e.g. Marrakech, Madrid, Paris)
            </div>
          ) : loading ? (
            <div className="px-4 py-3.5 flex items-center gap-2 text-xs text-stone-500">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-burgundy" />
              <span>Searching cities...</span>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="px-4 py-3 text-xs text-stone-500">
              No matching cities found for &quot;{query.trim()}&quot;. Please select from suggested cities.
            </div>
          ) : (
            <div className="max-h-56 overflow-y-auto divide-y divide-stone-100">
              {suggestions.map((item) => {
                const isSelected = item === value;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-burgundy/5 text-burgundy font-semibold'
                        : 'text-charcoal hover:bg-stone-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <span className="truncate">{item}</span>
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-burgundy shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── 2. Multi-Select World Languages Picker ───────────────────────────────────
interface LanguagesMultiSelectProps {
  value: string;
  onChange: (value: string) => void;
}

export function LanguagesMultiSelect({ value, onChange }: LanguagesMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedList = useMemo(() => {
    if (!value.trim()) return [];
    return value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [value]);

  const filteredLanguages = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return WORLD_LANGUAGES;
    return WORLD_LANGUAGES.filter((lang) => lang.toLowerCase().includes(q));
  }, [search]);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearch('');
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearch('');
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const toggleLanguage = (lang: string) => {
    const exists = selectedList.includes(lang);
    const next = exists
      ? selectedList.filter((item) => item !== lang)
      : [...selectedList, lang];

    const joined = next.join(', ');
    if (joined.length > 250) return; // Guard DB VARCHAR(255) column length
    onChange(joined);
  };

  const removeLanguage = (lang: string) => {
    const next = selectedList.filter((item) => item !== lang);
    onChange(next.join(', '));
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger box showing selected pills */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
        className={`w-full min-h-[42px] px-3 py-2 rounded-xl border bg-white flex items-center justify-between gap-2 cursor-pointer transition-all ${
          isOpen
            ? 'border-burgundy ring-2 ring-burgundy/30'
            : 'border-stone-200 hover:border-stone-300'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
          {selectedList.length === 0 ? (
            <span className="text-sm text-stone-400 px-1">Select languages...</span>
          ) : (
            selectedList.map((lang) => (
              <span
                key={lang}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-burgundy/10 text-burgundy border border-burgundy/20 text-xs font-medium"
              >
                <span>{lang}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeLanguage(lang);
                  }}
                  title={`Remove ${lang}`}
                  className="hover:text-rose-700 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-stone-400 shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </div>

      {/* Inline Dropdown Checklist */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white border border-stone-200 rounded-2xl shadow-xl p-2.5 space-y-2">
          {/* Search input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for a language..."
              className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs focus:outline-none focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-charcoal cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Checklist */}
          <div className="max-h-52 overflow-y-auto divide-y divide-stone-100">
            {filteredLanguages.length === 0 ? (
              <div className="py-5 text-center text-xs text-stone-400">
                No languages match &quot;{search}&quot;
              </div>
            ) : (
              filteredLanguages.map((lang) => {
                const checked = selectedList.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    className="w-full px-2.5 py-2 flex items-center justify-between text-left text-xs hover:bg-stone-50 transition-colors cursor-pointer rounded-lg"
                  >
                    <span className={checked ? 'font-semibold text-burgundy' : 'text-charcoal'}>
                      {lang}
                    </span>
                    <span
                      className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'bg-burgundy border-burgundy text-white'
                          : 'border-stone-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="pt-2 border-t border-stone-100 flex items-center justify-between px-1">
            {selectedList.length > 0 ? (
              <button
                type="button"
                onClick={() => onChange('')}
                className="text-[11px] font-medium text-stone-500 hover:text-rose-600 cursor-pointer"
              >
                Clear all ({selectedList.length})
              </button>
            ) : (
              <span className="text-[11px] text-stone-400">Pick from the list</span>
            )}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setSearch('');
              }}
              className="text-[11px] font-bold text-burgundy hover:underline cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
