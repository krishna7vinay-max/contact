import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, Alert, Linking, Platform, SafeAreaView
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

const STORAGE_KEY = '@persons_data';

export default function App() {
  const [persons, setPersons] = useState([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loadingLoc, setLoadingLoc] = useState(false);

  useEffect(() => {
    loadPersons();
  }, []);

  const loadPersons = async () => {
    try {
      const json = await AsyncStorage.getItem(STORAGE_KEY);
      if (json) setPersons(JSON.parse(json));
    } catch (e) {
      console.log('Load error:', e);
    }
  };

  const savePersons = async (list) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  };

  const getLocation = async () => {
    setLoadingLoc(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission chahiye', 'Location access ke bina save nahi hoga');
        setLoadingLoc(false);
        return null;
      }
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      return { lat: loc.coords.latitude, lng: loc.coords.longitude };
    } catch (e) {
      Alert.alert('Error', 'Location nahi mili. Phone me test karein.');
      return null;
    } finally {
      setLoadingLoc(false);
    }
  };

  const handleAdd = async () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Error', 'Name aur phone zaroori hai');
      return;
    }

    const coords = await getLocation();
    if (!coords) return;

    const newPerson = {
      id: Date.now().toString(),
      name: name.trim(),
      phone: phone.trim(),
      lat: coords.lat,
      lng: coords.lng,
    };

    const updated = [newPerson, ...persons];
    setPersons(updated);
    await savePersons(updated);
    setName('');
    setPhone('');
    Alert.alert('Success', 'Contact save ho gaya!');
  };

  const dialPhone = (phone) => {
    const cleaned = phone.replace(/[^\d+]/g, '');
    Linking.openURL(`tel:${cleaned}`);
  };

  const navigateTo = async (lat, lng) => {
    const coords = encodeURIComponent(`${lat},${lng}`);
    const url = Platform.OS === 'android'
      ? `google.navigation:q=${coords}`
      : `maps:?q=${coords}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) await Linking.openURL(url);
      else await Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${coords}`);
    } catch (e) {
      Alert.alert('Error', 'Map open nahi ho saka');
    }
  };

  const handleDelete = (id) => {
    Alert.alert('Delete?', 'Pakka delete karna hai?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          const updated = persons.filter(p => p.id !== id);
          setPersons(updated);
          await savePersons(updated);
        }
      }
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.name}>{item.name}</Text>
      <Text style={styles.phone}>{item.phone}</Text>
      <Text style={styles.coords}>
        {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
      </Text>
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.callBtn} onPress={() => dialPhone(item.phone)}>
          <Text style={styles.btnText}>📞 Call</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navBtn} onPress={() => navigateTo(item.lat, item.lng)}>
          <Text style={styles.btnText}>📍 Navigate</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.delBtn} onPress={() => handleDelete(item.id)}>
          <Text style={styles.btnText}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>Contact Navigator</Text>
      
      <View style={styles.inputArea}>
        <TextInput
          style={styles.input}
          placeholder="Name"
          value={name}
          onChangeText={setName}
        />
        <TextInput
          style={styles.input}
          placeholder="Mobile Number"
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />
        <TouchableOpacity 
          style={[styles.addBtn, loadingLoc && styles.disabled]} 
          onPress={handleAdd}
          disabled={loadingLoc}
        >
          <Text style={styles.btnText}>
            {loadingLoc ? 'Getting Location...' : '+ Save Contact'}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={persons}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.empty}>Koi contact nahi hai</Text>}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 16 },
  header: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, textAlign: 'center' },
  inputArea: { marginBottom: 16 },
  input: {
    backgroundColor: '#fff', borderRadius: 8, padding: 12,
    marginBottom: 8, fontSize: 16, borderWidth: 1, borderColor: '#ddd',
  },
  addBtn: {
    backgroundColor: '#2196F3', borderRadius: 8, padding: 14, alignItems: 'center',
  },
  disabled: { opacity: 0.6 },
  card: {
    backgroundColor: '#fff', borderRadius: 10, padding: 14, marginBottom: 10,
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4,
  },
  name: { fontSize: 18, fontWeight: 'bold' },
  phone: { fontSize: 14, color: '#666', marginTop: 2 },
  coords: { fontSize: 12, color: '#999', marginTop: 2 },
  btnRow: { flexDirection: 'row', marginTop: 10, gap: 8 },
  callBtn: { flex: 1, backgroundColor: '#4CAF50', borderRadius: 6, padding: 10, alignItems: 'center' },
  navBtn: { flex: 1, backgroundColor: '#FF9800', borderRadius: 6, padding: 10, alignItems: 'center' },
  delBtn: { backgroundColor: '#f44336', borderRadius: 6, padding: 10, paddingHorizontal: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  empty: { textAlign: 'center', color: '#999', marginTop: 40 },
});