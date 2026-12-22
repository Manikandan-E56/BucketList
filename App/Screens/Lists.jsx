import React, { useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  StatusBar,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Toast } from '../../components/ToastManager';
import BottomNavBar from '../../components/BottomNavBar';
import {
  STORAGE_KEY,
  CATEGORIES,
  getCategoryConfig,
  getItemTitle,
  getItemImage,
} from '../../constants/bucketItems';

// ─── SEED DATA ────────────────────────────────────────────────────────────────
const BUCKET_LISTS = [
  {
    id: '1',
    category: 'place',
    title: 'Amalfi Coast',
    country: 'Italy',
    status: 'Planning',
    statusStyle: 'planning',
    progress: 40,
    image: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '2',
    category: 'place',
    title: 'Kyoto Temples',
    country: 'Japan',
    status: 'Completed',
    statusStyle: 'completed',
    progress: 100,
    image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '3',
    category: 'place',
    title: 'Santorini Views',
    country: 'Greece',
    status: 'Wishlist',
    statusStyle: 'wishlist',
    progress: 10,
    image: 'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: '4',
    category: 'moment',
    title: 'Watch the Northern Lights',
    country: 'Norway',
    city: 'Tromsø',
    companions: 'Partner',
    targetDate: 'Winter 2026',
    tags: ['Romantic', 'Once in a Lifetime'],
    status: 'Planning',
    statusStyle: 'planning',
    progress: 25,
    image: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=600&q=80',
  },
];

const GREEN = '#0F6539';
const RED = '#DC2626';
const BG = '#F4F7F2';

