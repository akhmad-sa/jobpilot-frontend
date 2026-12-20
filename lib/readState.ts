export type ReadScope = "jobs" | "matches" | "applications" | "system";

export interface ReadStateScopeContext {
  tenantId?: string;
  userId?: string;
  scope: ReadScope;
}

const DEFAULT_MAX_ITEMS = 500;

function buildStorageKey({ tenantId, userId, scope }: ReadStateScopeContext): string {
  const tenant = tenantId || "default";
  const user = userId || "anon";
  return `jobpilot:read:${tenant}:${user}:${scope}`;
}

export function loadReadIds(ctx: ReadStateScopeContext): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(buildStorageKey(ctx));
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

export function saveReadIds(
  ctx: ReadStateScopeContext,
  ids: Set<string>,
  maxItems = DEFAULT_MAX_ITEMS
): Set<string> {
  const compact = Array.from(ids).slice(-maxItems);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(buildStorageKey(ctx), JSON.stringify(compact));
    } catch {
      // Abaikan jika quota localStorage penuh
    }
  }
  return new Set(compact);
}

export function clearReadState(ctx: ReadStateScopeContext): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(buildStorageKey(ctx));
  } catch {
    // Abaikan
  }
}