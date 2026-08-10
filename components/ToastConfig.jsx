import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export const toastConfig = {
  success: ({ text1, text2 }) => (
    <View style={[styles.toastCard, styles.successCard]}>
      <View style={[styles.iconContainer, styles.successIconBg]}>
        <Text style={styles.successIconText}>✓</Text>
      </View>
      <View style={styles.textContainer}>
        {text1 ? <Text style={styles.titleText}>{text1}</Text> : null}
        {text2 ? <Text style={styles.subText}>{text2}</Text> : null}
      </View>
    </View>
  ),
  error: ({ text1, text2 }) => (
    <View style={[styles.toastCard, styles.errorCard]}>
      <View style={[styles.iconContainer, styles.errorIconBg]}>
        <Text style={styles.errorIconText}>✕</Text>
      </View>
      <View style={styles.textContainer}>
        {text1 ? <Text style={styles.titleText}>{text1}</Text> : null}
        {text2 ? <Text style={styles.subText}>{text2}</Text> : null}
      </View>
    </View>
  ),
  info: ({ text1, text2 }) => (
    <View style={[styles.toastCard, styles.infoCard]}>
      <View style={[styles.iconContainer, styles.infoIconBg]}>
        <Text style={styles.infoIconText}>ℹ</Text>
      </View>
      <View style={styles.textContainer}>
        {text1 ? <Text style={styles.titleText}>{text1}</Text> : null}
        {text2 ? <Text style={styles.subText}>{text2}</Text> : null}
      </View>
    </View>
  ),
};

const styles = StyleSheet.create({
  toastCard: {
    width: '90%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
    borderLeftWidth: 5,
    marginHorizontal: 20,
    marginTop: 10,
  },
  successCard: {
    borderLeftColor: '#0F6539',
  },
  errorCard: {
    borderLeftColor: '#E53E3E',
  },
  infoCard: {
    borderLeftColor: '#3182CE',
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  successIconBg: {
    backgroundColor: '#E6F4EA',
  },
  errorIconBg: {
    backgroundColor: '#FDE8E8',
  },
  infoIconBg: {
    backgroundColor: '#EBF8FF',
  },
  successIconText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0F6539',
  },
  errorIconText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#E53E3E',
  },
  infoIconText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#3182CE',
  },
  textContainer: {
    flex: 1,
  },
  titleText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  subText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#555555',
  },
});
