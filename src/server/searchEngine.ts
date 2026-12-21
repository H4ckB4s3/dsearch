import type {
  ConnectionFilter,
  ContentTypeFilter,
  DomainScope,
  ProfileRecord,
  ScoreBreakdown,
  SearchResponse,
  SearchResultItem,
  SuggestionItem,
  WebsiteRecord,
} from '../shared/types.ts';
import { DEMO_PROFILES, DEMO_WEBSITES } from './db/seedData.ts';

export interface SearchParams {
  query: string;
  domainScope: DomainScope;
  contentType: ContentTypeFilter;
  connectionType: ConnectionFilter;
  language: string;
  offset: number;
  limit: number;
}

interface IndexedEntry {
  kind: 'website' | 'profile';
  id: string;
  domain: string;
  baseDomain: string;
  domainType: 'TLD' | 'SLD';
  url: string;
  title: string;
  description: string;
  faviconUrl: string | null;
  accentColor: string;
  monogram: string;
  language: string;
  technology: string | null;
  schemaType: string | null;
  dnssecStatus: WebsiteRecord['dnssecStatus'];
  tlsStatus: WebsiteRecord['tlsStatus'];
  tlsType: string | null;
  contentCategory: string;
  indexedAt: string;
  demoBaseScore: number;
  popularityScore: number;
  isParked: boolean;
  verifiedOnchain?: boolean;
  nostrPubkey?: string | null;
  xUsername?: string | null;
  pkdns?: string | null;
  hasLinkedProfile?: boolean;
  profileSource?: 'onchain' | 'offchain' | null;
  profileUrl?: string | null;
  keywords: string[];
  resolverTrace?: WebsiteRecord['resolverTrace'];
}

function buildDomainUrl(domain: string, dnssecStatus: WebsiteRecord['dnssecStatus']): string {
  const scheme = dnssecStatus === 'valid' ? 'https' : 'http';
  const cleaned = domain
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^hns:\/\//i, '')
    .replace(/\/+$/, '');
  return `${scheme}://${cleaned}`;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function tokenizeQuery(query: string): string[] {
  return normalizeText(query)
    .replace(/^https?:\/\//, '')
    .replace(/^hns:\/\//, '')
    .split(/[\s/._-]+/)
    .filter((token) => token.length > 0);
}

function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

function computeFreshnessBonus(dateStr: string): number {
  const ref = new Date('2026-12-20T00:00:00Z').getTime();
  const parsed = new Date(`${dateStr}T00:00:00Z`).getTime();
  if (Number.isNaN(parsed)) return 0.1;
  const ageDays = Math.max(0, (ref - parsed) / (1000 * 60 * 60 * 24));
  if (ageDays <= 1) return 0.45;
  if (ageDays <= 4) return 0.35;
  if (ageDays <= 10) return 0.22;
  return 0.1;
}

function computeCompleteness(entry: IndexedEntry): number {
  let pts = 0;
  if (entry.title.length >= 12) pts += 0.15;
  if (entry.description.length >= 40) pts += 0.2;
  if (entry.technology) pts += 0.1;
  if (entry.schemaType) pts += 0.1;
  if (entry.kind === 'profile' && (entry.nostrPubkey || entry.pkdns)) pts += 0.2;
  return roundScore(pts);
}

function computeSecurityBonus(entry: IndexedEntry): number {
  let bonus = 0;
  if (entry.dnssecStatus === 'valid') bonus += 0.65;
  else if (entry.dnssecStatus === 'expired_signature') bonus += 0.1;
  else if (entry.dnssecStatus === 'bogus') bonus -= 0.15;

  if (entry.tlsStatus === 'valid_dane') bonus += 0.45;
  else if (entry.tlsStatus === 'valid_ca') bonus += 0.25;
  else if (entry.tlsStatus === 'expired_cert') bonus -= 0.05;
  // HTTP-only sites are NOT harshly penalized so they remain discoverable.
  return roundScore(bonus);
}

function buildEntryList(): IndexedEntry[] {
  const seenWebsiteUrls = new Set<string>();
  const entries: IndexedEntry[] = [];

  for (const w of DEMO_WEBSITES) {
    if (!w.isActive) continue;
    const urlKey = w.url.toLowerCase().replace(/\/+$/, '');
    if (seenWebsiteUrls.has(urlKey)) continue;
    seenWebsiteUrls.add(urlKey);

    entries.push({
      kind: 'website',
      id: w.id,
      domain: w.domain,
      baseDomain: w.baseDomain,
      domainType: w.domainType,
      url: buildDomainUrl(w.domain, w.dnssecStatus),
      title: w.title,
      description: w.description,
      faviconUrl: w.faviconUrl,
      accentColor: w.faviconAccent,
      monogram: w.faviconMonogram,
      language: w.language,
      technology: w.technology,
      schemaType: w.schemaType,
      dnssecStatus: w.dnssecStatus,
      tlsStatus: w.tlsStatus,
      tlsType: w.tlsType,
      contentCategory: w.contentCategory,
      indexedAt: w.indexedAt,
      demoBaseScore: w.demoBaseScore,
      popularityScore: w.popularityScore,
      isParked: w.isParked,
      hasLinkedProfile: w.hasLinkedProfile,
      profileSource: w.profileSource ?? null,
      profileUrl: w.profileUrl ?? null,
      keywords: w.keywords,
      resolverTrace: w.resolverTrace,
    });
  }

  for (const p of DEMO_PROFILES) {
    entries.push({
      kind: 'profile',
      id: p.id,
      domain: p.hnsDomain,
      baseDomain: p.baseDomain,
      domainType: p.domainType,
      url: buildDomainUrl(p.hnsDomain, p.dnssecStatus),
      title: p.displayName,
      description: p.description,
      faviconUrl: p.avatarUrl,
      accentColor: p.avatarAccent,
      monogram: p.avatarMonogram,
      language: p.language,
      technology: null,
      schemaType: null,
      dnssecStatus: p.dnssecStatus,
      tlsStatus: p.tlsStatus,
      tlsType: p.tlsStatus === 'valid_dane' ? 'DANE/TLSA 3 1 1' : null,
      contentCategory: p.contentCategory,
      indexedAt: p.indexedAt,
      demoBaseScore: p.demoBaseScore,
      popularityScore: p.popularityScore,
      isParked: false,
      verifiedOnchain: p.verifiedOnchain,
      nostrPubkey: p.nostrPubkey,
      xUsername: p.xUsername,
      pkdns: p.pkdns,
      profileSource: p.profileSource ?? (p.verifiedOnchain ? 'onchain' : 'offchain'),
      profileUrl: p.profileUrl ?? `https://${p.baseDomain}.profile`,
      keywords: p.keywords,
    });
  }

  return entries;
}

const INDEXED_ENTRIES = buildEntryList();

function passesFilters(
  entry: IndexedEntry,
  scope: DomainScope,
  contentType: ContentTypeFilter,
  connectionType: ConnectionFilter,
): boolean {
  if (scope === 'tld' && entry.domainType !== 'TLD') return false;
  if (scope === 'sld' && entry.domainType !== 'SLD') return false;

  if (contentType === 'websites' && entry.kind !== 'website') return false;
  if (contentType === 'profiles' && entry.kind !== 'profile') return false;

  if (connectionType === 'dnssec' && entry.dnssecStatus !== 'valid') return false;

  return true;
}

function scoreEntry(
  entry: IndexedEntry,
  rawQuery: string,
  preferredLanguage: string,
): { matched: boolean; score: number; breakdown: ScoreBreakdown } {
  const normQuery = normalizeText(rawQuery)
    .replace(/^https?:\/\//, '')
    .replace(/^hns:\/\//, '');
  const cleanQueryNoSlash = normQuery.replace(/\/+$/, '');
  const tokens = tokenizeQuery(rawQuery);

  const normDomain = normalizeText(entry.domain);
  const normBase = normalizeText(entry.baseDomain);
  const normDomainNoSlash = normDomain.replace(/\/+$/, '');
  const normTitle = normalizeText(entry.title);
  const normDesc = normalizeText(entry.description);
  const normCategory = normalizeText(entry.contentCategory);
  const normKeywords = entry.keywords.map(normalizeText);
  const normExtras = normalizeText(
    [
      entry.technology ?? '',
      entry.schemaType ?? '',
      entry.nostrPubkey ?? '',
      entry.xUsername ?? '',
      entry.pkdns ?? '',
      entry.language,
    ].join(' '),
  );

  const isLangMatch = entry.language.toUpperCase() === preferredLanguage.toUpperCase();
  const languageMatchPts = isLangMatch ? 0.35 : 0;
  const popularityPts = roundScore(entry.popularityScore * 1.15);
  const freshnessPts = computeFreshnessBonus(entry.indexedAt);
  const completenessPts = computeCompleteness(entry);
  const securityPts = computeSecurityBonus(entry);

  // Broad discovery / empty query: preserve the supplied demonstration baseline scores
  // with subtle transparent language adjustment when a non-English preference is active.
  if (!cleanQueryNoSlash) {
    const langBump =
      preferredLanguage.toUpperCase() !== 'EN' && isLangMatch ? 0.35 : 0;
    const total = roundScore(entry.demoBaseScore + langBump);
    return {
      matched: true,
      score: total,
      breakdown: {
        total,
        demoBaseline: entry.demoBaseScore,
        exactDomain: 0,
        exactTitle: 0,
        queryRelevance: 0,
        descriptionRelevance: 0,
        popularity: popularityPts,
        completeness: completenessPts,
        freshness: freshnessPts,
        languageMatch: roundScore(langBump),
        securityBonus: securityPts,
        profileBoost: entry.kind === 'profile' ? 0.2 : 0,
        note:
          langBump > 0
            ? `Uses supplied demo baseline (${entry.demoBaseScore.toFixed(2)}) with a +${langBump.toFixed(2)} language preference boost.`
            : 'Uses the supplied demonstration index baseline score while no search term is entered.',
      },
    };
  }

  let exactDomain = 0;
  let exactTitle = 0;
  let queryRelevance = 0;
  let descriptionRelevance = 0;
  let matched = false;

  // Exact domain matches
  if (normDomainNoSlash === cleanQueryNoSlash || normBase === cleanQueryNoSlash) {
    exactDomain = 3.8;
    matched = true;
  } else if (normDomainNoSlash.startsWith(cleanQueryNoSlash) || normBase.startsWith(cleanQueryNoSlash)) {
    exactDomain = 2.1;
    matched = true;
  } else if (normDomain.includes(cleanQueryNoSlash)) {
    exactDomain = 1.25;
    matched = true;
  }

  // Exact title matches
  if (normTitle === cleanQueryNoSlash) {
    exactTitle = 2.4;
    matched = true;
  } else if (normTitle.includes(cleanQueryNoSlash)) {
    exactTitle = 1.45;
    matched = true;
  }

  // Description & metadata substring match
  if (normDesc.includes(cleanQueryNoSlash)) {
    descriptionRelevance += 1.05;
    matched = true;
  }
  if (normExtras.includes(cleanQueryNoSlash) || normCategory.includes(cleanQueryNoSlash)) {
    queryRelevance += 0.9;
    matched = true;
  }

  // Token-level relevance
  if (tokens.length > 0) {
    let tokenHits = 0;
    for (const token of tokens) {
      let hit = false;
      if (normDomain.includes(token)) {
        queryRelevance += 0.8;
        hit = true;
      }
      if (normTitle.includes(token)) {
        queryRelevance += 0.65;
        hit = true;
      }
      if (normDesc.includes(token)) {
        descriptionRelevance += 0.45;
        hit = true;
      }
      if (normKeywords.some((k) => k.includes(token))) {
        queryRelevance += 0.5;
        hit = true;
      }
      if (normExtras.includes(token) || normCategory.includes(token)) {
        queryRelevance += 0.35;
        hit = true;
      }
      if (hit) tokenHits += 1;
    }

    if (tokenHits > 0 && tokenHits === tokens.length) {
      matched = true;
      queryRelevance += 0.55;
    } else if (tokenHits > 0 && !matched) {
      matched = true;
    }
  }

  if (!matched) {
    return {
      matched: false,
      score: 0,
      breakdown: {
        total: 0,
        demoBaseline: entry.demoBaseScore,
        exactDomain: 0,
        exactTitle: 0,
        queryRelevance: 0,
        descriptionRelevance: 0,
        popularity: 0,
        completeness: 0,
        freshness: 0,
        languageMatch: 0,
        securityBonus: 0,
        profileBoost: 0,
        note: 'Did not match query.',
      },
    };
  }

  // Special handling for DNSSEC/security-related queries & profile queries
  const profileBoost =
    entry.kind === 'profile' &&
    (tokens.includes('profile') ||
      tokens.includes('nostr') ||
      tokens.includes('pkdns') ||
      tokens.includes('identity') ||
      normBase === cleanQueryNoSlash)
      ? 0.45
      : 0;

  const parkedPenalty = entry.isParked ? -0.35 : 0;

  const rawDynamic =
    exactDomain +
    exactTitle +
    queryRelevance +
    descriptionRelevance +
    popularityPts +
    completenessPts +
    freshnessPts +
    languageMatchPts +
    securityPts +
    profileBoost +
    parkedPenalty;

  // Blend lightly with baseline for consistent ranking when scores tie on broad terms
  const blended = roundScore(Math.max(0.5, rawDynamic * 0.8 + entry.demoBaseScore * 0.25));

  return {
    matched: true,
    score: blended,
    breakdown: {
      total: blended,
      demoBaseline: entry.demoBaseScore,
      exactDomain: roundScore(exactDomain),
      exactTitle: roundScore(exactTitle),
      queryRelevance: roundScore(queryRelevance),
      descriptionRelevance: roundScore(descriptionRelevance),
      popularity: popularityPts,
      completeness: completenessPts,
      freshness: freshnessPts,
      languageMatch: roundScore(languageMatchPts),
      securityBonus: securityPts,
      profileBoost,
      note: 'Calculated dynamically from weighted match signals, popularity, completeness, freshness, language relevance, and security transparency (blended 25% with demo baseline).',
    },
  };
}

function toResultItem(
  entry: IndexedEntry,
  score: number,
  breakdown: ScoreBreakdown,
): SearchResultItem {
  return {
    id: entry.id,
    kind: entry.kind,
    domain: entry.domain,
    baseDomain: entry.baseDomain,
    domainType: entry.domainType,
    url: entry.url,
    displayAddress: entry.url,
    title: entry.title,
    description: entry.description,
    faviconUrl: entry.faviconUrl,
    accentColor: entry.accentColor,
    monogram: entry.monogram,
    dnssecStatus: entry.dnssecStatus,
    tlsStatus: entry.tlsStatus,
    tlsType: entry.tlsType,
    contentCategory: entry.contentCategory,
    technology: entry.technology,
    language: entry.language,
    schemaType: entry.schemaType,
    indexedAt: entry.indexedAt,
    score,
    scoreBreakdown: breakdown,
    isParked: entry.isParked,
    verifiedOnchain: entry.verifiedOnchain,
    nostrPubkey: entry.nostrPubkey,
    xUsername: entry.xUsername,
    pkdns: entry.pkdns,
    hasLinkedProfile: entry.hasLinkedProfile,
    profileSource: entry.profileSource ?? null,
    profileUrl: entry.profileUrl ?? null,
    isDemoData: true,
    resolverTrace: entry.resolverTrace,
  };
}

export function executeSearch(params: SearchParams): SearchResponse {
  const start = performance.now();
  const safeOffset = Math.max(0, Number.isFinite(params.offset) ? params.offset : 0);
  const safeLimit = Math.min(50, Math.max(1, Number.isFinite(params.limit) ? params.limit : 10));

  const ranked: SearchResultItem[] = [];

  for (const entry of INDEXED_ENTRIES) {
    if (!passesFilters(entry, params.domainScope, params.contentType, params.connectionType)) {
      continue;
    }

    const evaluated = scoreEntry(entry, params.query, params.language);
    if (!evaluated.matched) continue;

    ranked.push(toResultItem(entry, evaluated.score, evaluated.breakdown));
  }

  // Deterministic tie-breaking: higher score, then websites ahead of profiles at equal score on empty query, then domain name
  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.kind !== b.kind) return a.kind === 'website' ? -1 : 1;
    return a.domain.localeCompare(b.domain);
  });

  const paged = ranked.slice(safeOffset, safeOffset + safeLimit);
  const tookMs = Math.max(1, Math.round(performance.now() - start));

  return {
    query: params.query,
    total: ranked.length,
    offset: safeOffset,
    limit: safeLimit,
    hasMore: safeOffset + paged.length < ranked.length,
    tookMs,
    isDemoMode: true,
    demoNotice: 'Demonstration index (17 records) — not live Handshake network telemetry.',
    appliedFilters: {
      domainScope: params.domainScope,
      contentType: params.contentType,
      connectionType: params.connectionType,
      language: params.language.toUpperCase(),
    },
    results: paged,
  };
}

export function getSuggestions(params: {
  query: string;
  domainScope: DomainScope;
  contentType: ContentTypeFilter;
  connectionType: ConnectionFilter;
  language: string;
  limit?: number;
}): SuggestionItem[] {
  const normQuery = normalizeText(params.query)
    .replace(/^https?:\/\//, '')
    .replace(/^hns:\/\//, '')
    .replace(/\/+$/, '');
  const limit = Math.min(10, Math.max(1, params.limit ?? 7));

  const candidates: Array<{ item: SuggestionItem; rankWeight: number; baseScore: number }> = [];

  for (const entry of INDEXED_ENTRIES) {
    if (!passesFilters(entry, params.domainScope, params.contentType, params.connectionType)) {
      continue;
    }

    const normDomain = normalizeText(entry.domain).replace(/\/+$/, '');
    const normBase = normalizeText(entry.baseDomain);
    const normTitle = normalizeText(entry.title);
    const normDesc = normalizeText(entry.description);

    let matchType: SuggestionItem['matchType'] | null = null;
    let rankWeight = 0;

    if (!normQuery) {
      matchType = 'popular';
      rankWeight = 10 + entry.popularityScore * 5;
    } else if (normDomain === normQuery || normBase === normQuery) {
      matchType = 'exact';
      rankWeight = 100;
    } else if (normDomain.startsWith(normQuery) || normBase.startsWith(normQuery)) {
      matchType = 'prefix';
      rankWeight = 75;
    } else if (
      normDomain.includes(normQuery) ||
      normTitle.includes(normQuery) ||
      normDesc.includes(normQuery) ||
      entry.keywords.some((k) => normalizeText(k).includes(normQuery))
    ) {
      matchType = 'partial';
      rankWeight = normTitle.includes(normQuery) ? 55 : 40;
    }

    if (!matchType) continue;

    if (entry.language.toUpperCase() === params.language.toUpperCase()) {
      rankWeight += 2;
    }

    candidates.push({
      rankWeight,
      baseScore: entry.demoBaseScore,
      item: {
        id: entry.id,
        kind: entry.kind,
        domain: entry.domain,
        baseDomain: entry.baseDomain,
        title: entry.title,
        url: entry.url,
        displayAddress: entry.url,
        faviconUrl: entry.faviconUrl,
        accentColor: entry.accentColor,
        monogram: entry.monogram,
        dnssecStatus: entry.dnssecStatus,
        tlsStatus: entry.tlsStatus,
        profileSource: entry.profileSource ?? null,
        profileUrl: entry.profileUrl ?? null,
        matchType,
      },
    });
  }

  candidates.sort((a, b) => {
    if (b.rankWeight !== a.rankWeight) return b.rankWeight - a.rankWeight;
    return b.baseScore - a.baseScore;
  });

  return candidates.slice(0, limit).map((c) => c.item);
}

export function getProfileByDomain(domain: string): ProfileRecord | null {
  const normalized = domain.trim().toLowerCase().replace(/^hns:\/\//, '').replace(/\/+$/, '');
  return (
    DEMO_PROFILES.find(
      (p) =>
        p.baseDomain.toLowerCase() === normalized ||
        p.hnsDomain.toLowerCase().replace(/\/+$/, '') === normalized,
    ) ?? null
  );
}

export function getIndexCounts(): { websites: number; profiles: number } {
  return {
    websites: DEMO_WEBSITES.length,
    profiles: DEMO_PROFILES.length,
  };
}
