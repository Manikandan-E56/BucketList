import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Platform,
  StatusBar,
} from 'react-native';

let toastRef = null;

export const Toast = {
  show: (options) => {
    if (toastRef) {
      toastRef(options);
    }
  },
};

export default function ToastContainer() {
  const [toast, setToast] = useState(null);
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1)).current;
  const timerRef = useRef(null);

  const hideToast = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -120,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => setToast(null));
  }, [translateY, opacity]);

  useEffect(() => {
    toastRef = (options) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      
      const duration = options.duration || 3200;
      setToast({ ...options, duration });

      translateY.setValue(-120);
      opacity.setValue(0);
      progressAnim.setValue(1);

      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 80,
          friction: 10,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      Animated.timing(progressAnim, {
        toValue: 0,
        duration: duration,
        useNativeDriver: false,
      }).start();

      timerRef.current = setTimeout(() => {
        hideToast();
      }, duration);
    };

    return () => {
      toastRef = null;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [hideToast, opacity, progressAnim, translateY]);

  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  const isError = toast.type === 'error';

  const accentColor = isSuccess ? '#0F6539' : isError ? '#E53E3E' : '#3182CE';
  const bgColor = isSuccess ? '#E6F4EA' : isError ? '#FDE8E8' : '#EBF8FF';
  const iconSymbol = isSuccess ? '✓' : isError ? '✕' : 'ℹ';

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY }],
          opacity,
        },
      ]}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={hideToast}
        style={[styles.toastCard, { borderLeftColor: accentColor }]}
      >
        <View style={[styles.iconBox, { backgroundColor: bgColor }]}>
          <Text style={[styles.iconText, { color: accentColor }]}>{iconSymbol}</Text>
        </View>

        <View style={styles.textWrapper}>
          {toast.text1 ? <Text style={styles.titleText}>{toast.text1}</Text> : null}
          {toast.text2 ? <Text style={styles.subtitleText}>{toast.text2}</Text> : null}
        </View>

        {/* Progress Bar (Toastify Style) */}
        <Animated.View
          style={[
            styles.progressBar,
            {
              backgroundColor: accentColor,
              width: progressWidth,
            },
          ]}
        />
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : (StatusBar.currentHeight || 20) + 10,
    left: 16,
    right: 16,
    zIndex: 999999,
    elevation: 999999,
    alignItems: 'center',
  },
  toastCard: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 10,
    borderLeftWidth: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 18,
    fontWeight: '900',
  },
  textWrapper: {
    flex: 1,
  },
  titleText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1A1A1A',
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  subtitleText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#555555',
    lineHeight: 18,
  },
  progressBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 3,
    borderBottomRightRadius: 18,
  },
});
