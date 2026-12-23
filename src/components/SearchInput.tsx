import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Search, ShieldCheck, User, X } from 'lucide-react';
import { fetchSuggestions } from '../lib/api';
import type { SearchSettings, SuggestionItem } from '../shared/types';
import { FaviconAvatar } from './FaviconAvatar';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (query: string) => void;
  onSelectProfile: (domain: string) => void;
  onSelectWebsite?: (item: SuggestionItem) => void;
  settings: SearchSettings;
  variant?: 'hero' | 'header';
  autoFocusDesktop?: boolean;
  placeholder?: string;
}

function renderHighlightedText(text: string, query: string): React.ReactNode {
  const cleanQuery = query.trim();
  if (!cleanQuery) return text;

  const lowerText = text.toLowerCase();
  const lowerQuery = cleanQuery.toLowerCase();
  const idx = lowerText.indexOf(lowerQuery);

  if (idx === -1) return text;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + cleanQuery.length);
  const after = text.slice(idx + cleanQuery.length);

  return (
    <>
      {before}
      <mark className="bg-transparent font-semibold text-[#17191F] dark:text-[#F3F4F6] underline decoration-[#4263EB]/45 dark:decoration-[#8096FF]/55 underline-offset-2">
        {match}
      </mark>
      {after}
    </>
  );
}

