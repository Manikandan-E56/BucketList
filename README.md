# 🧭 BucketList — Places, Special Moments & Life Goals Tracker

**BucketList** is a React Native (Expo SDK 54) mobile app for planning, tracking, and reliving your **places**, **special moments**, **adventures**, **life goals**, and **events**—all stored locally on your device with interactive checklists, memories, world map pins, and CSV backup/restore.

---

## 🌟 Key Features

### ✨ Beyond Just Places
Create and organize five types of bucket list items:
- 📍 **Place** — Dream destinations, cities, and landmarks
- ✨ **Special Moment** — Milestones, celebrations, and unforgettable personal moments
- 🪂 **Adventure** — Outdoor thrills, trips, and adrenaline experiences
- 🎯 **Life Goal** — Personal, fitness, creative, or career milestones
- 🎟️ **Event** — Concerts, festivals, shows, and cultural experiences

### 📝 Rich Item Details
Every item in your bucket list can capture:
- **Story / Why It Matters**: Notes and context behind the goal or destination
- **With Whom (Companions)**: Quick presets (`Solo`, `Partner`, `Family`, `Friends`, `Pet`) or custom names
- **Target Date / Timeline**: Quick presets (`Anytime`, `This Year`, `Summer`, `Birthday`, `Anniversary`), custom text, or exact calendar date picker
- **Estimated Budget**: Optional cost or `"Free"` note
- **Vibe & Mood Tags**: Multi-select tags (`#Milestone`, `#Romantic`, `#Thrilling`, `#Peaceful`, `#Celebration`, `#Food & Culture`, `#Once in a Lifetime`, `#Nature`)
- **Interactive Checklist / Milestones**: Add, check off, and remove sub-steps; progress percentage updates automatically
- **Optional Location & Map Link**: Country/city autocomplete suggestions plus optional Google Maps URL (non-place moments don't require a location)
- **Cover Photos**: Paste any image URL or pick from category-tailored quick cover suggestions with live preview
- **Special Memory & Rating**: When marked **Completed**, record a completion date, a 1–5 star rating, and a highlight/memory note

---

## 📱 Screens Overview

- **🏠 Home (`App/Screens/Home.jsx`)**
  - Live summary badge (`total items · completed ✓`).
  - Search across titles, countries, cities, companions, descriptions, and tags.
  - Category filter chips (`All`, `Places`, `Special Moments`, `Adventures`, `Life Goals`, `Events`).
  - **Recent Completed** horizontal carousel and **Upcoming Bucket Lists** list—tap any card to open the interactive detail sheet.
  - Floating `+` button to add a new place, moment, or goal.

- **📋 Lists (`App/Screens/Lists.jsx`) & Detail Collection (`components/AllPlaces.jsx`)**
  - Filter by category type and status (`All`, `Completed`, `Upcoming`).
  - Toggle grouping between **🌍 Country** (items without a country group cleanly under their category) and **✨ Category**.
  - Multi-select mode (`Select` or long-press) to batch-delete groups.
  - Tap any group card to explore all items inside `AllPlaces`, filter by `All` / `Completed` / `Planning` / `Wishlist`, and open item details.

- **🗺️ Adventure Map (`App/Screens/Map.jsx`)**
  - Interactive world map powered by **Leaflet.js** and **OpenStreetMap** inside `react-native-webview`.
  - Geocodes completed items that have a city, country, or coordinates via Nominatim and plots category-badged pins.
  - Tap any pin for a rich popup showing the cover photo, category badge, location, and memory snippet.
  - Completed personal moments without a location are counted separately in the header.

- **👤 Profile (`App/Screens/Profile.jsx`)**
  - Editable profile card (**Name**, **Tagline/Bio**, **Avatar URL**).
  - Stats overview (**Total**, **Completed**, **Countries**, **Upcoming**), **Bucket List Breakdown** by category, and overall progress bar.
  - Tappable **Recently Completed** items list.
  - **💾 CSV Export & Import**: Export your complete bucket list (including moments, tags, checklists, memories, and ratings) to `MyBucketList.csv` and share via the native share sheet, or import from a CSV backup.

---

## 🛠️ Technology Stack

- **Framework**: [Expo](https://expo.dev) (`~54.0.35`) & React Native (`0.81.5`, React `19.1.0`)
- **Navigation**: `@react-navigation/native` & `@react-navigation/native-stack`
- **Local Storage**: `@react-native-async-storage/async-storage`
- **Map & Web**: `react-native-webview` with Leaflet.js & OpenStreetMap / Nominatim
- **Styling**: React Native `StyleSheet` & NativeWind (`^4.2.6`)
- **Files & Sharing**: `expo-file-system`, `expo-sharing`, `expo-document-picker`
- **UI & Safe Area**: `react-native-safe-area-context`, `react-native-gesture-handler`, `expo-status-bar`

---

## 📁 Project Structure

```text
BucketList/
├── App/
│   └── Screens/
│       ├── Home.jsx              # Dashboard, search, category filters, carousels & detail modal
│       ├── Lists.jsx             # Country & Category grouping, filters, multi-select delete
│       ├── Map.jsx               # Leaflet world map for completed mappable items
│       └── Profile.jsx           # Profile editor, stats, category breakdown & CSV backup
├── components/
│   ├── AddPlace.jsx              # Add/Edit screen for places, special moments, adventures, goals & events
│   ├── AllPlaces.jsx             # Group items list view with status filters
│   ├── BottomNavBar.jsx          # Bottom navigation bar
│   ├── DatePickerModal.jsx       # Reusable calendar modal (target & completion dates)
│   ├── ItemDetailModal.jsx       # Interactive bottom sheet (checklists, memory, rating, actions)
│   ├── ToastConfig.jsx           # Toast configuration styles
│   └── ToastManager.jsx          # Custom animated toast notifications
├── constants/
│   └── bucketItems.js            # Categories, presets, vibe tags, quick covers & item helpers
├── utils/
│   └── bucketStorage.js          # AsyncStorage CRUD & checklist/completion helpers
├── assets/                       # App icons and splash screen images
├── App.tsx                       # Root navigation stack & ToastContainer
├── app.json                      # Expo app configuration
├── eas.json                      # EAS Build profiles
└── package.json                  # Dependencies and npm scripts
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- npm
- **Expo Go** on Android/iOS or an Android/iOS emulator

### Installation & Running

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the Expo development server**:
   ```bash
   npm start
   ```
   *(Or run `npx expo start -c` to clear the Metro cache.)*

3. **Run on a target platform**:
   - `npm run android` — Build/run on Android
   - `npm run ios` — Build/run on iOS
   - `npm run web` — Run in web mode
   - `npm run lint` — Run Expo ESLint checks

---

## 📊 CSV Export / Import Format

Exporting from **Profile** produces a 17-column CSV file (`MyBucketList.csv`) and supports importing both the current 17-column format and older 9-column backups:

```csv
DestinationName,Description,Country,City,PhotoUrl,MapUrl,Priority,Status,CompletedAt,Category,TargetDate,Companions,Tags,Budget,Memory,Rating,Checklist
"Watch the Northern Lights","Cozy under the arctic sky","Norway","Tromsø","https://...","","High","Completed","2026-02-14T18:00:00.000Z","moment","Winter 2026","Partner","Romantic|Once in a Lifetime","$1,500","Saw green auroras dance for an hour!","5","[{""id"":""1"",""text"":""Pack thermal layers"",""done"":true}]"
```

---

## 📄 License

This project is open-source and available under the MIT License.
