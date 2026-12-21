import type { LanguageOption, SearchSettings } from './types.ts';

export const DEFAULT_SETTINGS: SearchSettings = {
  domainScope: 'tld',
  contentType: 'all',
  connectionType: 'all',
  language: 'EN',
  theme: 'light',
};

export const SETTINGS_STORAGE_KEY = 'dsearch_preferences_v1';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'EN', name: 'English', nativeName: 'English', dir: 'ltr' },
  { code: 'FR', name: 'French', nativeName: 'Français', dir: 'ltr' },
  { code: 'DE', name: 'German', nativeName: 'Deutsch', dir: 'ltr' },
  { code: 'NL', name: 'Dutch', nativeName: 'Nederlands', dir: 'ltr' },
  { code: 'RU', name: 'Russian', nativeName: 'Русский', dir: 'ltr' },
  { code: 'AR', name: 'Arabic', nativeName: 'العربية', dir: 'rtl' },
  { code: 'ES', name: 'Spanish', nativeName: 'Español', dir: 'ltr' },
  { code: 'PT', name: 'Portuguese', nativeName: 'Português', dir: 'ltr' },
  { code: 'IT', name: 'Italian', nativeName: 'Italiano', dir: 'ltr' },
  { code: 'PL', name: 'Polish', nativeName: 'Polski', dir: 'ltr' },
  { code: 'UK', name: 'Ukrainian', nativeName: 'Українська', dir: 'ltr' },
  { code: 'ZH', name: 'Chinese', nativeName: '中文', dir: 'ltr' },
  { code: 'JA', name: 'Japanese', nativeName: '日本語', dir: 'ltr' },
  { code: 'KO', name: 'Korean', nativeName: '한국어', dir: 'ltr' },
  { code: 'TR', name: 'Turkish', nativeName: 'Türkçe', dir: 'ltr' },
  { code: 'SV', name: 'Swedish', nativeName: 'Svenska', dir: 'ltr' },
  { code: 'NO', name: 'Norwegian', nativeName: 'Norsk', dir: 'ltr' },
  { code: 'DA', name: 'Danish', nativeName: 'Dansk', dir: 'ltr' },
  { code: 'FI', name: 'Finnish', nativeName: 'Suomi', dir: 'ltr' },
];

export const DNSSEC_LABELS: Record<
  string,
  { label: string; shortLabel: string; summary: string; detail: string }
> = {
  valid: {
    label: 'Valid',
    shortLabel: 'Valid',
    summary: 'DNSSEC chain cryptographically verified.',
    detail:
      'A complete DS, DNSKEY, and RRSIG chain validated from the Handshake root zone down to this domain. DNSSEC authenticates DNS responses, but does not by itself verify a TLS certificate.',
  },
  missing_ds: {
    label: 'Missing DS',
    shortLabel: 'Missing DS',
    summary: 'No Delegation Signer (DS) record published on-chain.',
    detail:
      'The Handshake root zone has no DS record linking to this domain’s DNSKEY. Resolution works, but DNS answers are unsigned. The site may still serve valid HTTPS via a CA certificate.',
  },
  expired_signature: {
    label: 'Expired signature',
    shortLabel: 'Expired signature',
    summary: 'RRSIG signature validity window has expired.',
    detail:
      'The domain publishes DNSSEC records, but one or more RRSIG timestamps are past expiration. Security-aware resolvers treat the DNS chain as degraded or invalid until re-signed.',
  },
  bogus: {
    label: 'Bogus',
    shortLabel: 'Bogus',
    summary: 'DNSSEC cryptographic validation failed.',
    detail:
      'A mismatch or broken signature chain was detected between the on-chain DS record and the zone’s DNSKEY/RRSIG records. Validating resolvers will reject answers for this name.',
  },
  na: {
    label: 'N/A',
    shortLabel: 'N/A',
    summary: 'Not applicable to standalone on-chain records.',
    detail:
      'Identity data is anchored directly in Handshake root zone records or TXT attributes rather than a separate delegated DNSSEC website endpoint.',
  },
};

export const TLS_LABELS: Record<
  string,
  { label: string; shortLabel: string; summary: string; detail: string }
> = {
  valid_dane: {
    label: 'Valid (DANE/TLSA)',
    shortLabel: 'Valid (DANE/TLSA)',
    summary: 'TLS certificate pinned and verified via DANE/TLSA.',
    detail:
      'HTTPS certificate matched the domain’s DNSSEC-authenticated TLSA (3 1 1) record without relying solely on centralized certificate authorities.',
  },
  valid_ca: {
    label: 'Valid (CA)',
    shortLabel: 'Valid (CA)',
    summary: 'TLS certificate verified via a public Certificate Authority.',
    detail:
      'The HTTPS endpoint presented an unexpired certificate signed by a recognized CA. CA-based TLS is separate from DNSSEC chain validation.',
  },
  expired_cert: {
    label: 'Expired cert',
    shortLabel: 'Expired cert',
    summary: 'TLS certificate has passed its validity date.',
    detail:
      'The site responds over HTTPS, but its presented certificate is expired. Note that DNSSEC can still be valid even when TLS has expired.',
  },
  unavailable: {
    label: 'Unavailable',
    shortLabel: 'Unavailable',
    summary: 'No working HTTPS/TLS endpoint detected.',
    detail:
      'No valid TLS handshake completed during the snapshot. The domain may serve HTTP-only content or be unreachable due to DNSSEC misconfiguration.',
  },
  na: {
    label: 'N/A',
    shortLabel: 'N/A',
    summary: 'Not applicable to this on-chain profile record.',
    detail:
      'On-chain profile entries do not require an HTTP/TLS server to publish identity metadata.',
  },
};

export const QUICK_DISCOVERY_QUERIES = [
  'proofofconcept',
  'handshakedocs',
  'dane',
  'varoa',
  'barenode',
  'satoshi',
];
