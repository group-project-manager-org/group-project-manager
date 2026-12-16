'use client';

import { useEffect, useState } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useProjectActions } from '@/hooks/useProjectActions';
import type { UserSearchResult } from '@/lib/api';

/** Accounts whose email starts with `text` (3+ characters), debounced. Errors give an empty list. */
export function useUserSearch(text: string) {
  const { searchUsers } = useProjectActions();
  const [results, setResults] = useState<UserSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const query = useDebouncedValue(text.trim().toLowerCase(), 300);

  useEffect(() => {
    if (query.length < 3) {
      setResults([]);
      setSearching(false);
      return;
    }
    let stale = false;
    setSearching(true);
    searchUsers(query)
      .then((r) => !stale && setResults(r))
      // Search is only a convenience; callers still accept a typed email.
      .catch(() => !stale && setResults([]))
      .finally(() => !stale && setSearching(false));
    return () => {
      stale = true;
    };
  }, [query, searchUsers]);

  return { results, searching, clear: () => setResults([]) };
}
