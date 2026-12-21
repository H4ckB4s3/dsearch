import type { DnssecStatus, TlsStatus, WebsiteRecord } from '../shared/types.ts';

export interface HandshakeResolutionResult {
  domain: string;
  domainType: 'TLD' | 'SLD';
  nameExists: boolean;
  resolved: boolean;
  dnssecStatus: DnssecStatus;
  tlsStatus: TlsStatus;
  httpReachable: boolean;
  records: {
    hasDsRecord: boolean;
    hasDnskey: boolean;
    rrsigValid: boolean;
    daneValidated: boolean;
  };
  resolverName: string;
}

/**
 * Abstraction for Handshake-aware resolution (hsd / hnsd / unbound / gateway).
 * Normal OS DNS resolvers cannot resolve Handshake TLDs directly; this interface
 * cleanly separates name existence, resolution, DNSSEC validation, TLS validity,
 * DANE/TLSA pinning, and website reachability.
 */
export interface HandshakeResolverAdapter {
  readonly name: string;
  resolveDomain(domain: string): Promise<HandshakeResolutionResult | null>;
}

export class DemoHandshakeResolver implements HandshakeResolverAdapter {
  readonly name = 'Demo Snapshot Resolver (17 records, offline simulation)';
  private readonly recordsByDomain: Map<string, WebsiteRecord>;

  constructor(websites: WebsiteRecord[]) {
    this.recordsByDomain = new Map();
    for (const site of websites) {
      this.recordsByDomain.set(site.domain.toLowerCase(), site);
      if (!this.recordsByDomain.has(`${site.baseDomain.toLowerCase()}/`)) {
        this.recordsByDomain.set(`${site.baseDomain.toLowerCase()}/`, site);
      }
    }
  }

  async resolveDomain(domain: string): Promise<HandshakeResolutionResult | null> {
    const normalized = domain.trim().toLowerCase();
    const record =
      this.recordsByDomain.get(normalized) ??
      this.recordsByDomain.get(normalized.endsWith('/') ? normalized : `${normalized}/`);

    if (!record) return null;

    return {
      domain: record.domain,
      domainType: record.domainType,
      nameExists: record.resolverTrace.nameExists,
      resolved: record.resolverTrace.resolved,
      dnssecStatus: record.dnssecStatus,
      tlsStatus: record.tlsStatus,
      httpReachable: record.resolverTrace.httpReachable,
      records: {
        hasDsRecord: record.resolverTrace.hasDsRecord,
        hasDnskey: record.resolverTrace.hasDnskey,
        rrsigValid: record.resolverTrace.rrsigValid,
        daneValidated: record.resolverTrace.daneValidated,
      },
      resolverName: this.name,
    };
  }
}

export function classifyDomainType(domain: string): 'TLD' | 'SLD' {
  const withoutPath = domain.split('/')[0] ?? domain;
  const trimmed = withoutPath.replace(/\.$/, '');
  return trimmed.includes('.') ? 'SLD' : 'TLD';
}
