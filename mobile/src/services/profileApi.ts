import { apiClient } from './api';
import { authStorage } from './authStorage';

export interface Profile {
  userId: number;
  username: string;
  email: string;
  role: string;
  preferredLanguageId: number | null;
}

/** The backend stores a language id; there is no language table yet. */
export const LANGUAGE_OPTIONS = [
  { id: 1, label: 'Tiếng Việt' },
  { id: 2, label: 'English' },
] as const;

export const profileApi = {
  async load() {
    const token = await authStorage.getToken();
    if (!token) {
      return { ok: false as const, data: null, error: 'Bạn chưa đăng nhập.', status: 401 };
    }
    return apiClient.get<Profile>('/users/me', { token });
  },

  /** Only the language is editable: the login token is tied to the username. */
  async updateLanguage(preferredLanguageId: number) {
    const token = await authStorage.getToken();
    if (!token) {
      return { ok: false as const, data: null, error: 'Bạn chưa đăng nhập.', status: 401 };
    }
    return apiClient.put<Profile>('/users/me', { preferredLanguageId }, { token });
  },
};
