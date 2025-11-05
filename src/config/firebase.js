// Firebase v9 SDK สำหรับ React Native
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from 'firebase/analytics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyB1Uib6eBwdc4QrAHgtAjl9_8bnlEU7yTk",
  authDomain: "football-316fd.firebaseapp.com",
  projectId: "football-316fd",
  storageBucket: "football-316fd.firebasestorage.app",
  messagingSenderId: "157261972965",
  appId: "1:157261972965:web:2b4af5997e327a20b81b0c",
  measurementId: "G-GD06893FXV"
};

// เริ่มต้น Firebase (กัน duplicate init ใน Fast Refresh)
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// เริ่มต้น Auth ให้เหมาะกับแพลตฟอร์ม และหลีกเลี่ยงการ init ซ้ำ
let auth;
if (Platform.OS === 'web') {
  // บนเว็บใช้ getAuth ปกติ
  auth = getAuth(app);
} else {
  // บน RN/Expo ควรใช้ initializeAuth พร้อม AsyncStorage ในการ init ครั้งแรกเท่านั้น
  if (getApps().length === 1) {
    // นี่คือครั้งแรกหลัง initializeApp
    try {
      auth = initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage)
      });
    } catch (e) {
      // หากมีการ init ไปแล้ว (จาก fast refresh) ให้ fallback เป็น getAuth
      auth = getAuth(app);
    }
  } else {
    auth = getAuth(app);
  }
}

// Firestore/Storage/Analytics singletons
const db = getFirestore(app);
const storage = getStorage(app);

// Initialize Analytics (only for web platform)
let analytics = null;
if (Platform.OS === 'web') {
  try {
    analytics = getAnalytics(app);
  } catch (error) {
    console.log('Analytics not available on this platform');
  }
}

export { app, auth, db, storage, analytics };
