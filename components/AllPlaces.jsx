import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { Toast } from './ToastManager';
import DatePickerModal from './DatePickerModal';
import ItemDetailModal from './ItemDetailModal';
import {
  STATUS_CONFIG,
  getCategoryConfig,
  getItemTitle,
  getItemImage,
  getItemSubtitle,
  computeItemProgress,
} from '../constants/bucketItems';
import {
  loadAllBucketItems,
  markBucketItemComplete,
  toggleBucketChecklistStep,
  deleteBucketItem,
  isSameBucketItem,
} from '../utils/bucketStorage';

const GREEN = '#0F6539';
const BG = '#F4F7F2';
const FILTERS = ['All', 'Completed', 'Planning', 'Wishlist'];

// ─── ITEM CARD ────────────────────────────────────────────────────────────────
const PlaceCard = ({ item, onPress }) => {
  const displayTitle = getItemTitle(item);
  const subtitle = getItemSubtitle(item);
  const displayImage = getItemImage(item);
  const category = getCategoryConfig(item.category);
  const displayStatus = item.status || 'Planning';
  const rawStyle = item.statusStyle || displayStatus.toLowerCase();
  const cfg = STATUS_CONFIG[rawStyle] || STATUS_CONFIG.planning;
  const displayProgress = computeItemProgress(item);
  const isCompleted = rawStyle === 'completed';

  return (
    <TouchableOpacity
      style={styles.placeCard}
      activeOpacity={0.82}
      onPress={() => onPress(item)}
    >
      <View style={styles.placeImageWrapper}>
        <Image source={{ uri: displayImage }} style={styles.placeImage} />
        <View style={[styles.statusPill, { backgroundColor: cfg.bg }]}>
          <Text style={[styles.statusPillText, { color: cfg.text }]}>{displayStatus}</Text>
        </View>
        <View style={styles.progressBarBg}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${displayProgress}%`, backgroundColor: isCompleted ? '#2A8B56' : '#80CAFF' },
            ]}
          />
        </View>
        {isCompleted && (
          <View style={styles.completedBadge}>
            <Text style={styles.completedBadgeIcon}>✓</Text>
          </View>
        )}
      </View>

      <View style={styles.placeInfo}>
        <View style={styles.placeTopMeta}>
          <Text style={[styles.catLabel, { color: category.color }]}>
            {category.icon} {category.label}
          </Text>
          {item.companions ? (
            <Text style={styles.companionText} numberOfLines={1}>
              👥 {item.companions}
            </Text>
          ) : null}
        </View>

        <Text style={styles.placeTitle} numberOfLines={1}>
          {displayTitle}
        </Text>

        {subtitle ? (
          <View style={styles.cityRow}>
            <Text style={styles.cityText} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>
        ) : null}

        <View style={styles.progressLabelRow}>
          <Text style={styles.progressLabelText}>Progress</Text>
          <Text style={styles.progressValueText}>{displayProgress}%</Text>
        </View>
      </View>
      <View style={styles.tapHint}>
        <Text style={styles.tapHintText}>›</Text>
      </View>
    </TouchableOpacity>
  );
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function AllPlaces() {
  const navigation = useNavigation();
  const route = useRoute();
  const {
    groupType = 'country',
    country,
    categoryId,
    title,
    places: initialPlaces = [],
  } = route.params || {};

  const heroTitle = title || country || 'Bucket List';

  const [places, setPlaces] = useState(initialPlaces);
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [targetPlaceForDate, setTargetPlaceForDate] = useState(null);

  const filterForGroup = useCallback(
    (all) => {
      if (groupType === 'category' && categoryId) {
        return all.filter((p) => getCategoryConfig(p.category).id === categoryId);
      }
      if (country) {
        return all.filter((p) => (p.country || '').trim() === country);
      }
      return all;
    },
    [groupType, categoryId, country],
  );

  useFocusEffect(
    useCallback(() => {
      const loadFresh = async () => {
        try {
          const all = await loadAllBucketItems();
          setPlaces(filterForGroup(all));
        } catch (e) {
          console.error('AllPlaces: failed to reload', e);
        }
      };
      loadFresh();
    }, [filterForGroup]),
  );

  const filtered =
    activeFilter === 'All'
      ? places
      : places.filter(
          (p) => (p.status || 'Planning').toLowerCase() === activeFilter.toLowerCase(),
        );

  const heroCover = getItemImage(
    places.find((p) => p.image || p.photoUrl) || places[0],
  );

  const completedCount = places.filter(
    (p) => (p.status || '').toLowerCase() === 'completed',
  ).length;

  const handlePlacePress = (item) => {
    setSelectedPlace(item);
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setSelectedPlace(null);
  };

  const handleEditPlace = (place) => {
    setModalVisible(false);
    setSelectedPlace(null);
    navigation.navigate('AddPlace', { placeToEdit: place });
  };

  const handleOpenDatePicker = (place) => {
    setTargetPlaceForDate(place);
    setDatePickerVisible(true);
  };

  const handleMarkComplete = async (place, customDate = null) => {
    try {
      const { all, item: refreshed, completionIso } = await markBucketItemComplete(
        place,
        customDate,
      );
      const freshGroup = filterForGroup(all);
      setPlaces(freshGroup);
      if (refreshed) setSelectedPlace(refreshed);

      const dateStr = new Date(completionIso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      Toast.show({
        type: 'success',
        text1: '🎉 Completed!',
        text2: `"${getItemTitle(place)}" completed on ${dateStr}!`,
      });
    } catch (e) {
      console.error('Failed to mark complete', e);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Could not update status. Please try again.',
      });
    }
  };

  const handleToggleChecklistStep = async (place, stepIdOrIndex) => {
    try {
      const { all, item: refreshed } = await toggleBucketChecklistStep(place, stepIdOrIndex);
      setPlaces(filterForGroup(all));
      if (refreshed) setSelectedPlace(refreshed);
    } catch (_e) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Could not update checklist.' });
    }
  };

  const handleDeletePlace = async (place) => {
    try {
      const all = await deleteBucketItem(place);
      const nextPlaces = filterForGroup(all);
      setPlaces(nextPlaces);
      if (selectedPlace && isSameBucketItem(selectedPlace, place)) {
        handleCloseModal();
      }
      Toast.show({
        type: 'success',
        text1: 'Deleted',
        text2: `"${getItemTitle(place)}" removed.`,
      });
    } catch (_e) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Could not delete item.' });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* ── HERO BANNER */}
      <View style={styles.hero}>
        <Image source={{ uri: heroCover }} style={styles.heroImage} />
        <View style={styles.heroOverlay} />
        <TouchableOpacity style={styles.backBtn} activeOpacity={0.8} onPress={() => navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.heroContent}>
          <Text style={styles.heroCountry}>{heroTitle}</Text>
          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNumber}>{places.length}</Text>
              <Text style={styles.heroStatLabel}>Items</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNumber}>{completedCount}</Text>
              <Text style={styles.heroStatLabel}>Completed</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNumber}>
                {places.length > 0 ? Math.round((completedCount / places.length) * 100) : 0}%
              </Text>
              <Text style={styles.heroStatLabel}>Done</Text>
            </View>
          </View>
        </View>
      </View>

      {/* ── FILTER PILLS */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterPill, activeFilter === f && styles.filterPillActive]}
            activeOpacity={0.75}
            onPress={() => setActiveFilter(f)}
          >
            <Text style={[styles.filterPillText, activeFilter === f && styles.filterPillTextActive]}>
              {f}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── ITEMS LIST */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🗺️</Text>
            <Text style={styles.emptyText}>No {activeFilter} items yet</Text>
          </View>
        ) : (
          filtered.map((item, idx) => (
            <PlaceCard key={item.id || `place-${idx}`} item={item} onPress={handlePlacePress} />
          ))
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      <ItemDetailModal
        visible={modalVisible}
        place={selectedPlace}
        onClose={handleCloseModal}
        onMarkComplete={handleMarkComplete}
        onOpenDatePicker={handleOpenDatePicker}
        onEdit={handleEditPlace}
        onToggleChecklistStep={handleToggleChecklistStep}
        onDelete={handleDeletePlace}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },

  hero: { height: 260, position: 'relative' },
  heroImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  heroOverlay: { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.52)' },
  backBtn: {
    position: 'absolute', top: 52, left: 20,
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
  },
  backIcon: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  heroContent: { position: 'absolute', bottom: 24, left: 24, right: 24 },
  heroCountry: {
    fontSize: 32, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5,
    marginBottom: 16, textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6,
  },
  heroStats: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 16,
    paddingVertical: 12, paddingHorizontal: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  heroStat: { flex: 1, alignItems: 'center' },
  heroStatNumber: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  heroStatLabel: { fontSize: 11, color: 'rgba(255,255,255,0.75)', fontWeight: '600', marginTop: 2 },
  heroStatDivider: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.25)' },

  filterRow: { flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 14, gap: 8 },
  filterPill: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20, backgroundColor: '#E8EDE5' },
  filterPillActive: { backgroundColor: GREEN },
  filterPillText: { fontSize: 13, fontWeight: '600', color: '#555' },
  filterPillTextActive: { color: '#FFFFFF' },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, gap: 14 },

  placeCard: {
    backgroundColor: '#FFFFFF', borderRadius: 20, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07, shadowRadius: 10, elevation: 3,
    flexDirection: 'row', height: 114, alignItems: 'center',
  },
  placeImageWrapper: { width: 110, height: '100%', position: 'relative' },
  placeImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  statusPill: {
    position: 'absolute', top: 8, left: 8,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
  },
  statusPillText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.2 },
  progressBarBg: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: 3, backgroundColor: 'rgba(0,0,0,0.2)',
  },
  progressBarFill: { height: '100%', borderRadius: 2 },
  completedBadge: {
    position: 'absolute', bottom: 8, right: 8,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: '#2A8B56', alignItems: 'center', justifyContent: 'center',
  },
  completedBadgeIcon: { color: '#FFF', fontSize: 12, fontWeight: '800' },

  placeInfo: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, justifyContent: 'space-between' },
  placeTopMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  catLabel: { fontSize: 10, fontWeight: '800' },
  companionText: { fontSize: 10, color: '#666', fontWeight: '600', maxWidth: 90 },
  placeTitle: { fontSize: 16, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.2 },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cityText: { fontSize: 12, color: '#777', fontWeight: '500' },
  progressLabelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressLabelText: { fontSize: 11, color: '#999', fontWeight: '600' },
  progressValueText: { fontSize: 13, color: GREEN, fontWeight: '800' },

  tapHint: { paddingRight: 14, alignItems: 'center', justifyContent: 'center' },
  tapHintText: { fontSize: 22, color: '#CCC', fontWeight: '300' },

  emptyState: { alignItems: 'center', marginTop: 60 },
  emptyIcon: { fontSize: 44, marginBottom: 12 },
  emptyText: { fontSize: 16, color: '#999', fontWeight: '500' },
});