// ─── GROUPING HELPERS ─────────────────────────────────────────────────────────
const buildGroups = (items, groupMode) => {
  const map = {};

  items.forEach((item) => {
    const cat = getCategoryConfig(item.category);
    const countryName = (item.country || '').trim();

    if (groupMode === 'category' || !countryName) {
      const key = `cat:${cat.id}`;
      if (!map[key]) {
        map[key] = {
          key,
          groupType: 'category',
          categoryId: cat.id,
          title: `${cat.icon} ${cat.pluralLabel}`,
          subtitle: cat.label,
          places: [],
        };
      }
      map[key].places.push(item);
    } else {
      const key = `country:${countryName}`;
      if (!map[key]) {
        map[key] = {
          key,
          groupType: 'country',
          country: countryName,
          title: countryName,
          subtitle: 'Country',
          places: [],
        };
      }
      map[key].places.push(item);
    }
  });

  return Object.values(map)
    .map((group) => {
      const coverImage = getItemImage(
        group.places.find((p) => p.image || p.photoUrl) || group.places[0],
      );
      const completed = group.places.filter(
        (p) => (p.status || '').toLowerCase() === 'completed',
      ).length;
      return { ...group, coverImage, completed };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
};

// ─── GROUP CARD ───────────────────────────────────────────────────────────────
const GroupCard = ({ group, onPress, selectMode, selected, onToggleSelect }) => {
  const { key, title, places, coverImage, completed, groupType } = group;
  const pct = places.length > 0 ? Math.round((completed / places.length) * 100) : 0;
  const extraImages = places
    .filter((p) => p.image || p.photoUrl)
    .slice(1, 4)
    .map((p) => p.image || p.photoUrl);

  const handlePress = () => {
    if (selectMode) onToggleSelect(key);
    else onPress();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      style={[styles.countryCard, selected && styles.countryCardSelected]}
      onPress={handlePress}
      onLongPress={() => {
        if (!selectMode) onToggleSelect(key);
      }}
      delayLongPress={400}
    >
      <Image source={{ uri: coverImage }} style={styles.countryCardImage} />
      <View style={styles.cardOverlayTop} />
      <View style={styles.cardOverlayBottom} />

      {selectMode && (
        <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
          {selected && <Text style={styles.checkboxTick}>✓</Text>}
        </View>
      )}

      {selected && <View style={styles.selectedTint} />}

      <View style={styles.countBadge}>
        <Text style={styles.countBadgeText}>
          {places.length} {places.length === 1 ? 'item' : 'items'}
        </Text>
      </View>

      <View style={styles.countryCardContent}>
        {extraImages.length > 0 && (
          <View style={styles.thumbRow}>
            {extraImages.map((uri, i) => (
              <Image
                key={i}
                source={{ uri }}
                style={[
                  styles.thumb,
                  { marginLeft: i === 0 ? 0 : -10, zIndex: extraImages.length - i },
                ]}
              />
            ))}
          </View>
        )}
        <Text style={styles.countryName}>{title}</Text>
        <View style={styles.progressRow}>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${pct}%` }]} />
          </View>
          <Text style={styles.progressPct}>{pct}%</Text>
        </View>
        <Text style={styles.completedLabel}>
          {completed}/{places.length} completed ·{' '}
          {selectMode
            ? selected
              ? '✓ Selected'
              : 'Tap to select'
            : groupType === 'category'
              ? 'Tap to view items →'
              : 'Tap to explore →'}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function Lists() {
  const navigation = useNavigation();
  const [activeNav, setActiveNav] = useState('lists');
  const [search, setSearch] = useState('');
  const [bucketLists, setBucketLists] = useState([]);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedKeys, setSelectedKeys] = useState(new Set());
  const [activeFilter, setActiveFilter] = useState('All');
  const [activeCategory, setActiveCategory] = useState('all');
  const [groupMode, setGroupMode] = useState('country'); // 'country' | 'category'

  const loadBucketLists = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setBucketLists(JSON.parse(stored));
      } else {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(BUCKET_LISTS));
        setBucketLists(BUCKET_LISTS);
      }
    } catch (e) {
      console.error('Failed to load bucket lists', e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadBucketLists();
    }, [loadBucketLists]),
  );

  const filteredItems = bucketLists.filter((item) => {
    const q = search.toLowerCase();
    const matchesSearch =
      getItemTitle(item).toLowerCase().includes(q) ||
      (item.country || '').toLowerCase().includes(q) ||
      (item.city || '').toLowerCase().includes(q) ||
      (item.companions || '').toLowerCase().includes(q);
    const status = (item.status || '').toLowerCase();
    const matchesFilter =
      activeFilter === 'All' ||
      (activeFilter === 'Completed' && status === 'completed') ||
      (activeFilter === 'Upcoming' && status !== 'completed');
    const matchesCat =
      activeCategory === 'all' || getCategoryConfig(item.category).id === activeCategory;
    return matchesSearch && matchesFilter && matchesCat;
  });

  const groups = buildGroups(filteredItems, groupMode);

  const toggleSelectMode = () => {
    setSelectMode((v) => {
      if (v) setSelectedKeys(new Set());
      return !v;
    });
  };

  const toggleSelect = (key) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectAll = () => {
    setSelectedKeys(new Set(groups.map((g) => g.key)));
  };

  const clearSelection = () => setSelectedKeys(new Set());

  const handleDeleteSelected = () => {
    if (selectedKeys.size === 0) return;
    const selectedGroups = groups.filter((g) => selectedKeys.has(g.key));
    const itemIdsToDelete = new Set();
    selectedGroups.forEach((g) => {
      g.places.forEach((p) => {
        itemIdsToDelete.add(p.id || `${getItemTitle(p)}::${p.country || ''}`);
      });
    });

    Alert.alert(
      `Delete ${selectedGroups.length} ${selectedGroups.length === 1 ? 'group' : 'groups'}?`,
      `This will permanently remove ${itemIdsToDelete.size} item(s) from:\n${selectedGroups
        .map((g) => `• ${g.title}`)
        .join('\n')}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: `Delete (${itemIdsToDelete.size})`,
          style: 'destructive',
          onPress: async () => {
            try {
              const remaining = bucketLists.filter(
                (item) =>
                  !itemIdsToDelete.has(item.id || `${getItemTitle(item)}::${item.country || ''}`),
              );
              await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
              setBucketLists(remaining);
              setSelectedKeys(new Set());
              setSelectMode(false);
              Toast.show({
                type: 'success',
                text1: 'Deleted',
                text2: `Successfully removed ${itemIdsToDelete.size} item(s).`,
              });
            } catch (_e) {
              Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Could not delete. Please try again.',
              });
            }
          },
        },
      ],
    );
  };

  const handleGroupPress = (group) =>
    navigation.navigate('AllPlaces', {
      groupType: group.groupType,
      country: group.country || null,
      categoryId: group.categoryId || null,
      title: group.title,
      places: group.places,
    });

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      {/* ── HEADER */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.logoIcon}>🧭</Text>
          <Text style={styles.headerTitle}>Bucket List</Text>
        </View>
        <View style={styles.headerRight}>
          {selectMode && selectedKeys.size > 0 && (
            <TouchableOpacity onPress={clearSelection} style={styles.clearSelBtn}>
              <Text style={styles.clearSelText}>Clear</Text>
            </TouchableOpacity>
          )}
          {selectMode && (
            <TouchableOpacity onPress={selectAll} style={styles.selectAllBtn}>
              <Text style={styles.selectAllText}>All</Text>
            </TouchableOpacity>
          )}
          {groups.length > 0 && (
            <TouchableOpacity
              style={[styles.editBtn, selectMode && styles.editBtnActive]}
              activeOpacity={0.8}
              onPress={toggleSelectMode}
            >
              <Text style={[styles.editBtnText, selectMode && styles.editBtnTextActive]}>
                {selectMode ? 'Done' : 'Select'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {selectMode && (
        <View style={styles.selectHintBar}>
          <Text style={styles.selectHintText}>
            {selectedKeys.size === 0
              ? 'Tap cards or long-press to select'
              : `${selectedKeys.size} ${selectedKeys.size === 1 ? 'group' : 'groups'} selected`}
          </Text>
        </View>
      )}

      {/* ── SEARCH + ADD */}
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search places, moments, people..."
            placeholderTextColor="#777"
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={styles.addButton}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('AddPlace')}
        >
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      {/* ── CATEGORY FILTER CHIPS */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.catFilterScroll}
        contentContainerStyle={styles.catFilterContent}
      >
        <TouchableOpacity
          style={[styles.catPill, activeCategory === 'all' && styles.catPillActive]}
          onPress={() => setActiveCategory('all')}
        >
          <Text style={[styles.catPillText, activeCategory === 'all' && styles.catPillTextActive]}>
            All Types
          </Text>
        </TouchableOpacity>
        {CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              style={[styles.catPill, active && styles.catPillActive]}
              onPress={() => setActiveCategory(cat.id)}
            >
              <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                {cat.icon} {cat.pluralLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* ── STATUS FILTER + GROUP TOGGLE */}
      <View style={styles.filterRow}>
        {['All', 'Completed', 'Upcoming'].map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterPill, activeFilter === f && styles.filterPillActive]}
            activeOpacity={0.75}
            onPress={() => setActiveFilter(f)}
          >
            <Text style={[styles.filterPillText, activeFilter === f && styles.filterPillTextActive]}>
              {f === 'Completed' ? '✅ ' : f === 'Upcoming' ? '🗓️ ' : ''}
              {f}
            </Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={styles.groupToggleBtn}
          activeOpacity={0.8}
          onPress={() => setGroupMode((m) => (m === 'country' ? 'category' : 'country'))}
        >
          <Text style={styles.groupToggleText}>
            {groupMode === 'country' ? '🌍 Country' : '✨ Category'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── GROUP CARDS SCROLL */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        style={styles.scrollView}
      >
        {groups.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🗺️</Text>
            <Text style={styles.emptyText}>No bucket list items found</Text>
            <Text style={styles.emptyHint}>
              Tap + to add a place, special moment, adventure, or life goal
            </Text>
          </View>
        ) : (
          groups.map((group) => (
            <GroupCard
              key={group.key}
              group={group}
              selectMode={selectMode}
              selected={selectedKeys.has(group.key)}
              onPress={() => handleGroupPress(group)}
              onToggleSelect={toggleSelect}
            />
          ))
        )}
        {selectMode && <View style={{ height: 90 }} />}
      </ScrollView>

      {selectMode && (
        <View style={styles.actionBar}>
          <View>
            <Text style={styles.actionBarCount}>
              {selectedKeys.size > 0 ? `${selectedKeys.size} selected` : 'None selected'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.deleteBtn, selectedKeys.size === 0 && styles.deleteBtnDisabled]}
            activeOpacity={selectedKeys.size > 0 ? 0.85 : 1}
            onPress={handleDeleteSelected}
          >
            {selectedKeys.size > 0 && (
              <View style={styles.deleteBtnBadge}>
                <Text style={styles.deleteBtnBadgeText}>{selectedKeys.size}</Text>
              </View>
            )}
            <Text
              style={[
                styles.deleteBtnText,
                selectedKeys.size === 0 && styles.deleteBtnTextDisabled,
              ]}
            >
              🗑 Delete Selected
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <BottomNavBar activeTab={activeNav} onTabPress={setActiveNav} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 12, backgroundColor: BG,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoIcon: { fontSize: 20 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: GREEN, letterSpacing: -0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  editBtn: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
    backgroundColor: '#E8EDE5', borderWidth: 1, borderColor: '#D0D6CB',
  },
  editBtnActive: { backgroundColor: '#1A1A1A', borderColor: '#1A1A1A' },
  editBtnText: { fontSize: 13, fontWeight: '700', color: '#444' },
  editBtnTextActive: { color: '#FFFFFF' },

  clearSelBtn: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    backgroundColor: '#FEE2E2', borderWidth: 1, borderColor: '#FECACA',
  },
  clearSelText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },

  selectAllBtn: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    backgroundColor: '#E8F4FF', borderWidth: 1, borderColor: '#BFDBFE',
  },
  selectAllText: { fontSize: 12, fontWeight: '700', color: '#1D4ED8' },

  selectHintBar: {
    marginHorizontal: 20, marginBottom: 8, paddingVertical: 10, paddingHorizontal: 16,
    backgroundColor: '#1A1A1A', borderRadius: 14, alignItems: 'center',
  },
  selectHintText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },

  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, marginBottom: 12, gap: 12,
  },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#EEF1EB', borderRadius: 16,
    paddingHorizontal: 16, paddingVertical: 12, gap: 8,
  },
  searchIcon: { fontSize: 16, color: '#666' },
  searchInput: { flex: 1, fontSize: 15, color: '#1A1A1A', padding: 0 },
  clearBtn: { fontSize: 14, color: '#999', fontWeight: '700', paddingHorizontal: 4 },
  addButton: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center',
  },
  addButtonText: { color: '#FFFFFF', fontSize: 26, fontWeight: '400', marginTop: -2 },

  catFilterScroll: { flexGrow: 0, marginBottom: 10 },
  catFilterContent: { paddingHorizontal: 20, gap: 8 },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#EAEFE7',
  },
  catPillActive: { backgroundColor: '#1A1A1A' },
  catPillText: { fontSize: 12, fontWeight: '700', color: '#555' },
  catPillTextActive: { color: '#FFFFFF' },

  filterRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingBottom: 14, gap: 8,
  },
  filterPill: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
    backgroundColor: '#E8EDE5', borderWidth: 1, borderColor: '#D5DAD1',
  },
  filterPillActive: { backgroundColor: GREEN, borderColor: GREEN },
  filterPillText: { fontSize: 12, fontWeight: '700', color: '#555' },
  filterPillTextActive: { color: '#FFFFFF' },
  groupToggleBtn: {
    marginLeft: 'auto',
    backgroundColor: '#E8F4EC',
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#B7E5CF',
  },
  groupToggleText: { fontSize: 11, fontWeight: '800', color: GREEN },

  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 110, gap: 20 },

  countryCard: {
    height: 240, borderRadius: 28, overflow: 'hidden', backgroundColor: '#ccc',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14, shadowRadius: 18, elevation: 6,
  },
  countryCardSelected: {
    borderWidth: 3, borderColor: RED,
    shadowColor: RED, shadowOpacity: 0.3,
  },
  countryCardImage: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    width: '100%', height: '100%', resizeMode: 'cover',
  },
  cardOverlayTop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  cardOverlayBottom: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: '70%', backgroundColor: 'rgba(0,0,0,0.58)',
  },
  selectedTint: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(220,38,38,0.18)',
  },

  checkbox: {
    position: 'absolute', top: 16, left: 16,
    width: 28, height: 28, borderRadius: 14,
    borderWidth: 2.5, borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center', zIndex: 10,
  },
  checkboxSelected: { backgroundColor: RED, borderColor: RED },
  checkboxTick: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },

  countBadge: {
    position: 'absolute', top: 16, right: 16,
    backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 5,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)',
  },
  countBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  countryCardContent: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingBottom: 18,
  },
  thumbRow: { flexDirection: 'row', marginBottom: 10 },
  thumb: {
    width: 32, height: 32, borderRadius: 10,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)',
  },
  countryName: {
    fontSize: 28, fontWeight: '900', color: '#FFFFFF',
    letterSpacing: -0.5, marginBottom: 10,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6,
  },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  progressBarBg: {
    flex: 1, height: 5, backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 3, overflow: 'hidden',
  },
  progressBarFill: { height: '100%', backgroundColor: '#9EF5B1', borderRadius: 3 },
  progressPct: { color: '#9EF5B1', fontSize: 13, fontWeight: '800', minWidth: 36, textAlign: 'right' },
  completedLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '600' },

  actionBar: {
    position: 'absolute', bottom: 80, left: 20, right: 20,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#1A1A1A', borderRadius: 22,
    paddingVertical: 14, paddingHorizontal: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25, shadowRadius: 20, elevation: 12,
  },
  actionBarCount: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '700' },
  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: RED, borderRadius: 14,
    paddingVertical: 10, paddingHorizontal: 18,
  },
  deleteBtnDisabled: { backgroundColor: '#555' },
  deleteBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  deleteBtnTextDisabled: { color: 'rgba(255,255,255,0.4)' },
  deleteBtnBadge: {
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center', justifyContent: 'center',
  },
  deleteBtnBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },

  emptyState: { alignItems: 'center', marginTop: 80 },
  emptyIcon: { fontSize: 44, marginBottom: 14 },
  emptyText: { color: '#555', fontSize: 17, fontWeight: '700', marginBottom: 6 },
  emptyHint: { color: '#999', fontSize: 14, fontWeight: '500', textAlign: 'center', paddingHorizontal: 30 },
});
