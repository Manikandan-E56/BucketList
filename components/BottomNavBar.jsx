import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';

// ─── CONFIG ──────────────────────────────────────────────────────────────────

const GREEN = '#0F6539';
const GREEN_BG = '#E8F4EC';
const GREEN_BORDER = '#C3E3CD';

// Maps tab id → React Navigation screen name (must match Stack.Screen name="...")
const SCREEN_MAP = {
  home:    'Home',
  lists:   'Lists',
  map:     'Map',
  profile: 'Profile',
};

const NAV_ITEMS = [
  { id: 'home',    label: 'Home',    icon: '🏠' },
  { id: 'map',     label: 'Map',     icon: '🗺️' },
  { id: 'lists',   label: 'Lists',   icon: '📋' },
  { id: 'profile', label: 'Profile', icon: '👤' },
];

// ─── COMPONENT ───────────────────────────────────────────────────────────────
/**
 * BottomNavBar
 *
 * @param {string}   activeTab   - The id of the currently active tab (e.g. 'home')
 * @param {function} onTabPress  - Callback fired with the tab id when a tab is pressed
 */
export default function BottomNavBar({ activeTab, onTabPress }) {
  const navigation = useNavigation();

  const handlePress = (id) => {
    // 1. Update local active-tab state in the parent screen
    if (onTabPress) onTabPress(id);

    // 2. Navigate to the correct screen
    const screenName = SCREEN_MAP[id];
    if (screenName) {
      navigation.navigate(screenName);
    }
  };

  return (
    <View style={styles.container}>
      {NAV_ITEMS.map((item) => {
        const isActive = activeTab === item.id;
        return (
          <TouchableOpacity
            key={item.id}
            style={styles.navItem}
            onPress={() => handlePress(item.id)}
            activeOpacity={0.75}
          >
            <View style={[styles.pillContainer, isActive && styles.pillContainerActive]}>
              <Text style={[styles.navIcon, isActive && styles.navIconActive]}>
                {item.icon}
              </Text>
              <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                {item.label}
              </Text>
            </View>
            {isActive && <View style={styles.activeIndicator} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EBEBEB',
    paddingTop: 6,
    paddingBottom: 8,
    paddingHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingVertical: 2,
  },
  pillContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    minWidth: 64,
  },
  pillContainerActive: {
    backgroundColor: GREEN_BG,
    borderWidth: 1,
    borderColor: GREEN_BORDER,
  },
  navIcon: {
    fontSize: 18,
    marginBottom: 2,
    opacity: 0.5,
  },
  navIconActive: {
    opacity: 1,
  },
  navLabel: {
    fontSize: 11,
    color: '#888888',
    fontWeight: '600',
  },
  navLabelActive: {
    color: GREEN,
    fontWeight: '800',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -4,
    width: 16,
    height: 3,
    borderRadius: 2,
    backgroundColor: GREEN,
  },
});


