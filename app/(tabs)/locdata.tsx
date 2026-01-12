import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

type LocationEntry = {
  index: number;
  latitude: number;
  longitude: number;
  timestamp: number;
};

const LocData = () => {
  const [locationData, setLocationData] = useState<LocationEntry[]>([]);

  const fetchLocationData = async () => {
    try {
      const dataJson = await AsyncStorage.getItem('locData');
      const data = dataJson ? JSON.parse(dataJson) : [];
      setLocationData(data);
    } catch (error) {
      console.error('Error fetching location data:', error);
    }
  };

  const clearLocationData = async () => {
    try {
      await AsyncStorage.removeItem('locData');
      setLocationData([]);
      Alert.alert('Success', 'Location data cleared.');
    } catch (error) {
      console.error('Error clearing location data:', error);
      Alert.alert('Error', 'Could not clear location data.');
    }
  };

  useEffect(() => {
    fetchLocationData();
  }, []);

  const getDistanceFromLatLonInMeters = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number => {
    const toRad = (value: number) => (value * Math.PI) / 180;
    const R = 6371e3; // meters
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const timeString = date.toLocaleTimeString();
    const dateString = date.toLocaleDateString();
    return { timeString, dateString };
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.button} onPress={fetchLocationData}>
        <Text style={styles.buttonText}>📡 Fetch Latest Location Data</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.button, styles.clearButton]} onPress={clearLocationData}>
        <Text style={styles.buttonText}>🗑️ Clear All Stored Location Data</Text>
      </TouchableOpacity>

      {/* Table headers */}
      <View style={styles.rowHeader}>
        <Text style={styles.headerCell}>#</Text>
        <Text style={styles.headerCell}>Lat</Text>
        <Text style={styles.headerCell}>Lon</Text>
        <Text style={styles.headerCell}>Timestamp</Text>
        <Text style={styles.headerCell}>Distance (m)</Text>
      </View>

      <ScrollView style={styles.dataContainer}>
        {locationData.map((item, index) => {
          const { timeString, dateString } = formatTimestamp(item.timestamp);

          let distance = '--';
          if (index < locationData.length - 1) {
            const prev = locationData[index + 1];
            const d = getDistanceFromLatLonInMeters(
              item.latitude, item.longitude,
              prev.latitude, prev.longitude
            );
            distance = `${d.toFixed(2)}`;
          }

          return (
            <View key={index} style={styles.row}>
              <Text style={styles.cell}>{item.index}</Text>
              <Text style={styles.cell}>{item.latitude.toFixed(6)}</Text>
              <Text style={styles.cell}>{item.longitude.toFixed(6)}</Text>
              <Text style={styles.cellTimestamp}>
                {timeString}
                {'\n'}
                {dateString}
              </Text>
              <Text style={styles.cell}>{distance}</Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

export default LocData;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 40,
    paddingHorizontal: 10,
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#1e90ff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  clearButton: {
    backgroundColor: '#dc143c',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  rowHeader: {
    flexDirection: 'row',
    backgroundColor: '#eee',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderColor: '#ccc',
  },
  headerCell: {
    flex: 1,
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 12,
  },
  dataContainer: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderColor: '#ddd',
  },
  cell: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
  },
  cellTimestamp: {
    flex: 1.5,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 16,
  },
});
