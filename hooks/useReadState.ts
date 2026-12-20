"use client";

import { useCallback, useEffect, useState } from "react";
import { loadReadIds, saveReadIds, type ReadScope } from "@/lib/readState";

interface UseReadStateOptions {
  scope: ReadScope;
  tenantId?: string;
  userId?: string;
}

export function useReadState({ scope, tenantId, userId }: UseReadStateOptions) {
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setReadIds(loadReadIds({ scope, tenantId, userId }));
  }, [scope, tenantId, userId]);

  const isUnread = useCallback((id: string) => !readIds.has(id), [readIds]);

  const markAsRead = useCallback(
    (id: string) => {
      setReadIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        return saveReadIds({ scope, tenantId, userId }, next);
      });
    },
    [scope, tenantId, userId]
  );

  const markManyAsRead = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      setReadIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.add(id));
        return saveReadIds({ scope, tenantId, userId }, next);
      });
    },
    [scope, tenantId, userId]
  );

  return {
    readIds,
    isUnread,
    markAsRead,
    markManyAsRead,
    unreadCount: (visibleIds: string[]) =>
      visibleIds.filter((id) => !readIds.has(id)).length,
  };
}