import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  StyleSheet,
  Modal,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import BottomNavBar from '../../components/BottomNavBar';
import ItemDetailModal from '../../components/ItemDetailModal';
import DatePickerModal from '../../components/DatePickerModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Toast } from '../../components/ToastManager';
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
  saveAllBucketItems,
  markBucketItemComplete,
  toggleBucketChecklistStep,
  deleteBucketItem,
} from '../../utils/bucketStorage';

const GREEN = '#0F6539';
const BG = '#F4F7F2';

const DEFAULT_PROFILE = {
  name: 'Manikandan',
  sub: '✈️ Aspiring World Traveler',
  avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&h=200&fit=crop&face',
};

const CSV_HEADER = [
  'DestinationName',
  'Description',
  'Country',
  'City',
  'PhotoUrl',
  'MapUrl',
  'Priority',
  'Status',
  'CompletedAt',
  'Category',
  'TargetDate',
  'Companions',
  'Tags',
  'Budget',
  'Memory',
  'Rating',
  'Checklist',
];

const escapeCSV = (value) => {
  if (value === null || value === undefined || value === '') return '""';
  return `"${String(value).replace(/"/g, '""')}"`;
};

const parseCSV = (text) => {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (field.length > 0 || row.length > 0) {
        row.push(field);
        rows.push(row);
      }
      row = [];
      field = '';
      if (char === '\r' && next === '\n') i++;
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
};

const formatDate = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
};

// ─── STAT BOX ─────────────────────────────────────────────────────────────────
const StatBox = ({ icon, value, label, highlight }) => (
  <View style={[statStyles.box, highlight && statStyles.boxHighlight]}>
    <Text style={statStyles.icon}>{icon}</Text>
    <Text style={[statStyles.value, highlight && statStyles.valueHighlight]}>{value}</Text>
    <Text style={[statStyles.label, highlight && statStyles.labelHighlight]}>{label}</Text>
  </View>
);

