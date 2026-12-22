import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEY, computeItemProgress } from '../constants/bucketItems';

export function isSameBucketItem(a, b) {
  if (!a || !b) return false;
  if (a.id && b.id && a.id === b.id) return true;
  const aName = (a.title || a.destinationName || '').toLowerCase().trim();
  const bName = (b.title || b.destinationName || '').toLowerCase().trim();
  const aCountry = (a.country || '').toLowerCase().trim();
  const bCountry = (b.country || '').toLowerCase().trim();
  return Boolean(aName && aName === bName && aCountry === bCountry);
}

export async function loadAllBucketItems() {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveAllBucketItems(items) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  return items;
}

export async function markBucketItemComplete(targetItem, customDate = null) {
  const all = await loadAllBucketItems();
  const completionIso = customDate
    ? new Date(customDate).toISOString()
    : new Date().toISOString();

  const updated = all.map((item) => {
    if (!isSameBucketItem(item, targetItem)) return item;
    return {
      ...item,
      status: 'Completed',
      statusStyle: 'completed',
      progress: 100,
      completedAt: completionIso,
      updatedAt: new Date().toISOString(),
    };
  });

  await saveAllBucketItems(updated);
  const refreshedItem = updated.find((item) => isSameBucketItem(item, targetItem)) || null;
  return { all: updated, item: refreshedItem, completionIso };
}

export async function toggleBucketChecklistStep(targetItem, stepIdOrIndex) {
  const all = await loadAllBucketItems();
  const updated = all.map((item) => {
    if (!isSameBucketItem(item, targetItem)) return item;
    const checklist = Array.isArray(item.checklist) ? item.checklist : [];
    const nextChecklist = checklist.map((step, idx) => {
      const matches = step.id ? step.id === stepIdOrIndex : idx === stepIdOrIndex;
      return matches ? { ...step, done: !step.done } : step;
    });
    const nextItem = {
      ...item,
      checklist: nextChecklist,
      updatedAt: new Date().toISOString(),
    };
    nextItem.progress = computeItemProgress(nextItem);
    return nextItem;
  });

  await saveAllBucketItems(updated);
  const refreshedItem = updated.find((item) => isSameBucketItem(item, targetItem)) || null;
  return { all: updated, item: refreshedItem };
}

export async function deleteBucketItem(targetItem) {
  const all = await loadAllBucketItems();
  const updated = all.filter((item) => !isSameBucketItem(item, targetItem));
  await saveAllBucketItems(updated);
  return updated;
}
