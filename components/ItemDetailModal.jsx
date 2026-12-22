import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  StyleSheet,
  Dimensions,
  Linking,
  Alert,
} from 'react-native';
import {
  STATUS_CONFIG,
  getCategoryConfig,
  getItemTitle,
  getItemImage,
  getItemLocationLabel,
  computeItemProgress,
  formatFriendlyDate,
  formatLongDate,
} from '../constants/bucketItems';

const { height: SCREEN_H } = Dimensions.get('window');
const GREEN = '#0F6539';

export default function ItemDetailModal({
  visible,
  place,
  onClose,
  onMarkComplete,
  onOpenDatePicker,
  onEdit,
  onToggleChecklistStep,
  onDelete,
}) {
  if (!place) return null;

  const displayTitle = getItemTitle(place);
  const displayImage = getItemImage(place);
  const locationLabel = getItemLocationLabel(place);
  const category = getCategoryConfig(place.category);
  const displayStatus = place.status || 'Planning';
  const rawStyle = place.statusStyle || displayStatus.toLowerCase();
  const cfg = STATUS_CONFIG[rawStyle] || STATUS_CONFIG.planning;
  const isCompleted = rawStyle === 'completed';
  const progress = computeItemProgress(place);
  const checklist = Array.isArray(place.checklist) ? place.checklist : [];
  const tags = Array.isArray(place.tags) ? place.tags : [];
  const notesText = place.description || place.notes || '';
  const completedDateLabel = place.completedAt ? formatLongDate(place.completedAt) : null;
  const targetDateLabel = place.targetDate ? formatFriendlyDate(place.targetDate) : '';
  const rating = Number(place.rating) || 0;

  const handleOpenMapOrSearch = () => {
    if (place.mapUrl && /^https?:\/\//i.test(place.mapUrl.trim())) {
      Linking.openURL(place.mapUrl.trim()).catch(() => {});
      return;
    }
    const searchQuery = [displayTitle, place.city, place.country].filter(Boolean).join(', ');
    if (searchQuery) {
      const url = `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;
      Linking.openURL(url).catch((err) =>
        console.error('Failed to open Google Search URL:', err),
      );
    }
  };

  const confirmDelete = () => {
    if (!onDelete) return;
    Alert.alert(
      'Delete item?',
      `Are you sure you want to remove "${displayTitle}" from your bucket list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(place),
        },
      ],
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <TouchableOpacity style={styles.backdropTouch} activeOpacity={1} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.dragHandle} />
          <TouchableOpacity style={styles.editBtn} onPress={() => onEdit?.(place)} activeOpacity={0.8}>
            <Text style={styles.editBtnText}>✏️ Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.closeBtnText}>✕</Text>
          </TouchableOpacity>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            bounces={false}
          >
            {/* ── HERO IMAGE */}
            <View style={styles.heroWrapper}>
              <Image source={{ uri: displayImage }} style={styles.heroImage} />
              <View style={styles.heroOverlay} />

              <View style={styles.heroTopBadges}>
                <View style={[styles.categoryBadge, { backgroundColor: category.bg }]}>
                  <Text style={[styles.categoryBadgeText, { color: category.color }]}>
                    {category.icon} {category.label}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
                  <Text style={[styles.statusBadgeText, { color: cfg.text }]}>{displayStatus}</Text>
                </View>
              </View>

              <View style={styles.heroTextWrap}>
                <Text style={styles.heroTitle}>{displayTitle}</Text>
                {locationLabel ? (
                  <View style={styles.heroCityRow}>
                    <Text style={styles.heroPin}>📍</Text>
                    <Text style={styles.heroCityText}>{locationLabel}</Text>
                  </View>
                ) : place.companions ? (
                  <View style={styles.heroCityRow}>
                    <Text style={styles.heroPin}>👥</Text>
                    <Text style={styles.heroCityText}>With {place.companions}</Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* ── STATS ROW */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{place.priority || 'Med'}</Text>
                <Text style={styles.statLabel}>Priority</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={[styles.statValue, { color: GREEN }]}>{progress}%</Text>
                <Text style={styles.statLabel}>Progress</Text>
              </View>
              {targetDateLabel ? (
                <>
                  <View style={styles.statDivider} />
                  <View style={styles.statBox}>
                    <Text style={styles.statValueSmall} numberOfLines={1}>
                      {targetDateLabel}
                    </Text>
                    <Text style={styles.statLabel}>Target</Text>
                  </View>
                </>
              ) : place.budget ? (
                <>
                  <View style={styles.statDivider} />
                  <View style={styles.statBox}>
                    <Text style={styles.statValueSmall} numberOfLines={1}>
                      {place.budget}
                    </Text>
                    <Text style={styles.statLabel}>Budget</Text>
                  </View>
                </>
              ) : null}
            </View>

            {/* ── COMPLETED DATE */}
            {isCompleted && completedDateLabel ? (
              <View style={styles.completedDateRow}>
                <Text style={styles.completedDateIcon}>🏅</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.completedDateLabel}>Completed on</Text>
                  <Text style={styles.completedDateValue}>{completedDateLabel}</Text>
                </View>
                {onOpenDatePicker && (
                  <TouchableOpacity
                    style={styles.changeDatePill}
                    activeOpacity={0.8}
                    onPress={() => onOpenDatePicker(place)}
                  >
                    <Text style={styles.changeDatePillText}>📅 Edit</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : null}

            {/* ── MORE DETAILS META CHIPS (Companions, Budget, Target Date, Tags) */}
            {(place.companions || place.budget || (targetDateLabel && place.budget) || tags.length > 0) ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>✨ Moment & Trip Details</Text>
                <View style={styles.metaGrid}>
                  {place.companions ? (
                    <View style={styles.metaCard}>
                      <Text style={styles.metaLabel}>With Whom</Text>
                      <Text style={styles.metaValue}>👥 {place.companions}</Text>
                    </View>
                  ) : null}
                  {targetDateLabel ? (
                    <View style={styles.metaCard}>
                      <Text style={styles.metaLabel}>Target Timeline</Text>
                      <Text style={styles.metaValue}>🗓️ {targetDateLabel}</Text>
                    </View>
                  ) : null}
                  {place.budget ? (
                    <View style={styles.metaCard}>
                      <Text style={styles.metaLabel}>Estimated Budget</Text>
                      <Text style={styles.metaValue}>💰 {place.budget}</Text>
                    </View>
                  ) : null}
                </View>

                {tags.length > 0 ? (
                  <View style={styles.tagsWrap}>
                    {tags.map((tag) => (
                      <View key={tag} style={styles.tagChip}>
                        <Text style={styles.tagChipText}>#{tag}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* ── SPECIAL MEMORY / HIGHLIGHT */}
            {(place.memory || rating > 0) ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>💖 Special Memory & Rating</Text>
                <View style={styles.memoryBox}>
                  {rating > 0 ? (
                    <Text style={styles.ratingStars}>
                      {'★'.repeat(rating)}
                      {'☆'.repeat(Math.max(0, 5 - rating))}
                      {'  '}
                      <Text style={styles.ratingNum}>{rating}/5</Text>
                    </Text>
                  ) : null}
                  {place.memory ? <Text style={styles.memoryText}>{place.memory}</Text> : null}
                </View>
              </View>
            ) : null}

            {/* ── CHECKLIST / MILESTONES */}
            {checklist.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.checklistHeader}>
                  <Text style={styles.sectionTitle}>☑️ Milestones & Steps</Text>
                  <Text style={styles.checklistCount}>
                    {checklist.filter((s) => s.done).length}/{checklist.length} done
                  </Text>
                </View>
                <View style={styles.checklistCard}>
                  {checklist.map((step, index) => (
                    <TouchableOpacity
                      key={step.id || `step-${index}`}
                      style={[
                        styles.checklistRow,
                        index < checklist.length - 1 && styles.checklistRowBorder,
                      ]}
                      activeOpacity={0.75}
                      onPress={() => onToggleChecklistStep?.(place, step.id || index)}
                    >
                      <View style={[styles.checkBox, step.done && styles.checkBoxDone]}>
                        {step.done && <Text style={styles.checkMark}>✓</Text>}
                      </View>
                      <Text style={[styles.checkText, step.done && styles.checkTextDone]}>
                        {step.text}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}

            {/* ── LOCATION INFO */}
            {(locationLabel || place.mapUrl) ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>📍 Location</Text>
                <TouchableOpacity
                  style={styles.locationCard}
                  activeOpacity={0.75}
                  onPress={handleOpenMapOrSearch}
                >
                  <Text style={styles.locationPin}>📍</Text>
                  <View style={styles.locationText}>
                    <Text style={styles.locationName}>{displayTitle}</Text>
                    {locationLabel ? (
                      <Text style={styles.locationCity}>{locationLabel}</Text>
                    ) : (
                      <Text style={styles.locationCity}>Open saved map link</Text>
                    )}
                  </View>
                  <Text style={styles.openLinkIcon}>
                    {place.mapUrl ? '🗺️' : '🔍'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {/* ── NOTES / STORY */}
            {notesText ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>🗒️ Story & Notes</Text>
                <View style={styles.notesBox}>
                  <Text style={styles.notesText}>{notesText}</Text>
                </View>
              </View>
            ) : null}

            {/* ── ACTION BUTTONS */}
            <View style={styles.actionRow}>
              {!isCompleted ? (
                <View style={styles.completeBtnGroup}>
                  <TouchableOpacity
                    style={styles.completeBtn}
                    activeOpacity={0.85}
                    onPress={() => onMarkComplete?.(place)}
                  >
                    <View style={styles.completeBtnIconWrap}>
                      <Text style={styles.completeBtnIcon}>✓</Text>
                    </View>
                    <Text style={styles.completeBtnText}>Mark Completed</Text>
                  </TouchableOpacity>

                  {onOpenDatePicker && (
                    <TouchableOpacity
                      style={styles.calendarBtn}
                      activeOpacity={0.85}
                      onPress={() => onOpenDatePicker(place)}
                    >
                      <Text style={styles.calendarBtnIcon}>📅</Text>
                      <Text style={styles.calendarBtnText}>Select Date</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                <View style={styles.alreadyCompletedRow}>
                  <View style={styles.alreadyCompleted}>
                    <Text style={styles.alreadyCompletedIcon}>🎉</Text>
                    <Text style={styles.alreadyCompletedText}>Completed</Text>
                  </View>
                  {onOpenDatePicker && (
                    <TouchableOpacity
                      style={styles.changeDateBtn}
                      activeOpacity={0.85}
                      onPress={() => onOpenDatePicker(place)}
                    >
                      <Text style={styles.changeDateBtnIcon}>📅</Text>
                      <Text style={styles.changeDateBtnText}>Change Date</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              <View style={styles.secondaryActions}>
                <TouchableOpacity
                  style={styles.editActionBtn}
                  activeOpacity={0.85}
                  onPress={() => onEdit?.(place)}
                >
                  <Text style={styles.editActionBtnIcon}>✏️</Text>
                  <Text style={styles.editActionBtnText}>Edit Details</Text>
                </TouchableOpacity>

                {onDelete && (
                  <TouchableOpacity
                    style={styles.deleteActionBtn}
                    activeOpacity={0.85}
                    onPress={confirmDelete}
                  >
                    <Text style={styles.deleteActionBtnText}>🗑</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <View style={{ height: 30 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  backdropTouch: { flex: 1 },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: SCREEN_H * 0.93,
    paddingTop: 14,
    overflow: 'hidden',
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D0D5CC',
    alignSelf: 'center',
    marginBottom: 6,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 18,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F0F0F0',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  closeBtnText: { fontSize: 14, color: '#555', fontWeight: '700' },
  editBtn: {
    position: 'absolute',
    top: 14,
    right: 60,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: '#EFF5EE',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    borderWidth: 1,
    borderColor: '#D2E5D8',
  },
  editBtnText: { fontSize: 13, color: GREEN, fontWeight: '700' },

  scrollContent: { paddingBottom: 20 },

  heroWrapper: { height: 210, position: 'relative' },
  heroImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  heroOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.46)',
  },
  heroTopBadges: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 8,
  },
  categoryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusBadgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  heroTextWrap: { position: 'absolute', bottom: 18, left: 20, right: 20 },
  heroTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
    marginBottom: 4,
  },
  heroCityRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroPin: { fontSize: 13 },
  heroCityText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
  },

  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  statBox: { flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  statValue: { fontSize: 16, fontWeight: '800', color: '#1A1A1A' },
  statValueSmall: { fontSize: 13, fontWeight: '800', color: '#1A1A1A' },
  statLabel: { fontSize: 11, color: '#999', fontWeight: '600' },
  statDivider: { width: 1, height: 34, backgroundColor: '#EBEBEB' },

  completedDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: 20,
    marginTop: 14,
    marginBottom: 2,
    backgroundColor: '#EBF7F1',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#B7E5CF',
  },
  completedDateIcon: { fontSize: 26 },
  completedDateLabel: { fontSize: 11, fontWeight: '700', color: '#2A8B56', marginBottom: 2 },
  completedDateValue: { fontSize: 14, fontWeight: '800', color: '#1A1A1A' },
  changeDatePill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#B7E5CF',
  },
  changeDatePillText: { fontSize: 12, fontWeight: '700', color: GREEN },

  section: { paddingHorizontal: 20, paddingTop: 18 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 10,
  },

  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metaCard: {
    backgroundColor: '#F6F9F4',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E5EDE0',
    minWidth: '46%',
    flexGrow: 1,
  },
  metaLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7A867C',
    marginBottom: 3,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  tagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  tagChip: {
    backgroundColor: '#EFF5EE',
    borderRadius: 16,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#D2E5D8',
  },
  tagChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: GREEN,
  },

  memoryBox: {
    backgroundColor: '#FDF2F8',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FBCFE8',
  },
  ratingStars: {
    fontSize: 17,
    color: '#F59E0B',
    marginBottom: 6,
  },
  ratingNum: {
    fontSize: 12,
    fontWeight: '800',
    color: '#9D174D',
  },
  memoryText: {
    fontSize: 14,
    color: '#4A1D34',
    lineHeight: 21,
    fontWeight: '500',
  },

  checklistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  checklistCount: {
    fontSize: 12,
    fontWeight: '800',
    color: GREEN,
    marginBottom: 10,
  },
  checklistCard: {
    backgroundColor: '#F8FAF7',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5EDE0',
    overflow: 'hidden',
  },
  checklistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  checklistRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#E9EFE6',
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#B8C5B9',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  checkBoxDone: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  checkText: {
    flex: 1,
    fontSize: 14,
    color: '#1A1A1A',
    fontWeight: '600',
  },
  checkTextDone: {
    textDecorationLine: 'line-through',
    color: '#889489',
  },

  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#F4F7F2',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5EDE0',
  },
  locationPin: { fontSize: 28 },
  locationText: { flex: 1 },
  locationName: { fontSize: 15, fontWeight: '800', color: '#1A1A1A', marginBottom: 3 },
  locationCity: { fontSize: 13, color: '#777', fontWeight: '500' },
  openLinkIcon: { fontSize: 16, color: GREEN, fontWeight: '700' },

  notesBox: {
    backgroundColor: '#F8FAF7',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5EDE0',
  },
  notesText: { fontSize: 14, color: '#555', lineHeight: 22, fontWeight: '500' },

  actionRow: { paddingHorizontal: 20, paddingTop: 22 },
  completeBtnGroup: { flexDirection: 'row', gap: 10 },
  completeBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GREEN,
    borderRadius: 18,
    paddingVertical: 14,
    gap: 6,
    shadowColor: GREEN,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  completeBtnIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeBtnIcon: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  completeBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },

  calendarBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EBF7F1',
    borderRadius: 18,
    paddingVertical: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: '#B7E5CF',
  },
  calendarBtnIcon: { fontSize: 16 },
  calendarBtnText: { color: GREEN, fontSize: 13, fontWeight: '800' },

  alreadyCompletedRow: { flexDirection: 'row', gap: 10 },
  alreadyCompleted: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EBF7F1',
    borderRadius: 18,
    paddingVertical: 14,
    gap: 8,
    borderWidth: 2,
    borderColor: '#2A8B56',
  },
  alreadyCompletedIcon: { fontSize: 18 },
  alreadyCompletedText: { color: '#2A8B56', fontSize: 14, fontWeight: '800' },

  changeDateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4F7F2',
    borderRadius: 18,
    paddingVertical: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: '#D2E5D8',
  },
  changeDateBtnIcon: { fontSize: 15 },
  changeDateBtnText: { color: '#444444', fontSize: 13, fontWeight: '800' },

  secondaryActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  editActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF5EE',
    borderRadius: 18,
    paddingVertical: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: '#D2E5D8',
  },
  editActionBtnIcon: { fontSize: 16 },
  editActionBtnText: { color: GREEN, fontSize: 15, fontWeight: '800' },
  deleteActionBtn: {
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  deleteActionBtnText: {
    fontSize: 18,
  },
});
