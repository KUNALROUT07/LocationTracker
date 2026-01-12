import { Image } from 'expo-image';
import { Alert, Button, Platform, StyleSheet, Text, View } from 'react-native';

import ParallaxScrollView from '@/components/ParallaxScrollView';
import * as Linking from 'expo-linking'; // ✅ Added to open app settings
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications'; // ✅ Added to request notification permissions
import React, { useEffect } from 'react';

import NativeTaskRunner from "../../specs/NativeTaskRunner";

export default function HomeScreen() {
  const [enabled, setEnabled] = React.useState(false);

  useEffect(() => {
    requestPermissions(); // ✅ Changed from abc() to improved permission handler
  }, []);

  // ✅ Replaced old abc() with this enhanced function
  async function requestPermissions() {
    // 1. Request foreground location permission
    let { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
    if (fgStatus !== 'granted') {
      Alert.alert('Permission Needed', 'Foreground location permission is required.');
      return;
    }

    // 2. Request background location permission (Android only)
    if (Platform.OS === 'android') {
      const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
      if (bgStatus !== 'granted') {
        Alert.alert(
          'Background Location Required',
          'To enable "All the time" location access, please allow it from settings.',
          [
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
            { text: 'Cancel', style: 'cancel' },
          ]
        );
      }
    }

    // 3. Request notification permissions
    const { status: notifStatus } = await Notifications.requestPermissionsAsync();
    if (notifStatus !== 'granted') {
      Alert.alert('Notification Disabled', 'Notification permission not granted.');
    } else {
      console.log('✅ Notifications allowed');
    }

    // 4. Try to get current location
    try {
      console.log("📍 Getting location at start...");
      const location = await Location.getCurrentPositionAsync();
      console.log(location);
    } catch (err) {
      console.log("⚠️ Error fetching location:", err);
    }
  }

  async function onLocPress(): Promise<void> {
    try {
      if (enabled) {
        return;
      }

      try {
        NativeTaskRunner.startService(); // ✅ Start location background task
        setEnabled(true);
      } catch (error) {
        console.log(error);
      }
      console.log("✅ Location service started");
    } catch (error) {
      console.log(error);
    }
  }

  function onLocStop() {
    try {
      NativeTaskRunner.stopService(); // ✅ Stop location background task
      setEnabled(false);
      console.log("🛑 Location service stopped");
    } catch (error) {
      console.log(error);
    }
  }

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#A1CEDC', dark: '#1D3D47' }}
      headerImage={
        <Image
          source={require('@/assets/images/partial-react-logo.png')}
          style={styles.reactLogo}
        />
      }>
      <View style={styles.toolbar}>
        <Text style={styles.title}>Location Background Demo</Text>
        <Button title="Location Start" onPress={onLocPress} />
        <Button title="Stop" onPress={onLocStop} />
      </View>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 12,
    flex: 1,
    fontWeight: "bold",
    color: "#000",
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepContainer: {
    gap: 8,
    marginBottom: 8,
  },
  reactLogo: {
    height: 178,
    width: 290,
    bottom: 0,
    left: 0,
    position: 'absolute',
  },
  toolbar: {
    height: 57,
    flexDirection: "row",
    paddingLeft: 10,
    paddingRight: 10,
    alignItems: "center",
    backgroundColor: "#fedd1e",
  },
});
