import React, { useState, useCallback } from 'react';
import BottomNavBar from '../../components/BottomNavBar';
import ItemDetailModal from '../../components/ItemDetailModal';
import DatePickerModal from '../../components/DatePickerModal';
import { Toast } from '../../components/ToastManager';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  CATEGORIES,
  getCategoryConfig,
  getItemTitle,
  getItemImage,
  getItemSubtitle,
  computeItemProgress,
} from '../../constants/bucketItems';
import {
  loadAllBucketItems,
  markBucketItemComplete,
  toggleBucketChecklistStep,
  deleteBucketItem,
} from '../../utils/bucketStorage';

const GREEN = '#0F6539';
const BG = '#F4F7F2';

const formatCompletedDate = (iso) => {
  if (!iso) return 'Completed';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Completed';
    return `Completed ${d.toLocaleString('en-US', { month: 'short', year: 'numeric' })}`;
  } catch {
    return 'Completed';
  }
};

const statusStyle = (status = '') => {
  const s = status.toLowerCase();
  if (s === 'completed') return { bg: '#D1FAE5', text: '#065F46' };
  if (s === 'planning') return { bg: '#E1F0FF', text: '#0056B3' };
  if (s === 'wishlist') return { bg: '#EAEAEA', text: '#555555' };
  return { bg: '#EAEAEA', text: '#555555' };
};

// ─── COMPLETED CARD ───────────────────────────────────────────────────────────
const CompletedCard = ({ item, onPress }) => {
  const name = getItemTitle(item);
  const subtitle = getItemSubtitle(item);
  const image = getItemImage(item);
  const category = getCategoryConfig(item.category);
  const dateLabel = formatCompletedDate(item.completedAt || item.createdAt);

  return (
    <TouchableOpacity
      style={styles.completedCardContainer}
      activeOpacity={0.85}
      onPress={() => onPress(item)}
    >
      <View style={styles.completedCard}>
        <Image source={{ uri: image }} style={styles.completedCardImage} />
        <View style={styles.completedCardOverlay} />

        <View style={styles.completedTopRow}>
          <View style={[styles.catBadgeSmall, { backgroundColor: category.bg }]}>
            <Text style={[styles.catBadgeSmallText, { color: category.color }]}>
              {category.icon} {category.label}
            </Text>
          </View>
          <View style={styles.checkCircle}>
            <Text style={styles.checkMark}>✓</Text>
          </View>
        </View>

        <View style={styles.completedCardInfo}>
          <Text style={styles.completedCountry} numberOfLines={1}>{subtitle}</Text>
          <Text style={styles.completedName} numberOfLines={2}>{name}</Text>
        </View>
      </View>
      <Text style={styles.completedDate}>{dateLabel}</Text>
    </TouchableOpacity>
  );
};

