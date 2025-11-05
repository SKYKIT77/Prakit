import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  FlatList, 
  TouchableOpacity, 
  RefreshControl, 
  ActivityIndicator,
  Alert
} from 'react-native';
import { styles } from '../styles/MemberScreen.styles';
import { useUser } from '../contexts/UserContext';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

const MemberNotificationsScreen = ({ navigation }) => {
  const { user } = useUser();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = async () => {
    if (!user?.id && !user?.uid) return;
    
    setLoading(true);
    try {
      const userId = user.id || user.uid;
      
      // ดึง notifications ที่ส่งมาหาสมาชิกคนนี้
      const notificationsQuery = query(
        collection(db, 'notifications'),
        where('targetUserIds', 'array-contains', userId)
      );
      
      const notificationsSnapshot = await getDocs(notificationsQuery);
      const notificationsData = [];
      
      notificationsSnapshot.forEach(doc => {
        notificationsData.push({ id: doc.id, ...doc.data() });
      });
      
      // เรียงตามเวลาล่าสุด
      notificationsData.sort((a, b) => {
        const aTime = a.createdAt?.toDate?.() || new Date(a.createdAt);
        const bTime = b.createdAt?.toDate?.() || new Date(b.createdAt);
        return bTime - aTime;
      });
      
      setNotifications(notificationsData);
    } catch (error) {
      console.error('Error loading notifications:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถโหลดการแจ้งเตือนได้');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      const userId = user.id || user.uid;
      const notificationRef = doc(db, 'notifications', notificationId);
      
      // อัพเดท readBy array
      const notification = notifications.find(n => n.id === notificationId);
      if (notification && !notification.readBy?.includes(userId)) {
        const readBy = notification.readBy || [];
        readBy.push(userId);
        
        await updateDoc(notificationRef, {
          readBy: readBy,
          updatedAt: new Date()
        });
        
        // อัพเดท local state
        setNotifications(prev => 
          prev.map(n => 
            n.id === notificationId 
              ? { ...n, readBy: readBy }
              : n
          )
        );
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const userId = user.id || user.uid;
      const unreadNotifications = notifications.filter(n => !n.readBy?.includes(userId));
      
      if (unreadNotifications.length === 0) {
        Alert.alert('แจ้งเตือน', 'คุณได้อ่านการแจ้งเตือนทั้งหมดแล้ว');
        return;
      }
      
      // อัพเดททีละหลายๆ notification
      for (const notification of unreadNotifications) {
        const notificationRef = doc(db, 'notifications', notification.id);
        const readBy = notification.readBy || [];
        readBy.push(userId);
        
        await updateDoc(notificationRef, {
          readBy: readBy,
          updatedAt: new Date()
        });
      }
      
      // อัพเดท local state
      setNotifications(prev => 
        prev.map(n => {
          if (!n.readBy?.includes(userId)) {
            const readBy = n.readBy || [];
            readBy.push(userId);
            return { ...n, readBy: readBy };
          }
          return n;
        })
      );
      
      Alert.alert('สำเร็จ', 'อ่านการแจ้งเตือนทั้งหมดแล้ว');
    } catch (error) {
      console.error('Error marking all as read:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถอัพเดทสถานะการอ่านได้');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  useEffect(() => {
    loadNotifications();
  }, [user]);

  const formatDate = (date) => {
    if (!date) return '';
    
    let dateObj;
    if (date.toDate) {
      dateObj = date.toDate();
    } else {
      dateObj = new Date(date);
    }
    
    return dateObj.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderNotificationItem = ({ item }) => {
    const userId = user.id || user.uid;
    const isRead = item.readBy?.includes(userId) || false;
    
    return (
      <TouchableOpacity 
        style={[
          styles.notificationItem,
          !isRead && styles.unreadNotification
        ]} 
        onPress={() => markAsRead(item.id)}
      >
        <View style={styles.notificationHeader}>
          <Text style={styles.notificationTitle}>{item.title}</Text>
          {!isRead && <View style={styles.unreadBadge} />}
        </View>
        
        <Text style={styles.notificationMessage}>{item.message}</Text>
        
        <View style={styles.notificationFooter}>
          <Text style={styles.notificationDate}>
            {formatDate(item.createdAt)}
          </Text>
          <Text style={styles.notificationType}>
            {item.type === 'training' ? '🏃‍♂️ การฝึก' : '📢 ทั่วไป'}
          </Text>
        </View>
        
        {item.createdByName && (
          <Text style={styles.notificationSender}>
            โดย: {item.createdByName}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  if (loading && notifications.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>กำลังโหลดการแจ้งเตือน...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← กลับ</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>การแจ้งเตือน</Text>
        <TouchableOpacity onPress={markAllAsRead}>
          <Text style={styles.markAllButton}>อ่านทั้งหมด</Text>
        </TouchableOpacity>
      </View>

      {/* Notifications List */}
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderNotificationItem}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#007AFF']}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>📭</Text>
            <Text style={styles.emptyTitle}>ไม่มีการแจ้งเตือน</Text>
            <Text style={styles.emptyMessage}>
              คุณจะได้รับการแจ้งเตือนเมื่อมีข้อมูลใหม่จากแอดมินหรือโค้ช
            </Text>
          </View>
        }
        contentContainerStyle={notifications.length === 0 ? styles.emptyList : styles.notificationsList}
      />
    </View>
  );
};

export default MemberNotificationsScreen;