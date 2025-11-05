import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  StyleSheet
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../contexts/UserContext';
import { collection, getDocs, query, where, orderBy, doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

const NotificationsScreen = ({ navigation }) => {
  const { user } = useUser();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      console.log('🔄 กำลังโหลดการแจ้งเตือน...');
      
      // ดึงการแจ้งเตือนทั้งหมดที่ส่งถึงสมาชิก
      const q = query(
        collection(db, 'notifications'),
        where('targetAudience', 'in', ['all', 'members'])
      );
      
      const querySnapshot = await getDocs(q);
      const notificationsList = [];
      
      querySnapshot.forEach((doc) => {
        const notificationData = { id: doc.id, ...doc.data() };
        
        // ตรวจสอบว่าการแจ้งเตือนนี้ถูกทำเครื่องหมายเสร็จสิ้นโดยแอดมิน/สต๊าฟหรือไม่
        const isCompletedByAdmin = notificationData.status === "completed" || notificationData.isCompleted === true;
        
        // แสดงเฉพาะการแจ้งเตือนที่ยังไม่ได้ทำเครื่องหมายเสร็จสิ้น
        if (!isCompletedByAdmin) {
          notificationsList.push(notificationData);
        }
      });
      
      // เรียงลำดับตามวันที่สร้าง (ใหม่สุดก่อน)
      notificationsList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      
      setNotifications(notificationsList);
      console.log('✅ โหลดการแจ้งเตือนเสร็จ:', notificationsList.length, 'รายการ');
      
    } catch (error) {
      console.error('❌ Error loading notifications:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถโหลดการแจ้งเตือนได้');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      const notificationRef = doc(db, 'notifications', notificationId);
      await updateDoc(notificationRef, {
        [`readBy.${user.uid}`]: new Date().toISOString()
      });
      
      // อัปเดต state ภายในเครื่อง
      setNotifications(notifications.map(notification =>
        notification.id === notificationId
          ? { ...notification, readBy: { ...notification.readBy, [user.uid]: new Date().toISOString() } }
          : notification
      ));
      
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };



  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return '#F44336';
      case 'medium': return '#FF9800';
      case 'low': return '#4CAF50';
      default: return '#2196F3';
    }
  };

  const getPriorityText = (priority) => {
    switch (priority) {
      case 'high': return 'สำคัญมาก';
      case 'medium': return 'ปานกลาง';
      case 'low': return 'ทั่วไป';
      default: return 'ปกติ';
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'training': return 'fitness-outline';
      case 'match': return 'trophy-outline';
      case 'general': return 'information-circle-outline';
      case 'urgent': return 'warning-outline';
      default: return 'notifications-outline';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    if (days === 0) {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      if (hours === 0) {
        const minutes = Math.floor(diff / (1000 * 60));
        return minutes <= 0 ? 'เมื่อสักครู่' : `${minutes} นาทีที่แล้ว`;
      }
      return `${hours} ชั่วโมงที่แล้ว`;
    } else if (days === 1) {
      return 'เมื่อวาน';
    } else if (days < 7) {
      return `${days} วันที่แล้ว`;
    } else {
      return date.toLocaleDateString('th-TH');
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>การแจ้งเตือน</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadNotifications}
            colors={['#FF9800']}
          />
        }
      >
        {notifications.length > 0 ? (
          notifications.map((notification) => {
            const isRead = notification.readBy && notification.readBy[user.uid];
            
            return (
              <TouchableOpacity
                key={notification.id}
                style={[styles.notificationCard, !isRead && styles.unreadCard]}
                onPress={() => !isRead && markAsRead(notification.id)}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.iconContainer}>
                    <Ionicons 
                      name={getTypeIcon(notification.type)} 
                      size={24} 
                      color={getPriorityColor(notification.priority)} 
                    />
                  </View>
                  
                  <View style={styles.headerContent}>
                    <View style={styles.titleRow}>
                      <Text style={[styles.notificationTitle, !isRead && styles.boldText]}>
                        {notification.title}
                      </Text>
                      {!isRead && <View style={styles.unreadDot} />}
                    </View>
                    
                    <View style={styles.metaRow}>
                      <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(notification.priority) }]}>
                        <Text style={styles.priorityText}>{getPriorityText(notification.priority)}</Text>
                      </View>
                      <Text style={styles.dateText}>{formatDate(notification.createdAt)}</Text>
                    </View>
                  </View>
                </View>

                <Text style={[styles.notificationMessage, !isRead && styles.boldText]}>
                  {notification.message}
                </Text>

                {notification.actionUrl && (
                  <View style={styles.actionContainer}>
                    <Text style={styles.actionText}>📎 มีลิงก์แนบ</Text>
                  </View>
                )}

                {isRead && (
                  <View style={styles.readStatus}>
                    <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                    <Text style={styles.readText}>อ่านแล้ว</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-off-outline" size={64} color="#ccc" />
            <Text style={styles.emptyTitle}>ไม่มีการแจ้งเตือน</Text>
            <Text style={styles.emptyDescription}>
              {notifications.length === 0 
                ? 'ขณะนี้ยังไม่มีการแจ้งเตือนใหม่'
                : 'การแจ้งเตือนทั้งหมดได้ทำเครื่องหมายเสร็จสิ้นแล้ว'
              }
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#FF9800',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  headerRight: {
    width: 34, // เท่ากับ backButton เพื่อให้ title อยู่กลาง
  },
  content: {
    flex: 1,
    padding: 16,
  },
  notificationCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  unreadCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
    backgroundColor: '#FFF8F0',
  },
  cardHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  notificationTitle: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  boldText: {
    fontWeight: 'bold',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF9800',
    marginLeft: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  priorityText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  dateText: {
    fontSize: 12,
    color: '#999',
  },
  notificationMessage: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  actionContainer: {
    backgroundColor: '#f0f8ff',
    padding: 8,
    borderRadius: 8,
    marginTop: 8,
  },
  actionText: {
    fontSize: 12,
    color: '#2196F3',
  },
  readStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  readText: {
    fontSize: 12,
    color: '#4CAF50',
    marginLeft: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 40,
  },

});

export default NotificationsScreen;
