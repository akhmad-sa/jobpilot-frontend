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
