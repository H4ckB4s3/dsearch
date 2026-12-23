import fs from 'node:fs';
import path from 'node:path';

const CLEAN_PATH = path.resolve(
  'public/assets/aistudio/hns-clean-database-2026-12-21_2ec6f53e.json',
);
const EXTRA_PATHS = [
  path.resolve('public/assets/aistudio/500EXTRA-hns-clean-database-2026-12-23_2ca8934b.json'),
];
const BACKUP_PATH = path.resolve(
  'public/assets/aistudio/hns-indexer-backup-2026-12-21_9a0c2c84.json',
);

const OUT_INDEX_PATH = path.resolve('public/data/index.json');
const OUT_STATUS_PATH = path.resolve('public/data/status.json');
const OUT_SITEMAP_PATH = path.resolve('public/sitemap.xml');

const ACCENT_PALETTE = [
  '#4263EB',
  '#16A36A',
  '#2B5CE6',
  '#0F766E',
  '#7C3AED',
  '#9A6B26',
  '#334155',
  '#475569',
  '#D99A28',
  '#0369A1',
  '#BE185D',
  '#4F46E5',
];

function pickAccent(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return ACCENT_PALETTE[hash % ACCENT_PALETTE.length];
}

function makeMonogram(name) {
  const cleaned = String(name || '')
    .replace(/^xn--/i, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .trim();
  if (!cleaned) return 'H';
  return cleaned.slice(0, 2).toUpperCase();
}

function mapDnssecStatus(raw) {
  switch (String(raw || '').toUpperCase()) {
    case 'VALID':
      return 'valid';
    case 'EXPIRED_SIGNATURE':
      return 'expired_signature';
    case 'BOGUS':
      return 'bogus';
    case 'NOT_APPLICABLE':
      return 'na';
    case 'MISSING_DNSKEY':
    case 'UNSUPPORTED':
    default:
      return 'missing_ds';
  }
}

function mapTlsStatus(rawHttps, websiteStatus) {
  const hs = String(rawHttps || '').toUpperCase();
  if (hs === 'VALID_DANE_TLSA') {
    return { tlsStatus: 'valid_dane', tlsType: 'DANE/TLSA 3 1 1' };
  }
  if (hs === 'VALID' || hs === 'VALID_CA') {
    return { tlsStatus: 'valid_ca', tlsType: 'CA' };
  }
  if (hs === 'INVALID_CERT' || hs === 'SELF_SIGNED' || hs === 'EXPIRED_CERT') {
    return { tlsStatus: 'expired_cert', tlsType: 'CA' };
  }
  if (websiteStatus === 'ONLINE_HTTPS') {
    return { tlsStatus: 'valid_ca', tlsType: 'CA' };
  }
  if (hs === 'NOT_APPLICABLE') {
    return { tlsStatus: 'na', tlsType: null };
  }
  return { tlsStatus: 'unavailable', tlsType: null };
}

function normalizeUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const first = raw.trim().split(/\s+/)[0];
  if (!first) return null;
  if (/^https?:\/\//i.test(first)) return first;
  if (first.includes('.') || first.endsWith('/')) return `https://${first}`;
  return null;
}

function normalizeAvatar(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const first = raw.trim().split(/\s+/)[0];
  if (!first) return null;
  if (/^https?:\/\//i.test(first)) return first;
  if (first.includes('.')) return `https://${first}`;
  return null;
}

function truncateText(text, maxLen = 240) {
  const cleaned = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

function toDateOnly(iso) {
  if (!iso || typeof iso !== 'string') return '2026-12-21';
  const match = iso.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '2026-12-21';
}

function dedupeStrings(items, limit = 16) {
  const out = [];
  const seen = new Set();
  for (const item of items) {
    const clean = String(item || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s._-]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean || clean.length < 2 || clean.length > 48 || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
    if (out.length >= limit) break;
  }
  return out;
}

function buildSocialLinks(fields, domainBase, websiteUrl) {
  const links = [];
  const seen = new Set();
  const add = (label, handle, url, source) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    links.push({ label, handle, url, source });
  };

  if (websiteUrl) {
    const normalized = normalizeUrl(websiteUrl);
    if (normalized) add('Website', websiteUrl.replace(/^https?:\/\//i, ''), normalized, 'onchain');
  }

  for (const f of fields) {
    const val = String(f.value || '').trim();
    if (!val) continue;
    const key = String(f.key || '').toLowerCase();
    const source = f.source === 'onchain' ? 'onchain' : 'external';
    if (key === 'x') {
      const handle = val.replace(/^@/, '');
      add('X / Twitter', `@${handle}`, `https://x.com/${encodeURIComponent(handle)}`, source);
    } else if (key === 'github') {
      add('GitHub', val, `https://github.com/${val.replace(/^\/+/, '')}`, source);
    } else if (key === 'telegram') {
      const handle = val.replace(/^@/, '');
      add('Telegram', `@${handle}`, `https://t.me/${encodeURIComponent(handle)}`, source);
    } else if (key === 'bluesky') {
      const handle = val.replace(/^@/, '');
      add('Bluesky', `@${handle}`, `https://bsky.app/profile/${encodeURIComponent(handle)}`, source);
    } else if (key === 'instagram') {
      const handle = val.replace(/^@/, '');
      add('Instagram', `@${handle}`, `https://instagram.com/${encodeURIComponent(handle)}`, source);
    } else if (key === 'facebook') {
      add('Facebook', val, `https://facebook.com/${encodeURIComponent(val)}`, source);
    } else if (key === 'youtube') {
      const ytUrl = /^https?:\/\//i.test(val)
        ? val
        : `https://youtube.com/@${encodeURIComponent(val.replace(/^@/, ''))}`;
      add('YouTube', val, ytUrl, source);
    }
  }

  return links.slice(0, 8);
}

function formatUtcDisplay(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '2026-12-21 13:41 UTC';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(
    d.getUTCHours(),
  )}:${pad(d.getUTCMinutes())} UTC`;
}

function main() {
  const clean = JSON.parse(fs.readFileSync(CLEAN_PATH, 'utf8'));
  const backup = JSON.parse(fs.readFileSync(BACKUP_PATH, 'utf8'));
  const backupStats = fs.statSync(BACKUP_PATH);

  // Merge base clean DB with extra JSON batches, overwriting duplicates by key
  const domainMap = new Map(clean.domains.map((d) => [d.domain, d]));
  const pageMap = new Map(clean.pages.map((p) => [p.url, p]));
  const cleanSnapKey = (s) => (s.domain && s.source ? `${s.domain}::${s.source}` : s.id);
  const cleanSnapMap = new Map((clean.dnsSnapshots || []).map((s) => [cleanSnapKey(s), s]));

  // Keep a merged backup map for archive-level totals without double-counting overlaps
  const backupDomainMap = new Map(backup.domains.map((d) => [d.domain, d]));
  const backupSnapMap = new Map((backup.dnsSnapshots || []).map((s) => [cleanSnapKey(s), s]));

  let latestExportedAt = clean.exportedAt || new Date().toISOString();
  let mergeSummary = {
    domainsOverwritten: 0,
    domainsAdded: 0,
    pagesOverwritten: 0,
    pagesAdded: 0,
  };

  for (const extraPath of EXTRA_PATHS) {
    if (!fs.existsSync(extraPath)) continue;
    const extra = JSON.parse(fs.readFileSync(extraPath, 'utf8'));

    if (
      extra.exportedAt &&
      new Date(extra.exportedAt).getTime() > new Date(latestExportedAt).getTime()
    ) {
      latestExportedAt = extra.exportedAt;
    }

    for (const d of extra.domains || []) {
      if (domainMap.has(d.domain)) mergeSummary.domainsOverwritten += 1;
      else mergeSummary.domainsAdded += 1;
      domainMap.set(d.domain, d);
      backupDomainMap.set(d.domain, d);
    }

    for (const p of extra.pages || []) {
      if (pageMap.has(p.url)) mergeSummary.pagesOverwritten += 1;
      else mergeSummary.pagesAdded += 1;
      pageMap.set(p.url, p);
    }

    for (const s of extra.dnsSnapshots || []) {
      const k = cleanSnapKey(s);
      cleanSnapMap.set(k, s);
      backupSnapMap.set(k, s);
    }
  }

  const mergedDomains = Array.from(domainMap.values());
  const mergedPages = Array.from(pageMap.values());
  const mergedCleanSnapshots = Array.from(cleanSnapMap.values());
  const mergedBackupDomains = Array.from(backupDomainMap.values());
  const mergedBackupSnapshots = Array.from(backupSnapMap.values());

  // 1. Build clean websites array (all valid, resolving indexed pages across active websites)
  const websites = [];
  for (const page of mergedPages) {
    const dom = domainMap.get(page.domain);
    if (!dom || !dom.hasWebsite) continue;

    const r = dom.resolution || {};
    const ws = String(r.websiteStatus || '').toUpperCase();
    // Strictly exclude offline, invalid, or non-resolving sites
    if (ws !== 'ONLINE_HTTPS' && ws !== 'ONLINE_HTTP') continue;

    const domainProtocol = ws === 'ONLINE_HTTPS' ? 'https' : 'http';
    const dnssecStatus = mapDnssecStatus(r.dnssecStatus);
    const { tlsStatus, tlsType } = mapTlsStatus(r.httpsStatus, ws);

    const hasTitle = Boolean(page.title && String(page.title).trim());
    const rawDesc =
      (page.description && String(page.description).trim()) ||
      (page.main_content && String(page.main_content).trim()) ||
      (page.body_text && String(page.body_text).trim()) ||
      `Active Handshake website at ${page.url}`;

    const baseDomain = dom.tld || dom.domain.replace(/\/+$/, '');
    const pagePath = page.path && page.path !== '/' ? page.path : '/';
    const displayDomain = `${baseDomain}${pagePath}`;
    const langRaw = String(page.language || '').toUpperCase();
    const language = langRaw && langRaw !== 'UNKNOWN' ? langRaw : 'EN';

    const categoryMap = {
      dnssec_website: 'DNSSEC website',
      non_dnssec_website: 'HTTP website',
      website_and_profile: 'Website & profile',
      profile_only: 'On-chain profile',
    };
    const contentCategory =
      categoryMap[r.primaryClassification] ||
      (dnssecStatus === 'valid' ? 'DNSSEC website' : domainProtocol === 'https' ? 'HTTPS website' : 'HTTP website');

    const pa = Number(page.ranking?.page_authority || 0);
    const da = Number(page.ranking?.domain_authority || dom.domainAuthority || 0);
    const demoBaseScore = Math.round(Math.max(1.0, (pa * 0.06 + da * 0.03)) * 100) / 100;
    const popularityScore = Math.round(Math.min(1, Math.max(0.1, pa / 100)) * 100) / 100;

    const hasOn = Boolean(dom.hasOnChainProfile);
    const hasOff = Boolean(dom.hasOffChainProfile);
    const hasProf = Boolean(dom.hasProfile);
    const profileSource = hasOn ? 'onchain' : hasOff ? 'offchain' : null;
    const profileUrl = hasProf ? `https://${baseDomain}.profile` : null;

    const tech = Array.isArray(page.technologies) && page.technologies.length > 0
      ? page.technologies.slice(0, 2).join(', ')
      : page.server_header || null;

    const schemaType =
      Array.isArray(page.schema_types) && page.schema_types.length > 0
        ? page.schema_types[0]
        : null;

    const kw = dedupeStrings(
      [
        baseDomain,
        ...(Array.isArray(page.headings_h1) ? page.headings_h1 : []),
        ...(Array.isArray(page.headings_h2) ? page.headings_h2.slice(0, 4) : []),
        ...(Array.isArray(page.technologies) ? page.technologies : []),
        ...(Array.isArray(page.schema_types) ? page.schema_types : []),
      ],
      14,
    );

    const hasDs = Array.isArray(r.dsRecords) && r.dsRecords.length > 0;
    const resolved = Boolean(
      (r.resolvedIpv4 && r.resolvedIpv4.length) ||
        (r.resolvedIpv6 && r.resolvedIpv6.length) ||
        (r.cnames && r.cnames.length) ||
        ws === 'ONLINE_HTTPS' ||
        ws === 'ONLINE_HTTP',
    );

    websites.push({
      id: page.id,
      domain: displayDomain,
      baseDomain,
      domainType: 'TLD',
      url: page.url,
      protocol: page.scheme === 'https' ? 'https' : 'http',
      domainProtocol,
      title: hasTitle ? truncateText(page.title, 110) : `${baseDomain}/`,
      description: truncateText(rawDesc, 220),
      faviconUrl: null,
      faviconAccent: pickAccent(baseDomain),
      faviconMonogram: makeMonogram(baseDomain),
      language,
      technology: tech ? String(tech).slice(0, 40) : null,
      schemaType,
      dnssecStatus,
      tlsStatus,
      tlsType,
      contentCategory,
      indexedAt: toDateOnly(page.last_crawled_at || page.first_crawled_at),
      lastCrawledAt: toDateOnly(page.last_crawled_at),
      wordCount: Number(page.word_count || 0),
      duplicateGroupId: page.ranking?.duplicate_group_id || null,
      demoBaseScore,
      popularityScore,
      isParked: false,
      isActive: true,
      hasLinkedProfile: hasProf,
      profileSource,
      profileUrl,
      keywords: kw,
      resolverTrace: {
        nameExists: Boolean(dom.registered),
        resolved,
        hasDsRecord: hasDs,
        hasDnskey: dnssecStatus === 'valid' || dnssecStatus === 'expired_signature' || dnssecStatus === 'bogus',
        rrsigValid: dnssecStatus === 'valid',
        daneValidated: tlsStatus === 'valid_dane',
        httpReachable: true,
      },
    });
  }

  // Sort websites by baseline score descending
  websites.sort((a, b) => b.demoBaseScore - a.demoBaseScore || a.domain.localeCompare(b.domain));

  // 2. Build clean profiles array (deduplicated by domain)
  const activeWebsiteDomains = new Set(websites.map((w) => w.baseDomain));
  const profiles = [];
  for (const dom of mergedDomains) {
    if (!dom.hasProfile) continue;
    const baseDomain = dom.tld || dom.domain.replace(/\/+$/, '');
    const primary = dom.profile || dom.onchainProfile || dom.offchainProfile;
    if (!primary) continue;

    const r = dom.resolution || {};
    const dnssecStatus = mapDnssecStatus(r.dnssecStatus);
    const { tlsStatus } = mapTlsStatus(r.httpsStatus, r.websiteStatus);
    const hasWebsite = activeWebsiteDomains.has(baseDomain);

    // Combine fields from onchain & offchain profiles, tagging source faithfully
    const records = [];
    const seenRec = new Set();
    const socialFields = [];

    const pushProfileFields = (prof, source) => {
      if (!prof || !Array.isArray(prof.fields)) return;
      for (const f of prof.fields) {
        const key = String(f.prefixUsed || f.key || 'txt');
        const value = String(f.value || '').trim();
        if (!value) continue;
        const sig = `${source}:${key}:${value}`;
        if (seenRec.has(sig)) continue;
        seenRec.add(sig);
        records.push({
          key,
          value,
          source: source === 'onchain' ? 'onchain' : 'external',
          verified: source === 'onchain',
        });
        socialFields.push({ ...f, source });
      }
    };

    pushProfileFields(dom.onchainProfile, 'onchain');
    pushProfileFields(dom.offchainProfile, 'offchain');
    if (records.length === 0) {
      pushProfileFields(dom.profile, dom.hasOnChainProfile ? 'onchain' : 'offchain');
    }

    const findField = (key) => {
      const f = socialFields.find((x) => String(x.key || '').toLowerCase() === key);
      return f ? String(f.value || '').trim() : null;
    };

    const nostrPubkey = findField('nostr');
    const xUsername = findField('x')?.replace(/^@/, '') || null;
    const websiteField = primary.websiteUrl || findField('url') || null;
    const bio = primary.bio || findField('bio') || null;

    const summaryParts = [];
    for (const f of socialFields.slice(0, 4)) {
      if (f.key === 'pfp' || f.key === 'bg' || f.key === 'bgcolor') continue;
      summaryParts.push(`${f.key}: ${String(f.value || '').slice(0, 64)}`);
    }
    const description = truncateText(
      bio || (summaryParts.length > 0 ? summaryParts.join(' · ') : `Handshake profile anchored at ${dom.domain}`),
      220,
    );

    const hasOn = Boolean(dom.hasOnChainProfile);
    const profileSource = hasOn ? 'onchain' : 'offchain';
    const da = Number(dom.domainAuthority || 0);
    const baseScore =
      Math.round(
        Math.max(1.2, (hasWebsite ? 2.8 : 1.7) + da * 0.02 + Math.min(0.8, records.length * 0.12)) * 100,
      ) / 100;

    profiles.push({
      id: `profile-${baseDomain}`,
      hnsDomain: `${baseDomain}/`,
      baseDomain,
      domainType: 'TLD',
      displayName: primary.displayName || `${baseDomain}/`,
      description,
      avatarUrl: normalizeAvatar(primary.avatarUrl || findField('pfp')),
      avatarAccent: pickAccent(`profile:${baseDomain}`),
      avatarMonogram: makeMonogram(baseDomain),
      language: 'EN',
      nostrPubkey,
      xUsername,
      pkdns: hasOn ? baseDomain : null,
      websiteUrl: hasWebsite
        ? websites.find((w) => w.baseDomain === baseDomain)?.url || `http://${baseDomain}/`
        : normalizeUrl(websiteField),
      hasWebsite,
      contentCategory: hasWebsite ? 'Website & profile' : 'On-chain profile',
      dnssecStatus,
      tlsStatus,
      verifiedOnchain: hasOn,
      profileSource,
      profileUrl: `https://${baseDomain}.profile`,
      indexedAt: toDateOnly(primary.detectedAt || dom.lastCheckedAt),
      updatedAt: toDateOnly(dom.lastCheckedAt || primary.detectedAt),
      demoBaseScore: baseScore,
      popularityScore: Math.round(Math.min(0.95, 0.35 + records.length * 0.08 + da * 0.005) * 100) / 100,
      records: records.slice(0, 20),
      socialLinks: buildSocialLinks(socialFields, baseDomain, websiteField),
      keywords: dedupeStrings(
        [
          baseDomain,
          'profile',
          profileSource,
          hasOn ? 'on-chain' : 'off-chain',
          xUsername,
          nostrPubkey ? 'nostr' : '',
          findField('github') ? 'github' : '',
          findField('ipfs') ? 'ipfs' : '',
          findField('telegram') ? 'telegram' : '',
          findField('discord') ? 'discord' : '',
          findField('bluesky') ? 'bluesky' : '',
          bio,
        ],
        14,
      ),
    });
  }

  profiles.sort((a, b) => b.demoBaseScore - a.demoBaseScore || a.baseDomain.localeCompare(b.baseDomain));

  // 3. Compute archive-level scan stats directly from the FULL backup JSON + merged new domains
  let backupZoneRecords = 0;
  let backupResolvedNames = 0;
  let backupDnssecValid = 0;
  let backupDnssecUnvalidated = 0;
  let backupUnavailable = 0;
  let backupParked = 0;
  let backupRedirect = 0;

  for (const d of mergedBackupDomains) {
    backupZoneRecords += Array.isArray(d.zoneRecords) ? d.zoneRecords.length : 0;
    const r = d.resolution || {};
    const hasIpOrCname = Boolean(
      (r.resolvedIpv4 && r.resolvedIpv4.length) ||
        (r.resolvedIpv6 && r.resolvedIpv6.length) ||
        (r.cnames && r.cnames.length),
    );
    if (hasIpOrCname) backupResolvedNames += 1;

    const ds = String(r.dnssecStatus || '').toUpperCase();
    if (ds === 'VALID') backupDnssecValid += 1;
    else if (ds !== 'NOT_APPLICABLE') backupDnssecUnvalidated += 1;

    const ws = String(r.websiteStatus || '').toUpperCase();
    if (ws === 'OFFLINE') backupUnavailable += 1;
    if (ws === 'PARKED') backupParked += 1;
    if (ws === 'REDIRECT') backupRedirect += 1;
  }

  const backupDbSizeMb = Math.round((backupStats.size / (1024 * 1024)) * 100) / 100;
  const zoneSnapshot = backup.zoneSnapshots?.[0] || clean.zoneSnapshots?.[0];
  const cleanZoneRecords = mergedDomains.reduce(
    (sum, d) => sum + (Array.isArray(d.zoneRecords) ? d.zoneRecords.length : 0),
    0,
  );

  // Dynamic metrics computed straight from the clean search index arrays
  const uniqueWebDomains = new Map();
  let totalWords = 0;
  const dupGroups = new Set();
  for (const w of websites) {
    if (!uniqueWebDomains.has(w.baseDomain)) uniqueWebDomains.set(w.baseDomain, w.domainProtocol);
    totalWords += w.wordCount || 0;
    if (w.duplicateGroupId) dupGroups.add(w.duplicateGroupId);
  }
  let httpsCount = 0;
  let httpCount = 0;
  for (const proto of uniqueWebDomains.values()) {
    if (proto === 'https') httpsCount += 1;
    else httpCount += 1;
  }
  const profileOnlyCount = profiles.filter((p) => !uniqueWebDomains.has(p.baseDomain)).length;
  const onchainProfilesCount = profiles.filter(
    (p) => (p.profileSource ?? (p.verifiedOnchain ? 'onchain' : 'offchain')) === 'onchain',
  ).length;
  const offchainProfilesCount = profiles.length - onchainProfilesCount;

  const exportedAt = latestExportedAt;
  const scanTimestampDisplay = formatUtcDisplay(exportedAt);
  const lastSnapshotDate = toDateOnly(exportedAt);
  const resolvablePercent = `${Math.round((backupResolvedNames / mergedBackupDomains.length) * 100)}% resolvable`;

  const archiveStats = {
    hnsBlockHeight: 360826,
    zoneSnapshotBlockHeight: zoneSnapshot?.blockHeight || 241500,
    storedTlds: 59391,
    vanillaRecords: 271844,
    filteredOutNote:
      'Filtered out all old namebase, shakestation, hshub, varo, and similar marketplace or legacy records.',
    registeredTlds: mergedBackupDomains.length,
    zoneRecords: backupZoneRecords,
    cleanDomains: mergedDomains.length,
    cleanZoneRecords,
    resolvedNames: backupResolvedNames,
    dnssecValid: backupDnssecValid,
    dnssecUnvalidated: backupDnssecUnvalidated,
    unavailable: backupUnavailable,
    parked: backupParked,
    redirects: backupRedirect,
    dnsSnapshots: mergedBackupSnapshots.length,
    cleanDnsSnapshots: mergedCleanSnapshots.length,
    databaseSizeMb: backupDbSizeMb,
    sourceExportedAt: exportedAt,
  };

  console.log('Merge summary:', mergeSummary);

  const indexPayload = {
    generatedAt: exportedAt,
    blockHeight: archiveStats.hnsBlockHeight,
    archiveStats,
    websites,
    profiles,
  };

  const statusPayload = {
    mode: 'static',
    indexVersion: lastSnapshotDate,
    blockHeight: archiveStats.hnsBlockHeight,
    scanTimestamp: exportedAt,
    scanTimestampDisplay,
    lastSnapshotDate,
    resolverAdapter: 'Static JSON Snapshot Index (GitHub Pages compatible)',
    totalWebsites: uniqueWebDomains.size,
    totalPages: websites.length,
    totalProfiles: profiles.length,
    totalOnchainProfiles: onchainProfilesCount,
    totalOffchainProfiles: offchainProfilesCount,
    storageNotice:
      'Static HTML/JS/CSS build querying local JSON files (data/index.json and data/status.json) directly in the browser with no backend required.',
    scanStats: {
      hnsBlockHeight: archiveStats.hnsBlockHeight,
      storedTlds: archiveStats.storedTlds,
      vanillaRecords: archiveStats.vanillaRecords,
      filteredOutNote: archiveStats.filteredOutNote,
      registeredTlds: archiveStats.registeredTlds,
      zoneRecords: archiveStats.zoneRecords,
      resolvedNames: archiveStats.resolvedNames,
      resolvablePercent,
      activeWebsites: uniqueWebDomains.size,
      activeWebsitesBreakdown: `${httpsCount} HTTPS / ${httpCount} HTTP`,
      dnssecValid: archiveStats.dnssecValid,
      dnssecUnvalidated: `${archiveStats.dnssecUnvalidated.toLocaleString('en-US')} unvalidated or failed`,
      onChainProfiles: profiles.length,
      onChainProfilesBreakdown: `${profileOnlyCount} profile-only`,
      unavailable: archiveStats.unavailable,
      unavailableBreakdown: `${archiveStats.parked} parked / ${archiveStats.redirects} redirect`,
      indexedPages: websites.length,
      extractedWords: `${totalWords.toLocaleString('en-US')} extracted words`,
      dnsSnapshots: archiveStats.dnsSnapshots,
      dnsSnapshotsBreakdown: `${dupGroups.size} duplicate groups · ${archiveStats.databaseSizeMb.toFixed(2)} MB`,
    },
  };

  fs.mkdirSync(path.dirname(OUT_INDEX_PATH), { recursive: true });
  fs.writeFileSync(OUT_INDEX_PATH, JSON.stringify(indexPayload, null, 2));
  fs.writeFileSync(OUT_STATUS_PATH, JSON.stringify(statusPayload, null, 2));

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://dsearch.org/</loc>
    <lastmod>${lastSnapshotDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://dsearch.org/?q=&amp;type=websites</loc>
    <lastmod>${lastSnapshotDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://dsearch.org/?q=&amp;type=onchain_profiles</loc>
    <lastmod>${lastSnapshotDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://dsearch.org/?q=&amp;type=offchain_profiles</loc>
    <lastmod>${lastSnapshotDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>
`;
  fs.writeFileSync(OUT_SITEMAP_PATH, sitemapXml, 'utf8');

  const outSizeKb = Math.round(fs.statSync(OUT_INDEX_PATH).size / 1024);
  console.log('Generated public/data/index.json:', {
    sizeKb: outSizeKb,
    uniqueActiveWebsites: uniqueWebDomains.size,
    httpsCount,
    httpCount,
    indexedPages: websites.length,
    extractedWords: totalWords,
    duplicateGroups: dupGroups.size,
    profiles: profiles.length,
    profileOnly: profileOnlyCount,
  });
  console.log('Generated public/data/status.json:', statusPayload.scanStats);
}

main();
