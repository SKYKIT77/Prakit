import React, { createContext, useState, useContext, useEffect } from 'react';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot
} from 'firebase/firestore';
import { db } from '../config/firebase';

const FirebaseContext = createContext();

export const FirebaseProvider = ({ children }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Collections
  const COLLECTIONS = {
    USERS: 'users',
    TRAININGS: 'trainings',
    TRAINING_CATEGORIES: 'trainingCategories',
    TRAINING_HISTORY: 'trainingHistory',
    PERFORMANCE: 'performance',
    PERFORMANCE_CATEGORIES: 'performanceCategories',
    POSITIONS: 'positions',
    PLAYERS: 'players',
    NOTIFICATIONS: 'notifications'
  };

  // Generic CRUD operations
  const createDocument = async (collectionName, data, customId = null) => {
    setLoading(true);
    setError(null);
    try {
      let docRef;
      if (customId) {
        docRef = doc(db, collectionName, customId);
        await setDoc(docRef, {
          ...data,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      } else {
        docRef = await addDoc(collection(db, collectionName), {
          ...data,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      }
      return docRef.id;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getDocument = async (collectionName, docId) => {
    setLoading(true);
    setError(null);
    try {
      const docRef = doc(db, collectionName, docId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() };
      }
      return null;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getCollection = async (collectionName, conditions = [], orderByField = 'createdAt') => {
    setLoading(true);
    setError(null);
    try {
      console.log(`Getting collection: ${collectionName}`);
      console.log('Conditions:', conditions);
      
      let q = collection(db, collectionName);
      
      // Apply where conditions
      conditions.forEach(condition => {
        q = query(q, where(condition.field, condition.operator, condition.value));
      });
      
      // Apply ordering
      if (orderByField) {
        q = query(q, orderBy(orderByField, 'desc'));
      }
      
      const querySnapshot = await getDocs(q);
      const documents = [];
      querySnapshot.forEach((doc) => {
        documents.push({ id: doc.id, ...doc.data() });
      });
      
      console.log(`Collection ${collectionName} loaded:`, documents.length, 'documents');
      return documents;
    } catch (err) {
      console.error(`Error getting collection ${collectionName}:`, err);
      console.error('Error code:', err.code);
      console.error('Error message:', err.message);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateDocument = async (collectionName, docId, data) => {
    setLoading(true);
    setError(null);
    try {
      const docRef = doc(db, collectionName, docId);
      await updateDoc(docRef, {
        ...data,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteDocument = async (collectionName, docId) => {
    setLoading(true);
    setError(null);
    try {
      const docRef = doc(db, collectionName, docId);
      await deleteDoc(docRef);
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // User-specific operations
  const getUserProfile = async (uid) => {
    return await getDocument(COLLECTIONS.USERS, uid);
  };

  const updateUserProfile = async (uid, data) => {
    return await updateDocument(COLLECTIONS.USERS, uid, data);
  };

  const getUsers = async (filters = []) => {
    // Get all users without filtering or sorting to avoid index requirements
    try {
      const q = collection(db, COLLECTIONS.USERS);
      const querySnapshot = await getDocs(q);
      const documents = [];
      querySnapshot.forEach((doc) => {
        const data = { id: doc.id, ...doc.data() };
        // Filter for 'user' role on the client side to avoid index issues
        if (data.role === 'user') {
          documents.push(data);
        }
      });
      return documents;
    } catch (err) {
      console.error('Error getting users:', err);
      throw err;
    }
  };

  // Training operations
  const getTrainings = async (filters = [], includeCompleted = false) => {
    try {
      setLoading(true);
      setError(null);
      
      console.log(`Getting trainings collection with filters:`, filters);
      
      let q = collection(db, COLLECTIONS.TRAININGS);
      
      // Apply where conditions
      filters.forEach(condition => {
        q = query(q, where(condition.field, condition.operator, condition.value));
      });
      
      // Apply ordering
      q = query(q, orderBy('createdAt', 'desc'));
      
      const querySnapshot = await getDocs(q);
      const documents = [];
      querySnapshot.forEach((doc) => {
        const data = { id: doc.id, ...doc.data() };
        
        // กรองการฝึกที่เสร็จสิ้นแล้ว (ยกเว้นถ้า includeCompleted = true)
        if (includeCompleted || data.status !== 'completed') {
          documents.push(data);
        }
      });
      
      console.log(`Trainings loaded:`, documents.length, 'documents (excluding completed)');
      return documents;
    } catch (err) {
      console.error(`Error getting trainings:`, err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const createTraining = async (trainingData) => {
    return await createDocument(COLLECTIONS.TRAININGS, trainingData);
  };

  const updateTraining = async (trainingId, data) => {
    return await updateDocument(COLLECTIONS.TRAININGS, trainingId, data);
  };

  const deleteTraining = async (trainingId) => {
    return await deleteDocument(COLLECTIONS.TRAININGS, trainingId);
  };

  // Training History operations
  const getTrainingHistory = async (userId = null) => {
    const filters = userId ? [{ field: 'userId', operator: '==', value: userId }] : [];
    return await getCollection(COLLECTIONS.TRAINING_HISTORY, filters, 'completedAt');
  };

  const createTrainingHistory = async (historyData) => {
    return await createDocument(COLLECTIONS.TRAINING_HISTORY, historyData);
  };

  // Training Members operations (สมาชิกที่เลือกการฝึก)
  const createTrainingMember = async (memberData) => {
    return await createDocument('training_members', memberData);
  };

  const getTrainingMembers = async (memberId = null) => {
    const filters = memberId ? [{ field: 'memberId', operator: '==', value: memberId }] : [];
    return await getCollection('training_members', filters, 'enrolledAt');
  };

  // Training Categories operations
  const getTrainingCategories = async () => {
    return await getCollection(COLLECTIONS.TRAINING_CATEGORIES);
  };

  const createTrainingCategory = async (categoryData) => {
    return await createDocument(COLLECTIONS.TRAINING_CATEGORIES, categoryData);
  };

  // Performance operations
  const getPerformanceData = async (userId = null) => {
    const filters = userId ? [{ field: 'userId', operator: '==', value: userId }] : [];
    return await getCollection(COLLECTIONS.PERFORMANCE, filters);
  };

  const createPerformanceRecord = async (performanceData) => {
    return await createDocument(COLLECTIONS.PERFORMANCE, performanceData);
  };

  // Position operations
  const getPerformanceCategories = () => getCollection(COLLECTIONS.PERFORMANCE_CATEGORIES, [], 'name');

  const getPositions = () => getCollection(COLLECTIONS.POSITIONS, [], 'name');

  const getPlayersByPosition = (positionId) => {
    return getCollection(COLLECTIONS.PLAYERS, [{ field: 'positionId', operator: '==', value: positionId }]);
  };

  const createPosition = async (positionData) => {
    return await createDocument(COLLECTIONS.POSITIONS, positionData);
  };

  // Players operations
  const getPlayers = async (filters = []) => {
    return await getCollection(COLLECTIONS.PLAYERS, filters);
  };

  const createPlayer = async (playerData) => {
    return await createDocument(COLLECTIONS.PLAYERS, playerData);
  };

  // Notification operations
  const getUnreadNotificationCount = async (userId) => {
    try {
      const q = query(
        collection(db, COLLECTIONS.NOTIFICATIONS),
        where('targetUserIds', 'array-contains', userId)
      );
      
      const querySnapshot = await getDocs(q);
      let unreadCount = 0;
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const readBy = data.readBy || [];
        if (!readBy.includes(userId)) {
          unreadCount++;
        }
      });
      
      return unreadCount;
    } catch (err) {
      console.error('Error getting unread notification count:', err);
      return 0;
    }
  };

  const getUserNotifications = async (userId) => {
    try {
      const q = query(
        collection(db, COLLECTIONS.NOTIFICATIONS),
        where('targetUserIds', 'array-contains', userId)
      );
      
      const querySnapshot = await getDocs(q);
      const notifications = [];
      
      querySnapshot.forEach((doc) => {
        notifications.push({ id: doc.id, ...doc.data() });
      });
      
      // Sort by creation date (newest first)
      notifications.sort((a, b) => {
        const aTime = a.createdAt?.toDate?.() || new Date(a.createdAt);
        const bTime = b.createdAt?.toDate?.() || new Date(b.createdAt);
        return bTime - aTime;
      });
      
      return notifications;
    } catch (err) {
      console.error('Error getting user notifications:', err);
      throw err;
    }
  };

  // Real-time listeners
  const subscribeToCollection = (collectionName, callback, conditions = []) => {
    let q = collection(db, collectionName);
    
    conditions.forEach(condition => {
      q = query(q, where(condition.field, condition.operator, condition.value));
    });
    
    q = query(q, orderBy('createdAt', 'desc'));
    
    return onSnapshot(q, (querySnapshot) => {
      const documents = [];
      querySnapshot.forEach((doc) => {
        documents.push({ id: doc.id, ...doc.data() });
      });
      callback(documents);
    });
  };

  const value = {
    loading,
    error,
    COLLECTIONS,
    // Generic operations
    createDocument,
    getDocument,
    getCollection,
    updateDocument,
    deleteDocument,
    // User operations
    getUserProfile,
    updateUserProfile,
    getUsers,
    // Training operations
    getTrainings,
    createTraining,
    updateTraining,
    deleteTraining,
    // Training History operations
    getTrainingHistory,
    createTrainingHistory,
    // Training Members operations
    createTrainingMember,
    getTrainingMembers,
    // Training Categories operations
    getTrainingCategories,
    createTrainingCategory,
    // Performance operations
    getPerformanceData,
    createPerformanceRecord,
    // Position operations
    getPositions,
    createPosition,
    // Players operations
    getPlayers,
    createPlayer,
    // Notification operations
    getUnreadNotificationCount,
    getUserNotifications,
    // Position and Performance operations
    getPerformanceCategories,
    getPositions,
    getPlayersByPosition,
    // Real-time operations
    subscribeToCollection
  };

  return (
    <FirebaseContext.Provider value={value}>
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (!context) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return context;
};