// ─── UPCOMING LIST ITEM ───────────────────────────────────────────────────────
const UpcomingItem = ({ item, onPress }) => {
  const name = getItemTitle(item);
  const subtitle = getItemSubtitle(item);
  const image = getItemImage(item);
  const category = getCategoryConfig(item.category);
  const status = (item.status || 'Planning').toUpperCase();
  const badge = statusStyle(item.status);
  const checklistCount = Array.isArray(item.checklist) ? item.checklist.length : 0;
  const progress = computeItemProgress(item);

  return (
    <TouchableOpacity
      style={styles.upcomingItem}
      activeOpacity={0.85}
      onPress={() => onPress(item)}
    >
      <Image source={{ uri: image }} style={styles.upcomingThumb} />
      <View style={styles.upcomingInfo}>
        <View style={styles.upcomingTopRow}>
          <View style={styles.upcomingTitleBlock}>
            <View style={styles.upcomingMetaRow}>
              <Text style={styles.upcomingCategoryText}>
                {category.icon} {category.label}
              </Text>
              {subtitle && subtitle !== category.label ? (
                <Text style={styles.upcomingCountry} numberOfLines={1}>
                  · {subtitle}
                </Text>
              ) : null}
            </View>
            <Text style={styles.upcomingName} numberOfLines={2}>{name}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusText, { color: badge.text }]}>{status}</Text>
          </View>
        </View>

        {(item.companions || checklistCount > 0) && (
          <View style={styles.upcomingFooter}>
            {item.companions ? (
              <Text style={styles.upcomingMiniChip}>👥 {item.companions}</Text>
            ) : null}
            {checklistCount > 0 ? (
              <Text style={styles.upcomingMiniChip}>☑️ {progress}% done</Text>
            ) : null}
          </View>
        )}
      </View>
    </TouchableOpacity>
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
  const [activeCategoryFilter, setActiveCategoryFilter] = useState('all');
  const [allPlaces, setAllPlaces] = useState([]);

  // Modal state
  const [selectedItem, setSelectedItem] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [targetPlaceForDate, setTargetPlaceForDate] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const items = await loadAllBucketItems();
      setAllPlaces(items);
    } catch (e) {
      console.error('Home: failed to load places', e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const search = searchText.trim().toLowerCase();

  const matchesFilters = (p) => {
    const matchesCat =
      activeCategoryFilter === 'all' ||
      getCategoryConfig(p.category).id === activeCategoryFilter;
    if (!matchesCat) return false;
    if (!search) return true;
    const haystack = [
      getItemTitle(p),
      p.country,
      p.city,
      p.companions,
      p.description,
      p.notes,
      ...(Array.isArray(p.tags) ? p.tags : []),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(search);
  };

  const allCompleted = allPlaces.filter((p) => (p.status || '').toLowerCase() === 'completed');
  const allUpcoming = allPlaces.filter((p) => (p.status || '').toLowerCase() !== 'completed');

  const filteredCompleted = allCompleted
    .filter(matchesFilters)
    .slice(-(search ? 20 : 6))
    .reverse();

  const filteredUpcoming = allUpcoming
    .filter(matchesFilters)
    .slice(0, search ? 20 : 6);

  const handleOpenItem = (item) => {
    setSelectedItem(item);
    setDetailModalVisible(true);
  };

  const handleCloseDetail = () => {
    setDetailModalVisible(false);
    setSelectedItem(null);
  };

  const handleEditItem = (item) => {
    setDetailModalVisible(false);
    setSelectedItem(null);
    navigation.navigate('AddPlace', { placeToEdit: item });
  };

  const handleMarkComplete = async (item, customDate = null) => {
    try {
      const { all, item: refreshed, completionIso } = await markBucketItemComplete(item, customDate);
      setAllPlaces(all);
      if (refreshed) setSelectedItem(refreshed);
      const dateStr = new Date(completionIso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      Toast.show({
        type: 'success',
        text1: '🎉 Completed!',
        text2: `"${getItemTitle(item)}" completed on ${dateStr}!`,
      });
    } catch (_e) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Could not update status.' });
    }
  };

  const handleToggleChecklistStep = async (item, stepIdOrIndex) => {
    try {
      const { all, item: refreshed } = await toggleBucketChecklistStep(item, stepIdOrIndex);
      setAllPlaces(all);
      if (refreshed) setSelectedItem(refreshed);
    } catch (_e) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Could not update step.' });
    }
  };

  const handleDeleteItem = async (item) => {
    try {
      const updated = await deleteBucketItem(item);
      setAllPlaces(updated);
      handleCloseDetail();
      Toast.show({
        type: 'success',
        text1: 'Deleted',
        text2: `"${getItemTitle(item)}" removed.`,
      });
    } catch (_e) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Could not delete item.' });
    }
  };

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
        <View style={styles.statsBadge}>
          <Text style={styles.statsBadgeText}>
            {allPlaces.length} items · {allCompleted.length} ✓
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
            <Text style={styles.heroTitle}>Places &amp;{'\n'}Special Moments</Text>
          </View>
          <View style={styles.searchBarWrapper}>
            <View style={styles.searchBar}>
              <Text style={styles.searchBarIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search places, moments, people..."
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

        {/* ── CATEGORY FILTER PILLS */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryFilterRow}
        >
          <TouchableOpacity
            style={[styles.catChip, activeCategoryFilter === 'all' && styles.catChipActive]}
            onPress={() => setActiveCategoryFilter('all')}
          >
            <Text
              style={[
                styles.catChipText,
                activeCategoryFilter === 'all' && styles.catChipTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>
          {CATEGORIES.map((cat) => {
            const active = activeCategoryFilter === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => setActiveCategoryFilter(cat.id)}
              >
                <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                  {cat.icon} {cat.pluralLabel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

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
            text={search ? 'No matches found' : 'Mark places or moments as completed to see them here'}
          />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.completedScroll}
            contentContainerStyle={styles.completedScrollContent}
          >
            {filteredCompleted.map((item, idx) => (
              <CompletedCard
                key={item.id || `completed-${idx}`}
                item={item}
                onPress={handleOpenItem}
              />
            ))}
          </ScrollView>
        )}

        {/* ── UPCOMING BUCKET LISTS */}
        <View style={[styles.sectionHeader, { marginTop: 28 }]}>
          <Text style={styles.sectionTitle}>Upcoming Bucket Lists</Text>
          <TouchableOpacity activeOpacity={0.7} onPress={() => navigation.navigate('Lists')}>
            <Text style={styles.refineText}>See All</Text>
          </TouchableOpacity>
        </View>

        {filteredUpcoming.length === 0 ? (
          <EmptyRow
            emoji="✨"
            text={search ? 'No matches found' : 'Tap + to add a place, special moment, or life goal'}
          />
        ) : (
          <View style={styles.upcomingList}>
            {filteredUpcoming.map((item, idx) => (
              <UpcomingItem
                key={item.id || `upcoming-${idx}`}
                item={item}
                onPress={handleOpenItem}
              />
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

      <ItemDetailModal
        visible={detailModalVisible}
        place={selectedItem}
        onClose={handleCloseDetail}
        onMarkComplete={handleMarkComplete}
        onOpenDatePicker={(item) => {
          setTargetPlaceForDate(item);
          setDatePickerVisible(true);
        }}
        onEdit={handleEditItem}
        onToggleChecklistStep={handleToggleChecklistStep}
        onDelete={handleDeleteItem}
      />

      <DatePickerModal
        visible={datePickerVisible}
        initialDate={targetPlaceForDate?.completedAt}
        onClose={() => setDatePickerVisible(false)}
        onConfirm={(date) => {
          setDatePickerVisible(false);
          if (targetPlaceForDate) handleMarkComplete(targetPlaceForDate, date);
        }}
      />

      <BottomNavBar activeTab={activeNav} onTabPress={setActiveNav} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },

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

  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 16 },

  heroContainer: { height: 268, overflow: 'hidden', position: 'relative', backgroundColor: BG },
  collageContainer: { flexDirection: 'row', gap: 8, paddingHorizontal: 8, height: '100%', opacity: 0.8 },
  collageStrip: { flex: 1, height: '110%', borderRadius: 40 },
  heroBottomFade: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: 120, backgroundColor: BG, opacity: 0.85,
  },
  heroContent: { position: 'absolute', top: 36, left: 16, right: 16, alignItems: 'center' },
  heroTitle: {
    fontSize: 38, fontWeight: '900', color: '#1A1A1A',
    lineHeight: 42, textAlign: 'center', letterSpacing: -1,
  },

  searchBarWrapper: { position: 'absolute', bottom: 20, left: 24, right: 24 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 30, paddingHorizontal: 16, paddingVertical: 13,
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08, shadowRadius: 16, elevation: 8, gap: 10,
  },
  searchBarIcon: { fontSize: 18, color: '#666' },
  searchInput: { flex: 1, fontSize: 15, color: '#1A1A1A', padding: 0 },
  clearBtn: { fontSize: 14, color: '#999', fontWeight: '700', paddingHorizontal: 2 },

  categoryFilterRow: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 8,
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E8EDE5',
  },
  catChipActive: {
    backgroundColor: GREEN,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4A5568',
  },
  catChipTextActive: {
    color: '#FFFFFF',
  },

  sectionHeader: {
    flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between',
    paddingHorizontal: 20, marginTop: 16, marginBottom: 14,
  },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.3 },
  viewAllText: { fontSize: 13, color: GREEN, fontWeight: '700' },
  refineText: { fontSize: 13, color: GREEN, fontWeight: '700' },

  emptyRow: {
    alignItems: 'center', paddingVertical: 24, paddingHorizontal: 20,
    marginHorizontal: 20, backgroundColor: '#FFFFFF',
    borderRadius: 20, gap: 8,
    borderWidth: 1, borderColor: '#EBEBEB',
  },
  emptyRowIcon: { fontSize: 32 },
  emptyRowText: { fontSize: 13, color: '#999', fontWeight: '500', textAlign: 'center' },

  completedScroll: { paddingLeft: 20 },
  completedScrollContent: { paddingRight: 20, gap: 16 },

  completedCardContainer: { width: 220 },
  completedCard: { width: '100%', height: 146, borderRadius: 20, overflow: 'hidden', position: 'relative', marginBottom: 8 },
  completedCardImage: { width: '100%', height: '100%', position: 'absolute', resizeMode: 'cover' },
  completedCardOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '58%', backgroundColor: 'rgba(0,0,0,0.45)' },
  completedTopRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  catBadgeSmallText: {
    fontSize: 10,
    fontWeight: '800',
  },
  checkCircle: { width: 26, height: 26, borderRadius: 13, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' },
  checkMark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  completedCardInfo: { position: 'absolute', bottom: 12, left: 14, right: 14 },
  completedCountry: { fontSize: 11, color: 'rgba(255,255,255,0.9)', fontWeight: '700', marginBottom: 2 },
  completedName: { fontSize: 16, fontWeight: '800', color: '#FFFFFF', lineHeight: 20 },
  completedDate: { fontSize: 12, color: '#777', fontWeight: '600', marginLeft: 2 },

  upcomingList: { paddingHorizontal: 20, gap: 14 },
  upcomingItem: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 22, padding: 10, alignItems: 'center' },
  upcomingThumb: { width: 80, height: 80, borderRadius: 18, resizeMode: 'cover' },
  upcomingInfo: { flex: 1, paddingLeft: 14, paddingRight: 6, justifyContent: 'center' },
  upcomingTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  upcomingTitleBlock: { flex: 1, paddingRight: 8 },
  upcomingMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 },
  upcomingCategoryText: { fontSize: 11, color: GREEN, fontWeight: '800' },
  upcomingCountry: { fontSize: 11, color: '#888', fontWeight: '600', flexShrink: 1 },
  upcomingName: { fontSize: 15, fontWeight: '800', color: '#1A1A1A', lineHeight: 20 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  statusText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  upcomingFooter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  upcomingMiniChip: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
    backgroundColor: '#F3F6F2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },

  fab: {
    position: 'absolute', bottom: 80, right: 24,
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#E57373', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#E57373', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45, shadowRadius: 10, elevation: 8, zIndex: 100,
  },
  fabIcon: { color: '#FFFFFF', fontSize: 30, fontWeight: '300', lineHeight: 34, marginTop: -2 },
});
