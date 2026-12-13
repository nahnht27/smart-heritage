import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArtifactCard } from '../components/artifact/artifact-card';
import { BeaconDiscoveryPanel } from '../components/beacon-discovery-panel';
import { AccountSection } from '../components/home/account-section';
import { QuickNavGrid } from '../components/home/quick-nav-grid';
import { SiteHero } from '../components/home/site-hero';
import { OfflinePanel } from '../components/offline-panel';
import { SectionHeader } from '../components/ui/section-header';
import { palette } from '../constants/palette';
import { useCurrentUser } from '../hooks/use-current-user';
import { useHomeContent } from '../hooks/use-home-content';

export default function HomeScreen() {
  const router = useRouter();
  const content = useHomeContent();
  const account = useCurrentUser();

  const openArtifact = (id: number, name?: string) =>
    router.push({
      pathname: '/artifact_detail',
      params: name ? { id: String(id), name } : { id: String(id) },
    });

  const handleLogout = async () => {
    await account.logout();
    router.replace('/');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <SiteHero
        site={content.site}
        isLoading={content.isLoading}
        error={content.error}
        onRetry={content.retry}
      />

      <BeaconDiscoveryPanel onOpenArtifact={(artifactId) => openArtifact(artifactId)} />
      <OfflinePanel />

      <SectionHeader title="Khám phá Di sản" subtitle="Các tính năng chính dành cho du khách" />
      <QuickNavGrid onNavigate={(href) => router.push(href)} />

      <SectionHeader title="Bảo vật Tiêu biểu" subtitle="Hiện vật nổi bật không nên bỏ lỡ" />
      <View style={styles.featuredList}>
        {content.featuredArtifacts.map((artifact) => (
          <ArtifactCard
            key={artifact.id}
            artifact={artifact}
            variant="featured"
            onPress={() => openArtifact(artifact.id, artifact.name)}
          />
        ))}
      </View>

      <AccountSection
        user={account.user}
        isLoading={account.isLoading}
        onLogout={handleLogout}
        onSignIn={() => router.replace('/')}
        onOpenProfile={() => router.push('/profile')}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.slate50 },
  scrollContent: { paddingBottom: 40 },
  featuredList: { paddingHorizontal: 16, gap: 12 },
});
