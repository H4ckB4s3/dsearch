import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { fetchServiceStatus } from '../lib/api';
import type { ServiceStatusResponse } from '../shared/types';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function fmt(n: number | undefined): string {
  return typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString('en-US') : '—';
}

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  const [status, setStatus] = useState<ServiceStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    fetchServiceStatus()
      .then((res) => {
        setStatus(res);
      })
      .catch(() => {
        setStatus(null);
      })
      .finally(() => {
        setLoading(false);
      });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const stats = status?.scanStats;
  const timestampLabel = status?.scanTimestampDisplay ?? (loading ? 'Loading…' : '—');
  const blockHeightLabel = fmt(stats?.hnsBlockHeight ?? status?.blockHeight);

  const scanRows: Array<{ label: string; value: string; sub: string }> = stats
    ? [
        {
          label: 'Registered TLDs',
          value: fmt(stats.registeredTlds),
          sub: `${fmt(stats.zoneRecords)} zone records`,
        },
        {
          label: 'Resolved Names',
          value: fmt(stats.resolvedNames),
          sub: stats.resolvablePercent,
        },
        {
          label: 'Active Websites',
          value: fmt(stats.activeWebsites),
          sub: stats.activeWebsitesBreakdown,
        },
        {
          label: 'DNSSEC Valid',
          value: fmt(stats.dnssecValid),
          sub: stats.dnssecUnvalidated,
        },
        {
          label: 'On-Chain Profiles',
          value: fmt(stats.onChainProfiles),
          sub: stats.onChainProfilesBreakdown,
        },
        {
          label: 'Unavailable',
          value: fmt(stats.unavailable),
          sub: stats.unavailableBreakdown,
        },
        {
          label: 'Indexed Pages',
          value: fmt(stats.indexedPages),
          sub: stats.extractedWords,
        },
        {
          label: 'DNS Snapshots',
          value: fmt(stats.dnsSnapshots),
          sub: stats.dnsSnapshotsBreakdown,
        },
      ]
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#17191F]/35 dark:bg-black/60 backdrop-blur-[2px] p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="About dsearch"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-[600px] max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-[#E8EAED] dark:border-[#292D35] bg-white dark:bg-[#171A20] shadow-[0_24px_60px_rgba(23,25,31,0.18)] dark:shadow-[0_28px_64px_rgba(0,0,0,0.65)] overflow-hidden animate-dsearch-sheet">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E8EAED] dark:border-[#292D35]">
          <h2 className="text-[16px] font-semibold text-[#17191F] dark:text-[#F3F4F6]">
            About dsearch
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close About dialog"
            className="p-1.5 rounded-lg text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#22262e] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-6 space-y-5 text-[14px] leading-relaxed text-[#17191F]/90 dark:text-[#F3F4F6]/90">
          <p>
            <strong>dsearch</strong> is a lightweight static search engine for the Handshake (HNS) ecosystem. Because the number of actively hosted Handshake websites is still relatively small, the entire interface runs statically on GitHub Pages using HTML, CSS, JavaScript, and local JSON files with no backend required.
          </p>

          <div className="pt-4 border-t border-[#E8EAED] dark:border-[#292D35] space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-[13.5px] font-semibold text-[#17191F] dark:text-[#F3F4F6]">
                Blockchain scan snapshot
              </h3>
              <span className="font-mono text-[11.5px] tabular-nums text-[#737984] dark:text-[#9CA3AF]">
                {timestampLabel}
              </span>
            </div>

            {stats ? (
              <>
                <p className="text-[13.5px] text-[#737984] dark:text-[#9CA3AF]">
                  The Handshake blockchain was scanned up to HNS block height{' '}
                  <span className="font-mono tabular-nums font-medium text-[#17191F] dark:text-[#F3F4F6]">
                    {fmt(stats.hnsBlockHeight)}
                  </span>
                  , collecting{' '}
                  <span className="font-mono tabular-nums font-medium text-[#17191F] dark:text-[#F3F4F6]">
                    {fmt(stats.storedTlds)}
                  </span>{' '}
                  stored TLDs and{' '}
                  <span className="font-mono tabular-nums font-medium text-[#17191F] dark:text-[#F3F4F6]">
                    {fmt(stats.vanillaRecords)}
                  </span>{' '}
                  vanilla records. All old{' '}
                  <span className="font-mono text-[12.5px]">namebase</span>,{' '}
                  <span className="font-mono text-[12.5px]">shakestation</span>,{' '}
                  <span className="font-mono text-[12.5px]">hshub</span>,{' '}
                  <span className="font-mono text-[12.5px]">varo</span>, and similar legacy records were filtered out. Only active, resolving websites and profiles are included in the search results JSON database.
                </p>

                {/* Initial Scan Totals */}
                <dl className="grid grid-cols-3 gap-x-4 gap-y-2 py-3 px-3.5 rounded-xl bg-[#F7F8FA] dark:bg-[#101216] border border-[#E8EAED] dark:border-[#292D35] text-[12.5px]">
                  <div>
                    <dt className="text-[#737984] dark:text-[#9CA3AF]">HNS Block Height</dt>
                    <dd className="mt-0.5 font-mono tabular-nums font-semibold text-[#17191F] dark:text-[#F3F4F6]">
                      {fmt(stats.hnsBlockHeight)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#737984] dark:text-[#9CA3AF]">Stored TLDs</dt>
                    <dd className="mt-0.5 font-mono tabular-nums font-semibold text-[#17191F] dark:text-[#F3F4F6]">
                      {fmt(stats.storedTlds)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#737984] dark:text-[#9CA3AF]">Vanilla Records</dt>
                    <dd className="mt-0.5 font-mono tabular-nums font-semibold text-[#17191F] dark:text-[#F3F4F6]">
                      {fmt(stats.vanillaRecords)}
                    </dd>
                  </div>
                </dl>

                {/* Dynamic Database Results Breakdown */}
                <div>
                  <p className="text-[12px] text-[#737984] dark:text-[#9CA3AF] mb-2">
                    Calculated dynamically from <span className="font-mono text-[11.5px]">data/index.json</span>:
                  </p>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 pt-2.5 border-t border-[#E8EAED] dark:border-[#292D35] text-[12.5px]">
                    {scanRows.map((row) => (
                      <div key={row.label} className="min-w-0">
                        <dt className="text-[#737984] dark:text-[#9CA3AF]">{row.label}</dt>
                        <dd className="mt-0.5 font-mono tabular-nums font-semibold text-[#17191F] dark:text-[#F3F4F6]">
                          {row.value}
                        </dd>
                        <dd className="text-[11.5px] text-[#737984] dark:text-[#9CA3AF] tabular-nums">
                          {row.sub}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </>
            ) : loading ? (
              <div className="space-y-3 animate-pulse py-2">
                <div className="h-4 w-full rounded bg-[#F7F8FA] dark:bg-[#22262e]" />
                <div className="h-16 w-full rounded-xl bg-[#F7F8FA] dark:bg-[#22262e]" />
                <div className="grid grid-cols-2 gap-3 pt-2">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                    <div key={i} className="h-12 rounded bg-[#F7F8FA] dark:bg-[#22262e]" />
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-[#737984] dark:text-[#9CA3AF]">
                Unable to load index statistics from <span className="font-mono">data/index.json</span>.
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[#E8EAED] dark:border-[#292D35]">
            <h3 className="text-[13.5px] font-semibold text-[#17191F] dark:text-[#F3F4F6]">
              DNSSEC, TLS, and DANE are separate checks
            </h3>
            <p className="mt-1.5 text-[13.5px] text-[#737984] dark:text-[#9CA3AF]">
              A valid DNSSEC chain (DS, DNSKEY, and RRSIG) proves DNS authenticity from the Handshake root zone, not HTTPS certificate validity. A website can carry valid DNSSEC alongside an expired TLS certificate, or have missing DS records while serving a valid CA-signed certificate. dsearch displays each property separately.
            </p>
          </div>

          <div className="pt-4 border-t border-[#E8EAED] dark:border-[#292D35]">
            <h3 className="text-[13.5px] font-semibold text-[#17191F] dark:text-[#F3F4F6]">
              Static hosting architecture
            </h3>
            <p className="mt-1.5 text-[13.5px] text-[#737984] dark:text-[#9CA3AF]">
              Search queries, filtering, ranking, autocomplete, profile inspection, and these statistics are all computed client-side against <span className="font-mono text-[12px]">data/index.json</span>, making the entire site deployable directly to GitHub Pages with zero tracking and no server runtime.
            </p>
            <p className="mt-2 font-mono text-[11.5px] tabular-nums text-[#737984] dark:text-[#9CA3AF]">
              Snapshot timestamp: {timestampLabel} · Block {blockHeightLabel}
            </p>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-[#E8EAED] dark:border-[#292D35] bg-[#F7F8FA]/70 dark:bg-[#101216]/60 flex items-center justify-between gap-3">
          <span className="font-mono text-[11.5px] tabular-nums text-[#737984] dark:text-[#9CA3AF]">
            Updated {timestampLabel}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-[13px] font-medium bg-[#17191F] text-white hover:bg-[#2a2e38] dark:bg-[#F3F4F6] dark:text-[#101216] dark:hover:bg-white transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
