import { useEffect, useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../shared/constants';
import type {
  ConnectionFilter,
  ContentTypeFilter,
  DomainScope,
  SearchSettings,
  ThemePreference,
} from '../shared/types';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SearchSettings;
  onUpdate: (patch: Partial<SearchSettings>) => void;
  onResetFilters: () => void;
}

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

function SegmentedControl<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: T;
  options: SegmentedOption<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={name}
      className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F7F8FA] dark:bg-[#101216] border border-[#E8EAED] dark:border-[#292D35]"
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap truncate transition-[background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4263EB] dark:focus-visible:outline-[#8096FF] ${
              active
                ? 'bg-white dark:bg-[#1F232C] text-[#17191F] dark:text-[#F3F4F6] shadow-[0_1px_2px_rgba(23,25,31,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.45)]'
                : 'text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function SettingsPanel({
  isOpen,
  onClose,
  settings,
  onUpdate,
  onResetFilters,
}: SettingsPanelProps) {
  const [langQuery, setLangQuery] = useState('');
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setLangQuery('');
      setLangDropdownOpen(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const filteredLanguages = useMemo(() => {
    const q = langQuery.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q),
    );
  }, [langQuery]);

  const selectedLang =
    SUPPORTED_LANGUAGES.find((l) => l.code === settings.language) ?? SUPPORTED_LANGUAGES[0];

  if (!isOpen) return null;

  const scopeDescriptions: Record<DomainScope, string> = {
    tld: 'Search Handshake top-level domains (primary search mode).',
    sld: 'Search second-level domains under Handshake TLDs.',
    both: 'Search both top-level and second-level Handshake domains.',
  };

  const contentDescriptions: Record<ContentTypeFilter, string> = {
    all: 'Show indexed websites and profiles.',
    websites: 'Only display indexed websites.',
    profiles: 'Display all Handshake on-chain and off-chain profiles.',
    onchain_profiles: 'Only display verified on-chain Handshake profiles.',
    offchain_profiles: 'Only display off-chain Handshake profiles.',
  };

  const connectionDescriptions: Record<ConnectionFilter, string> = {
    all: 'Show HTTP and HTTPS websites.',
    dnssec:
      'Show entries with a successfully validated DNSSEC chain. Note: valid DNSSEC is separate from TLS certificate validity.',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-start sm:justify-end bg-[#17191F]/25 dark:bg-black/50 backdrop-blur-[2px] sm:p-4 sm:pt-16"
      role="dialog"
      aria-modal="true"
      aria-label="Search settings"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:w-[400px] max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-[#E8EAED] dark:border-[#292D35] bg-white dark:bg-[#171A20] shadow-[0_20px_54px_rgba(23,25,31,0.16)] dark:shadow-[0_24px_56px_rgba(0,0,0,0.62)] overflow-hidden animate-dsearch-sheet">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8EAED] dark:border-[#292D35]">
          <h2 className="text-[16px] font-semibold text-[#17191F] dark:text-[#F3F4F6]">
            Search settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#22262e] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5 space-y-6">
          {/* Domain scope */}
          <section>
            <label className="block text-[13.5px] font-medium text-[#17191F] dark:text-[#F3F4F6] mb-2">
              Domain scope
            </label>
            <SegmentedControl<DomainScope>
              name="Domain scope"
              value={settings.domainScope}
              onChange={(domainScope) => onUpdate({ domainScope })}
              options={[
                { value: 'tld', label: 'TLD' },
                { value: 'sld', label: 'SLD' },
                { value: 'both', label: 'Both' },
              ]}
            />
            <p className="mt-2 text-[12px] leading-relaxed text-[#737984] dark:text-[#9CA3AF]">
              {scopeDescriptions[settings.domainScope]}
            </p>
          </section>

          {/* Content type */}
          <section>
            <label className="block text-[13.5px] font-medium text-[#17191F] dark:text-[#F3F4F6] mb-2">
              Search in
            </label>
            <SegmentedControl<ContentTypeFilter>
              name="Search in"
              value={settings.contentType}
              onChange={(contentType) => onUpdate({ contentType })}
              options={[
                { value: 'all', label: 'All' },
                { value: 'websites', label: 'Websites' },
                { value: 'profiles', label: 'Profiles' },
              ]}
            />
            <p className="mt-2 text-[12px] leading-relaxed text-[#737984] dark:text-[#9CA3AF]">
              {contentDescriptions[settings.contentType]}
            </p>
          </section>

          {/* Connection type */}
          <section>
            <label className="block text-[13.5px] font-medium text-[#17191F] dark:text-[#F3F4F6] mb-2">
              Connection type
            </label>
            <div
              role="radiogroup"
              aria-label="Connection type"
              className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F7F8FA] dark:bg-[#101216] border border-[#E8EAED] dark:border-[#292D35]"
            >
              {(
                [
                  { value: 'all', label: 'All' },
                  { value: 'dnssec', label: 'DNSSEC only' },
                ] as SegmentedOption<ConnectionFilter>[]
              ).map((opt) => {
                const active = settings.connectionType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onUpdate({ connectionType: opt.value })}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4263EB] dark:focus-visible:outline-[#8096FF] ${
                      active
                        ? 'bg-white dark:bg-[#1F232C] text-[#17191F] dark:text-[#F3F4F6] shadow-[0_1px_2px_rgba(23,25,31,0.08)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.45)]'
                        : 'text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-[#737984] dark:text-[#9CA3AF]">
              {connectionDescriptions[settings.connectionType]}
            </p>
          </section>

          {/* Search language */}
          <section className="relative">
            <label className="block text-[13.5px] font-medium text-[#17191F] dark:text-[#F3F4F6] mb-2">
              Search language
            </label>
            <button
              type="button"
              onClick={() => setLangDropdownOpen((prev) => !prev)}
              aria-expanded={langDropdownOpen}
              className="w-full h-10 px-3.5 rounded-xl border border-[#E8EAED] dark:border-[#292D35] bg-[#F7F8FA] dark:bg-[#101216] flex items-center justify-between text-[13.5px] text-[#17191F] dark:text-[#F3F4F6] hover:border-[#cfd4dc] dark:hover:border-[#3c434f] transition-colors cursor-pointer"
            >
              <span>
                {selectedLang.name}{' '}
                <span className="text-[#737984] dark:text-[#9CA3AF]">
                  ({selectedLang.code}) · {selectedLang.nativeName}
                </span>
              </span>
              <Search size={14} className="text-[#737984] dark:text-[#9CA3AF]" />
            </button>

            {langDropdownOpen && (
              <div className="mt-2 rounded-xl border border-[#E8EAED] dark:border-[#292D35] bg-white dark:bg-[#101216] overflow-hidden shadow-[0_8px_24px_rgba(23,25,31,0.08)] dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
                <div className="flex items-center gap-2 px-3 py-2 border-b border-[#E8EAED] dark:border-[#292D35]">
                  <Search size={14} className="text-[#737984] dark:text-[#9CA3AF] shrink-0" />
                  <input
                    type="text"
                    value={langQuery}
                    onChange={(e) => setLangQuery(e.target.value)}
                    placeholder="Filter languages..."
                    aria-label="Filter languages"
                    className="w-full bg-transparent text-[13px] text-[#17191F] dark:text-[#F3F4F6] placeholder:text-[#737984] focus:outline-none"
                  />
                </div>
                <ul className="max-h-48 overflow-y-auto py-1">
                  {filteredLanguages.length === 0 ? (
                    <li className="px-3.5 py-3 text-[12.5px] text-[#737984] dark:text-[#9CA3AF]">
                      No matching language.
                    </li>
                  ) : (
                    filteredLanguages.map((lang) => {
                      const active = lang.code === settings.language;
                      return (
                        <li key={lang.code}>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdate({ language: lang.code });
                              setLangDropdownOpen(false);
                              setLangQuery('');
                            }}
                            className={`w-full px-3.5 py-2 flex items-center justify-between text-[13px] text-start transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#4263EB]/8 dark:bg-[#8096FF]/12 text-[#4263EB] dark:text-[#8096FF] font-medium'
                                : 'text-[#17191F] dark:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#171A20]'
                            }`}
                          >
                            <span>
                              {lang.name}{' '}
                              <span className="text-[#737984] dark:text-[#9CA3AF]">
                                ({lang.code}) · {lang.nativeName}
                              </span>
                            </span>
                            {active && <Check size={14} />}
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
            )}

            <p className="mt-2 text-[12px] leading-relaxed text-[#737984] dark:text-[#9CA3AF]">
              Prioritizes matching language relevance without hiding useful results in other languages. Arabic enables right-to-left layout.
            </p>
          </section>

          {/* Appearance */}
          <section>
            <label className="block text-[13.5px] font-medium text-[#17191F] dark:text-[#F3F4F6] mb-2">
              Appearance
            </label>
            <SegmentedControl<ThemePreference>
              name="Appearance"
              value={settings.theme}
              onChange={(theme) => onUpdate({ theme })}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
                { value: 'system', label: 'System' },
              ]}
            />
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#E8EAED] dark:border-[#292D35] bg-[#F7F8FA]/70 dark:bg-[#101216]/60 flex items-center justify-between">
          <button
            type="button"
            onClick={onResetFilters}
            className="text-[13px] font-medium text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] transition-colors cursor-pointer"
          >
            Reset defaults
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-[13px] font-medium bg-[#17191F] text-white hover:bg-[#2a2e38] dark:bg-[#F3F4F6] dark:text-[#101216] dark:hover:bg-white transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
