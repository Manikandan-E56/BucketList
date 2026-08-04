import React, { useState, useCallback } from 'react';
import BottomNavBar from '../../components/BottomNavBar';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  StatusBar,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');
const GREEN = '#0F6539';
const BG = '#F4F7F2';

// ─── HELPERS ──────────────────────────────────────────────────────────────────

/** Format an ISO date string → "Completed Aug 2023" */
const formatCompletedDate = (iso) => {
  if (!iso) return 'Completed';
  try {
    const d = new Date(iso);
    return `Completed ${d.toLocaleString('en-US', { month: 'short', year: 'numeric' })}`;
  } catch {
    return 'Completed';
  }
};

/** Map status string to a badge color pair */
const statusStyle = (status = '') => {
  const s = status.toLowerCase();
  if (s === 'completed') return { bg: '#D1FAE5', text: '#065F46' };
  if (s === 'planning')  return { bg: '#E1F0FF', text: '#0056B3' };
  if (s === 'wishlist')  return { bg: '#EAEAEA', text: '#555555' };
  return { bg: '#EAEAEA', text: '#555555' };
};

// ─── COMPLETED CARD ───────────────────────────────────────────────────────────
const CompletedCard = ({ item }) => {
  const name   = item.title || item.destinationName || 'Unknown';
  const country = item.country || '';
  const image   = item.image || item.photoUrl ||
    'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=500&q=80';
  const dateLabel = formatCompletedDate(item.createdAt || item.completedAt);

  return (
    <View style={styles.completedCardContainer}>
      <View style={styles.completedCard}>
        <Image source={{ uri: image }} style={styles.completedCardImage} />
        <View style={styles.completedCardOverlay} />

        {/* Check badge — always shown for completed */}
        <View style={styles.completedBadgeRow}>
          <View style={styles.checkCircle}>
            <Text style={styles.checkMark}>✓</Text>
          </View>
        </View>

        <View style={styles.completedCardInfo}>
          <Text style={styles.completedCountry}>{country}</Text>
          <Text style={styles.completedName} numberOfLines={2}>{name}</Text>
        </View>
      </View>
      <Text style={styles.completedDate}>{dateLabel}</Text>
    </View>
  );
};

// ─── UPCOMING LIST ITEM ───────────────────────────────────────────────────────
const UpcomingItem = ({ item }) => {
  const name    = item.title || item.destinationName || 'Unknown';
  const country = item.country || '';
  const image   = item.image || item.photoUrl ||
    'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=200&q=80';
  const progress = (item.progress ?? 0) / 100;         // stored as 0-100, display as 0-1
  const status   = (item.status || 'Planning').toUpperCase();
  const badge    = statusStyle(item.status);

  return (
    <View style={styles.upcomingItem}>
      <Image source={{ uri: image }} style={styles.upcomingThumb} />
      <View style={styles.upcomingInfo}>
        <View style={styles.upcomingTopRow}>
          <View style={styles.upcomingTitleBlock}>
            <Text style={styles.upcomingCountry}>{country}</Text>
            <Text style={styles.upcomingName} numberOfLines={2}>{name}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusText, { color: badge.text }]}>{status}</Text>
          </View>
        </View>
        <View style={styles.progressRow}>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
          <Text style={styles.progressPct}>{Math.round(progress * 100)}%</Text>
        </View>
      </View>
    </View>
  );
};