const statStyles = StyleSheet.create({
  box: {
    flex: 1, alignItems: 'center', paddingVertical: 16, paddingHorizontal: 8,
    backgroundColor: '#FFFFFF', borderRadius: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  boxHighlight: { backgroundColor: GREEN },
  icon: { fontSize: 22, marginBottom: 6 },
  value: { fontSize: 22, fontWeight: '900', color: '#1A1A1A', letterSpacing: -0.5 },
  valueHighlight: { color: '#FFFFFF' },
  label: { fontSize: 11, fontWeight: '600', color: '#888', marginTop: 2 },
  labelHighlight: { color: 'rgba(255,255,255,0.8)' },
});

// ─── COMPLETED ROW ────────────────────────────────────────────────────────────
const CompletedRow = ({ item, onPress }) => {
  const name = getItemTitle(item);
  const subtitle = getItemSubtitle(item);
  const image = getItemImage(item);
  const category = getCategoryConfig(item.category);
  const date = formatDate(item.completedAt);

  return (
    <TouchableOpacity style={rowStyles.row} activeOpacity={0.75} onPress={() => onPress(item)}>
      <Image source={{ uri: image }} style={rowStyles.thumb} />
      <View style={rowStyles.info}>
        <Text style={rowStyles.name} numberOfLines={1}>
          {category.icon} {name}
        </Text>
        {subtitle ? (
          <Text style={rowStyles.city} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={rowStyles.right}>
        {date ? <Text style={rowStyles.date}>{date}</Text> : null}
        <View style={rowStyles.checkBadge}>
          <Text style={rowStyles.checkIcon}>✓</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#F0F0F0', gap: 12,
  },
  thumb: { width: 52, height: 52, borderRadius: 14, resizeMode: 'cover' },
  info: { flex: 1 },
  name: { fontSize: 14, fontWeight: '800', color: '#1A1A1A', marginBottom: 3 },
  city: { fontSize: 12, color: '#888', fontWeight: '500' },
  right: { alignItems: 'flex-end', gap: 6 },
  date: { fontSize: 11, color: '#AAA', fontWeight: '600' },
  checkBadge: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center',
  },
  checkIcon: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
});

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function Profile() {
  const navigation = useNavigation();
  const [activeNav, setActiveNav] = useState('profile');
  const [profile, setProfile] = useState(DEFAULT_PROFILE);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState(DEFAULT_PROFILE.name);
  const [editSub, setEditSub] = useState(DEFAULT_PROFILE.sub);
  const [editAvatar, setEditAvatar] = useState(DEFAULT_PROFILE.avatar);

  const [allPlaces, setAllPlaces] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [targetPlaceForDate, setTargetPlaceForDate] = useState(null);

  useFocusEffect(
    useCallback(() => {
      loadAllBucketItems()
        .then(setAllPlaces)
        .catch(() => {});

      AsyncStorage.getItem('@bucketlist_profile')
        .then((raw) => {
          if (raw) {
            const data = JSON.parse(raw);
            setProfile({
              name: data.name || DEFAULT_PROFILE.name,
              sub: data.sub || DEFAULT_PROFILE.sub,
              avatar: data.avatar || DEFAULT_PROFILE.avatar,
            });
          }
        })
        .catch(() => {});
    }, []),
  );

  const handleOpenEdit = () => {
    setEditName(profile.name);
    setEditSub(profile.sub);
    setEditAvatar(profile.avatar);
    setIsEditModalOpen(true);
  };

  const handleSaveProfile = async () => {
    const updated = {
      name: editName.trim() || DEFAULT_PROFILE.name,
      sub: editSub.trim() || DEFAULT_PROFILE.sub,
      avatar: editAvatar.trim() || DEFAULT_PROFILE.avatar,
    };
    try {
      await AsyncStorage.setItem('@bucketlist_profile', JSON.stringify(updated));
      setProfile(updated);
      setIsEditModalOpen(false);
      Toast.show({
        type: 'success',
        text1: 'Profile Saved',
        text2: 'Profile details updated successfully.',
      });
    } catch (_e) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to save profile changes.',
      });
    }
  };

  const completed = allPlaces.filter((p) => (p.status || '').toLowerCase() === 'completed');
  const planning = allPlaces.filter((p) => (p.status || '').toLowerCase() !== 'completed');
  const countries = [...new Set(allPlaces.map((p) => (p.country || '').trim()).filter(Boolean))].length;
  const pct = allPlaces.length > 0 ? Math.round((completed.length / allPlaces.length) * 100) : 0;
  const recentDone = [...completed].reverse().slice(0, 5);

  const categoryBreakdown = CATEGORIES.map((cat) => ({
    ...cat,
    count: allPlaces.filter((p) => getCategoryConfig(p.category).id === cat.id).length,
  }));

  const handleExportData = async () => {
    try {
      const parsedData = await loadAllBucketItems();
      if (!Array.isArray(parsedData) || parsedData.length === 0) {
        Toast.show({ type: 'info', text1: 'No Data', text2: 'Nothing to export yet!' });
        return;
      }
      const header = CSV_HEADER.join(',') + '\n';
      const csvContent = parsedData
        .map((item) =>
          [
            getItemTitle(item),
            item.description || item.notes || '',
            item.country || '',
            item.city || '',
            item.photoUrl || item.image || '',
            item.mapUrl || '',
            item.priority || '',
            item.status || '',
            item.completedAt || '',
            getCategoryConfig(item.category).id,
            item.targetDate || '',
            item.companions || '',
            Array.isArray(item.tags) ? item.tags.join('|') : '',
            item.budget || '',
            item.memory || '',
            item.rating || '',
            Array.isArray(item.checklist) ? JSON.stringify(item.checklist) : '',
          ]
            .map(escapeCSV)
            .join(','),
        )
        .join('\n');
      const file = new File(Paths.document, 'MyBucketList.csv');
      file.create({ overwrite: true });
      file.write(header + csvContent);
      const ok = await Sharing.isAvailableAsync();
      if (ok) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Bucket List',
          UTI: 'public.comma-separated-values-text',
        });
        Toast.show({
          type: 'success',
          text1: 'Export Complete',
          text2: 'Bucket list exported successfully.',
        });
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'Sharing not available on this device',
        });
      }
    } catch (_e) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to export data.' });
    }
  };

  const handleImportData = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'text/plain'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.length) return;
      const fileContent = await new File(result.assets[0].uri).text();
      const rows = parseCSV(fileContent).filter((r) => r.length > 0 && r.some((c) => c !== ''));
      if (rows.length < 2) {
        Toast.show({ type: 'error', text1: 'Invalid File', text2: 'No item rows found.' });
        return;
      }
      const imported = rows.slice(1).map((row) => {
        let parsedChecklist = [];
        if (row[16]) {
          try {
            const c = JSON.parse(row[16]);
            if (Array.isArray(c)) parsedChecklist = c;
          } catch {
            parsedChecklist = [];
          }
        }
        const statusVal = row[7] || 'Planning';
        const item = {
          id: Date.now().toString() + Math.random().toString(36).slice(2),
          destinationName: row[0] || '',
          title: row[0] || '',
          description: row[1] || '',
          notes: row[1] || '',
          country: row[2] || '',
          city: row[3] || '',
          photoUrl: row[4] || '',
          image: row[4] || '',
          mapUrl: row[5] || '',
          priority: row[6] || 'Med',
          status: statusVal,
          statusStyle: statusVal.toLowerCase(),
          completedAt: row[8] || null,
          category: row[9] || 'place',
          targetDate: row[10] || '',
          companions: row[11] || '',
          tags: row[12] ? row[12].split('|').filter(Boolean) : [],
          budget: row[13] || '',
          memory: row[14] || '',
          rating: row[15] ? Number(row[15]) || 0 : 0,
          checklist: parsedChecklist,
          createdAt: new Date().toISOString(),
        };
        item.progress = computeItemProgress(item);
        return item;
      });
      const existing = await loadAllBucketItems();
      const merged = [...existing, ...imported];
      await saveAllBucketItems(merged);
      setAllPlaces(merged);
      Toast.show({
        type: 'success',
        text1: 'Import Successful',
        text2: `Imported ${imported.length} bucket item(s).`,
      });
    } catch (_e) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to import. Use a valid CSV export.',
      });
    }
  };

  const handleMarkComplete = async (item, customDate = null) => {
    const { all, item: refreshed } = await markBucketItemComplete(item, customDate);
    setAllPlaces(all);
    if (refreshed) setSelectedItem(refreshed);
  };

  const handleToggleChecklistStep = async (item, stepIdOrIndex) => {
    const { all, item: refreshed } = await toggleBucketChecklistStep(item, stepIdOrIndex);
    setAllPlaces(all);
    if (refreshed) setSelectedItem(refreshed);
  };

  const handleDeleteItem = async (item) => {
    const updated = await deleteBucketItem(item);
    setAllPlaces(updated);
    setDetailModalVisible(false);
    setSelectedItem(null);
    Toast.show({
      type: 'success',
      text1: 'Deleted',
      text2: `"${getItemTitle(item)}" removed.`,
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* ── HERO BANNER */}
        <View style={styles.heroBanner}>
          <View style={styles.heroBg} />
          <TouchableOpacity style={styles.editProfileBtn} activeOpacity={0.8} onPress={handleOpenEdit}>
            <Text style={styles.editProfileBtnText}>✏️ Edit Profile</Text>
          </TouchableOpacity>
          <View style={styles.heroContent}>
            <TouchableOpacity activeOpacity={0.9} onPress={handleOpenEdit} style={styles.avatarRing}>
              <Image
                source={{ uri: profile.avatar || DEFAULT_PROFILE.avatar }}
                style={styles.avatar}
              />
            </TouchableOpacity>
            <Text style={styles.heroName}>{profile.name}</Text>
            <Text style={styles.heroSub}>{profile.sub}</Text>
          </View>
        </View>

        {/* ── STATS ROW */}
        <View style={styles.statsRow}>
          <StatBox icon="🗺️" value={allPlaces.length} label="Total" />
          <StatBox icon="✅" value={completed.length} label="Completed" highlight />
          <StatBox icon="🌍" value={countries} label="Countries" />
          <StatBox icon="🗓️" value={planning.length} label="Upcoming" />
        </View>

        {/* ── CATEGORY BREAKDOWN */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>✨ Bucket List Breakdown</Text>
          <View style={styles.catGrid}>
            {categoryBreakdown.map((cat) => (
              <View
                key={cat.id}
                style={[styles.catBox, { backgroundColor: cat.bg, borderColor: cat.border }]}
              >
                <Text style={styles.catBoxIcon}>{cat.icon}</Text>
                <Text style={[styles.catBoxCount, { color: cat.color }]}>{cat.count}</Text>
                <Text style={[styles.catBoxLabel, { color: cat.color }]} numberOfLines={1}>
                  {cat.pluralLabel}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── OVERALL PROGRESS */}
        <View style={styles.card}>
          <View style={styles.progressHeaderRow}>
            <Text style={styles.cardTitle}>Overall Progress</Text>
            <Text style={styles.pctBadge}>{pct}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${pct}%` }]} />
          </View>
          <Text style={styles.progressHint}>
            {completed.length} of {allPlaces.length} bucket items completed
          </Text>
        </View>

        {/* ── RECENTLY COMPLETED */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🏅 Recently Completed</Text>
          {recentDone.length === 0 ? (
            <View style={styles.emptyCompleted}>
              <Text style={styles.emptyCompletedIcon}>🌱</Text>
              <Text style={styles.emptyCompletedText}>
                No completed items yet.{'\n'}Start checking them off!
              </Text>
            </View>
          ) : (
            recentDone.map((item, idx) => (
              <CompletedRow
                key={item.id || `done-${idx}`}
                item={item}
                onPress={(picked) => {
                  setSelectedItem(picked);
                  setDetailModalVisible(true);
                }}
              />
            ))
          )}
        </View>

        {/* ── DATA & PRIVACY */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>💾 Data &amp; Privacy</Text>
          <Text style={styles.dataDesc}>
            Export your bucket list (places, moments, memories &amp; checklists) to a CSV file or import from a previous backup.
          </Text>
          <View style={styles.dataButtons}>
            <TouchableOpacity style={styles.exportBtn} activeOpacity={0.85} onPress={handleExportData}>
              <Text style={styles.exportBtnIcon}>📥</Text>
              <Text style={styles.exportBtnText}>Export CSV</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.importBtn} activeOpacity={0.85} onPress={handleImportData}>
              <Text style={styles.importBtnIcon}>📤</Text>
              <Text style={styles.importBtnText}>Import CSV</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 110 }} />
      </ScrollView>

      {/* ── EDIT PROFILE MODAL */}
      <Modal
        visible={isEditModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Profile</Text>

            <Text style={styles.inputLabel}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={editName}
              onChangeText={setEditName}
              placeholder="Enter your name"
              placeholderTextColor="#999"
            />

            <Text style={styles.inputLabel}>Tagline / Bio</Text>
            <TextInput
              style={styles.input}
              value={editSub}
              onChangeText={setEditSub}
              placeholder="e.g. ✈️ Aspiring World Traveler"
              placeholderTextColor="#999"
            />

            <Text style={styles.inputLabel}>Avatar Image URL</Text>
            <TextInput
              style={styles.input}
              value={editAvatar}
              onChangeText={setEditAvatar}
              placeholder="https://..."
              placeholderTextColor="#999"
              autoCapitalize="none"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                activeOpacity={0.8}
                onPress={() => setIsEditModalOpen(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                activeOpacity={0.8}
                onPress={handleSaveProfile}
              >
                <Text style={styles.saveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ItemDetailModal
        visible={detailModalVisible}
        place={selectedItem}
        onClose={() => {
          setDetailModalVisible(false);
          setSelectedItem(null);
        }}
        onMarkComplete={handleMarkComplete}
        onOpenDatePicker={(item) => {
          setTargetPlaceForDate(item);
          setDatePickerVisible(true);
        }}
        onEdit={(item) => {
          setDetailModalVisible(false);
          setSelectedItem(null);
          navigation.navigate('AddPlace', { placeToEdit: item });
        }}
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
  scroll: { paddingBottom: 20 },

  heroBanner: { height: 240, position: 'relative', marginBottom: 0 },
  heroBg: {
    position: 'absolute', inset: 0, backgroundColor: GREEN,
    borderBottomLeftRadius: 36, borderBottomRightRadius: 36,
  },
  editProfileBtn: {
    position: 'absolute', top: 16, right: 20, zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)',
  },
  editProfileBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  heroContent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 20 },
  avatarRing: {
    width: 96, height: 96, borderRadius: 48,
    borderWidth: 4, borderColor: 'rgba(255,255,255,0.6)',
    marginBottom: 14, shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25, shadowRadius: 16, elevation: 10,
  },
  avatar: { width: '100%', height: '100%', borderRadius: 44 },
  heroName: { fontSize: 26, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5, marginBottom: 6 },
  heroSub: { fontSize: 13, color: 'rgba(255,255,255,0.78)', fontWeight: '600' },

  statsRow: {
    flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginTop: -20, marginBottom: 16,
  },

  card: {
    backgroundColor: '#FFFFFF', borderRadius: 22, padding: 20,
    marginHorizontal: 20, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: '#1A1A1A', marginBottom: 14, letterSpacing: -0.2 },

  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catBox: {
    minWidth: '30%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  catBoxIcon: { fontSize: 18, marginBottom: 2 },
  catBoxCount: { fontSize: 18, fontWeight: '900' },
  catBoxLabel: { fontSize: 10, fontWeight: '700', marginTop: 1 },

  progressHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12,
  },
  pctBadge: { fontSize: 18, fontWeight: '900', color: GREEN },
  progressTrack: {
    height: 10, backgroundColor: '#EBEBEB', borderRadius: 5, overflow: 'hidden', marginBottom: 10,
  },
  progressFill: { height: '100%', backgroundColor: GREEN, borderRadius: 5 },
  progressHint: { fontSize: 12, color: '#888', fontWeight: '600' },

  emptyCompleted: { alignItems: 'center', paddingVertical: 20 },
  emptyCompletedIcon: { fontSize: 36, marginBottom: 10 },
  emptyCompletedText: { fontSize: 13, color: '#999', fontWeight: '500', textAlign: 'center', lineHeight: 20 },

  dataDesc: { fontSize: 13, color: '#888', fontWeight: '500', lineHeight: 20, marginBottom: 16 },
  dataButtons: { flexDirection: 'row', gap: 12 },
  exportBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#0A4F8C', borderRadius: 14, paddingVertical: 14, gap: 8,
  },
  exportBtnIcon: { fontSize: 16 },
  exportBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  importBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#E8F4FF', borderRadius: 14, paddingVertical: 14, gap: 8,
    borderWidth: 1, borderColor: '#B8D9F5',
  },
  importBtnIcon: { fontSize: 16 },
  importBtnText: { color: '#0A4F8C', fontSize: 14, fontWeight: '800' },

  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', alignItems: 'center', padding: 20,
  },
  modalContent: {
    width: '100%', backgroundColor: '#FFFFFF', borderRadius: 24, padding: 22,
    shadowColor: '#000', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15, shadowRadius: 20, elevation: 10,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#1A1A1A', marginBottom: 18, textAlign: 'center' },
  inputLabel: { fontSize: 13, fontWeight: '700', color: '#444', marginBottom: 6 },
  input: {
    backgroundColor: '#F7F9F6', borderWidth: 1, borderColor: '#E0E7DD', borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: '#1A1A1A', marginBottom: 14,
  },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 10 },
  cancelBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: '#F0F0F0', alignItems: 'center',
  },
  cancelBtnText: { color: '#666', fontWeight: '700', fontSize: 15 },
  saveBtn: {
    flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: GREEN, alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
