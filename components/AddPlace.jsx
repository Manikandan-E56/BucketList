import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  StatusBar,
  Linking,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { WebView } from 'react-native-webview';
import { Toast } from './ToastManager';
import DatePickerModal from './DatePickerModal';
import {
  CATEGORIES,
  COMPANION_PRESETS,
  TIMELINE_PRESETS,
  VIBE_TAGS,
  QUICK_COVERS,
  getCategoryConfig,
  computeItemProgress,
  formatFriendlyDate,
} from '../constants/bucketItems';
import {
  loadAllBucketItems,
  saveAllBucketItems,
  isSameBucketItem,
} from '../utils/bucketStorage';

const GREEN = '#0F6539';
const BG = '#F4F7F2';
const INPUT_BG = '#EFF3EF';

const POPULAR_COUNTRIES = [
  'Indonesia', 'Japan', 'France', 'Italy', 'USA',
  'Spain', 'Thailand', 'Vietnam', 'India', 'Australia',
  'Greece', 'Switzerland', 'Norway', 'Iceland',
];
const POPULAR_CITIES = [
  'Uluwatu', 'Bali', 'Tokyo', 'Kyoto', 'Paris',
  'Rome', 'New York', 'Barcelona', 'Bangkok', 'Sydney',
  'Mumbai', 'Santorini', 'Tromsø', 'Reykjavik',
];

