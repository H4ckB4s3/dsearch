import type {
  ProfileRecord,
  SearchResponse,
  SearchSettings,
  ServiceStatusResponse,
  StaticIndexPayload,
  SuggestResponse,
} from '../shared/types';
import { StaticSearchEngine } from './searchEngine';

const INDEX_DATA_URL = './data/index.json';
const STATUS_DATA_URL = './data/status.json';

let enginePromise: Promise<StaticSearchEngine> | null = null;

function getSearchEngine(): Promise<StaticSearchEngine> {
  if (!enginePromise) {
    enginePromise = fetch(INDEX_DATA_URL)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load static index (${res.status})`);
        }
        return res.json() as Promise<StaticIndexPayload>;
      })
      .then((payload) => new StaticSearchEngine(payload))
      .catch((err) => {
        enginePromise = null;
        throw err;
      });
  }
  return enginePromise;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    const error = new Error('The operation was aborted.');
    error.name = 'AbortError';
    throw error;
  }
}

export async function fetchSearchResults(
  query: string,
  settings: SearchSettings,
  options: { offset?: number; limit?: number; signal?: AbortSignal } = {},
): Promise<SearchResponse> {
  const engine = await getSearchEngine();
  throwIfAborted(options.signal);

  return engine.search({
    query,
    domainScope: settings.domainScope,
    contentType: settings.contentType,
    connectionType: settings.connectionType,
    language: settings.language,
    offset: options.offset ?? 0,
    limit: options.limit ?? 10,
  });
}

export async function fetchSuggestions(
  query: string,
  settings: SearchSettings,
  signal?: AbortSignal,
): Promise<SuggestResponse> {
  const engine = await getSearchEngine();
  throwIfAborted(signal);

  const suggestions = engine.suggest({
    query,
    domainScope: settings.domainScope,
    contentType: settings.contentType,
    connectionType: settings.connectionType,
    language: settings.language,
    limit: 7,
  });

  return {
    query,
    isDemoMode: true,
    suggestions,
  };
}

export async function fetchProfile(
  domain: string,
  signal?: AbortSignal,
): Promise<{ isDemoMode: boolean; profile: ProfileRecord }> {
  const engine = await getSearchEngine();
  throwIfAborted(signal);

  const profile = engine.getProfile(domain);
  if (!profile) {
    throw new Error('Profile not found');
  }

  return {
    isDemoMode: true,
    profile,
  };
}

/**
 * Dynamically derives index statistics straight from the loaded JSON search database
 * (data/index.json), falling back to data/status.json only if index loading fails.
 */
export async function fetchServiceStatus(): Promise<ServiceStatusResponse> {
  try {
    const engine = await getSearchEngine();
    return engine.getDynamicStatus();
  } catch {
    const res = await fetch(STATUS_DATA_URL);
    if (!res.ok) {
      throw new Error(`Status request failed (${res.status})`);
    }
    return (await res.json()) as ServiceStatusResponse;
  }
}

export function logResultSelection(_payload: {
  query: string;
  resultCount: number;
  selectedResult: string;
}): void {
  // No-op in static GitHub Pages mode (no tracking or backend logging)
}
