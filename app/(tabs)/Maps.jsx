// 🗺️ MapLibre and React Native imports for rendering maps, markers, layers, and UI
import {
  Camera,
  LineLayer,
  MapView,
  MarkerView,
  ShapeSource,
} from '@maplibre/maplibre-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

export default function OpenStreetMapScreen() {
  // 🌍 Stores user's current location as [longitude, latitude]
  const [userLocation, setUserLocation] = useState(null);

  // 📍 Array of raw coordinates collected from AsyncStorage
  const [routeCoords, setRouteCoords] = useState([]);

  // 🛣️ Optimized OSRM route coordinates for drawing a smooth route line
  const [osrmCoords, setOsrmCoords] = useState([]);

  // ⏳ Loading state for the "go to location" button
  const [buttonLoading, setButtonLoading] = useState(false);

  // 💬 Controls tooltip visibility (shown only on first load)
  const [showTooltip, setShowTooltip] = useState(false);

  // 🚶 Movement status label shown at the top (Stationary / Walking / Driving)
  const [movementType, setMovementType] = useState('Unknown');

  // 🎥 Ref to control the map camera programmatically
  const cameraRef = useRef(null);

  // 📡 Ref to store and later remove the live location watcher
  const locationSubscription = useRef(null);

  // 🧠 useEffect to initialize map + setup periodic data fetching every 3s
  useEffect(() => {
    initializeMap(); // Get permission, start location tracking, show tooltip

    // ⏱️ Fetch routeCoords from storage every 3s
    const interval = setInterval(fetchRouteCoordinates, 3000);

    // 🔁 Cleanup on unmount: clear interval & stop location tracking
    return () => {
      clearInterval(interval);
      if (locationSubscription.current) {
        locationSubscription.current.remove();
      }
    };
  }, []);

  // 🔧 Handles permission, tooltip, and starts watching live location
  const initializeMap = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.warn('Location permission not granted');
      return;
    }

    // 🗨️ Show tooltip on first launch only
    const tooltipShown = await AsyncStorage.getItem('tooltipShown');
    if (!tooltipShown) setShowTooltip(true);

    // 🚶 Start live location tracking using expo-location
    locationSubscription.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Highest,
        timeInterval: 1000,
        distanceInterval: 1,
      },
      (loc) => {
        if (loc.coords.latitude && loc.coords.longitude) {
          const coords = [loc.coords.longitude, loc.coords.latitude];
          setUserLocation(coords); // 🧭 Update userLocation state
          updateMovementStatus(loc.coords.speed); // 🛑 Update movement label
          // ⛔ No camera movement here to keep map static unless 📍 is pressed
        }
      }
    );

    await fetchRouteCoordinates(); // 📦 Fetch saved route data
  };

  // 🎥 Moves camera smoothly to given coordinates
  const moveCameraTo = (coords) => {
    if (!cameraRef.current) return;
    cameraRef.current.setCamera({
      centerCoordinate: coords,
      zoomLevel: 16,
      animationMode: 'flyTo',
      animationDuration: 800,
    });
  };

  // 📍 Called on "go to current location" button press
  const handleGoToCurrentLocation = async () => {
    try {
      setButtonLoading(true);
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      });

      const coords = [location.coords.longitude, location.coords.latitude];
      setUserLocation(coords); // 🧭 Update live position
      updateMovementStatus(location.coords.speed); // 🛑 Update speed status
      moveCameraTo(coords); // 🎥 Move map to current location

      // 💬 Hide tooltip after first press
      if (showTooltip) {
        setShowTooltip(false);
        await AsyncStorage.setItem('tooltipShown', 'true');
      }
    } catch (err) {
      console.warn('Error fetching current location', err);
    } finally {
      setButtonLoading(false);
    }
  };

  // 📦 Loads saved location data from AsyncStorage and updates routeCoords
  const fetchRouteCoordinates = async () => {
    try {
      const dataJson = await AsyncStorage.getItem('locData');
      const data = dataJson ? JSON.parse(dataJson) : [];

      // ➕ Convert to [lon, lat] for map rendering
      const coordsArray = data.map((item) => [item.longitude, item.latitude]);
      setRouteCoords(coordsArray);

      // 🚚 If 2+ points, calculate optimized route via OSRM
      if (coordsArray.length >= 2) {
        fetchOSRMRouteWithWaypoints(coordsArray);
      }

      // 🚥 Update movement type based on latest speed
      const latest = data[data.length - 1];
      if (latest && typeof latest.speed !== 'undefined') {
        updateMovementStatus(latest.speed);
      }
    } catch (error) {
      console.error('Error loading route coordinates:', error);
    }
  };

  // 🔁 Fetches a full route using multiple waypoints from OSRM
  const fetchOSRMRouteWithWaypoints = async (coordsArray) => {
    try {
      // 🔄 Reverse to make it from oldest to newest (start ➡ end)
      const reversedCoords = [...coordsArray].reverse();

      // const coordString = coordsArray.map(([lon, lat]) => `${lon},${lat}`).join(';');

      // 📍 Build coordinate string for OSRM
      const coordString = reversedCoords.map(([lon, lat]) => `${lon},${lat}`).join(';');

      const url = `https://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`;

      const response = await fetch(url);
      const json = await response.json();

      // ✅ If valid response, update route coordinates
      if (json.code === 'Ok') {
        const coordinates = json.routes[0].geometry.coordinates;
        setOsrmCoords(coordinates);
      } else {
        console.warn('OSRM multi-point route fetch failed:', json.code);
      }
    } catch (err) {
      console.error('Error fetching OSRM multi-point route:', err);
    }
  };

  // 🛑 Sets the movement status label based on speed in m/s
  const updateMovementStatus = (speed) => {
    if (speed === null || typeof speed === 'undefined') return;
    if (speed <= 0.5) setMovementType(' 🚦 Stationary');
    else if (speed <= 2.5) setMovementType('🚶 Walking');
    else setMovementType('🚗 Driving');
  };

  // 🧱 GeoJSON structures for drawing lines on the map
  // raw Polyline
  const routeGeoJSON = {
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: routeCoords },
  };

  // OSRM Route structure 
  const osrmRouteGeoJSON = {
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: osrmCoords },
  };

  // 🖼️ UI Rendering
  return (
    <View style={styles.container}>
      {userLocation ? (
        <MapView
          style={styles.map}
          mapStyle="https://api.maptiler.com/maps/streets-v2/style.json?key=tQysCrBKoq8jCSKbQvQI"
        >
          {/* 🎥 Camera controller */}
          <Camera ref={cameraRef} />

          {/* 📍 Marker to show current user position */}
          <MarkerView coordinate={userLocation}>
            <View style={styles.marker} />
          </MarkerView>

          {/* 🛣️ Draw optimized OSRM route if available */}
          {osrmCoords.length >= 2 && (
            <ShapeSource id="osrmRouteSource" shape={osrmRouteGeoJSON}>
              <LineLayer
                id="osrmRouteGeoJSON"
                style={{
                  lineColor: '#0000FF',
                  lineWidth: 4,
                  lineJoin: 'round',
                  lineCap: 'round',
                }}
              />
            </ShapeSource>
          )}
        </MapView>
      ) : (
        // ⏳ Loader until initial location is fetched
        <ActivityIndicator size="large" color="#1e90ff" style={{ flex: 1 }} />
      )}

      {/* 📍 Button to manually move map to current location */}
      <TouchableOpacity
        style={styles.currentLocationButton}
        onPress={handleGoToCurrentLocation}
        disabled={buttonLoading}
      >
        {buttonLoading ? (
          <ActivityIndicator size="small" color="#1e90ff" />
        ) : (
          <Text style={styles.buttonText}>📍</Text>
        )}
      </TouchableOpacity>

      {/* 💬 Tooltip shown only first time */}
      {showTooltip && (
        <View style={styles.tooltip}>
          <Text style={styles.tooltipText}>Press 📍 to go to your current location</Text>
        </View>
      )}

      {/* 🚦 Status label for movement */}
      <View style={styles.statusBoxTop}>
        <Text style={styles.statusText}>{movementType}</Text>
      </View>
    </View>
  );
}

// 🎨 Styles for map, buttons, marker, tooltip, and status box
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  marker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#83455680',
    borderWidth: 2,
    borderColor: 'white',
  },
  currentLocationButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 30,
    elevation: 5,
  },
  buttonText: {
    fontSize: 20,
  },
  tooltip: {
    position: 'absolute',
    bottom: 80,
    right: 20,
    backgroundColor: '#007BFF',
    padding: 10,
    borderRadius: 8,
    elevation: 5,
  },
  tooltipText: {
    fontSize: 14,
    color: '#fff',
  },
  statusBoxTop: {
    position: 'absolute',
    top: 50,
    left: 20,
    backgroundColor: 'white',
    padding: 8,
    borderRadius: 8,
    elevation: 3,
  },
  statusText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});
