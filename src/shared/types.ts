export type DomainScope = 'tld' | 'sld' | 'both';
export type ContentTypeFilter =
  | 'all'
  | 'websites'
  | 'profiles'
  | 'onchain_profiles'
  | 'offchain_profiles';
export type ConnectionFilter = 'all' | 'dnssec';
export type ThemePreference = 'light' | 'dark' | 'system';

export type DnssecStatus =
  | 'valid'
  | 'missing_ds'
  | 'expired_signature'
  | 'bogus'
  | 'na';

export type TlsStatus =
  | 'valid_dane'
  | 'valid_ca'
  | 'expired_cert'
  | 'unavailable'
  | 'na';

export type ResultKind = 'website' | 'profile';

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
}

export interface SearchSettings {
  domainScope: DomainScope;
  contentType: ContentTypeFilter;
  connectionType: ConnectionFilter;
  language: string;
  theme: ThemePreference;
}

export interface WebsiteRecord {
  id: string;
  domain: string; // e.g. "proofofconcept/"
  baseDomain: string; // e.g. "proofofconcept"
  domainType: 'TLD' | 'SLD';
  url: string;
  protocol: 'https' | 'http';
  domainProtocol?: 'https' | 'http';
  title: string;
  description: string;
  faviconUrl: string | null;
  faviconAccent: string;
  faviconMonogram: string;
  language: string; // ISO uppercase e.g. "EN"
  technology: string | null;
  schemaType: string | null;
  dnssecStatus: DnssecStatus;
  tlsStatus: TlsStatus;
  tlsType: 'DANE/TLSA 3 1 1' | 'CA' | null;
  contentCategory: string;
  indexedAt: string; // YYYY-MM-DD
  lastCrawledAt: string; // YYYY-MM-DD
  wordCount?: number;
  duplicateGroupId?: string | null;
  demoBaseScore: number;
  popularityScore: number; // 0..1
  isParked: boolean;
  isActive: boolean;
  hasLinkedProfile?: boolean;
  profileSource?: 'onchain' | 'offchain' | null;
  profileUrl?: string | null;
  keywords: string[];
  resolverTrace: {
    nameExists: boolean;
    resolved: boolean;
    hasDsRecord: boolean;
    hasDnskey: boolean;
    rrsigValid: boolean;
    daneValidated: boolean;
    httpReachable: boolean;
  };
}

export interface OnChainRecordEntry {
  key: string;
  value: string;
  source: 'onchain' | 'external';
  verified: boolean;
}

export interface SocialLink {
  label: string;
  handle: string;
  url: string;
  source: 'onchain' | 'external';
}

export interface ProfileRecord {
  id: string;
  hnsDomain: string; // e.g. "handshakedocs/"
  baseDomain: string; // e.g. "handshakedocs"
  domainType: 'TLD' | 'SLD';
  displayName: string;
  description: string;
  avatarUrl: string | null;
  avatarAccent: string;
  avatarMonogram: string;
  language: string;
  nostrPubkey: string | null;
  xUsername: string | null;
  pkdns: string | null;
  websiteUrl: string | null;
  hasWebsite?: boolean;
  contentCategory: string;
  dnssecStatus: DnssecStatus;
  tlsStatus: TlsStatus;
  verifiedOnchain: boolean;
  profileSource?: 'onchain' | 'offchain';
  profileUrl?: string;
  indexedAt: string;
  updatedAt: string;
  demoBaseScore: number;
  popularityScore: number;
  records: OnChainRecordEntry[];
  socialLinks: SocialLink[];
  keywords: string[];
}

export interface ScoreBreakdown {
  total: number;
  demoBaseline: number | null;
  exactDomain: number;
  exactTitle: number;
  queryRelevance: number;
  descriptionRelevance: number;
  popularity: number;
  completeness: number;
  freshness: number;
  languageMatch: number;
  securityBonus: number;
  profileBoost: number;
  note: string;
}