export default function AddPlace() {
  const navigation = useNavigation();
  const route = useRoute();
  const placeToEdit = route.params?.placeToEdit || route.params?.place || null;
  const isEditing = Boolean(placeToEdit);

  const initialCat = getCategoryConfig(placeToEdit?.category).id;

  const [category, setCategory] = useState(initialCat);
  const [destinationName, setDestinationName] = useState(
    placeToEdit?.destinationName || placeToEdit?.title || '',
  );
  const [description, setDescription] = useState(
    placeToEdit?.description || placeToEdit?.notes || '',
  );
  const [country, setCountry] = useState(placeToEdit?.country || '');
  const [city, setCity] = useState(placeToEdit?.city || '');
  const [photoUrl, setPhotoUrl] = useState(
    placeToEdit?.photoUrl || placeToEdit?.image || '',
  );
  const [mapUrl, setMapUrl] = useState(placeToEdit?.mapUrl || '');
  const [priority, setPriority] = useState(placeToEdit?.priority || 'Med');
  const [status, setStatus] = useState(placeToEdit?.status || 'Planning');

  // Rich detail fields
  const [companions, setCompanions] = useState(placeToEdit?.companions || '');
  const [targetDate, setTargetDate] = useState(placeToEdit?.targetDate || '');
  const [budget, setBudget] = useState(placeToEdit?.budget || '');
  const [tags, setTags] = useState(Array.isArray(placeToEdit?.tags) ? placeToEdit.tags : []);
  const [checklist, setChecklist] = useState(
    Array.isArray(placeToEdit?.checklist) ? placeToEdit.checklist : [],
  );
  const [newStepText, setNewStepText] = useState('');
  const [memory, setMemory] = useState(placeToEdit?.memory || '');
  const [rating, setRating] = useState(Number(placeToEdit?.rating) || 0);
  const [completedAt, setCompletedAt] = useState(placeToEdit?.completedAt || null);

  // Picker & autocomplete UI state
  const [showCountrySuggestions, setShowCountrySuggestions] = useState(false);
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [datePickerTarget, setDatePickerTarget] = useState(null); // 'target' | 'completed' | null

  const activeCategory = getCategoryConfig(category);
  const coverSuggestions = QUICK_COVERS[category] || QUICK_COVERS.place;

  const filteredCountries = POPULAR_COUNTRIES.filter((c) =>
    c.toLowerCase().includes(country.toLowerCase()),
  );
  const filteredCities = POPULAR_CITIES.filter((c) =>
    c.toLowerCase().includes(city.toLowerCase()),
  );

  const toggleTag = (tag) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleAddChecklistStep = () => {
    const trimmed = newStepText.trim();
    if (!trimmed) return;
    setChecklist((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: trimmed, done: false },
    ]);
    setNewStepText('');
  };

  const handleToggleStep = (id) => {
    setChecklist((prev) =>
      prev.map((step) => (step.id === id ? { ...step, done: !step.done } : step)),
    );
  };

  const handleRemoveStep = (id) => {
    setChecklist((prev) => prev.filter((step) => step.id !== id));
  };

  const handleStatusSelect = (nextStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'Completed' && !completedAt) {
      setCompletedAt(new Date().toISOString());
    }
  };

  const handleConfirmDate = (date) => {
    const iso = new Date(date).toISOString();
    if (datePickerTarget === 'target') {
      setTargetDate(iso);
    } else if (datePickerTarget === 'completed') {
      setCompletedAt(iso);
    }
    setDatePickerTarget(null);
  };

  const handleSave = async () => {
    if (!destinationName.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: `${activeCategory.titleLabel} is required.`,
      });
      return;
    }

    try {
      let destinations = await loadAllBucketItems();
      const finalStatus = status || 'Planning';
      const normalizedStatusStyle = finalStatus.toLowerCase();
      const finalCompletedAt =
        normalizedStatusStyle === 'completed'
          ? completedAt || placeToEdit?.completedAt || new Date().toISOString()
          : null;

      const basePayload = {
        category,
        destinationName: destinationName.trim(),
        title: destinationName.trim(),
        description: description.trim(),
        notes: description.trim(),
        country: country.trim(),
        city: city.trim(),
        photoUrl: photoUrl.trim(),
        image: photoUrl.trim(),
        mapUrl: mapUrl.trim(),
        priority,
        status: finalStatus,
        statusStyle: normalizedStatusStyle,
        companions: companions.trim(),
        targetDate: targetDate.trim(),
        budget: budget.trim(),
        tags,
        checklist,
        memory: memory.trim(),
        rating,
        completedAt: finalCompletedAt,
      };
      basePayload.progress = computeItemProgress({
        ...basePayload,
        progress: placeToEdit?.progress,
      });

      if (isEditing) {
        let updatedCount = 0;
        destinations = destinations.map((item) => {
          if (isSameBucketItem(item, placeToEdit)) {
            updatedCount++;
            return {
              ...item,
              ...basePayload,
              updatedAt: new Date().toISOString(),
            };
          }
          return item;
        });

        if (updatedCount === 0) {
          destinations.push({
            id: placeToEdit.id || Date.now().toString(),
            ...basePayload,
            createdAt: placeToEdit.createdAt || new Date().toISOString(),
          });
        }
      } else {
        destinations.push({
          id: Date.now().toString(),
          ...basePayload,
          createdAt: new Date().toISOString(),
        });
      }

      await saveAllBucketItems(destinations);

      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: isEditing
          ? `${activeCategory.label} updated!`
          : `${activeCategory.label} saved to your Bucket List!`,
      });

      navigation.goBack();
    } catch (error) {
      console.error(error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to save item. Please try again.',
      });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} activeOpacity={0.8} onPress={() => navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.titleWrapper}>
          <Text style={styles.headerTitle}>
            {isEditing ? 'Edit Bucket Item' : 'Add to Bucket List'}
          </Text>
          <Text style={styles.headerSubtitle}>
            Places, special moments &amp; life goals
          </Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* 1. CATEGORY SELECTOR */}
          <View style={styles.card}>
            <Text style={styles.cardHeading}>What are you adding?</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRow}
            >
              {CATEGORIES.map((cat) => {
                const selected = category === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryPill,
                      selected && { backgroundColor: cat.bg, borderColor: cat.color },
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setCategory(cat.id)}
                  >
                    <Text style={styles.categoryPillIcon}>{cat.icon}</Text>
                    <Text
                      style={[
                        styles.categoryPillText,
                        selected && { color: cat.color, fontWeight: '800' },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* 2. CORE TITLE & STORY */}
          <View style={styles.card}>
            <Text style={styles.label}>{activeCategory.titleLabel} *</Text>
            <TextInput
              style={styles.input}
              value={destinationName}
              onChangeText={setDestinationName}
              placeholder={activeCategory.placeholderTitle}
              placeholderTextColor="#8C968E"
            />

            <Text style={[styles.label, { marginTop: 16 }]}>Story / Why it matters</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder={activeCategory.placeholderDesc}
              placeholderTextColor="#8C968E"
              multiline
              textAlignVertical="top"
            />
          </View>

          {/* 3. MORE DETAILS: COMPANIONS, TIMELINE, BUDGET, TAGS */}
          <View style={styles.card}>
            <Text style={styles.cardHeading}>✨ Moment &amp; Experience Details</Text>

            {/* With Whom */}
            <Text style={styles.label}>With Whom</Text>
            <View style={styles.chipWrap}>
              {COMPANION_PRESETS.map((preset) => {
                const active = companions.toLowerCase() === preset.toLowerCase();
                return (
                  <TouchableOpacity
                    key={preset}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setCompanions(active ? '' : preset)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {preset}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              value={companions}
              onChangeText={setCompanions}
              placeholder="Or type names (e.g. Sarah & Mom)"
              placeholderTextColor="#8C968E"
            />

            {/* Target Date / Timeline */}
            <View style={[styles.labelRow, { marginTop: 16 }]}>
              <Text style={styles.label}>Target Date / Timeline</Text>
              <TouchableOpacity
                style={styles.inlineDateBtn}
                onPress={() => setDatePickerTarget('target')}
              >
                <Text style={styles.inlineDateBtnText}>📅 Pick Date</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.chipWrap}>
              {TIMELINE_PRESETS.map((preset) => {
                const active = targetDate === preset;
                return (
                  <TouchableOpacity
                    key={preset}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setTargetDate(active ? '' : preset)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {preset}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              value={
                targetDate && !Number.isNaN(new Date(targetDate).getTime()) && targetDate.includes('T')
                  ? formatFriendlyDate(targetDate)
                  : targetDate
              }
              onChangeText={setTargetDate}
              placeholder="e.g. Oct 2026, 25th Birthday, Summer..."
              placeholderTextColor="#8C968E"
            />

            {/* Budget */}
            <Text style={[styles.label, { marginTop: 16 }]}>Estimated Budget (Optional)</Text>
            <TextInput
              style={styles.input}
              value={budget}
              onChangeText={setBudget}
              placeholder="e.g. Free, $200, $1,500"
              placeholderTextColor="#8C968E"
            />

            {/* Vibe Tags */}
            <Text style={[styles.label, { marginTop: 16 }]}>Vibe &amp; Mood Tags</Text>
            <View style={styles.chipWrap}>
              {VIBE_TAGS.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <TouchableOpacity
                    key={tag}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => toggleTag(tag)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      #{tag}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* 4. CHECKLIST / MILESTONE STEPS */}
          <View style={styles.card}>
            <View style={styles.labelRow}>
              <Text style={styles.cardHeading}>☑️ Checklist / Steps</Text>
              {checklist.length > 0 && (
                <Text style={styles.stepProgressText}>
                  {checklist.filter((s) => s.done).length}/{checklist.length} done
                </Text>
              )}
            </View>
            <View style={styles.addStepRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={newStepText}
                onChangeText={setNewStepText}
                placeholder="e.g. Book tickets, Buy film camera..."
                placeholderTextColor="#8C968E"
                onSubmitEditing={handleAddChecklistStep}
                returnKeyType="done"
              />
              <TouchableOpacity
                style={styles.addStepBtn}
                activeOpacity={0.85}
                onPress={handleAddChecklistStep}
              >
                <Text style={styles.addStepBtnText}>+ Add</Text>
              </TouchableOpacity>
            </View>

            {checklist.length > 0 && (
              <View style={styles.stepsList}>
                {checklist.map((step) => (
                  <View key={step.id} style={styles.stepRow}>
                    <TouchableOpacity
                      style={styles.stepLeft}
                      onPress={() => handleToggleStep(step.id)}
                      activeOpacity={0.75}
                    >
                      <View style={[styles.stepCheck, step.done && styles.stepCheckDone]}>
                        {step.done && <Text style={styles.stepCheckMark}>✓</Text>}
                      </View>
                      <Text style={[styles.stepText, step.done && styles.stepTextDone]}>
                        {step.text}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.stepDeleteBtn}
                      onPress={() => handleRemoveStep(step.id)}
                    >
                      <Text style={styles.stepDeleteText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* 5. LOCATION (OPTIONAL FOR MOMENTS / GOALS) */}
          <View style={[styles.card, { zIndex: 10 }]}>
            <View style={styles.labelRow}>
              <Text style={styles.cardHeading}>📍 Location</Text>
              <Text style={styles.optionalBadge}>
                {category === 'place' ? 'Recommended' : 'Optional'}
              </Text>
            </View>

            <View style={[styles.gridContainer, { zIndex: 10 }]}>
              <View style={[styles.gridItem, { zIndex: 20 }]}>
                <Text style={styles.label}>Country</Text>
                <TextInput
                  style={styles.input}
                  value={country}
                  onChangeText={(text) => {
                    setCountry(text);
                    setShowCountrySuggestions(true);
                  }}
                  onFocus={() => setShowCountrySuggestions(true)}
                  onBlur={() => setTimeout(() => setShowCountrySuggestions(false), 200)}
                  placeholder="e.g. Indonesia"
                  placeholderTextColor="#8C968E"
                />
                {showCountrySuggestions && country.length > 0 && filteredCountries.length > 0 && (
                  <View style={styles.suggestionsContainer}>
                    {filteredCountries.slice(0, 4).map((item) => (
                      <TouchableOpacity
                        key={item}
                        style={styles.suggestionItem}
                        onPress={() => {
                          setCountry(item);
                          setShowCountrySuggestions(false);
                        }}
                      >
                        <Text style={styles.suggestionText}>{item}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              <View style={[styles.gridItem, { zIndex: 20 }]}>
                <Text style={styles.label}>City / Spot</Text>
                <TextInput
                  style={styles.input}
                  value={city}
                  onChangeText={(text) => {
                    setCity(text);
                    setShowCitySuggestions(true);
                  }}
                  onFocus={() => setShowCitySuggestions(true)}
                  onBlur={() => setTimeout(() => setShowCitySuggestions(false), 200)}
                  placeholder="e.g. Uluwatu"
                  placeholderTextColor="#8C968E"
                />
                {showCitySuggestions && city.length > 0 && filteredCities.length > 0 && (
                  <View style={styles.suggestionsContainer}>
                    {filteredCities.slice(0, 4).map((item) => (
                      <TouchableOpacity
                        key={item}
                        style={styles.suggestionItem}
                        onPress={() => {
                          setCity(item);
                          setShowCitySuggestions(false);
                        }}
                      >
                        <Text style={styles.suggestionText}>{item}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            </View>

            <Text style={[styles.label, { marginTop: 12 }]}>Map Link (Optional)</Text>
            <TextInput
              style={styles.input}
              value={mapUrl}
              onChangeText={setMapUrl}
              placeholder="Paste Google Maps URL"
              placeholderTextColor="#8C968E"
              autoCapitalize="none"
            />
          </View>

          {/* 6. PHOTO URL + QUICK COVERS */}
          <View style={styles.card}>
            <Text style={styles.cardHeading}>🖼️ Cover Photo</Text>
            <Text style={styles.label}>Photo URL</Text>
            <TextInput
              style={styles.input}
              value={photoUrl}
              onChangeText={setPhotoUrl}
              placeholder="Paste image link or pick a cover below"
              placeholderTextColor="#8C968E"
              autoCapitalize="none"
            />

            <Text style={[styles.label, { marginTop: 14 }]}>Quick Covers</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imagesScroll}>
              {coverSuggestions.map((cover) => {
                const isSelected = photoUrl === cover.url;
                return (
                  <TouchableOpacity
                    key={cover.url}
                    style={[styles.imageWrapper, isSelected && styles.selectedImageWrapper]}
                    activeOpacity={0.85}
                    onPress={() => setPhotoUrl(cover.url)}
                  >
                    <Image source={{ uri: cover.url }} style={styles.coverImage} />
                    <View style={styles.coverOverlay} />
                    <Text style={styles.imageOverlayText}>{cover.label}</Text>
                    {isSelected && (
                      <View style={styles.checkmarkBadge}>
                        <Text style={styles.checkmarkIcon}>✓</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {photoUrl ? (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.label}>Photo Preview</Text>
                <Image source={{ uri: photoUrl }} style={styles.previewImage} />
              </View>
            ) : null}
          </View>

          {mapUrl ? (
            <View style={styles.card}>
              <Text style={styles.label}>Map Preview</Text>
              <WebView
                source={{ uri: mapUrl }}
                style={styles.previewImage}
                originWhitelist={['*']}
                onShouldStartLoadWithRequest={(request) => {
                  if (request.url.startsWith('intent://')) {
                    let targetUrl = '';
                    const fallbackMatch = request.url.match(/S\.browser_fallback_url=([^;]+)/);
                    if (fallbackMatch && fallbackMatch[1]) {
                      targetUrl = decodeURIComponent(fallbackMatch[1]);
                    } else {
                      targetUrl = request.url.replace(/^intent:\/\//, 'https://').split('#Intent')[0];
                    }
                    if (targetUrl) Linking.openURL(targetUrl).catch(() => {});
                    return false;
                  }
                  return true;
                }}
              />
            </View>
          ) : null}

          {/* 7. PRIORITY & STATUS */}
          <View style={styles.card}>
            <Text style={styles.label}>Priority Level</Text>
            <View style={styles.priorityRow}>
              {['Low', 'Med', 'High'].map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[styles.priorityBtn, priority === level && styles.priorityBtnSelected]}
                  onPress={() => setPriority(level)}
                >
                  <Text
                    style={[
                      styles.priorityBtnText,
                      priority === level && styles.priorityBtnTextSelected,
                    ]}
                  >
                    {level}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { marginTop: 18 }]}>Status</Text>
            <View style={styles.priorityRow}>
              {['Wishlist', 'Planning', 'Completed'].map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[styles.priorityBtn, status === st && styles.statusBtnSelected]}
                  onPress={() => handleStatusSelect(st)}
                >
                  <Text
                    style={[
                      styles.priorityBtnText,
                      status === st && styles.statusBtnTextSelected,
                    ]}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 8. SPECIAL MEMORY & REFLECTION (shown when Completed, or if already filled) */}
          {(status === 'Completed' || memory.length > 0 || rating > 0) && (
            <View style={[styles.card, styles.memoryCard]}>
              <Text style={styles.cardHeading}>💖 Special Memory &amp; Reflection</Text>

              {status === 'Completed' && (
                <View style={styles.completedDatePickRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>Completion Date</Text>
                    <Text style={styles.completedDateText}>
                      {completedAt ? formatFriendlyDate(completedAt) : formatFriendlyDate(new Date())}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.inlineDateBtn}
                    onPress={() => setDatePickerTarget('completed')}
                  >
                    <Text style={styles.inlineDateBtnText}>📅 Change</Text>
                  </TouchableOpacity>
                </View>
              )}

              <Text style={[styles.label, { marginTop: 12 }]}>How unforgettable was it?</Text>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    onPress={() => setRating(rating === star ? 0 : star)}
                    style={styles.starBtn}
                  >
                    <Text style={[styles.starIcon, star <= rating && styles.starIconActive]}>
                      {star <= rating ? '★' : '☆'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.label, { marginTop: 12 }]}>Special Highlight / Memory</Text>
              <TextInput
                style={[styles.input, styles.textArea, { backgroundColor: '#FFFFFF' }]}
                value={memory}
                onChangeText={setMemory}
                placeholder="Write down what made this moment special..."
                placeholderTextColor="#8C968E"
                multiline
                textAlignVertical="top"
              />
            </View>
          )}

          <View style={{ height: 110 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* STICKY SAVE BUTTON */}
      <View style={styles.bottomBtnContainer}>
        <TouchableOpacity style={styles.saveBtn} activeOpacity={0.85} onPress={handleSave}>
          <Text style={styles.saveBtnIcon}>✓</Text>
          <Text style={styles.saveBtnText}>
            {isEditing ? `Update ${activeCategory.label}` : `Save ${activeCategory.label}`}
          </Text>
        </TouchableOpacity>
      </View>

      <DatePickerModal
        visible={datePickerTarget !== null}
        initialDate={datePickerTarget === 'target' ? targetDate : completedAt}
        title={
          datePickerTarget === 'target'
            ? '🗓️ Choose Target Date'
            : '📅 Choose Completion Date'
        }
        onClose={() => setDatePickerTarget(null)}
        onConfirm={handleConfirmDate}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BG },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 10,
  },
  backButton: {
    width: 54,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GREEN,
  },
  backIcon: {
    fontSize: 22,
    color: '#FFFFFF',
    fontWeight: '800',
    lineHeight: 26,
  },
  titleWrapper: { alignItems: 'center' },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1A1A1A',
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: 11,
    color: GREEN,
    fontWeight: '600',
    marginTop: 2,
  },
  placeholder: { width: 54 },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  cardHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 12,
  },

  categoryRow: {
    gap: 8,
    paddingVertical: 2,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: INPUT_BG,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  categoryPillIcon: { fontSize: 16 },
  categoryPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4A5568',
  },

  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionalBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4A5568',
    marginBottom: 8,
  },
  input: {
    backgroundColor: INPUT_BG,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1A1A1A',
  },
  textArea: {
    height: 92,
  },

  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: INPUT_BG,
    borderWidth: 1,
    borderColor: '#DCE4DD',
  },
  chipActive: {
    backgroundColor: '#E8F4EC',
    borderColor: GREEN,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4A5568',
  },
  chipTextActive: {
    color: GREEN,
  },

  inlineDateBtn: {
    backgroundColor: '#E8F4EC',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#B7E5CF',
    marginBottom: 6,
  },
  inlineDateBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: GREEN,
  },

  stepProgressText: {
    fontSize: 12,
    fontWeight: '800',
    color: GREEN,
    marginBottom: 12,
  },
  addStepRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  addStepBtn: {
    backgroundColor: GREEN,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  addStepBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  stepsList: {
    marginTop: 12,
    gap: 8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7FAF7',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E3EBE4',
  },
  stepLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepCheck: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#9AA89C',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  stepCheckDone: {
    backgroundColor: GREEN,
    borderColor: GREEN,
  },
  stepCheckMark: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  stepTextDone: {
    textDecorationLine: 'line-through',
    color: '#8C968E',
  },
  stepDeleteBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  stepDeleteText: {
    color: '#999',
    fontSize: 14,
    fontWeight: '800',
  },

  gridContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  gridItem: {
    flex: 1,
    position: 'relative',
  },
  suggestionsContainer: {
    position: 'absolute',
    top: 74,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 6,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  suggestionItem: {
    padding: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4EF',
  },
  suggestionText: {
    fontSize: 14,
    color: '#1A1A1A',
  },

  imagesScroll: {
    marginBottom: 8,
  },
  imageWrapper: {
    width: 116,
    height: 110,
    marginRight: 10,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  selectedImageWrapper: {
    borderWidth: 3,
    borderColor: GREEN,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  imageOverlayText: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  checkmarkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: GREEN,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  checkmarkIcon: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
  },
  previewImage: {
    width: '100%',
    height: 190,
    borderRadius: 14,
    marginTop: 4,
    backgroundColor: '#F0F4EF',
  },

  priorityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: INPUT_BG,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  priorityBtnSelected: {
    backgroundColor: '#EBF8FF',
    borderColor: '#0284c7',
  },
  priorityBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4A5568',
  },
  priorityBtnTextSelected: {
    color: '#0284c7',
  },
  statusBtnSelected: {
    backgroundColor: '#E8F4EC',
    borderColor: GREEN,
  },
  statusBtnTextSelected: {
    color: GREEN,
  },

  memoryCard: {
    backgroundColor: '#FDF2F8',
    borderWidth: 1,
    borderColor: '#FBCFE8',
  },
  completedDatePickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
  },
  completedDateText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  starBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  starIcon: {
    fontSize: 22,
    color: '#CBD5E1',
  },
  starIconActive: {
    color: '#F59E0B',
  },

  bottomBtnContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 26,
    backgroundColor: 'rgba(244, 247, 242, 0.94)',
  },
  saveBtn: {
    backgroundColor: GREEN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  saveBtnIcon: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
