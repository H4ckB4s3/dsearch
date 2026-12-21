import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Copy,
  ExternalLink,
  Info,
  X,
} from 'lucide-react';
import { fetchProfile } from '../lib/api';
import type { ProfileRecord } from '../shared/types';
import { FaviconAvatar } from './FaviconAvatar';
import { SecurityMetadata } from './SecurityMetadata';

interface ProfileViewProps {
  domain: string;
  onClose: () => void;
}

export function ProfileView({ domain, onClose }: ProfileViewProps) {
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchProfile(domain, controller.signal)
      .then((res) => {
        setProfile(res.profile);
        setLoading(false);
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        setError('This Handshake on-chain profile could not be loaded.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [domain]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard API unavailable in restricted frames
    }
  };

  const onChainRecords = profile?.records.filter((r) => r.source === 'onchain') ?? [];
  const externalRecords = profile?.records.filter((r) => r.source === 'external') ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#17191F]/35 dark:bg-black/60 backdrop-blur-[2px] p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`On-chain profile for ${domain}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-[640px] max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-[#E8EAED] dark:border-[#292D35] bg-white dark:bg-[#171A20] shadow-[0_24px_60px_rgba(23,25,31,0.18)] dark:shadow-[0_28px_64px_rgba(0,0,0,0.65)] overflow-hidden animate-dsearch-sheet">
        {/* Header bar */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#E8EAED] dark:border-[#292D35]">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} />
            Back to results
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile view"
            className="p-1.5 rounded-lg text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#22262e] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-5 sm:px-6 py-6 space-y-6">
          {loading ? (
            <div className="animate-pulse space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-[#F7F8FA] dark:bg-[#22262e]" />
                <div className="flex-1 space-y-2">
                  <div className="h-5 w-44 rounded bg-[#F7F8FA] dark:bg-[#22262e]" />
                  <div className="h-3.5 w-32 rounded bg-[#F7F8FA] dark:bg-[#22262e]" />
                </div>
              </div>
              <div className="h-4 w-full rounded bg-[#F7F8FA] dark:bg-[#22262e]" />
              <div className="h-4 w-2/3 rounded bg-[#F7F8FA] dark:bg-[#22262e]" />
            </div>
          ) : error || !profile ? (
            <div className="py-10 text-center">
              <p className="text-[15px] font-medium text-[#17191F] dark:text-[#F3F4F6]">
                {error ?? 'Profile not found'}
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 px-4 py-2 rounded-lg text-[13.5px] font-medium bg-[#17191F] text-white dark:bg-[#F3F4F6] dark:text-[#101216] cursor-pointer"
              >
                Return to search
              </button>
            </div>
          ) : (
            <>
              {/* Identity Header */}
              <div className="flex items-start gap-4">
                <FaviconAvatar
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  monogram={profile.avatarMonogram}
                  accentColor={profile.avatarAccent}
                  kind="profile"
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#17191F] dark:text-[#F3F4F6] break-words">
                      {profile.displayName}
                    </h2>
                    {profile.verifiedOnchain && (
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#16A36A]">
                        <BadgeCheck size={14} strokeWidth={2} />
                        Verified on-chain
                      </span>
                    )}
                  </div>
                  <a
                    href={`${profile.dnssecStatus === 'valid' ? 'https' : 'http'}://${profile.baseDomain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-block font-mono text-[13px] text-[#737984] dark:text-[#9CA3AF] hover:text-[#4263EB] dark:hover:text-[#8096FF] hover:underline underline-offset-2"
                  >
                    {profile.dnssecStatus === 'valid' ? 'https' : 'http'}://{profile.baseDomain}
                  </a>
                  <div className="mt-2">
                    <SecurityMetadata
                      dnssecStatus={profile.dnssecStatus}
                      tlsStatus={profile.tlsStatus}
                      domain={profile.hnsDomain}
                    />
                  </div>
                </div>
              </div>

              <p className="text-[14.5px] leading-relaxed text-[#17191F]/90 dark:text-[#F3F4F6]/90 break-words">
                {profile.description}
              </p>

              {/* Key Identity Fields */}
              <div className="pt-4 border-t border-[#E8EAED] dark:border-[#292D35] space-y-3">
                <h3 className="text-[13px] font-semibold text-[#17191F] dark:text-[#F3F4F6]">
                  Identity summary
                </h3>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-[13.5px]">
                  <div>
                    <dt className="text-[12px] text-[#737984] dark:text-[#9CA3AF]">
                      Handshake domain
                    </dt>
                    <dd className="mt-0.5 font-mono text-[#17191F] dark:text-[#F3F4F6]">
                      {profile.hnsDomain}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-[#737984] dark:text-[#9CA3AF]">PKDNS</dt>
                    <dd className="mt-0.5 font-mono text-[#17191F] dark:text-[#F3F4F6]">
                      {profile.pkdns ?? 'Not published'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-[#737984] dark:text-[#9CA3AF]">
                      X / Twitter
                    </dt>
                    <dd className="mt-0.5 text-[#17191F] dark:text-[#F3F4F6]">
                      {profile.xUsername ? `@${profile.xUsername}` : 'Not published'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-[#737984] dark:text-[#9CA3AF]">
                      Last updated
                    </dt>
                    <dd className="mt-0.5 font-mono tabular-nums text-[#17191F] dark:text-[#F3F4F6]">
                      {profile.updatedAt}
                    </dd>
                  </div>
                </dl>

                {profile.nostrPubkey && (
                  <div className="pt-2">
                    <p className="text-[12px] text-[#737984] dark:text-[#9CA3AF]">
                      Nostr public key
                    </p>
                    <div className="mt-1 flex items-center justify-between gap-2 rounded-lg bg-[#F7F8FA] dark:bg-[#101216] border border-[#E8EAED] dark:border-[#292D35] px-3 py-2">
                      <code className="font-mono text-[12px] text-[#17191F] dark:text-[#F3F4F6] break-all">
                        {profile.nostrPubkey}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy('nostr', profile.nostrPubkey!)}
                        aria-label="Copy Nostr public key"
                        className="shrink-0 p-1.5 rounded-md text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] cursor-pointer"
                      >
                        {copiedKey === 'nostr' ? (
                          <Check size={14} className="text-[#16A36A]" />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <a
                    href={profile.profileUrl ?? `https://${profile.baseDomain}.profile`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#4263EB] dark:text-[#8096FF] hover:underline underline-offset-2"
                  >
                    {profile.profileSource === 'offchain'
                      ? 'Off-chain .profile'
                      : 'On-chain .profile'}{' '}
                    ({profile.profileUrl ?? `https://${profile.baseDomain}.profile`})
                    <ExternalLink size={14} />
                  </a>
                  {profile.websiteUrl && (
                    <a
                      href={`${profile.dnssecStatus === 'valid' ? 'https' : 'http'}://${profile.baseDomain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#4263EB] dark:text-[#8096FF] hover:underline underline-offset-2"
                    >
                      Visit website ({profile.hnsDomain})
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </div>

              {/* Verified On-chain Records */}
              <div className="pt-4 border-t border-[#E8EAED] dark:border-[#292D35]">
                <h3 className="text-[13px] font-semibold text-[#17191F] dark:text-[#F3F4F6]">
                  Verified on-chain records
                </h3>
                <div className="mt-2.5 divide-y divide-[#E8EAED] dark:divide-[#292D35] rounded-xl border border-[#E8EAED] dark:border-[#292D35]">
                  {onChainRecords.map((rec, idx) => (
                    <div
                      key={`${rec.key}-${idx}`}
                      className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4 text-[12.5px]"
                    >
                      <span className="font-mono text-[#737984] dark:text-[#9CA3AF] shrink-0 sm:w-32">
                        {rec.key}
                      </span>
                      <span className="font-mono text-[#17191F] dark:text-[#F3F4F6] break-all flex-1">
                        {rec.value}
                      </span>
                      <span className="shrink-0 text-[11.5px] font-medium text-[#16A36A]">
                        On-chain
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* External / Unverified Records */}
              {externalRecords.length > 0 && (
                <div className="pt-4 border-t border-[#E8EAED] dark:border-[#292D35]">
                  <h3 className="text-[13px] font-semibold text-[#17191F] dark:text-[#F3F4F6]">
                    External referenced data
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[#737984] dark:text-[#9CA3AF]">
                    Observed outside the Handshake root zone and not cryptographically anchored on-chain.
                  </p>
                  <div className="mt-2.5 divide-y divide-[#E8EAED] dark:divide-[#292D35] rounded-xl border border-[#E8EAED] dark:border-[#292D35] bg-[#F7F8FA]/60 dark:bg-[#101216]/60">
                    {externalRecords.map((rec, idx) => (
                      <div
                        key={`${rec.key}-${idx}`}
                        className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4 text-[12.5px]"
                      >
                        <span className="font-mono text-[#737984] dark:text-[#9CA3AF] shrink-0 sm:w-32">
                          {rec.key}
                        </span>
                        <span className="text-[#17191F] dark:text-[#F3F4F6] break-all flex-1">
                          {rec.value}
                        </span>
                        <span className="shrink-0 text-[11.5px] text-[#737984] dark:text-[#9CA3AF]">
                          External
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Social Links */}
              {profile.socialLinks.length > 0 && (
                <div className="pt-4 border-t border-[#E8EAED] dark:border-[#292D35]">
                  <h3 className="text-[13px] font-semibold text-[#17191F] dark:text-[#F3F4F6]">
                    Linked endpoints
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-[13.5px]">
                    {profile.socialLinks.map((link) => (
                      <a
                        key={`${link.label}-${link.url}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#4263EB] dark:text-[#8096FF] hover:underline underline-offset-2"
                      >
                        <span>{link.label}:</span>
                        <span>{link.handle}</span>
                        <ExternalLink size={12.5} />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Snapshot note */}
              <div className="flex items-start gap-2 pt-3 text-[12px] text-[#737984] dark:text-[#9CA3AF] border-t border-[#E8EAED] dark:border-[#292D35]">
                <Info size={14} className="shrink-0 mt-0.5" />
                <span>
                  Static JSON snapshot record (HNS block 360,826). Connect an hsd/hnsd resolver gateway to inspect live on-chain TXT and hns-bio records.
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