// ─── EMPTY STATE ──────────────────────────────────────────────────────────────
const EmptyRow = ({ emoji, text }) => (
  <View style={styles.emptyRow}>
    <Text style={styles.emptyRowIcon}>{emoji}</Text>
    <Text style={styles.emptyRowText}>{text}</Text>
  </View>
);

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function Home() {
  const navigation = useNavigation();
  const [activeNav, setActiveNav] = useState('home');
  const [searchText, setSearchText] = useState('');
  const [allPlaces, setAllPlaces] = useState([]);

  // Reload from AsyncStorage every time screen is focused
  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        try {
          const stored = await AsyncStorage.getItem('@bucketlist_destinations');
          setAllPlaces(stored ? JSON.parse(stored) : []);
        } catch (e) {
          console.error('Home: failed to load places', e);
        }
      };
      load();
    }, []),
  );

  // ── Derive sections
  const completed = allPlaces
    .filter((p) => (p.status || '').toLowerCase() === 'completed')
    .slice(-6)          // last 6, most recently added
    .reverse();

  const upcoming = allPlaces
    .filter((p) => (p.status || '').toLowerCase() !== 'completed')
    .slice(0, 5);

  // ── Search filter (applies to both sections when text is entered)
  const search = searchText.trim().toLowerCase();
  const filteredCompleted = search
    ? completed.filter(
        (p) =>
          (p.title || p.destinationName || '').toLowerCase().includes(search) ||
          (p.country || '').toLowerCase().includes(search),
      )
    : completed;

  const filteredUpcoming = search
    ? upcoming.filter(
        (p) =>
          (p.title || p.destinationName || '').toLowerCase().includes(search) ||
          (p.country || '').toLowerCase().includes(search),
      )
    : upcoming;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      {/* ── TOP HEADER */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoIcon}>🧭</Text>
          </View>
          <Text style={styles.headerTitle}>Bucket List</Text>
        </View>
        {/* Live stats badge */}
        <View style={styles.statsBadge}>
          <Text style={styles.statsBadgeText}>
            {allPlaces.length} places · {completed.length} ✓
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* ── HERO */}
        <View style={styles.heroContainer}>
          <View style={styles.collageContainer}>
            <Image source={{ uri: 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=200&h=600&fit=crop' }} style={styles.collageStrip} />
            <Image source={{ uri: 'https://images.unsplash.com/photo-1444465693019-aa0b6392460d?w=200&h=600&fit=crop' }} style={[styles.collageStrip, { marginTop: 20 }]} />
            <Image source={{ uri: 'https://images.unsplash.com/photo-1498623116890-37e912163d5d?w=200&h=600&fit=crop' }} style={[styles.collageStrip, { marginTop: -20 }]} />
            <Image source={{ uri: 'https://images.unsplash.com/photo-1473448912268-2022ce9509d8?w=200&h=600&fit=crop' }} style={[styles.collageStrip, { marginTop: 10 }]} />
          </View>
          <View style={styles.heroBottomFade} />
          <View style={styles.heroContent}>
            <Text style={styles.heroTitle}>Where will you{'\n'}go next?</Text>
          </View>
          <View style={styles.searchBarWrapper}>
            <View style={styles.searchBar}>
              <Text style={styles.searchBarIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search places..."
                placeholderTextColor="#666"
                value={searchText}
                onChangeText={setSearchText}
              />
              {searchText.length > 0 && (
                <TouchableOpacity onPress={() => setSearchText('')}>
                  <Text style={styles.clearBtn}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        {/* ── RECENT COMPLETED */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Completed</Text>
          <TouchableOpacity activeOpacity={0.7} onPress={() => navigation.navigate('Lists')}>
            <Text style={styles.viewAllText}>View All</Text>
          </TouchableOpacity>
        </View>

        {filteredCompleted.length === 0 ? (
          <EmptyRow
            emoji="🏅"
            text={search ? 'No matches found' : 'Mark places as completed to see them here'}
          />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.completedScroll}
            contentContainerStyle={styles.completedScrollContent}
          >
            {filteredCompleted.map((item, idx) => (
              <TouchableOpacity key={item.id || `completed-${idx}`} activeOpacity={0.85}>
                <CompletedCard item={item} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* ── UPCOMING BUCKET LISTS */}
        <View style={[styles.sectionHeader, { marginTop: 32 }]}>
          <Text style={styles.sectionTitle}>Upcoming Bucket Lists</Text>
          <TouchableOpacity activeOpacity={0.7} onPress={() => navigation.navigate('Lists')}>
            <Text style={styles.refineText}>See All</Text>
          </TouchableOpacity>
        </View>

        {filteredUpcoming.length === 0 ? (
          <EmptyRow
            emoji="🗺️"
            text={search ? 'No matches found' : 'Add places to your bucket list to see them here'}
          />
        ) : (
          <View style={styles.upcomingList}>
            {filteredUpcoming.map((item, idx) => (
              <TouchableOpacity key={item.id || `upcoming-${idx}`} activeOpacity={0.85}>
                <UpcomingItem item={item} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── FLOATING ACTION BUTTON */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('AddPlace')}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>

      {/* ── BOTTOM NAV BAR */}
      <BottomNavBar activeTab={activeNav} onTabPress={setActiveNav} />
    </SafeAreaView>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const GREEN_LIGHT = '#0F6539';

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },

  // HEADER
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: BG,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoCircle: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center',
  },
  logoIcon: { fontSize: 14 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: GREEN, letterSpacing: -0.5 },
  statsBadge: {
    backgroundColor: '#E8F0E9', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  statsBadgeText: { fontSize: 11, fontWeight: '700', color: GREEN },

  // SCROLL
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 16 },

  // HERO
  heroContainer: { height: 280, overflow: 'hidden', position: 'relative', backgroundColor: BG },
  collageContainer: { flexDirection: 'row', gap: 8, paddingHorizontal: 8, height: '100%', opacity: 0.8 },
  collageStrip: { flex: 1, height: '110%', borderRadius: 40 },
  heroBottomFade: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: 120, backgroundColor: BG, opacity: 0.85,
  },
  heroContent: { position: 'absolute', top: 40, left: 16, right: 16, alignItems: 'center' },
  heroTitle: { fontSize: 42, fontWeight: '900', color: '#1A1A1A', lineHeight: 46, textAlign: 'center', letterSpacing: -1 },

  // SEARCH BAR
  searchBarWrapper: { position: 'absolute', bottom: 24, left: 32, right: 32 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 30, paddingHorizontal: 16, paddingVertical: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08, shadowRadius: 16, elevation: 8, gap: 12,
  },
  searchBarIcon: { fontSize: 18, color: '#666' },
  searchInput: { flex: 1, fontSize: 16, color: '#1A1A1A', padding: 0 },
  clearBtn: { fontSize: 14, color: '#999', fontWeight: '700', paddingHorizontal: 2 },

  // SECTION HEADER
  sectionHeader: {
    flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between',
    paddingHorizontal: 20, marginTop: 20, marginBottom: 16,
  },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.3 },
  viewAllText: { fontSize: 13, color: GREEN, fontWeight: '700' },
  refineText:  { fontSize: 13, color: GREEN, fontWeight: '700' },

  // EMPTY STATE
  emptyRow: {
    alignItems: 'center', paddingVertical: 24, paddingHorizontal: 20,
    marginHorizontal: 20, backgroundColor: '#FFFFFF',
    borderRadius: 20, gap: 8,
    borderWidth: 1, borderColor: '#EBEBEB',
  },
  emptyRowIcon: { fontSize: 32 },
  emptyRowText: { fontSize: 13, color: '#999', fontWeight: '500', textAlign: 'center' },

  // COMPLETED HORIZONTAL SCROLL
  completedScroll: { paddingLeft: 20 },
  completedScrollContent: { paddingRight: 20, gap: 16 },

  // COMPLETED CARD
  completedCardContainer: { width: 220 },
  completedCard: { width: '100%', height: 140, borderRadius: 20, overflow: 'hidden', position: 'relative', marginBottom: 8 },
  completedCardImage: { width: '100%', height: '100%', position: 'absolute', resizeMode: 'cover' },
  completedCardOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%', backgroundColor: 'rgba(0,0,0,0.4)' },
  completedBadgeRow: { position: 'absolute', top: 12, right: 12, alignItems: 'flex-end' },
  checkCircle: { width: 26, height: 26, borderRadius: 13, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' },
  checkMark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  completedCardInfo: { position: 'absolute', bottom: 12, left: 14, right: 14 },
  completedCountry: { fontSize: 11, color: 'rgba(255,255,255,0.9)', fontWeight: '700', marginBottom: 2 },
  completedName: { fontSize: 16, fontWeight: '800', color: '#FFFFFF', lineHeight: 20 },
  completedDate: { fontSize: 12, color: '#777', fontWeight: '600', marginLeft: 2 },

  // UPCOMING LIST
  upcomingList: { paddingHorizontal: 20, gap: 16 },
  upcomingItem: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 24, padding: 10, alignItems: 'center' },
  upcomingThumb: { width: 80, height: 80, borderRadius: 20, resizeMode: 'cover' },
  upcomingInfo: { flex: 1, paddingLeft: 16, paddingRight: 6, justifyContent: 'center' },
  upcomingTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  upcomingTitleBlock: { flex: 1, paddingRight: 8 },
  upcomingCountry: { fontSize: 12, color: '#888', fontWeight: '600', marginBottom: 2 },
  upcomingName: { fontSize: 15, fontWeight: '800', color: '#1A1A1A', lineHeight: 20 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  statusText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },

  // PROGRESS BAR
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  progressBg: { flex: 1, height: 5, backgroundColor: '#E0E0E0', borderRadius: 10, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: GREEN_LIGHT, borderRadius: 10 },
  progressPct: { fontSize: 11, color: '#757575', fontWeight: '600', minWidth: 28, textAlign: 'right' },

  // FAB
  fab: {
    position: 'absolute', bottom: 80, right: 24,
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#E57373', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#E57373', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45, shadowRadius: 10, elevation: 8, zIndex: 100,
  },
  fabIcon: { color: '#FFFFFF', fontSize: 30, fontWeight: '300', lineHeight: 34, marginTop: -2 },
});
