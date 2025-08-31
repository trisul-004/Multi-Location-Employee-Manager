/*import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import firebase from '/Users/trisul/Desktop/apps/Emp22/app/firebaseConfig.js';
import { COLORS, SHADOWS } from '/Users/trisul/Desktop/apps/Emp22/app/constants/theme.js';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

const auth = firebase.auth;
const db = firebase.db;

// Configure Google Sign-In
GoogleSignin.configure({
  webClientId: '700481144186-0ea8lh0cqrsaitkvm1ulfn65jks10kep.apps.googleusercontent.com',
  iosClientId: '700481144186-0ea8lh0cqrsaitkvm1ulfn65jks10kep.apps.googleusercontent.com',
  offlineAccess: true,
  scopes: ['profile', 'email'],
});

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const updateUserData = async (user) => {
    try {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (userDoc.exists()) {
        await updateDoc(doc(db, "users", user.uid), {
          lastLoginAt: new Date().toISOString(),
          platform: Platform.OS,
          emailVerified: user.emailVerified
        });
      } else {
        const newUserData = {
          email: user.email,
          uid: user.uid,
          username: user.email.split('@')[0].toLowerCase(),
          displayName: user.email.split('@')[0],
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          emailVerified: user.emailVerified,
          platform: Platform.OS
        };
        await setDoc(doc(db, "users", user.uid), newUserData);
      }
      return true;
    } catch (error) {
      console.error("Error updating user data:", error);
      setMessage("Error updating profile. Please try again.");
      setMessageType('error');
      setLoading(false);
      return false;
    }
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setMessage("Please fill in all fields");
      setMessageType('error');
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const success = await updateUserData(userCredential.user);
      if (success) {
        router.replace('/home');
      }
    } catch (error) {
      console.error("Login error:", error.code, error.message);
      let errorMessage = "An error occurred during login.";
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = "No such user exists.";
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = "Incorrect password.";
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = "Network error. Please check your internet connection.";
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = "Too many attempts. Please try again later.";
      } else {
        errorMessage = error.message;
      }
      
      setMessage(errorMessage);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setMessage('');
      
      // First, make sure the user is signed out of Google
      try {
        await GoogleSignin.signOut();
      } catch (error) {
        console.log('Not signed in yet');
      }
      
      // Check if play services are available
      await GoogleSignin.hasPlayServices();
      
      // Get current user if already signed in
      const isSignedIn = await GoogleSignin.isSignedIn();
      console.log('Is user already signed in?', isSignedIn);
      
      // Start Google Sign-In flow
      const userInfo = await GoogleSignin.signIn();
      console.log('Google Sign-In Response:', userInfo);
      
      if (!userInfo?.idToken) {
        console.error('No ID token in response:', userInfo);
        throw new Error('Failed to get ID token from Google Sign-In');
      }
      
      // Create a Google credential with the token
      const googleCredential = GoogleAuthProvider.credential(userInfo.idToken);
      console.log('Created Google credential');
      
      // Sign in with Firebase
      const userCredential = await signInWithCredential(auth, googleCredential);
      console.log('Successfully signed in with Google:', userCredential.user.email);
      
      const success = await updateUserData({
        ...userCredential.user,
        displayName: userInfo.user.name || userCredential.user.email.split('@')[0],
        photoURL: userInfo.user.photo
      });
      
      if (success) {
        router.replace('/home');
      }
    } catch (error) {
      console.error("Google Sign-In error details:", error);
      let errorMessage = "Error signing in with Google. ";
      
      if (error.code === 'auth/invalid-credential') {
        errorMessage += "Invalid credentials provided.";
      } else if (error.code === 'auth/operation-not-allowed') {
        errorMessage += "Google sign-in is not enabled for this project.";
      } else if (error.code === 'NETWORK_ERROR') {
        errorMessage += "Network error. Please check your internet connection.";
      } else if (error.code === 'SIGN_IN_CANCELLED') {
        errorMessage += "Sign in was cancelled.";
      } else if (error.code === 'PLAY_SERVICES_NOT_AVAILABLE') {
        errorMessage += "Google Play Services not available.";
      } else if (error.message) {
        errorMessage += error.message;
      }
      
      setMessage(errorMessage);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Login</Text>
        {message ? (
          <Text style={[styles.message, messageType === 'error' ? styles.errorText : styles.successText]}>
            {message}
          </Text>
        ) : null}
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          placeholderTextColor="#888"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholderTextColor="#888"
        />
        <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? "Logging In..." : "Login"}</Text>
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity style={styles.googleButton} onPress={handleGoogleSignIn} disabled={loading}>
          <Image 
            source={require('/Users/trisul/Desktop/apps/Emp22/assets/images/google.png')} 
            style={styles.googleIcon} 
          />
          <Text style={styles.googleButtonText}>Sign in with Google</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/signup')}>
          <Text style={styles.linkText}>Don't have an account? Sign Up</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 20,
  },
  card: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: COLORS.white,
    padding: 25,
    borderRadius: 20,
    ...SHADOWS.medium,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 30,
  },
  input: {
    width: '100%',
    padding: 15,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    marginBottom: 15,
    fontSize: 16,
    color: COLORS.text,
    borderWidth: 0,
    ...SHADOWS.small,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
    ...SHADOWS.small,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '600',
  },
  linkText: {
    color: COLORS.secondary,
    fontSize: 16,
    textAlign: 'center',
    marginTop: 15,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    padding: 10,
    borderRadius: 8,
  },
  errorText: {
    backgroundColor: COLORS.accent,
    color: COLORS.text,
  },
  successText: {
    backgroundColor: COLORS.secondary,
    color: COLORS.white,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.lightGray,
  },
  dividerText: {
    marginHorizontal: 10,
    color: COLORS.gray,
    fontSize: 14,
  },
  googleButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    ...SHADOWS.small,
  },
  googleIcon: {
    width: 24,
    height: 24,
    marginRight: 10,
  },
  googleButtonText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
});
*/

