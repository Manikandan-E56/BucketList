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
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';
import { Toast } from './ToastManager';

const GREEN = '#0F6539';
const BG = '#F4F7F2';
const INPUT_BG = '#EFF3EF'; // light greenish background for inputs

// Dummy data for suggestions
const POPULAR_COUNTRIES = ['Indonesia', 'Japan', 'France', 'Italy', 'USA', 'Spain', 'Thailand', 'Vietnam', 'India', 'Australia'];
const POPULAR_CITIES = ['Uluwatu', 'Bali', 'Tokyo', 'Kyoto', 'Paris', 'Rome', 'New York', 'Barcelona', 'Bangkok', 'Sydney', 'Mumbai'];

export default function AddPlace() {

  const navigation = useNavigation();
  const route = useRoute();
  const placeToEdit = route.params?.placeToEdit || route.params?.place || null;
  const isEditing = Boolean(placeToEdit);

  const [destinationName, setDestinationName] = useState(
    placeToEdit?.destinationName || placeToEdit?.title || ''
  );
  const [description, setDescription] = useState(
    placeToEdit?.description || placeToEdit?.notes || ''
  );
  const [country, setCountry] = useState(placeToEdit?.country || '');
  const [city, setCity] = useState(placeToEdit?.city || '');
  const [photoUrl, setPhotoUrl] = useState(
    placeToEdit?.photoUrl || placeToEdit?.image || ''
  );
  const [mapUrl, setMapUrl] = useState(placeToEdit?.mapUrl || '');
  const [priority, setPriority] = useState(placeToEdit?.priority || 'Med');
  const [status, setStatus] = useState(placeToEdit?.status || '');

  // Autocomplete visibility states
  const [showCountrySuggestions, setShowCountrySuggestions] = useState(false);
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);

  const filteredCountries = POPULAR_COUNTRIES.filter(c => c.toLowerCase().includes(country.toLowerCase()));
  const filteredCities = POPULAR_CITIES.filter(c => c.toLowerCase().includes(city.toLowerCase()));

  const handleSave = async () => {
    if (!destinationName.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Destination Name is required.',
      });
      return;
    }

    try {
      const existingData = await AsyncStorage.getItem('@bucketlist_destinations');
      let destinations = existingData ? JSON.parse(existingData) : [];

      if (isEditing) {
        let updatedCount = 0;
        destinations = destinations.map((item) => {
          const sameId = item.id && placeToEdit.id && item.id === placeToEdit.id;
          const sameName =
            (item.title || item.destinationName || '').toLowerCase().trim() ===
            (placeToEdit.title || placeToEdit.destinationName || '').toLowerCase().trim();
          const sameCountry =
            (item.country || '').toLowerCase().trim() ===
            (placeToEdit.country || '').toLowerCase().trim();

          if (sameId || (sameName && sameCountry)) {
            updatedCount++;
            return {
              ...item,
              destinationName,
              title: destinationName,
              description,
              notes: description,
              country,
              city,
              photoUrl,
              image: photoUrl,
              mapUrl,
              priority,
              status: status || item.status || 'Planning',
              statusStyle: (status || item.status || 'Planning').toLowerCase(),
              updatedAt: new Date().toISOString(),
            };
          }
          return item;
        });

        if (updatedCount === 0) {
          destinations.push({
            id: placeToEdit.id || Date.now().toString(),
            destinationName,
            title: destinationName,
            description,
            notes: description,
            country,
            city,
            photoUrl,
            image: photoUrl,
            mapUrl,
            priority,
            status: status || 'Planning',
            statusStyle: (status || 'Planning').toLowerCase(),
            createdAt: new Date().toISOString(),
          });
        }
      } else {
        const newPlace = {
          id: Date.now().toString(),
          destinationName,
          title: destinationName,
          description,
          notes: description,
          country,
          city,
          photoUrl,
          image: photoUrl,
          mapUrl,
          priority,
          status: status || 'Planning',
          statusStyle: (status || 'Planning').toLowerCase(),
          createdAt: new Date().toISOString(),
        };
        destinations.push(newPlace);
      }

      await AsyncStorage.setItem('@bucketlist_destinations', JSON.stringify(destinations));

      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: isEditing
          ? 'Destination successfully updated!'
          : 'Destination successfully saved!',
      });

      // Clear form after save
      setDestinationName('');
      setDescription('');
      setCountry('');
      setCity('');
      setPhotoUrl('');
      setMapUrl('');
      setPriority('Med');
      setStatus('');
      navigation.goBack();
    } catch (error) {
      console.error(error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to save destination. Please try again.',
      });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={BG} />
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} activeOpacity={0.8} onPress={()=> navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.titleWrapper}>
          <Text style={styles.headerTitle}>{isEditing ? 'Edit Destination' : 'Add Destination'}</Text>
        </View>
        <View style={styles.placeholder} />
      </View>

      {/* Adding keyboardShouldPersistTaps to allow selecting suggestions */}
      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        
        {/* MAIN DETAILS CARD */}
        <View style={styles.card}>
          <Text style={styles.label}>Destination Name</Text>
          <TextInput 
            style={styles.input}
            value={destinationName}
            onChangeText={setDestinationName}
            placeholder="e.g. Uluwatu, Bali"
          />
          
          <Text style={[styles.label, { marginTop: 16 }]}>Description</Text>
          <TextInput 
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="e.g. Sunset cliff walks..."
            multiline
            textAlignVertical="top"
          />
        </View>

        {/* GRID LAYOUT: Country, City, Photo, Map */}
        <View style={[styles.gridContainer, { zIndex: 10 }]}>
          {/* COUNTRY */}
          <View style={[styles.card, styles.gridItem, { zIndex: 10 }]}>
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
            />
            {showCountrySuggestions && country.length > 0 && filteredCountries.length > 0 && (
              <View style={styles.suggestionsContainer}>
                {filteredCountries.slice(0, 4).map(item => (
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
          
          {/* CITY */}
          <View style={[styles.card, styles.gridItem, { zIndex: 10 }]}>
            <Text style={styles.label}>City</Text>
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
            />
            {showCitySuggestions && city.length > 0 && filteredCities.length > 0 && (
              <View style={styles.suggestionsContainer}>
                {filteredCities.slice(0, 4).map(item => (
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
          
          {/* PHOTO URL */}
          <View style={[styles.card, styles.gridItem, { zIndex: 1 }]}>
            <Text style={styles.label}>Photo URL</Text>
            <TextInput 
              style={styles.input} 
              value={photoUrl}
              onChangeText={(text) => {
                setPhotoUrl(text);
                
                
              }}
              placeholder="Paste image link" 
            />
          </View>
          
          {/* MAP URL */}
          <View style={[styles.card, styles.gridItem, { zIndex: 1 }]}>
            <Text style={styles.label}>Map URL</Text>
            <TextInput 
              style={styles.input} 
              value={mapUrl}
              onChangeText={(text) => {
                setMapUrl(text);
                
              }}
              placeholder="Google Map link" 
            />
          </View>
        </View>

        {/*Image Preview */}
        {
            photoUrl && (
                <View style={styles.card}>
                    <Text style={styles.label}>Photo Preview</Text>
                    <Image
                        source={{ uri: photoUrl }}
                        style={styles.previewImage}
                    />
                </View>
            )
        }
        {
            mapUrl && (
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
                            if (targetUrl) {
                              Linking.openURL(targetUrl).catch(() => {});
                            }
                            return false;
                          }
                          return true;
                        }}
                    />
                </View>
            )
        }

        {/* PRIORITY & STATUS CARD */}
        <View style={styles.card}>
          <Text style={styles.label}>Priority Level</Text>
          <View style={styles.priorityRow}>
            <TouchableOpacity 
              style={[styles.priorityBtn, priority === 'Low' && styles.priorityBtnSelected]}
              onPress={() => setPriority('Low')}
            >
              <Text style={[styles.priorityBtnText, priority === 'Low' && styles.priorityBtnTextSelected]}>Low</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.priorityBtn, priority === 'Med' && styles.priorityBtnSelected]}
              onPress={() => setPriority('Med')}
            >
              <Text style={[styles.priorityBtnText, priority === 'Med' && styles.priorityBtnTextSelected]}>Med</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.priorityBtn, priority === 'High' && styles.priorityBtnSelected]}
              onPress={() => setPriority('High')}
            >
              <Text style={[styles.priorityBtnText, priority === 'High' && styles.priorityBtnTextSelected]}>High</Text>
            </TouchableOpacity>
          </View>

          
        </View>
        <View style={styles.card}>
            <Text style={[styles.label]}>Status</Text>
            <View style={styles.priorityRow}>
            <TouchableOpacity 
              style={[styles.priorityBtn, status === 'Completed' && styles.priorityBtnSelected]}
              onPress={() => setStatus('Completed')}
            >
              <Text style={[styles.priorityBtnText, status === 'Completed' && styles.statusSelected]}>Completed</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.priorityBtn, status === 'Planning' && styles.priorityBtnSelected]}
              onPress={() => setStatus('Planning')}
            >
              <Text style={[styles.priorityBtnText, status === 'Planning' && styles.statusSelected]}>Planning</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Bottom spacing for absolute button */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* STICKY SAVE BUTTON */}
      <View style={styles.bottomBtnContainer}>
        <TouchableOpacity style={styles.saveBtn} activeOpacity={0.8} onPress={handleSave}>
          <Text style={styles.saveBtnIcon}>✓</Text>
          <Text style={styles.saveBtnText}>{isEditing ? 'Update Destination' : 'Save Destination'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    
    backgroundColor: BG,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 20,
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
    width: 64,
    height: 34,
    borderRadius: 14, // Modern squircle shape
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: GREEN,
  },
  backIcon: {
    fontSize: 25,
    color: '#FFFFFF',
    fontWeight: '800',
    lineHeight: 28, // Helps vertically center the arrow perfectly
  },
  titleWrapper: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1A1A1A',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: GREEN,
    fontWeight: '600',
    marginTop: 2,
  },
  placeholder: {
    width: 44, // matches back button width to center title perfectly
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  
  // Section Headers
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  optionalText: {
    fontSize: 14,
    color: '#2B6CB0', // A blue shade
    fontWeight: '600',
  },
  
  // Search Input
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  searchIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1A1A1A',
  },
  
  // Images
  imagesScroll: {
    marginBottom: 20,
  },
  imageWrapper: {
    width: 110,
    height: 150,
    marginRight: 12,
    borderRadius: 16,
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
  imageOverlayText: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  checkmarkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: GREEN,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  checkmarkIcon: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  
  // Cards & Inputs
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridItem: {
    width: '48%', // roughly 50% minus margin gap
    marginBottom: 16,
    position: 'relative', // so absolute suggestions stay within relative container if possible, but we use top/left manually.
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4A5568',
    marginBottom: 8,
  },
  input: {
    backgroundColor: INPUT_BG,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1A1A1A',
  },
  textArea: {
    height: 100,
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginTop: 8,
    backgroundColor: '#F0F4EF',
  },
  
  // Autocomplete Suggestions
  suggestionsContainer: {
    position: 'absolute',
    top: 75, // Adjust based on label + input height
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 5,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  suggestionItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4EF',
  },
  suggestionText: {
    fontSize: 14,
    color: '#1A1A1A',
  },

  // Priority Buttons
  priorityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  priorityBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: INPUT_BG,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  priorityBtnSelected: {
    backgroundColor: '#EBF8FF', // light blue
    borderColor: '#0284c7', // blue border
  },
  priorityBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4A5568',
  },
  priorityBtnTextSelected: {
    color: '#0284c7',
  },

  //status Button 

  statusRow: {
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: "white",
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  statusSelected: {
    backgroundColor: '#EBF8FF',
    borderColor: '#0284c7',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4A5568',
  },
  statusTextSelected: {
    color: '#0284c7',
  },
  
  // Bottom Button
  bottomBtnContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30, // account for safe area in iOS
    backgroundColor: 'rgba(244, 247, 242, 0.9)', // Match BG color with slight transparency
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
    shadowOpacity: 0.1,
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
