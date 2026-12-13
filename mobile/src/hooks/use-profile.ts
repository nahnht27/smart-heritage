import { useCallback, useEffect, useState } from 'react';
import { profileApi, type Profile } from '../services/profileApi';

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await profileApi.load();
        if (!mounted) return;
        if (result.ok && result.data) {
          setProfile(result.data);
        } else {
          setProfile(null);
          setError(
            result.status === 401
              ? 'Bạn chưa đăng nhập. Hãy đăng nhập để xem hồ sơ.'
              : 'Không tải được hồ sơ. Vui lòng kiểm tra kết nối.',
          );
        }
      } catch {
        if (mounted) setError('Lỗi kết nối mạng. Vui lòng thử lại.');
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [refreshKey]);

  const chooseLanguage = useCallback(async (languageId: number) => {
    setIsSaving(true);
    setMessage(null);
    setError(null);
    try {
      const result = await profileApi.updateLanguage(languageId);
      if (result.ok && result.data) {
        setProfile(result.data);
        setMessage('Đã lưu ngôn ngữ ưa thích.');
      } else {
        setError(result.error || 'Không lưu được. Vui lòng thử lại.');
      }
    } catch {
      setError('Lỗi kết nối mạng. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  }, []);

  const retry = useCallback(() => setRefreshKey((key) => key + 1), []);

  return { profile, isLoading, isSaving, error, message, chooseLanguage, retry };
}
