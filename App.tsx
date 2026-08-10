import './global.css';               // ← NativeWind: must be first import
import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ToastContainer from './components/ToastManager';

import Home  from './App/Screens/Home';
import Lists from './App/Screens/Lists';
import Map   from './App/Screens/Map'
import Profile from './App/Screens/Profile';
import AddPlace from './components/AddPlace';
import AllPlaces from './components/AllPlaces';


const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider >
      <NavigationContainer>
        <StatusBar style="dark" />
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="Home"  component={Home} />
          <Stack.Screen name="Lists" component={Lists} />
          <Stack.Screen name="Map"   component={Map} />
          <Stack.Screen name="Profile" component={Profile}/>
          <Stack.Screen name="AddPlace" component={AddPlace}/>
          <Stack.Screen name="AllPlaces" component={AllPlaces}/>
        </Stack.Navigator>
      </NavigationContainer>
      <ToastContainer />
    </SafeAreaProvider>
  );
}
