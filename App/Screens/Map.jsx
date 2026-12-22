import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { WebView } from 'react-native-webview';
import BottomNavBar from '../../components/BottomNavBar';
import {
  getCategoryConfig,
  getItemTitle,
  getItemImage,
} from '../../constants/bucketItems';
import { loadAllBucketItems } from '../../utils/bucketStorage';

const GREEN = '#0F6539';
const BG = '#F4F7F2';

const hasMappableLocation = (place) =>
  Boolean(
    (place.city && place.city.trim()) ||
      (place.country && place.country.trim()) ||
      (place.lat != null && (place.lon != null || place.longitude != null || place.lng != null)) ||
      (place.latitude != null && (place.lon != null || place.longitude != null || place.lng != null)),
  );

const buildMapHtml = (places) => {
  const enriched = places.map((p) => {
    const cat = getCategoryConfig(p.category);
    return {
      ...p,
      _title: getItemTitle(p),
      _image: getItemImage(p),
      _catIcon: cat.icon,
      _catLabel: cat.label.toUpperCase(),
    };
  });
  const placesJson = JSON.stringify(enriched);

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Bucket List Map</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body, #map { width: 100%; height: 100%; background: #1a1a2e; }

    .bucket-pin {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border-radius: 50% 50% 50% 0;
      background: #0F6539;
      border: 3px solid #fff;
      box-shadow: 0 2px 10px rgba(0,0,0,0.35);
      transform: rotate(-45deg);
      transition: transform 0.2s;
    }
    .bucket-pin:hover { transform: rotate(-45deg) scale(1.15); }
    .bucket-pin-inner {
      transform: rotate(45deg);
      color: #fff;
      font-size: 14px;
      font-weight: 900;
      line-height: 1;
    }

    .leaflet-popup-content-wrapper {
      border-radius: 16px !important;
      box-shadow: 0 8px 30px rgba(0,0,0,0.18) !important;
      padding: 0 !important;
      overflow: hidden;
      min-width: 210px;
    }
    .leaflet-popup-content { margin: 0 !important; }
    .popup-card { font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
    .popup-img { width: 100%; height: 120px; object-fit: cover; display: block; }
    .popup-img-placeholder {
      width: 100%; height: 120px;
      background: linear-gradient(135deg, #0F6539, #1a8a50);
      display: flex; align-items: center; justify-content: center; font-size: 36px;
    }
    .popup-body { padding: 12px 14px 14px; }
    .popup-badge {
      display: inline-block;
      background: #0F6539;
      color: #fff;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.4px;
      padding: 3px 8px;
      border-radius: 20px;
      margin-bottom: 6px;
    }
    .popup-title { font-size: 16px; font-weight: 900; color: #1a1a1a; line-height: 1.3; margin-bottom: 4px; }
    .popup-city { font-size: 12px; color: #777; font-weight: 600; }
    .popup-memory { font-size: 11px; color: #9D174D; font-weight: 600; margin-top: 6px; line-height: 1.35; }

    #loader {
      position: fixed; inset: 0; background: #0a1628;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      z-index: 9999; transition: opacity 0.5s;
    }
    #loader.hidden { opacity: 0; pointer-events: none; }
    #loader-icon { font-size: 48px; margin-bottom: 16px; animation: spin 2s linear infinite; }
    @keyframes spin { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
    #loader-text { color: rgba(255,255,255,0.7); font-family: sans-serif; font-size: 14px; font-weight: 600; }

    #stats-bar {
      position: fixed; top: 12px; left: 50%; transform: translateX(-50%);
      background: rgba(255,255,255,0.95); border-radius: 30px; padding: 8px 20px;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 13px; font-weight: 700; color: #0F6539;
      z-index: 1000; box-shadow: 0 4px 20px rgba(0,0,0,0.15); white-space: nowrap;
    }
  </style>
</head>
<body>
  <div id="loader">
    <div id="loader-icon">🧭</div>
    <div id="loader-text">Plotting your adventures…</div>
  </div>
  <div id="stats-bar">📍 Loading…</div>
  <div id="map"></div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const PLACES = ${placesJson};

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    const map = L.map('map', { center: [20, 0], zoom: 2, zoomControl: false });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    function makePinIcon(emoji) {
      return L.divIcon({
        className: '',
        html: '<div class="bucket-pin"><div class="bucket-pin-inner">' + escapeHtml(emoji || '✓') + '</div></div>',
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -38],
      });
    }

    async function geocode(place) {
      const query = [place.city, place.country].filter(Boolean).join(', ');
      if (!query) return null;
      try {
        const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&q='
          + encodeURIComponent(query);
        const res = await fetch(url, {
          headers: { 'Accept-Language': 'en', 'User-Agent': 'BucketListApp/1.0' }
        });
        const data = await res.json();
        if (data && data.length > 0) {
          return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
        }
      } catch (e) { console.log('Geocode error', e); }
      return null;
    }

    function popupHtml(place) {
      const name = escapeHtml(place._title || 'Unknown');
      const cityCountry = escapeHtml([place.city, place.country].filter(Boolean).join(', '));
      const img = place._image || '';
      const catText = escapeHtml((place._catIcon || '✓') + ' ' + (place._catLabel || 'COMPLETED'));
      const memory = place.memory ? escapeHtml(place.memory.slice(0, 90)) : '';

      const imgHtml = img
        ? '<img class="popup-img" src="' + escapeHtml(img) + '" onerror="this.style.display=\\'none\\'" />'
        : '<div class="popup-img-placeholder">🌍</div>';

      return '<div class="popup-card">'
        + imgHtml
        + '<div class="popup-body">'
        + '<div class="popup-badge">' + catText + '</div>'
        + '<div class="popup-title">' + name + '</div>'
        + (cityCountry ? '<div class="popup-city">📍 ' + cityCountry + '</div>' : '')
        + (memory ? '<div class="popup-memory">💖 ' + memory + '</div>' : '')
        + '</div></div>';
    }

    async function plotPlaces() {
      if (!PLACES || PLACES.length === 0) {
        document.getElementById('stats-bar').textContent = '🗺️ No mapped places yet';
        document.getElementById('loader').classList.add('hidden');
        return;
      }

      const bounds = [];
      let pinned = 0;

      for (const place of PLACES) {
        let lat = place.lat ?? place.latitude;
        let lon = place.lon ?? place.longitude ?? place.lng;

        if (lat == null || lon == null) {
          const geo = await geocode(place);
          if (geo) { lat = geo.lat; lon = geo.lon; }
        }

        if (lat == null || lon == null) continue;

        const marker = L.marker([lat, lon], { icon: makePinIcon(place._catIcon) }).addTo(map);
        marker.bindPopup(popupHtml(place), { maxWidth: 240, minWidth: 210 });
        bounds.push([lat, lon]);
        pinned++;
      }

      if (bounds.length === 1) {
        map.setView(bounds[0], 10);
      } else if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [40, 40] });
      }

      document.getElementById('stats-bar').textContent =
        '✅ ' + pinned + ' mapped adventure' + (pinned !== 1 ? 's' : '');
      document.getElementById('loader').classList.add('hidden');
    }

    plotPlaces();
  </script>
</body>
</html>
  `;
};

export default function Map() {
  const [activeNav, setActiveNav] = useState('map');
  const [completedPlaces, setCompletedPlaces] = useState([]);
  const [unmappedCount, setUnmappedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mapHtml, setMapHtml] = useState('');

  useFocusEffect(
    useCallback(() => {
      const loadPlaces = async () => {
        setLoading(true);
        try {
          const all = await loadAllBucketItems();
          const completed = all.filter(
            (p) => (p.status || '').toLowerCase() === 'completed',
          );
          const mappable = completed.filter(hasMappableLocation);
          setCompletedPlaces(mappable);
          setUnmappedCount(completed.length - mappable.length);
          setMapHtml(buildMapHtml(mappable));
        } catch (e) {
          console.error('Map: failed to load places', e);
          setMapHtml(buildMapHtml([]));
        } finally {
          setLoading(false);
        }
      };
      loadPlaces();
    }, []),
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerIcon}>🗺️</Text>
          <View>
            <Text style={styles.headerTitle}>My Adventure Map</Text>
            <Text style={styles.headerSub}>
              {completedPlaces.length} mapped{' '}
              {completedPlaces.length === 1 ? 'item' : 'items'}
              {unmappedCount > 0 ? ` · ${unmappedCount} personal moment(s)` : ''}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.mapContainer}>
        {loading ? (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={GREEN} />
            <Text style={styles.loadingText}>Loading your adventures…</Text>
          </View>
        ) : completedPlaces.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🧭</Text>
            <Text style={styles.emptyTitle}>No mapped adventures yet!</Text>
            <Text style={styles.emptyHint}>
              Mark items with a city or country as{' '}
              <Text style={{ color: GREEN, fontWeight: '800' }}>Completed</Text>{' '}
              and they&apos;ll appear here as pins on the map.
            </Text>
          </View>
        ) : (
          <WebView
            source={{ html: mapHtml }}
            style={styles.webview}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            originWhitelist={['*']}
            mixedContentMode="always"
            allowFileAccess={true}
            startInLoadingState={true}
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
            renderLoading={() => (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color={GREEN} />
                <Text style={styles.loadingText}>Loading map…</Text>
              </View>
            )}
          />
        )}
      </View>

      {!loading && completedPlaces.length > 0 && (
        <View style={styles.legend}>
          <View style={styles.legendPin}>
            <View style={styles.legendPinDot} />
            <Text style={styles.legendText}>Completed place / moment</Text>
          </View>
          <Text style={styles.legendHint}>Tap a pin to see details</Text>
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
    paddingHorizontal: 20, paddingVertical: 14, backgroundColor: BG,
    borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIcon: { fontSize: 28 },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#1A1A1A', letterSpacing: -0.5 },
  headerSub: { fontSize: 12, color: GREEN, fontWeight: '700', marginTop: 1 },

  mapContainer: { flex: 1, backgroundColor: '#0a1628', overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: '#0a1628' },

  loadingOverlay: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#0a1628', gap: 14,
  },
  loadingText: { color: 'rgba(255,255,255,0.6)', fontSize: 14, fontWeight: '600' },
  emptyState: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 40, backgroundColor: '#0a1628',
  },
  emptyIcon: { fontSize: 52, marginBottom: 16 },
  emptyTitle: { fontSize: 22, fontWeight: '900', color: '#FFFFFF', marginBottom: 10, textAlign: 'center' },
  emptyHint: { fontSize: 14, color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: 22, fontWeight: '500' },

  legend: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingVertical: 10, backgroundColor: '#FFFFFF',
    borderTopWidth: 1, borderTopColor: '#EBEBEB',
  },
  legendPin: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendPinDot: {
    width: 14, height: 14, borderRadius: 7, backgroundColor: GREEN,
    borderWidth: 2, borderColor: '#FFFFFF', shadowColor: GREEN,
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.4, shadowRadius: 4, elevation: 3,
  },
  legendText: { fontSize: 13, fontWeight: '700', color: '#333' },
  legendHint: { fontSize: 11, color: '#999', fontWeight: '600' },
});