export function SearchInput({
  value,
  onChange,
  onSubmit,
  onSelectProfile,
  onSelectWebsite,
  settings,
  variant = 'hero',
  autoFocusDesktop = false,
  placeholder = 'Search Handshake domains, websites and profiles...',
}: SearchInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const abortRef = useRef<AbortController | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  // Desktop-only autofocus so mobile virtual keyboard never opens automatically on load
  useEffect(() => {
    if (!autoFocusDesktop) return;
    const isDesktopFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches &&
      window.innerWidth >= 768;

    if (isDesktopFinePointer) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
      }, 40);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [autoFocusDesktop]);

  // Close dropdown on outside click or touch
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, []);

  // Debounced autocomplete fetch — only run when user has typed a query
  useEffect(() => {
    const trimmed = value.trim();
    if (!isOpen || !trimmed) {
      abortRef.current?.abort();
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetchSuggestions(value, settings, controller.signal);
        setSuggestions(res.suggestions);
        setActiveIndex(-1);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 120);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, settings, isOpen]);

  const navigateToSuggestion = (item: SuggestionItem) => {
    setIsOpen(false);
    setActiveIndex(-1);

    if (item.kind === 'profile') {
      onSelectProfile(item.baseDomain);
      return;
    }

    onSelectWebsite?.(item);
    // Navigate safely via programmatic anchor element (avoids window.open)
    const link = document.createElement('a');
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (value.trim().length === 0) return;
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen || suggestions.length === 0) return;
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen && activeIndex >= 0 && suggestions[activeIndex]) {
        navigateToSuggestion(suggestions[activeIndex]);
      } else {
        setIsOpen(false);
        setActiveIndex(-1);
        onSubmit(value);
      }
    }
  };

  const handleClear = () => {
    onChange('');
    setSuggestions([]);
    setActiveIndex(-1);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const isHero = variant === 'hero';
  const showDropdown = isOpen && value.trim().length > 0;

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setIsOpen(false);
          setActiveIndex(-1);
          onSubmit(value);
        }}
        className={`relative flex items-center w-full transition-[border-color,box-shadow,background-color] duration-150 ${
          isHero
            ? `h-12 rounded-xl px-3.5 sm:px-4 bg-white dark:bg-[#171A20] border ${
                isFocused
                  ? 'border-[#4263EB] dark:border-[#8096FF] shadow-[0_6px_24px_rgba(66,99,235,0.10)] dark:shadow-[0_6px_24px_rgba(0,0,0,0.45)]'
                  : 'border-[#E8EAED] dark:border-[#292D35] shadow-[0_2px_12px_rgba(23,25,31,0.045)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.28)] hover:border-[#cfd4dc] dark:hover:border-[#393f4a]'
              }`
            : `h-10 rounded-xl px-3 bg-[#F7F8FA] dark:bg-[#171A20] border ${
                isFocused
                  ? 'bg-white dark:bg-[#171A20] border-[#4263EB] dark:border-[#8096FF] shadow-[0_2px_14px_rgba(66,99,235,0.08)] dark:shadow-[0_2px_14px_rgba(0,0,0,0.35)]'
                  : 'border-[#E8EAED] dark:border-[#292D35] hover:border-[#cfd4dc] dark:hover:border-[#393f4a]'
              }`
        }`}
      >
        <Search
          size={isHero ? 17 : 15}
          strokeWidth={2}
          className={`shrink-0 transition-colors duration-150 ${
            isFocused
              ? 'text-[#4263EB] dark:text-[#8096FF]'
              : 'text-[#737984] dark:text-[#9CA3AF]'
          }`}
          aria-hidden="true"
        />

        <input
          ref={inputRef}
          type="text"
          inputMode="search"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Search Handshake domains, websites and profiles"
          aria-expanded={showDropdown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            activeIndex >= 0 && suggestions[activeIndex]
              ? `${listId}-opt-${activeIndex}`
              : undefined
          }
          role="combobox"
          value={value}
          onChange={(e) => {
            const next = e.target.value;
            onChange(next);
            setIsOpen(next.trim().length > 0);
          }}
          onFocus={() => {
            setIsFocused(true);
            if (value.trim().length > 0) {
              setIsOpen(true);
            }
          }}
          onBlur={() => {
            setIsFocused(false);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`w-full min-w-0 bg-transparent text-[#17191F] dark:text-[#F3F4F6] placeholder:text-[#737984]/85 dark:placeholder:text-[#9CA3AF]/75 focus:outline-none ${
            isHero ? 'mx-2.5 text-[14.5px] sm:text-[15px]' : 'mx-2 text-[13.5px]'
          }`}
        />

        {value.length > 0 && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClear}
            aria-label="Clear search query"
            className="shrink-0 p-1.5 rounded-lg text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#22262e] transition-colors cursor-pointer"
          >
            <X size={isHero ? 16 : 14} />
          </button>
        )}

        <button
          type="submit"
          aria-label="Search"
          className={`shrink-0 inline-flex items-center justify-center font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4263EB] dark:focus-visible:outline-[#8096FF] ${
            isHero
              ? 'ms-1 h-8 px-3 sm:px-3.5 rounded-lg text-[13px] bg-[#17191F] text-white hover:bg-[#2a2e38] dark:bg-[#F3F4F6] dark:text-[#101216] dark:hover:bg-white'
              : 'ms-1 h-7 px-2.5 rounded-lg text-[12px] bg-[#17191F] text-white hover:bg-[#2a2e38] dark:bg-[#F3F4F6] dark:text-[#101216] dark:hover:bg-white'
          }`}
        >
          <span className="hidden sm:inline">Search</span>
          <ArrowRight size={15} className="sm:hidden" />
        </button>
      </form>

      {/* Autocomplete dropdown */}
      {showDropdown && (
        <div
          id={listId}
          role="listbox"
          aria-label="Search suggestions"
          onMouseDown={(e) => e.preventDefault()}
          className={`absolute start-0 end-0 z-40 mt-2 rounded-2xl border border-[#E8EAED] dark:border-[#292D35] bg-white dark:bg-[#171A20] shadow-[0_12px_36px_rgba(23,25,31,0.10)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.52)] overflow-hidden animate-dsearch-in`}
        >
          <div className="px-4 py-2 border-b border-[#E8EAED] dark:border-[#292D35] flex items-center justify-between text-[11.5px] text-[#737984] dark:text-[#9CA3AF]">
            <span>Matching indexed entries</span>
            <span className="hidden sm:inline font-mono text-[11px]">
              ↑↓ Navigate · Enter Open · Esc Close
            </span>
          </div>

          {isLoading && suggestions.length === 0 ? (
            <div className="p-3 space-y-2">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="flex items-center gap-3 px-2 py-2 animate-pulse">
                  <div className="w-7 h-7 rounded-md bg-[#F7F8FA] dark:bg-[#22262e]" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-1/3 rounded bg-[#F7F8FA] dark:bg-[#22262e]" />
                    <div className="h-2.5 w-2/3 rounded bg-[#F7F8FA] dark:bg-[#22262e]" />
                  </div>
                </div>
              ))}
            </div>
          ) : suggestions.length === 0 ? (
            <div className="px-5 py-6 text-center">
              <p className="text-[13.5px] font-medium text-[#17191F] dark:text-[#F3F4F6]">
                No suggestions found
              </p>
              <p className="mt-1 text-[12.5px] text-[#737984] dark:text-[#9CA3AF]">
                Press Enter to search across the index or adjust your search scope in Settings.
              </p>
            </div>
          ) : (
            <ul className="py-1.5 max-h-[360px] overflow-y-auto">
              {suggestions.map((item, index) => {
                const isActive = index === activeIndex;
                return (
                  <li
                    key={item.id}
                    id={`${listId}-opt-${index}`}
                    role="option"
                    aria-selected={isActive}
                  >
                    {item.kind === 'profile' ? (
                      <div
                        onMouseEnter={() => setActiveIndex(index)}
                        className={`w-full flex items-start gap-3 px-4 py-2.5 text-start transition-colors ${
                          isActive
                            ? 'bg-[#F7F8FA] dark:bg-[#20242c]'
                            : 'hover:bg-[#F7F8FA] dark:hover:bg-[#20242c]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => navigateToSuggestion(item)}
                          className="shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4263EB] rounded-full"
                          aria-label={`View details for ${item.domain}`}
                        >
                          <FaviconAvatar
                            src={item.faviconUrl}
                            alt={item.title}
                            monogram={item.monogram}
                            accentColor={item.accentColor}
                            kind="profile"
                            size="md"
                          />
                        </button>
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => navigateToSuggestion(item)}
                            className="w-full text-start flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13.5px] leading-snug cursor-pointer"
                          >
                            <span className="font-medium text-[#17191F] dark:text-[#F3F4F6] break-all">
                              {renderHighlightedText(item.domain, value)}
                            </span>
                            <span className="text-[#737984] dark:text-[#9CA3AF] break-words text-[12.5px]">
                              {renderHighlightedText(item.title, value)}
                            </span>
                          </button>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] text-[#737984] dark:text-[#9CA3AF]">
                            <User size={11} className="text-[#4263EB] dark:text-[#8096FF]" />
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => {
                                setIsOpen(false);
                                setActiveIndex(-1);
                              }}
                              className="font-mono text-[11px] break-all hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:underline underline-offset-2"
                            >
                              {item.displayAddress}
                            </a>
                            {item.profileUrl && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#4263EB] dark:text-[#8096FF]">
                                  {item.profileSource === 'offchain'
                                    ? 'Off-chain .profile'
                                    : 'On-chain .profile'}
                                </span>
                                <a
                                  href={item.profileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => {
                                    setIsOpen(false);
                                    setActiveIndex(-1);
                                  }}
                                  className="font-mono text-[11px] text-[#4263EB] dark:text-[#8096FF] hover:underline underline-offset-2"
                                >
                                  {item.profileUrl}
                                </a>
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigateToSuggestion(item)}
                          className="shrink-0 text-[11.5px] text-[#4263EB] dark:text-[#8096FF] font-medium hover:underline underline-offset-2 cursor-pointer"
                        >
                          View details
                        </button>
                      </div>
                    ) : (
                      <div
                        onMouseEnter={() => setActiveIndex(index)}
                        className={`w-full flex items-start gap-3 px-4 py-2.5 text-start transition-colors ${
                          isActive
                            ? 'bg-[#F7F8FA] dark:bg-[#20242c]'
                            : 'hover:bg-[#F7F8FA] dark:hover:bg-[#20242c]'
                        }`}
                      >
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            setIsOpen(false);
                            setActiveIndex(-1);
                            onSelectWebsite?.(item);
                          }}
                          className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-[#4263EB]"
                        >
                          <FaviconAvatar
                            src={item.faviconUrl}
                            alt={item.title}
                            monogram={item.monogram}
                            accentColor={item.accentColor}
                            kind="website"
                            size="md"
                          />
                        </a>
                        <div className="min-w-0 flex-1">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              setIsOpen(false);
                              setActiveIndex(-1);
                              onSelectWebsite?.(item);
                            }}
                            className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13.5px] leading-snug"
                          >
                            <span className="font-medium text-[#17191F] dark:text-[#F3F4F6] break-all">
                              {renderHighlightedText(item.domain, value)}
                            </span>
                            <span className="text-[#737984] dark:text-[#9CA3AF] break-words text-[12.5px]">
                              {renderHighlightedText(item.title, value)}
                            </span>
                          </a>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] text-[#737984] dark:text-[#9CA3AF]">
                            <span>Web page</span>
                            <span aria-hidden="true">·</span>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => {
                                setIsOpen(false);
                                setActiveIndex(-1);
                                onSelectWebsite?.(item);
                              }}
                              className="font-mono text-[11px] break-all hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:underline underline-offset-2"
                            >
                              {item.displayAddress}
                            </a>
                            {item.dnssecStatus === 'valid' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 text-[#16A36A]">
                                  <ShieldCheck size={11} />
                                  DNSSEC
                                </span>
                              </>
                            )}
                            {item.profileUrl && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#4263EB] dark:text-[#8096FF]">
                                  {item.profileSource === 'offchain'
                                    ? 'Off-chain .profile'
                                    : 'On-chain .profile'}
                                </span>
                                <a
                                  href={item.profileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => {
                                    setIsOpen(false);
                                    setActiveIndex(-1);
                                  }}
                                  className="font-mono text-[11px] text-[#4263EB] dark:text-[#8096FF] hover:underline underline-offset-2"
                                >
                                  {item.profileUrl}
                                </a>
                              </>
                            )}
                          </div>
                        </div>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            setIsOpen(false);
                            setActiveIndex(-1);
                            onSelectWebsite?.(item);
                          }}
                          className="shrink-0 text-[11.5px] text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6]"
                        >
                          Open
                        </a>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {value.trim() && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setActiveIndex(-1);
                onSubmit(value);
              }}
              className="w-full px-4 py-2.5 border-t border-[#E8EAED] dark:border-[#292D35] flex items-center justify-between text-[13px] text-[#4263EB] dark:text-[#8096FF] hover:bg-[#F7F8FA] dark:hover:bg-[#20242c] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search size={14} />
                Search all results for “{value.trim()}”
              </span>
              <ArrowRight size={14} className="shrink-0" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
