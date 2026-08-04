import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  StyleSheet,
  Dimensions,
  Modal,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const GREEN = '#0F6539';
const BG = '#F4F7F2';

const STATUS_CONFIG = {
  planning: { bg: '#80CAFF', text: '#004A8F', label: 'Planning' },
  completed: { bg: '#2A8B56', text: '#FFFFFF', label: 'Completed' },
  wishlist: { bg: '#EAEAEA', text: '#444444', label: 'Wishlist' },
};

const FILTERS = ['All', 'Completed', 'Planning', 'Wishlist'];



// ─── PLACE CARD ───────────────────────────────────────────────────────────────
const PlaceCard = ({ item, onPress }) => {
  const displayTitle = item.title || item.destinationName || 'Untitled';
  const displayCity = item.city || '';
  const displayImage =
    item.image ||
    item.photoUrl ||
    'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=600&q=80';
  const displayStatus = item.status || 'Planning';
  const rawStyle = item.statusStyle || displayStatus.toLowerCase();
  const cfg = STATUS_CONFIG[rawStyle] || STATUS_CONFIG.planning;
  const displayProgress =
    item.progress !== undefined ? item.progress : displayStatus === 'Completed' ? 100 : 0;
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
        <Text style={styles.placeTitle} numberOfLines={1}>{displayTitle}</Text>
        {displayCity ? (
          <View style={styles.cityRow}>
            <Text style={styles.cityPin}>📍</Text>
            <Text style={styles.cityText}>{displayCity}</Text>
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

// ─── PLACE DETAIL MODAL ───────────────────────────────────────────────────────

const PlaceDetailModal = ({ visible, place, onClose, onMarkComplete, onEdit }) => {
  if (!place) return null;

  const displayTitle = place.title || place.destinationName || 'Untitled';
  const displayCity = place.city || '';
  const displayImage =
    place.image ||
    place.photoUrl ||
    'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80';
  const displayStatus = place.status || 'Planning';
  const rawStyle = place.statusStyle || displayStatus.toLowerCase();
  const cfg = STATUS_CONFIG[rawStyle] || STATUS_CONFIG.planning;
  const isCompleted = rawStyle === 'completed';
  const displayProgress = place.progress !== undefined ? place.progress : isCompleted ? 100 : 0;

  // Format completion date if available
  const completedAt = place.completedAt || null;
  const completedDateLabel = completedAt
    ? new Date(completedAt).toLocaleDateString('en-US', {
        weekday: 'short', day: 'numeric', month: 'long', year: 'numeric',
      })
    : null;

  const handleOpenGoogleSearch = () => {
    const searchQuery = [displayTitle, displayCity, place.country].filter(Boolean).join(', ');
    if (searchQuery) {
      const url = `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;
      Linking.openURL(url).catch((err) =>
        console.error('Failed to open Google Search URL:', err)
      );
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={modalStyles.backdrop}>
        <TouchableOpacity style={modalStyles.backdropTouch} activeOpacity={1} onPress={onClose} />
        <View style={modalStyles.sheet}>
          <View style={modalStyles.dragHandle} />
          <TouchableOpacity style={modalStyles.editBtn} onPress={() => onEdit(place)} activeOpacity={0.8}>
            <Text style={modalStyles.editBtnText}>✏️ Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={modalStyles.closeBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={modalStyles.closeBtnText}>✕</Text>
          </TouchableOpacity>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={modalStyles.scrollContent}
            bounces={false}
          >
            {/* ── HERO IMAGE */}
            <View style={modalStyles.heroWrapper}>
              <Image source={{ uri: displayImage }} style={modalStyles.heroImage} />
              <View style={modalStyles.heroOverlay} />
              <View style={[modalStyles.statusBadge, { backgroundColor: cfg.bg }]}>
                <Text style={[modalStyles.statusBadgeText, { color: cfg.text }]}>{displayStatus}</Text>
              </View>
              <View style={modalStyles.heroTextWrap}>
                <Text style={modalStyles.heroTitle}>{displayTitle}</Text>
                {displayCity ? (
                  <View style={modalStyles.heroCityRow}>
                    <Text style={modalStyles.heroPin}>📍</Text>
                    <Text style={modalStyles.heroCityText}>
                      {displayCity}{place.country ? `, ${place.country}` : ''}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* ── STATS ROW */}
            <View style={modalStyles.statsRow}>
              <View style={modalStyles.statBox}>
                <Text style={modalStyles.statValue}>{displayProgress}%</Text>
                <Text style={modalStyles.statLabel}>Progress</Text>
              </View>
              <View style={modalStyles.statDivider} />
              <View style={modalStyles.statBox}>
                <View style={[modalStyles.statusChip, { backgroundColor: cfg.bg }]}>
                  <Text style={[modalStyles.statusChipText, { color: cfg.text }]}>{displayStatus}</Text>
                </View>
                <Text style={modalStyles.statLabel}>Status</Text>
              </View>
              {place.country ? (
                <>
                  <View style={modalStyles.statDivider} />
                  <View style={modalStyles.statBox}>
                    <Text style={modalStyles.statValue}>🌏</Text>
                    <Text style={modalStyles.statLabel}>{place.country}</Text>
                  </View>
                </>
              ) : null}
            </View>

            {/* ── COMPLETED DATE (shown only when completed) */}
            {isCompleted && completedDateLabel ? (
              <View style={modalStyles.completedDateRow}>
                <Text style={modalStyles.completedDateIcon}>🏅</Text>
                <View>
                  <Text style={modalStyles.completedDateLabel}>Completed on</Text>
                  <Text style={modalStyles.completedDateValue}>{completedDateLabel}</Text>
                </View>
              </View>
            ) : null}

            {/* ── PROGRESS BAR */}
            <View style={modalStyles.progressSection}>
              <View style={modalStyles.progressHeader}>
                <Text style={modalStyles.progressLabel}>Completion Progress</Text>
                <Text style={modalStyles.progressValue}>{displayProgress}%</Text>
              </View>
              <View style={modalStyles.progressTrack}>
                <View
                  style={[
                    modalStyles.progressFill,
                    { width: `${displayProgress}%`, backgroundColor: isCompleted ? '#2A8B56' : '#4CA6E8' },
                  ]}
                />
              </View>
            </View>

            {/* ── LOCATION INFO */}
            <View style={modalStyles.locationSection}>
              <Text style={modalStyles.sectionTitle}>📍 Location</Text>
              <TouchableOpacity
                style={modalStyles.locationCard}
                activeOpacity={0.75}
                onPress={handleOpenGoogleSearch}
              >
                <Text style={modalStyles.locationPin}>📍</Text>
                <View style={modalStyles.locationText}>
                  <Text style={modalStyles.locationName}>{displayTitle}</Text>
                  {(displayCity || place.country) ? (
                    <Text style={modalStyles.locationCity}>
                      {[displayCity, place.country].filter(Boolean).join(', ')}
                    </Text>
                  ) : null}
                </View>
                <Text style={{ fontSize: 16, color: GREEN, fontWeight: '700' }}>🔍</Text>
              </TouchableOpacity>
            </View>

            {/* ── NOTES */}
            {place.notes ? (
              <View style={modalStyles.notesSection}>
                <Text style={modalStyles.sectionTitle}>🗒️ Notes</Text>
                <View style={modalStyles.notesBox}>
                  <Text style={modalStyles.notesText}>{place.notes}</Text>
                </View>
              </View>
            ) : null}

            {/* ── ACTION BUTTON */}
            <View style={modalStyles.actionRow}>
              {!isCompleted ? (
                <TouchableOpacity
                  style={modalStyles.completeBtn}
                  activeOpacity={0.85}
                  onPress={() => onMarkComplete(place)}
                >
                  <View style={modalStyles.completeBtnIconWrap}>
                    <Text style={modalStyles.completeBtnIcon}>✓</Text>
                  </View>
                  <Text style={modalStyles.completeBtnText}>Mark as Completed</Text>
                </TouchableOpacity>
              ) : (
                <View style={modalStyles.alreadyCompleted}>
                  <Text style={modalStyles.alreadyCompletedIcon}>🎉</Text>
                  <Text style={modalStyles.alreadyCompletedText}>Already Completed!</Text>
                </View>
              )}

              <TouchableOpacity
                style={modalStyles.editActionBtn}
                activeOpacity={0.85}
                onPress={() => onEdit(place)}
              >
                <Text style={modalStyles.editActionBtnIcon}>✏️</Text>
                <Text style={modalStyles.editActionBtnText}>Edit Details</Text>
              </TouchableOpacity>
            </View>

            <View style={{ height: 30 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function AllPlaces() {
  const navigation = useNavigation();
  const route = useRoute();
  const { country, places: initialPlaces = [] } = route.params || {};

  const [places, setPlaces] = useState(initialPlaces);
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Reload from AsyncStorage on focus
  useFocusEffect(
    useCallback(() => {
      const loadFresh = async () => {
        try {
          const stored = await AsyncStorage.getItem('@bucketlist_destinations');
          if (stored) {
            const all = JSON.parse(stored);
            const fresh = all.filter((p) => (p.country || '').trim() === country);
            if (fresh.length > 0) setPlaces(fresh);
          }
        } catch (e) {
          console.error('AllPlaces: failed to reload', e);
        }
      };
      loadFresh();
    }, [country]),
  );

  const filtered =
    activeFilter === 'All'
      ? places
      : places.filter(
          (p) => (p.status || 'Planning').toLowerCase() === activeFilter.toLowerCase(),
        );

  const heroCover =
    places.find((p) => p.image || p.photoUrl)?.image ||
    places.find((p) => p.image || p.photoUrl)?.photoUrl ||
    'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80';

  const completedCount = places.filter((p) => (p.status || '').toLowerCase() === 'completed').length;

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

  const handleMarkComplete = async (place) => {
    try {
      const stored = await AsyncStorage.getItem('@bucketlist_destinations');
      const all = stored ? JSON.parse(stored) : [];

      const updated = all.map((item) => {
        const sameId = item.id && place.id && item.id === place.id;
        const sameName =
          (item.title || item.destinationName || '') ===
          (place.title || place.destinationName || '');
        const sameCountry = (item.country || '') === (place.country || '');
        if (sameId || (sameName && sameCountry)) {
          return { ...item, status: 'Completed', statusStyle: 'completed', progress: 100, completedAt: new Date().toISOString() };
        }
        return item;
      });

      await AsyncStorage.setItem('@bucketlist_destinations', JSON.stringify(updated));

      const freshCountry = updated.filter((p) => (p.country || '').trim() === country);
      setPlaces(freshCountry);

      // Refresh selected place inside modal
      const freshSelected = freshCountry.find((p) => {
        const sameId = p.id && place.id && p.id === place.id;
        const sameName =
          (p.title || p.destinationName || '') === (place.title || place.destinationName || '');
        return sameId || sameName;
      });
      if (freshSelected) setSelectedPlace(freshSelected);

      Alert.alert(
        '🎉 Completed!',
        `"${place.title || place.destinationName}" has been marked as completed!`,
        [{ text: 'Awesome!', style: 'default' }],
      );
    } catch (e) {
      console.error('Failed to mark complete', e);
      Alert.alert('Error', 'Could not update status. Please try again.');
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
          <Text style={styles.heroCountry}>{country}</Text>
          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNumber}>{places.length}</Text>
              <Text style={styles.heroStatLabel}>Places</Text>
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

      {/* ── PLACES LIST */}
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🗺️</Text>
            <Text style={styles.emptyText}>No {activeFilter} places yet</Text>
          </View>
        ) : (
          filtered.map((item, idx) => (
            <PlaceCard key={item.id || `place-${idx}`} item={item} onPress={handlePlacePress} />
          ))
        )}
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ── DETAIL MODAL */}
      <PlaceDetailModal
        visible={modalVisible}
        place={selectedPlace}
        onClose={handleCloseModal}
        onMarkComplete={handleMarkComplete}
        onEdit={handleEditPlace}
      />
    </SafeAreaView>
  );
}

// ─── LIST STYLES ──────────────────────────────────────────────────────────────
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
    fontSize: 34, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5,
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
  scrollContent: { paddingHorizontal: 20, gap: 16 },

  placeCard: {
    backgroundColor: '#FFFFFF', borderRadius: 20, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07, shadowRadius: 10, elevation: 3,
    flexDirection: 'row', height: 110, alignItems: 'center',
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

  placeInfo: { flex: 1, paddingHorizontal: 16, paddingVertical: 14, justifyContent: 'space-between' },
  placeTitle: { fontSize: 16, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.2 },
  cityRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cityPin: { fontSize: 11 },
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

// ─── MODAL STYLES ─────────────────────────────────────────────────────────────
const modalStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  backdropTouch: { flex: 1 },
  sheet: {
    backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28,
    maxHeight: SCREEN_H * 0.93, paddingTop: 14, overflow: 'hidden',
  },
  dragHandle: {
    width: 40, height: 4, borderRadius: 2, backgroundColor: '#D0D5CC',
    alignSelf: 'center', marginBottom: 6,
  },
  closeBtn: {
    position: 'absolute', top: 14, right: 18, width: 34, height: 34,
    borderRadius: 17, backgroundColor: '#F0F0F0',
    alignItems: 'center', justifyContent: 'center', zIndex: 10,
  },
  closeBtnText: { fontSize: 14, color: '#555', fontWeight: '700' },
  editBtn: {
    position: 'absolute', top: 14, right: 60, height: 34,
    paddingHorizontal: 12, borderRadius: 17, backgroundColor: '#EFF5EE',
    alignItems: 'center', justifyContent: 'center', zIndex: 10,
    borderWidth: 1, borderColor: '#D2E5D8',
  },
  editBtnText: { fontSize: 13, color: GREEN, fontWeight: '700' },

  scrollContent: { paddingBottom: 20 },

  heroWrapper: { height: 200, position: 'relative' },
  heroImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  heroOverlay: { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)' },
  statusBadge: {
    position: 'absolute', top: 16, left: 16,
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12,
  },
  statusBadgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  heroTextWrap: { position: 'absolute', bottom: 18, left: 20, right: 20 },
  heroTitle: {
    fontSize: 26, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.4,
    textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6, marginBottom: 4,
  },
  heroCityRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroPin: { fontSize: 13 },
  heroCityText: { fontSize: 13, color: 'rgba(255,255,255,0.9)', fontWeight: '600' },

  statsRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    paddingHorizontal: 20, paddingVertical: 18,
    borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  statBox: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 16, fontWeight: '800', color: '#1A1A1A' },
  statLabel: { fontSize: 11, color: '#999', fontWeight: '600' },
  statDivider: { width: 1, height: 36, backgroundColor: '#EBEBEB' },
  statusChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusChipText: { fontSize: 11, fontWeight: '800' },

  completedDateRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    marginHorizontal: 20, marginTop: 14, marginBottom: 2,
    backgroundColor: '#EBF7F1', borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: '#B7E5CF',
  },
  completedDateIcon: { fontSize: 26 },
  completedDateLabel: { fontSize: 11, fontWeight: '700', color: '#2A8B56', marginBottom: 2 },
  completedDateValue: { fontSize: 14, fontWeight: '800', color: '#1A1A1A' },

  progressSection: {
    paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  progressLabel: { fontSize: 13, fontWeight: '700', color: '#444' },
  progressValue: { fontSize: 13, fontWeight: '800', color: GREEN },
  progressTrack: { height: 8, backgroundColor: '#EBEBEB', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },

  locationSection: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 4 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: '#1A1A1A', marginBottom: 12 },
  locationCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    backgroundColor: '#F4F7F2', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#E5EDE0',
  },
  locationPin: { fontSize: 28 },
  locationText: { flex: 1 },
  locationName: { fontSize: 15, fontWeight: '800', color: '#1A1A1A', marginBottom: 3 },
  locationCity: { fontSize: 13, color: '#777', fontWeight: '500' },


  notesSection: { paddingHorizontal: 20, paddingTop: 16 },
  notesBox: {
    backgroundColor: '#F8FAF7', borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: '#E5EDE0',
  },
  notesText: { fontSize: 14, color: '#555', lineHeight: 22, fontWeight: '500' },

  actionRow: { paddingHorizontal: 20, paddingTop: 20 },
  completeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: GREEN, borderRadius: 18, paddingVertical: 16, gap: 10,
    shadowColor: GREEN, shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3, shadowRadius: 12, elevation: 6,
  },
  completeBtnIconWrap: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  completeBtnIcon: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  completeBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', letterSpacing: 0.2 },
  alreadyCompleted: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#EBF7F1', borderRadius: 18, paddingVertical: 16, gap: 10,
    borderWidth: 2, borderColor: '#2A8B56',
  },
  alreadyCompletedIcon: { fontSize: 20 },
  alreadyCompletedText: { color: '#2A8B56', fontSize: 16, fontWeight: '800' },
  editActionBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#EFF5EE', borderRadius: 18, paddingVertical: 14, gap: 8,
    marginTop: 10, borderWidth: 1, borderColor: '#D2E5D8',
  },
  editActionBtnIcon: { fontSize: 16 },
  editActionBtnText: { color: GREEN, fontSize: 15, fontWeight: '800' },
});