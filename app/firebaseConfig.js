import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Your Firebase config object
const firebaseConfig = {
  apiKey: "AIzaSyAIbbAVa3IRW9DebrykPf03qYw7G0Ho9OA",
  authDomain: "app-abc1.firebaseapp.com",
  projectId: "app-abc1",
  storageBucket: "app-abc1.firebasestorage.app",
  messagingSenderId: "579417447897",
  appId: "1:579417447897:web:3925095ca763596c508dc8",
  measurementId: "G-EPVPEHV0NF"
};

// Initialize Firebase app
const app = initializeApp(firebaseConfig);

// Initialize Auth with AsyncStorage persistence for React Native
let auth;
if (Platform.OS === 'web') {
    auth = getAuth(app);
} else {
    auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage)
    });
}

// Initialize Firestore with settings optimized for mobile
const db = Platform.OS === 'web' 
    ? getFirestore(app)
    : initializeFirestore(app, {
        experimentalForceLongPolling: true,
        useFetchStreams: false,
    });

const firebase = {
    app,
    auth,
    db,
    config: firebaseConfig
};

export { app, auth, db };
export default firebase;
