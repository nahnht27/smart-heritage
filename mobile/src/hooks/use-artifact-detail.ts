import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';
import {
  heritageApi,
  isUsableMediaUrl,
  type Artifact,
  type Multimedia,
} from '../services/heritageApi';
import { interactionApi } from '../services/interactionApi';
import { visitorHistoryStorage } from '../services/visitorHistoryStorage';

/**
 * Loads one artifact and its multimedia, and records the visitor's
 * interactions with it (one VIEW per opened artifact, AUDIO_PLAY per play).
 */
export function useArtifactDetail(artifactId: string | undefined) {
  const [artifact, setArtifact] = useState<Artifact | null>(null);
  const [multimedia, setMultimedia] = useState<Multimedia[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isMultimediaLoading, setIsMultimediaLoading] = useState(false);
  const [multimediaError, setMultimediaError] = useState<string | null>(null);
  const [multimediaRefreshKey, setMultimediaRefreshKey] = useState(0);
  const [activeMediaId, setActiveMediaId] = useState<number | null>(null);
  const recordedArtifactId = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const loadArtifact = async () => {
      if (!artifactId) {
        setError('Không có mã hiện vật');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      setMultimedia([]);
      setMultimediaError(null);
      setActiveMediaId(null);
      try {
        const artifactResult = await heritageApi.getArtifactById(artifactId);
        if (!mounted) return;
        if (!artifactResult.ok || !artifactResult.data) {
          setError(artifactResult.error || 'Không tải được thông tin hiện vật');
          setIsLoading(false);
          return;
        }
        setArtifact(artifactResult.data);
      } catch {
        if (mounted) {
          setError('Lỗi kết nối mạng. Vui lòng thử lại.');
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    loadArtifact();
    return () => {
      mounted = false;
    };
  }, [artifactId, refreshKey]);

  useEffect(() => {
    let mounted = true;

    const loadMultimedia = async () => {
      if (!artifactId) {
        setMultimedia([]);
        setMultimediaError(null);
        setIsMultimediaLoading(false);
        setActiveMediaId(null);
        return;
      }

      setIsMultimediaLoading(true);
      setMultimediaError(null);
      setMultimedia([]);
      setActiveMediaId(null);

      try {
        const result = await heritageApi.getArtifactMultimedia(artifactId);
        if (!mounted) return;

        if (!result.ok || !result.data) {
          setMultimediaError(
            result.status === 404
              ? 'Không tìm thấy nội dung multimedia cho hiện vật này.'
              : 'Không tải được nội dung multimedia. Vui lòng kiểm tra kết nối và thử lại.',
          );
          return;
        }

        setMultimedia(result.data);
      } catch {
        if (mounted) {
          setMultimediaError('Lỗi kết nối mạng. Vui lòng thử lại.');
        }
      } finally {
        if (mounted) {
          setIsMultimediaLoading(false);
        }
      }
    };

    void loadMultimedia();

    return () => {
      mounted = false;
    };
  }, [artifactId, multimediaRefreshKey, refreshKey]);

  // One VIEW per opened artifact, however often the screen re-renders.
  useEffect(() => {
    if (!artifact) {
      return;
    }

    const currentArtifactId = String(artifact.id);
    if (recordedArtifactId.current === currentArtifactId) {
      return;
    }
    recordedArtifactId.current = currentArtifactId;

    const now = new Date().toISOString();
    void interactionApi.recordInteraction({
      eventId: Crypto.randomUUID(),
      artifactId: artifact.id,
      interactionType: 'VIEW',
      languageCode: 'vi',
      startedAt: now,
      interactedAt: now,
    });
    void visitorHistoryStorage.recordVisit({
      artifactId: artifact.id,
      artifactName: artifact.name,
      type: 'VIEW',
    });
  }, [artifact]);

  const recordAudioPlay = useCallback(() => {
    if (!artifact) {
      return;
    }

    const now = new Date().toISOString();
    void interactionApi.recordInteraction({
      eventId: Crypto.randomUUID(),
      artifactId: artifact.id,
      interactionType: 'AUDIO_PLAY',
      languageCode: 'vi',
      startedAt: now,
      interactedAt: now,
    });
  }, [artifact]);

  const activateMedia = useCallback((item: Multimedia) => {
    setActiveMediaId(item.id);
  }, []);

  const retry = useCallback(() => {
    setError(null);
    setIsLoading(true);
    setRefreshKey((key) => key + 1);
  }, []);

  const retryMultimedia = useCallback(() => {
    setMultimediaError(null);
    setMultimediaRefreshKey((key) => key + 1);
  }, []);

  const media = useMemo(
    () => ({
      images: multimedia.filter((m) => m.type === 'IMAGE' && isUsableMediaUrl(m.url)),
      audio: multimedia.filter((m) => m.type === 'AUDIO'),
      video: multimedia.filter((m) => m.type === 'VIDEO'),
      other: multimedia.filter((m) => m.type === 'UNKNOWN'),
    }),
    [multimedia],
  );

  return {
    artifact,
    media,
    isLoading,
    error,
    isMultimediaLoading,
    multimediaError,
    activeMediaId,
    activateMedia,
    recordAudioPlay,
    retry,
    retryMultimedia,
  };
}