import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import firebase from '/Users/trisul/Desktop/apps/Emp22/app/firebaseConfig.js';
import { COLORS, SHADOWS } from '/Users/trisul/Desktop/apps/Emp22/app/constants/theme.js';

const auth = firebase.auth;
const db = firebase.db;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  const updateUserData = async (user) => {
    try {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (userDoc.exists()) {
        await updateDoc(doc(db, "users", user.uid), {
          lastLoginAt: new Date().toISOString(),
          platform: Platform.OS,
          emailVerified: user.emailVerified
        });
      } else {
        const newUserData = {
          email: user.email,
          uid: user.uid,
          username: user.email.split('@')[0].toLowerCase(),
          displayName: user.email.split('@')[0],
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          emailVerified: user.emailVerified,
          platform: Platform.OS
        };
        await setDoc(doc(db, "users", user.uid), newUserData);
      }
      return true;
    } catch (error) {
      console.error("Error updating user data:", error);
      setMessage("Error updating profile. Please try again.");
      setMessageType('error');
      setLoading(false);
      return false;
    }
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setMessage("Please fill in all fields");
      setMessageType('error');
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const success = await updateUserData(userCredential.user);
      if (success) {
        router.replace('/home');
      }
    } catch (error) {
      console.error("Login error:", error.code, error.message);
      let errorMessage = "An error occurred during login.";
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = "No such user exists.";
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = "Incorrect password.";
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = "Network error. Please check your internet connection.";
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = "Too many attempts. Please try again later.";
      } else {
        errorMessage = error.message;
      }
      
      setMessage(errorMessage);
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Login</Text>
        {message ? (
          <Text style={[styles.message, messageType === 'error' ? styles.errorText : styles.successText]}>
            {message}
          </Text>
        ) : null}
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          placeholderTextColor="#888"
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholderTextColor="#888"
        />
        <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? "Logging In..." : "Login"}</Text>
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Placeholder for removed Google sign-in */}
        <TouchableOpacity style={styles.googleButton} disabled={true}>
          <Image 
            source={require('/Users/trisul/Desktop/apps/Emp22/assets/images/google.png')} 
            style={styles.googleIcon} 
          />
          <Text style={styles.googleButtonText}>Google Sign-In Disabled</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/signup')}>
          <Text style={styles.linkText}>Don't have an account? Sign Up</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 20,
  },
  card: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: COLORS.white,
    padding: 25,
    borderRadius: 20,
    ...SHADOWS.medium,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: 30,
  },
  input: {
    width: '100%',
    padding: 15,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    marginBottom: 15,
    fontSize: 16,
    color: COLORS.text,
    borderWidth: 0,
    ...SHADOWS.small,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
    ...SHADOWS.small,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '600',
  },
  linkText: {
    color: COLORS.secondary,
    fontSize: 16,
    textAlign: 'center',
    marginTop: 15,
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    padding: 10,
    borderRadius: 8,
  },
  errorText: {
    backgroundColor: COLORS.accent,
    color: COLORS.text,
  },
  successText: {
    backgroundColor: COLORS.secondary,
    color: COLORS.white,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.lightGray,
  },
  dividerText: {
    marginHorizontal: 10,
    color: COLORS.gray,
    fontSize: 14,
  },
  googleButton: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    ...SHADOWS.small,
  },
  googleIcon: {
    width: 24,
    height: 24,
    marginRight: 10,
  },
  googleButtonText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
  },
});
