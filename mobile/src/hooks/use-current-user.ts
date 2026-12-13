import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../services/api';
import { authStorage } from '../services/authStorage';

export interface CurrentUser {
  userId: number;
  username: string;
  email: string;
  role: string;
  preferredLanguageId: number | null;
}

/** Loads the signed-in profile (GET /users/me). Guests get `user === null`. */
export function useCurrentUser() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      const token = await authStorage.getToken();
      if (!token) {
        if (mounted) setUser(null);
        return;
      }

      setIsLoading(true);
      try {
        const result = await apiClient.get<CurrentUser>('/users/me', { token });
        if (!mounted) return;

        if (result.ok && result.data) {
          setUser(result.data);
        } else {
          // Only a rejected token is discarded; being offline must not sign
          // the visitor out.
          if (result.status === 401) {
            await authStorage.clearToken();
          }
          setUser(null);
        }
      } catch {
        if (mounted) setUser(null);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, []);

  const logout = useCallback(async () => {
    await authStorage.clearToken();
    setUser(null);
  }, []);

  return { user, isLoading, logout };
}
