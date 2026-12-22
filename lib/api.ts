import { logoutUser } from "./auth";

const getBaseUrl = () => {
  if (typeof window === "undefined") {
    return process.env.INTERNAL_API_URL || "http://jobpilot-api:8000/api/v1";
  }
  return process.env.NEXT_PUBLIC_API_URL || "https://api.jobpilot.nys.localhost/api/v1";
};

export interface BackendHealth {
  status: string;
  database: string;
  service?: string;
  version?: string;
}

export interface JobSourceItem {
  id: string;
  source_type: string;
  provider: string;
  source_name: string;
  is_active: boolean;
  last_synced_at: string | null;
  include_keywords: string[];
  exclude_keywords: string[];
  watch_labels?: string[];
  feed_url?: string | null;
  country_code?: string | null;
  remote_only?: boolean;
  location?: string;
}

export interface DiscoveredJobItem {
  id: string;
  title: string;
  company: string;
  location: string | null;
  country_code: string | null;
  is_remote: boolean;
  job_type: "remote" | "hybrid" | "onsite" | string;
  source_url: string | null;
  description_preview: string;
  raw_description: string;
  salary: string | null;
  employment_type: string | null;
  visa_sponsorship_hint: boolean;
  tags: string[];
  provider: string | null;
  enrichment_status: "PENDING_URL_FETCH" | "ENRICHED" | "FALLBACK_HEADLINE" | null;
  user_labels: string[];
  status: string;
  discovered_at: string;
  posted_at?: string | number | null;
  email_received_at?: string | number | null;
  normalized_data?: {
    posted_at?: string | number | null;
    email_received_at?: string | number | null;
    [key: string]: unknown;
  };
}

export interface PaginatedJobsResponse {
  items: DiscoveredJobItem[];
  has_more: boolean;
  next_offset: number;
  total_count?: number;
  remote_count?: number;
  ready_for_scoring_count?: number;
}

export interface JobQueryFilters {
  q?: string;
  job_source?: string;
  job_type?: string;
  limit?: number;
  offset?: number;
}

export async function fetchDiscoveredJobs(
  filters: JobQueryFilters = {},
  signal?: AbortSignal
): Promise<PaginatedJobsResponse> {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set("q", filters.q.trim());
  if (filters.job_source && filters.job_source !== "all") {
    params.set("job_source", filters.job_source);
  }
  if (filters.job_type && filters.job_type !== "all") {
    params.set("job_type", filters.job_type);
  }
  params.set("limit", String(filters.limit ?? 15));
  params.set("offset", String(filters.offset ?? 0));

  return apiFetch<PaginatedJobsResponse>(`/ingestion/jobs?${params.toString()}`, { signal });
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  try {
    const res = await fetch(`${getBaseUrl()}/health`, {
      cache: "no-store",
    });
    if (!res.ok) return { status: "unreachable", database: "unknown" };
    return await res.json();
  } catch {
    return { status: "offline", database: "disconnected" };
  }
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("jobpilot_token") : null;
  const headers = new Headers(options.headers || {});

  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${getBaseUrl()}${endpoint}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    logoutUser("/login");
    throw new Error("Sesi berakhir, silakan masuk kembali.");
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.detail || `Permintaan gagal (${res.status})`);
  }

  return res.json();
}

export const getGmailConnectUrl = () => `${getBaseUrl()}/auth/google/login?mode=connect`;
export const fetchJobSources = () => apiFetch<JobSourceItem[]>("/integrations/sources");
export const triggerSyncAll = () =>
  apiFetch<{ sources_processed: number; items_fetched: number; new_jobs_discovered: number; duplicates_skipped: number }>(
    "/ingestion/sync-all",
    { method: "POST" }
  );
export const parseSingleJobUrl = (url: string) =>
  apiFetch<{ status: string; job_id: string; title: string; company: string }>("/ingestion/parse-url", {
    method: "POST",
    body: JSON.stringify({ url }),
  });
export const registerDirectorySource = (payload: {
  provider: string;
  feed_url?: string;
  include_keywords: string[];
  remote_only?: boolean;
  location?: string;
}) =>
  apiFetch<{ status: string; source_id: string; source_name: string }>("/integrations/directories", {
    method: "POST",
    body: JSON.stringify(payload),
  });
export const updateSourceRules = (
  sourceId: string,
  payload: { 
    watch_labels: string[]; 
    include_keywords: string[]; 
    exclude_keywords: string[];
    location?: string | null;
    locations?: string[] | null;
  }
) =>
  apiFetch(`/integrations/sources/${sourceId}/rules`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const deleteJobSource = (sourceId: string) =>
  apiFetch<{ status: string; source_id: string }>(`/integrations/sources/${sourceId}`, {
    method: "DELETE",
  });

export const submitInboxConsent = (payload: {
  channel: "gmail" | "imap";
  accepted_readonly_scope: boolean;
  accepted_token_encryption: boolean;
}) =>
  apiFetch<{ status: string; audit_id: string; channel: string; redirect_url?: string }>(
    "/integrations/inbox-consent",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );