import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  MinusCircle,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Unlock,
  X,
} from 'lucide-react';
import { DNSSEC_LABELS, TLS_LABELS } from '../shared/constants';
import type { DnssecStatus, TlsStatus, WebsiteRecord } from '../shared/types';

interface SecurityMetadataProps {
  dnssecStatus: DnssecStatus;
  tlsStatus: TlsStatus;
  domain: string;
  resolverTrace?: WebsiteRecord['resolverTrace'];
}

function getDnssecStyle(status: DnssecStatus) {
  switch (status) {
    case 'valid':
      return {
        color: 'text-[#16A36A]',
        icon: CheckCircle2,
      };
    case 'missing_ds':
      return {
        color: 'text-[#737984] dark:text-[#9CA3AF]',
        icon: MinusCircle,
      };
    case 'expired_signature':
      return {
        color: 'text-[#D99A28]',
        icon: AlertTriangle,
      };
    case 'bogus':
      return {
        color: 'text-[#D94B4B]',
        icon: ShieldAlert,
      };
    default:
      return {
        color: 'text-[#737984] dark:text-[#9CA3AF]',
        icon: MinusCircle,
      };
  }
}

function getTlsStyle(status: TlsStatus) {
  switch (status) {
    case 'valid_dane':
      return {
        color: 'text-[#16A36A]',
        icon: ShieldCheck,
      };
    case 'valid_ca':
      return {
        color: 'text-[#16A36A]',
        icon: Lock,
      };
    case 'expired_cert':
      return {
        color: 'text-[#D94B4B]',
        icon: Unlock,
      };
    case 'unavailable':
      return {
        color: 'text-[#737984] dark:text-[#9CA3AF]',
        icon: ShieldOff,
      };
    default:
      return {
        color: 'text-[#737984] dark:text-[#9CA3AF]',
        icon: MinusCircle,
      };
  }
}