export interface SearchResultItem {
  id: string;
  kind: ResultKind;
  domain: string;
  baseDomain: string;
  domainType: 'TLD' | 'SLD';
  url: string;
  displayAddress: string;
  title: string;
  description: string;
  faviconUrl: string | null;
  accentColor: string;
  monogram: string;
  dnssecStatus: DnssecStatus;
  tlsStatus: TlsStatus;
  tlsType: string | null;
  contentCategory: string;
  technology: string | null;
  language: string;
  schemaType: string | null;
  indexedAt: string;
  score: number;
  scoreBreakdown: ScoreBreakdown;
  isParked: boolean;
  verifiedOnchain?: boolean;
  nostrPubkey?: string | null;
  xUsername?: string | null;
  pkdns?: string | null;
  hasLinkedProfile?: boolean;
  profileSource?: 'onchain' | 'offchain' | null;
  profileUrl?: string | null;
  isDemoData: true;
  resolverTrace?: WebsiteRecord['resolverTrace'];
}

export interface SuggestionItem {
  id: string;
  kind: ResultKind;
  domain: string;
  baseDomain: string;
  title: string;
  url: string;
  displayAddress: string;
  faviconUrl: string | null;
  accentColor: string;
  monogram: string;
  dnssecStatus: DnssecStatus;
  tlsStatus: TlsStatus;
  profileSource?: 'onchain' | 'offchain' | null;
  profileUrl?: string | null;
  matchType: 'exact' | 'prefix' | 'partial' | 'popular';
}

export interface SearchResponse {
  query: string;
  total: number;
  offset: number;
  limit: number;
  hasMore: boolean;
  tookMs: number;
  isDemoMode: boolean;
  demoNotice: string;
  appliedFilters: {
    domainScope: DomainScope;
    contentType: ContentTypeFilter;
    connectionType: ConnectionFilter;
    language: string;
  };
  results: SearchResultItem[];
}

export interface SuggestResponse {
  query: string;
  isDemoMode: boolean;
  suggestions: SuggestionItem[];
}

export interface ScanStats {
  hnsBlockHeight: number;
  storedTlds: number;
  vanillaRecords: number;
  filteredOutNote: string;
  registeredTlds: number;
  zoneRecords: number;
  resolvedNames: number;
  resolvablePercent: string;
  activeWebsites: number;
  activeWebsitesBreakdown: string;
  dnssecValid: number;
  dnssecUnvalidated: string;
  onChainProfiles: number;
  onChainProfilesBreakdown: string;
  unavailable: number;
  unavailableBreakdown: string;
  indexedPages: number;
  extractedWords: string;
  dnsSnapshots: number;
  dnsSnapshotsBreakdown: string;
}

export interface ArchiveStats {
  hnsBlockHeight: number;
  zoneSnapshotBlockHeight?: number;
  storedTlds: number;
  vanillaRecords: number;
  filteredOutNote: string;
  registeredTlds: number;
  zoneRecords: number;
  cleanDomains?: number;
  cleanZoneRecords?: number;
  resolvedNames: number;
  dnssecValid: number;
  dnssecUnvalidated: number;
  unavailable: number;
  parked: number;
  redirects: number;
  dnsSnapshots: number;
  cleanDnsSnapshots?: number;
  databaseSizeMb: number;
  sourceExportedAt?: string;
}

export interface StaticIndexPayload {
  generatedAt: string;
  blockHeight: number;
  archiveStats?: ArchiveStats;
  websites: WebsiteRecord[];
  profiles: ProfileRecord[];
}

export interface ServiceStatusResponse {
  mode: 'static' | 'demo';
  indexVersion: string;
  blockHeight?: number;
  scanTimestamp?: string;
  scanTimestampDisplay?: string;
  resolverAdapter: string;
  totalWebsites: number;
  totalPages?: number;
  totalProfiles: number;
  totalOnchainProfiles?: number;
  totalOffchainProfiles?: number;
  lastSnapshotDate: string;
  storageNotice: string;
  scanStats?: ScanStats;
}
