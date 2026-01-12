// 📦 Import local data storage utility (used to persist route history)
import AsyncStorage from "@react-native-async-storage/async-storage";

// 📍 Import location utilities from Expo
import * as Location from "expo-location";
const { Accuracy } = Location;

// 📐 Define the type of each stored location entry
type LocationEntry = {
  index: number;
  latitude: number;
  longitude: number;
  timestamp: number;
  speed?: number; // 💨 Calculated in m/s from distance and time
  movementType?: "Stationary" | "Walking" | "Driving"; // 🏃 Movement classification
};

// 📏 Helper function to calculate distance between two lat/lon points using Haversine formula
const getDistanceFromLatLonInMeters = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const R = 6371e3; // 🌍 Radius of Earth in meters
  const dLat = toRad(lat2 - lat1); // ΔLatitude in radians
  const dLon = toRad(lon2 - lon1); // ΔLongitude in radians

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // 📐 Final distance in meters
};

// 🚦 Categorize movement type based on speed (in m/s)
const getMovementType = (speed: number): "Stationary" | "Walking" | "Driving" => {
  if (speed <= 0.5) return "Stationary";
  if (speed <= 2.5) return "Walking";
  return "Driving";
};

// 🧠 Main headless task function (used in background service)
module.exports = async () => {
  console.log("⏳ Background location task triggered");

  try {
    // 📍 Get current location with highest accuracy
    const location = await Location.getCurrentPositionAsync({
      accuracy: Accuracy.BestForNavigation,
    });

    // ❌ Fallback check if location data is invalid
    if (!location || !location.coords) {
      console.log("⚠️ No location data");
      return;
    }

    // 🗺️ Extract necessary location fields
    const { latitude, longitude } = location.coords;
    const timestamp = location.timestamp;

    // 🧾 Load existing stored locations from AsyncStorage
    const existingDataJson = await AsyncStorage.getItem("locData");
    let locationArray: LocationEntry[] = existingDataJson
      ? JSON.parse(existingDataJson)
      : [];

    // Defaults before filtering
    let speed = 0;
    let movementType: LocationEntry["movementType"] = "Stationary";

    // 🔁 If previous location exists, compute distance and speed
    if (locationArray.length > 0) {
      const lastEntry = locationArray[0];

      // 📏 Calculate distance from last known location
      const distance = getDistanceFromLatLonInMeters(
        lastEntry.latitude,
        lastEntry.longitude,
        latitude,
        longitude
      );

      // 🕒 Calculate time difference in seconds
      const timeDiffSec = (timestamp - lastEntry.timestamp) / 1000;

      // 💨 Calculate speed in meters/second
      speed = timeDiffSec > 0 ? distance / timeDiffSec : 0;

      // 🧠 Determine movement type based on speed
      movementType = getMovementType(speed);

      // 🚫 Filter conditions:
      // If distance is too small (<200m) or user is not "Driving", ignore storing
      if (distance < 200 || movementType !== "Driving") {
        console.log(
          `📍 Ignored | Distance: ${distance.toFixed(2)}m | Speed: ${speed.toFixed(
            2
          )} m/s | Movement: ${movementType}`
        );
        return; // Skip storing this location
      }

      // ✅ Passed filtering, proceed to store
      console.log(
        `✅ Stored | Distance: ${distance.toFixed(2)}m | Speed: ${speed.toFixed(
          2
        )} m/s | Movement: ${movementType}`
      );
    } else {
      // 🆕 If no previous data, save the first point
      console.log("🆕 First location saved.");
    }

    // 🗃️ Build new location entry
    const newEntry: LocationEntry = {
      index: 0,
      latitude,
      longitude,
      timestamp,
      speed,
      movementType,
    };

    // 🔄 Update array:
    // - Add new entry at top
    // - Keep only latest 2640 entries (~11 hrs of data @ 15s intervals)
    // - Reassign indices for visualization/order
    locationArray = [newEntry, ...locationArray.slice(0, 5760)].map((item, idx) => ({
      ...item,
      index: idx,
    }));

    // 💾 Save updated location list back to storage
    await AsyncStorage.setItem("locData", JSON.stringify(locationArray));
    console.log("📦 Stored:", newEntry);

  } catch (error) {
    // 🚨 Catch any errors
    console.error("❌ Error in watchPosition:", error);
  }
};
