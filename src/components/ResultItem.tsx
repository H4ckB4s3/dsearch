import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Info, X } from 'lucide-react';
import type { SearchResultItem } from '../shared/types';
import { FaviconAvatar } from './FaviconAvatar';
import { SecurityMetadata } from './SecurityMetadata';

interface ResultItemProps {
  item: SearchResultItem;
  onOpenProfile: (domain: string) => void;
  onSelectWebsite: (item: SearchResultItem) => void;
}

export function ResultItem({ item, onOpenProfile, onSelectWebsite }: ResultItemProps) {
  const [showScoreInfo, setShowScoreInfo] = useState(false);
  const scoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showScoreInfo) return;
    const onDown = (e: MouseEvent) => {
      if (scoreRef.current && !scoreRef.current.contains(e.target as Node)) {
        setShowScoreInfo(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowScoreInfo(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showScoreInfo]);

  const isProfile = item.kind === 'profile';

  const metadataParts: string[] = [item.contentCategory];
  if (item.technology) metadataParts.push(item.technology);
  if (!isProfile && item.language) metadataParts.push(item.language);
  if (item.schemaType) metadataParts.push(item.schemaType);
  metadataParts.push(item.indexedAt);

  const b = item.scoreBreakdown;
  const breakdownRows: Array<{ label: string; value: number }> = [
    { label: 'Exact domain match', value: b.exactDomain },
    { label: 'Exact title match', value: b.exactTitle },
    { label: 'Query & keyword relevance', value: b.queryRelevance },
    { label: 'Description relevance', value: b.descriptionRelevance },
    { label: 'Popularity', value: b.popularity },
    { label: 'Content completeness', value: b.completeness },
    { label: 'Freshness', value: b.freshness },
    { label: 'Language relevance', value: b.languageMatch },
    { label: 'Security transparency', value: b.securityBonus },
    { label: 'On-chain profile boost', value: b.profileBoost },
  ].filter((row) => Math.abs(row.value) > 0);

  const profileSourceLabel =
    item.profileSource === 'offchain' ? 'Off-chain .profile' : 'On-chain .profile';

  return (
    <article className="group py-5 border-b border-[#E8EAED] dark:border-[#292D35] last:border-b-0">
      {/* Top address row */}
      <div className="flex items-center gap-2.5 min-w-0">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onSelectWebsite(item)}
          className={`shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4263EB] ${
            isProfile ? 'rounded-full' : 'rounded-md'
          }`}
          aria-label={`Open ${item.url}`}
        >
          <FaviconAvatar
            src={item.faviconUrl}
            alt={isProfile ? `${item.title} avatar` : `${item.domain} favicon`}
            monogram={item.monogram}
            accentColor={item.accentColor}
            kind={item.kind}
            size="sm"
          />
        </a>

        <div className="min-w-0 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px] leading-tight text-[#737984] dark:text-[#9CA3AF]">
          {!isProfile && (
            <>
              <span className="font-normal text-[#737984] dark:text-[#9CA3AF]">Web page</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onSelectWebsite(item)}
            className="font-mono text-[12px] text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:underline underline-offset-2 truncate max-w-full"
          >
            {item.displayAddress}
          </a>
          {isProfile && item.verifiedOnchain && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#16A36A] text-[12px]">
                <BadgeCheck size={12.5} strokeWidth={2} aria-hidden="true" />
                Verified on-chain
              </span>
            </>
          )}
        </div>
      </div>

      {/* Title */}
      <h2 className="mt-1.5 text-[18px] sm:text-[19px] font-semibold leading-[1.35] tracking-[-0.01em]">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onSelectWebsite(item)}
          className="text-[#4263EB] dark:text-[#8096FF] hover:underline underline-offset-[3px] decoration-[1.5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4263EB] rounded-sm"
        >
          {item.title}
        </a>
      </h2>

      {/* Description */}
      <p className="mt-1.5 text-[14.5px] leading-[1.55] text-[#17191F]/85 dark:text-[#F3F4F6]/85 break-words max-w-[70ch]">
        {item.description}
      </p>

      {/* Domain identifier + .profile mention/link */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]">
        <span className="font-mono text-[#17191F] dark:text-[#F3F4F6] font-medium">
          {item.domain}
        </span>

        {item.profileUrl && (
          <>
            <span className="text-[#737984]/60 dark:text-[#9CA3AF]/50" aria-hidden="true">
              ·
            </span>
            <span className="text-[#737984] dark:text-[#9CA3AF]">{profileSourceLabel}:</span>
            <a
              href={item.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onSelectWebsite({ ...item, url: item.profileUrl! })}
              className="font-mono text-[12px] text-[#4263EB] dark:text-[#8096FF] hover:underline underline-offset-2 break-all"
            >
              {item.profileUrl}
            </a>
            <span className="text-[#737984]/60 dark:text-[#9CA3AF]/50" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => onOpenProfile(item.baseDomain)}
              className="text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:underline underline-offset-2 cursor-pointer"
            >
              View details
            </button>
          </>
        )}

        {isProfile && item.pkdns && (
          <>
            <span className="text-[#737984]/60 dark:text-[#9CA3AF]/50" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-[#737984] dark:text-[#9CA3AF]">
              pkdns: {item.pkdns}
            </span>
          </>
        )}
        {isProfile && item.xUsername && (
          <>
            <span className="text-[#737984]/60 dark:text-[#9CA3AF]/50" aria-hidden="true">
              ·
            </span>
            <span className="text-[#737984] dark:text-[#9CA3AF]">x: {item.xUsername}</span>
          </>
        )}
      </div>

      {/* Security metadata row */}
      <div className="mt-1">
        <SecurityMetadata
          dnssecStatus={item.dnssecStatus}
          tlsStatus={item.tlsStatus}
          domain={item.domain}
          resolverTrace={item.resolverTrace}
        />
      </div>

      {/* Category, tech, language, schema, date, score */}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#737984] dark:text-[#9CA3AF]">
        {metadataParts.map((part, i) => (
          <span key={`${part}-${i}`} className="inline-flex items-center gap-2">
            {i > 0 && (
              <span className="text-[#737984]/50 dark:text-[#9CA3AF]/40" aria-hidden="true">
                ·
              </span>
            )}
            <span className={i === metadataParts.length - 1 ? 'tabular-nums' : ''}>{part}</span>
          </span>
        ))}

        <span className="text-[#737984]/50 dark:text-[#9CA3AF]/40" aria-hidden="true">
          ·
        </span>

        <div ref={scoreRef} className="relative inline-flex items-center">
          <button
            type="button"
            onClick={() => setShowScoreInfo((prev) => !prev)}
            className="inline-flex items-center gap-1 font-mono tabular-nums text-[12px] text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-[#4263EB] rounded cursor-pointer"
            aria-expanded={showScoreInfo}
            aria-label={`Explain relevance score ${item.score.toFixed(2)}`}
          >
            <span>Score {item.score.toFixed(2)}</span>
            <Info size={12} strokeWidth={1.85} aria-hidden="true" />
          </button>

          {showScoreInfo && (
            <div
              role="dialog"
              aria-label="Relevance score breakdown"
              className="absolute start-0 sm:start-auto sm:end-0 top-full z-30 mt-2 w-[300px] sm:w-[330px] rounded-xl border border-[#E8EAED] dark:border-[#292D35] bg-white dark:bg-[#171A20] p-4 shadow-[0_12px_32px_rgba(23,25,31,0.12)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.55)] animate-dsearch-in"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[12px] text-[#737984] dark:text-[#9CA3AF]">
                    Relevance Ranking Breakdown
                  </p>
                  <p className="mt-0.5 text-[15px] font-semibold font-mono tabular-nums text-[#17191F] dark:text-[#F3F4F6]">
                    Score {item.score.toFixed(2)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowScoreInfo(false)}
                  aria-label="Close score breakdown"
                  className="p-1 rounded-md text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#22262e] cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              <p className="mt-2 text-[12px] leading-relaxed text-[#737984] dark:text-[#9CA3AF]">
                {b.note}
              </p>

              <div className="mt-3 pt-2.5 border-t border-[#E8EAED] dark:border-[#292D35] space-y-1.5 text-[12px]">
                {breakdownRows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-3">
                    <span className="text-[#737984] dark:text-[#9CA3AF]">{row.label}</span>
                    <span
                      className={`font-mono tabular-nums font-medium ${
                        row.value >= 0
                          ? 'text-[#17191F] dark:text-[#F3F4F6]'
                          : 'text-[#D94B4B]'
                      }`}
                    >
                      {row.value > 0 ? `+${row.value.toFixed(2)}` : row.value.toFixed(2)}
                    </span>
                  </div>
                ))}
                {b.demoBaseline !== null && (
                  <div className="pt-1.5 mt-1.5 border-t border-[#E8EAED] dark:border-[#292D35] flex items-center justify-between gap-3">
                    <span className="text-[#737984] dark:text-[#9CA3AF]">Index baseline</span>
                    <span className="font-mono tabular-nums text-[#737984] dark:text-[#9CA3AF]">
                      {b.demoBaseline.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
