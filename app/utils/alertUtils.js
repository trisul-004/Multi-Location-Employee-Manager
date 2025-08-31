import AsyncStorage from '@react-native-async-storage/async-storage';

export const createAlert = async (location, type, title, description) => {
  try {
    const storageKey = `alerts_${location}`;
    
    // Get existing alerts
    const existingAlertsString = await AsyncStorage.getItem(storageKey);
    const existingAlerts = existingAlertsString ? JSON.parse(existingAlertsString) : [];
    
    // Create new alert
    const newAlert = {
      type,
      title,
      description,
      timestamp: Date.now(),
    };
    
    // Add new alert to existing alerts
    const updatedAlerts = [newAlert, ...existingAlerts];
    
    // Save updated alerts
    await AsyncStorage.setItem(storageKey, JSON.stringify(updatedAlerts));
    
    return true;
  } catch (error) {
    console.error('Error creating alert:', error);
    return false;
  }
};