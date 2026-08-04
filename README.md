# 🌍 BucketList - Travel Destination & Bucket List Tracker

**BucketList** is a beautiful, feature-packed React Native (Expo) mobile application designed to help travel enthusiasts plan, track, and visualize their dream destinations across the globe.

---

## 🌟 Key Features

- **🏠 Interactive Dashboard (Home)**
  - View summary cards for **Total**, **Completed**, **Countries**, and **Upcoming** places.
  - Explore a visual **Completed Destinations** carousel with completed dates and badges.
  - Track **Upcoming Destinations** with real-time progress bars (0-100%) and status tags (*Planning*, *Wishlist*, *Completed*).
  - Quick search filter to find destinations instantly.

- **🗺️ Interactive World Map (Map)**
  - Full-screen interactive world map powered by **Leaflet.js** via WebView.
  - Pinpoints your completed places on the map with custom green markers.
  - Tap any pin to open an interactive popup with destination image, country details, and one-tap directions in **Google Maps**.

- **📂 Organized Lists & Collections (Lists)**
  - Switch between **All Destinations** and **Grouped by Country** views.
  - Filter items by status: *All*, *Planning*, *Completed*, *Wishlist*.
  - Update progress or delete items on the fly.
  - Add new destinations with custom photos, countries, cities, and priority notes.

- **👤 Dynamic User Profile (Profile)**
  - Custom user profile card with editable **Name**, **Tagline/Bio**, and **Avatar Image**.
  - Overall progress tracking percentage badge and visual progress bar.
  - List of recently completed travel goals.
  - **💾 Data Backup & Restore (CSV Import/Export)**:
    - **Export CSV**: Backup your full destination list to a `.csv` file and share it via native device share sheet.
    - **Import CSV**: Restore or import bucket list entries from CSV backups seamlessly.

---

## 🛠️ Technology Stack

- **Framework**: [Expo](https://expo.dev) / React Native
- **Navigation**: React Navigation (`@react-navigation/native`, `@react-navigation/bottom-tabs`)
- **State & Storage**: `@react-native-async-storage/async-storage` for local data persistence
- **Map Integration**: `react-native-webview` with Leaflet.js
- **File & Data Management**: `expo-file-system`, `expo-sharing`, `expo-document-picker`
- **Safe Area**: `react-native-safe-area-context`

---

## 📁 Project Structure

```text
BucketList/
├── App/
│   └── Screens/
│       ├── Home.jsx       # Main dashboard with stats, carousels & add modal
│       ├── Lists.jsx      # List management & country grouping
│       ├── Map.jsx        # Interactive Leaflet world map view
│       └── Profile.jsx    # User profile, statistics, and CSV Import/Export
├── components/
│   └── BottomNavBar.jsx  # Bottom navigation tab bar
├── assets/                # App icons, splash screens, and images
├── App.tsx                # App entry point with navigation configuration
└── package.json           # Dependencies and scripts
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn
- **Expo Go** app installed on iOS / Android device or an Emulator

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/Manikandan-E56/BucketList.git
   cd BucketList
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the Expo development server**:
   ```bash
   npx expo start -c
   ```

4. **Run on your device/emulator**:
   - Scan the QR code using **Expo Go** (Android) or the **Camera app** (iOS).
   - Press `a` for Android Emulator or `i` for iOS Simulator.

---

## 📊 CSV Export / Import Format

When exporting or importing data in the **Profile** screen, the CSV file uses the following structure:

```csv
DestinationName,Description,Country,City,PhotoUrl,MapUrl,Priority,Status,CompletedAt
"Eiffel Tower","Visit the top deck","France","Paris","https://...","https://maps.google.com/?q=Paris","High","Completed","2024-05-15T10:00:00.000Z"
```

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
