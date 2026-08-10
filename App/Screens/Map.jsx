import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { WebView } from 'react-native-webview';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNavBar from '../../components/BottomNavBar';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const GREEN = '#0F6539';
const BG = '#F4F7F2';

// ─── BUILD LEAFLET HTML ────────────────────────────────────────────────────────
// places is a JSON string of completed place objects
const buildMapHtml = (places) => {
  const placesJson = JSON.stringify(places);

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Bucket List Map</title>

  <!-- Leaflet CSS -->
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />

  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body, #map { width: 100%; height: 100%; background: #1a1a2e; }

    /* Custom green completed marker */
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
      font-size: 15px;
      font-weight: 900;
      line-height: 1;
    }

    /* Popup styling */
    .leaflet-popup-content-wrapper {
      border-radius: 16px !important;
      box-shadow: 0 8px 30px rgba(0,0,0,0.18) !important;
      padding: 0 !important;
      overflow: hidden;
      min-width: 200px;
    }
    .leaflet-popup-content {
      margin: 0 !important;
    }
    .popup-card {
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .popup-img {
      width: 100%;
      height: 120px;
      object-fit: cover;
      display: block;
    }
    .popup-img-placeholder {
      width: 100%;
      height: 120px;
      background: linear-gradient(135deg, #0F6539, #1a8a50);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 36px;
    }
    .popup-body {
      padding: 12px 14px 14px;
    }
    .popup-badge {
      display: inline-block;
      background: #0F6539;
      color: #fff;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.5px;
      padding: 3px 8px;
      border-radius: 20px;
      margin-bottom: 6px;
    }
    .popup-title {
      font-size: 16px;
      font-weight: 900;
      color: #1a1a1a;
      line-height: 1.3;
      margin-bottom: 4px;
    }
    .popup-city {
      font-size: 12px;
      color: #777;
      font-weight: 600;
    }

    /* Loader overlay */
    #loader {
      position: fixed;
      inset: 0;
      background: #0a1628;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      transition: opacity 0.5s;
    }
    #loader.hidden { opacity: 0; pointer-events: none; }
    #loader-icon { font-size: 48px; margin-bottom: 16px; animation: spin 2s linear infinite; }
    @keyframes spin { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
    #loader-text { color: rgba(255,255,255,0.7); font-family: sans-serif; font-size: 14px; font-weight: 600; }

    /* Stats overlay */
    #stats-bar {
      position: fixed;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(255,255,255,0.95);
      border-radius: 30px;
      padding: 8px 20px;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 13px;
      font-weight: 700;
      color: #0F6539;
      z-index: 1000;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15);
      white-space: nowrap;
    }
  </style>
</head>
<body>

  <!-- Loading overlay -->
  <div id="loader">
    <div id="loader-icon">🧭</div>
    <div id="loader-text">Plotting your adventures…</div>
  </div>

  <!-- Stats bar -->
  <div id="stats-bar">📍 Loading…</div>

  <div id="map"></div>

  <!-- Leaflet JS -->
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

  <script>
    const PLACES = ${placesJson};

    // ── Init map centered on world
    const map = L.map('map', {
      center: [20, 0],
      zoom: 2,
      zoomControl: false,
    });

    // ── Free OpenStreetMap tile layer (no API key)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    // ── Add zoom control bottom-right
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // ── Custom green completed pin icon
    function makePinIcon() {
      return L.divIcon({
        className: '',
        html: '<div class="bucket-pin"><div class="bucket-pin-inner">✓</div></div>',
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -38],
      });
    }

    // ── Geocode a place using Nominatim (free, no key)
    async function geocode(place) {
      const query = [place.city, place.country].filter(Boolean).join(', ')
        || place.destinationName || place.title || '';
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

    // ── Build popup HTML for a place
    function popupHtml(place) {
      const name = place.destinationName || place.title || 'Unknown Place';
      const city = place.city || '';
      const country = place.country || '';
      const img = place.photoUrl || place.image || '';
      const cityCountry = [city, country].filter(Boolean).join(', ');

      const imgHtml = img
        ? '<img class="popup-img" src="' + img + '" onerror="this.style.display=\\'none\\'" />'
        : '<div class="popup-img-placeholder">🌍</div>';

      return '<div class="popup-card">'
        + imgHtml
        + '<div class="popup-body">'
        + '<div class="popup-badge">✓ COMPLETED</div>'
        + '<div class="popup-title">' + name + '</div>'
        + (cityCountry ? '<div class="popup-city">📍 ' + cityCountry + '</div>' : '')
        + '</div></div>';
    }

    // ── Main: geocode all places and add markers
    async function plotPlaces() {
      if (!PLACES || PLACES.length === 0) {
        document.getElementById('stats-bar').textContent = '🗺️ No completed places yet';
        document.getElementById('loader').classList.add('hidden');
        return;
      }

      const bounds = [];
      let pinned = 0;

      for (const place of PLACES) {
        // Use stored lat/lon if available, else geocode
        let lat = place.lat || place.latitude;
        let lon = place.lon || place.longitude || place.lng;

        if (lat == null || lon == null) {
          const geo = await geocode(place);
          if (geo) { lat = geo.lat; lon = geo.lon; }
        }

        if (lat == null || lon == null) continue; // skip if no coords found

        const marker = L.marker([lat, lon], { icon: makePinIcon() }).addTo(map);
        marker.bindPopup(popupHtml(place), { maxWidth: 240, minWidth: 200 });
        bounds.push([lat, lon]);
        pinned++;
      }

      // Fit map to all pins
      if (bounds.length === 1) {
        map.setView(bounds[0], 10);
      } else if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [40, 40] });
      }

      // Update stats bar
      document.getElementById('stats-bar').textContent =
        '✅ ' + pinned + ' place' + (pinned !== 1 ? 's' : '') + ' completed';

      // Hide loader
      document.getElementById('loader').classList.add('hidden');
    }

    plotPlaces();
  </script>