export function SecurityMetadata({
  dnssecStatus,
  tlsStatus,
  domain,
  resolverTrace,
}: SecurityMetadataProps) {
  const [openTopic, setOpenTopic] = useState<'dnssec' | 'tls' | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const dnssecInfo = DNSSEC_LABELS[dnssecStatus] ?? DNSSEC_LABELS.na;
  const tlsInfo = TLS_LABELS[tlsStatus] ?? TLS_LABELS.na;
  const dnssecVisual = getDnssecStyle(dnssecStatus);
  const tlsVisual = getTlsStyle(tlsStatus);
  const DnssecIcon = dnssecVisual.icon;
  const TlsIcon = tlsVisual.icon;

  useEffect(() => {
    if (!openTopic) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpenTopic(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenTopic(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [openTopic]);

  return (
    <div ref={wrapRef} className="relative flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] leading-snug">
      <button
        type="button"
        onClick={() => setOpenTopic((prev) => (prev === 'dnssec' ? null : 'dnssec'))}
        className="inline-flex items-center gap-1 rounded hover:underline underline-offset-2 decoration-[#737984]/50 focus-visible:outline-2 focus-visible:outline-[#4263EB] dark:focus-visible:outline-[#8096FF] cursor-pointer text-[#737984] dark:text-[#9CA3AF]"
        aria-expanded={openTopic === 'dnssec'}
        aria-label={`Explain DNSSEC status: ${dnssecInfo.label}`}
      >
        <span>DNSSEC:</span>
        <span className={`inline-flex items-center gap-1 font-medium ${dnssecVisual.color}`}>
          <DnssecIcon size={12.5} strokeWidth={2} aria-hidden="true" />
          <span>{dnssecInfo.label}</span>
        </span>
      </button>

      <span className="text-[#737984]/60 dark:text-[#9CA3AF]/50" aria-hidden="true">
        ·
      </span>

      <button
        type="button"
        onClick={() => setOpenTopic((prev) => (prev === 'tls' ? null : 'tls'))}
        className="inline-flex items-center gap-1 rounded hover:underline underline-offset-2 decoration-[#737984]/50 focus-visible:outline-2 focus-visible:outline-[#4263EB] dark:focus-visible:outline-[#8096FF] cursor-pointer text-[#737984] dark:text-[#9CA3AF]"
        aria-expanded={openTopic === 'tls'}
        aria-label={`Explain TLS status: ${tlsInfo.label}`}
      >
        <span>TLS:</span>
        <span className={`inline-flex items-center gap-1 font-medium ${tlsVisual.color}`}>
          <TlsIcon size={12.5} strokeWidth={2} aria-hidden="true" />
          <span>{tlsInfo.label}</span>
        </span>
      </button>

      {openTopic && (
        <div
          role="dialog"
          aria-label={openTopic === 'dnssec' ? 'DNSSEC status explanation' : 'TLS status explanation'}
          className="absolute start-0 top-full z-30 mt-2 w-[310px] sm:w-[340px] rounded-xl border border-[#E8EAED] dark:border-[#292D35] bg-white dark:bg-[#171A20] p-4 shadow-[0_12px_32px_rgba(23,25,31,0.12)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.55)] animate-dsearch-in"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[12px] font-medium text-[#737984] dark:text-[#9CA3AF]">
                {openTopic === 'dnssec' ? 'DNSSEC Validation' : 'TLS / HTTPS Transport'} ·{' '}
                <span className="font-mono">{domain}</span>
              </p>
              <p className="mt-0.5 text-[13.5px] font-semibold text-[#17191F] dark:text-[#F3F4F6]">
                {openTopic === 'dnssec' ? dnssecInfo.label : tlsInfo.label}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpenTopic(null)}
              aria-label="Close security explanation"
              className="p-1 rounded-md text-[#737984] dark:text-[#9CA3AF] hover:text-[#17191F] dark:hover:text-[#F3F4F6] hover:bg-[#F7F8FA] dark:hover:bg-[#22262e] cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>

          <p className="mt-2 text-[12.5px] leading-relaxed text-[#737984] dark:text-[#9CA3AF]">
            {openTopic === 'dnssec' ? dnssecInfo.detail : tlsInfo.detail}
          </p>

          {resolverTrace && (
            <div className="mt-3 pt-3 border-t border-[#E8EAED] dark:border-[#292D35] grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px] font-mono tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#737984] dark:text-[#9CA3AF]">Name exists</span>
                <span className={resolverTrace.nameExists ? 'text-[#16A36A]' : 'text-[#D94B4B]'}>
                  {resolverTrace.nameExists ? 'yes' : 'no'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#737984] dark:text-[#9CA3AF]">Resolved</span>
                <span className={resolverTrace.resolved ? 'text-[#16A36A]' : 'text-[#D94B4B]'}>
                  {resolverTrace.resolved ? 'yes' : 'no'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#737984] dark:text-[#9CA3AF]">DS record</span>
                <span className={resolverTrace.hasDsRecord ? 'text-[#16A36A]' : 'text-[#737984] dark:text-[#9CA3AF]'}>
                  {resolverTrace.hasDsRecord ? 'present' : 'missing'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#737984] dark:text-[#9CA3AF]">RRSIG</span>
                <span className={resolverTrace.rrsigValid ? 'text-[#16A36A]' : 'text-[#D99A28]'}>
                  {resolverTrace.rrsigValid ? 'valid' : 'invalid/n.a.'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#737984] dark:text-[#9CA3AF]">DANE/TLSA</span>
                <span className={resolverTrace.daneValidated ? 'text-[#16A36A]' : 'text-[#737984] dark:text-[#9CA3AF]'}>
                  {resolverTrace.daneValidated ? 'pinned' : 'none'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#737984] dark:text-[#9CA3AF]">Reachable</span>
                <span className={resolverTrace.httpReachable ? 'text-[#16A36A]' : 'text-[#D94B4B]'}>
                  {resolverTrace.httpReachable ? 'yes' : 'no'}
                </span>
              </div>
            </div>
          )}

          <p className="mt-2.5 text-[11px] text-[#737984]/80 dark:text-[#9CA3AF]/75">
            Static snapshot data (HNS block 360,826). DNSSEC and TLS are verified independently.
          </p>
        </div>
      )}
    </div>
  );
}