</body>
</html>
  `;
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function Map() {
  const navigation = useNavigation();
  const [activeNav, setActiveNav] = useState('map');
  const [completedPlaces, setCompletedPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mapHtml, setMapHtml] = useState('');

  // Load completed places on focus
  useFocusEffect(
    useCallback(() => {
      const loadPlaces = async () => {
        setLoading(true);
        try {
          const stored = await AsyncStorage.getItem('@bucketlist_destinations');
          const all = stored ? JSON.parse(stored) : [];
          const completed = all.filter(
            (p) => (p.status || '').toLowerCase() === 'completed',
          );
          setCompletedPlaces(completed);
          setMapHtml(buildMapHtml(completed));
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

      {/* ── HEADER */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerIcon}>🗺️</Text>
          <View>
            <Text style={styles.headerTitle}>My Adventure Map</Text>
            <Text style={styles.headerSub}>
              {completedPlaces.length} completed{' '}
              {completedPlaces.length === 1 ? 'place' : 'places'}
            </Text>
          </View>
        </View>
      </View>

      {/* ── MAP AREA */}
      <View style={styles.mapContainer}>
        {loading ? (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={GREEN} />
            <Text style={styles.loadingText}>Loading your adventures…</Text>
          </View>
        ) : completedPlaces.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🧭</Text>
            <Text style={styles.emptyTitle}>No adventures yet!</Text>
            <Text style={styles.emptyHint}>
              Mark places as{' '}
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
                if (targetUrl) {
                  Linking.openURL(targetUrl).catch(() => {});
                }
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

      {/* ── LEGEND */}
      {!loading && completedPlaces.length > 0 && (
        <View style={styles.legend}>
          <View style={styles.legendPin}>
            <View style={styles.legendPinDot} />
            <Text style={styles.legendText}>Completed place</Text>
          </View>
          <Text style={styles.legendHint}>Tap a pin to see details</Text>
        </View>
      )}

      {/* ── BOTTOM NAV */}
      <BottomNavBar activeTab={activeNav} onTabPress={setActiveNav} />
    </SafeAreaView>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: BG,
  },

  // HEADER
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: BG,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    fontSize: 28,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1A1A1A',
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: 12,
    color: GREEN,
    fontWeight: '700',
    marginTop: 1,
  },

  // MAP
  mapContainer: {
    flex: 1,
    backgroundColor: '#0a1628',
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
    backgroundColor: '#0a1628',
  },

  // LOADING / EMPTY
  loadingOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0a1628',
    gap: 14,
  },
  loadingText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    backgroundColor: '#0a1628',
  },
  emptyIcon: {
    fontSize: 52,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyHint: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
  },

  // LEGEND
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EBEBEB',
  },
  legendPin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendPinDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: GREEN,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: GREEN,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 3,
  },
  legendText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#333',
  },
  legendHint: {
    fontSize: 11,
    color: '#999',
    fontWeight: '600',
  },
});
