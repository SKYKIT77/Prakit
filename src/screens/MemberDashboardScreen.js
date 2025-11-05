import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  ScrollView, 
  RefreshControl,
  Alert,
  StyleSheet 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../contexts/UserContext';
import { useFirebase } from '../contexts/FirebaseContext';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';

const MemberDashboardScreen = ({ navigation }) => {
  const { user, setUser } = useUser();
  const { getTrainings, getUnreadNotificationCount } = useFirebase();
  const [availableTrainings, setAvailableTrainings] = useState([]);
  const [selectedTrainings, setSelectedTrainings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [averageScore, setAverageScore] = useState(null);
  const [hasActiveNotifications, setHasActiveNotifications] = useState(false);

  useEffect(() => {
    loadTrainings();
    loadUnreadNotificationCount();
    loadPlayerAverageScore();
    checkActiveNotifications();
  }, []);

  // เพิ่ม focus listener เพื่อรีเฟรช notification count เมื่อกลับมาหน้านี้
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadUnreadNotificationCount();
      loadPlayerAverageScore();
      checkActiveNotifications();
    });
    return unsubscribe;
  }, [navigation]);

  const loadTrainings = async () => {
    setLoading(true);
    try {
      // ใช้ includeCompleted = false เพื่อกรองการฝึกที่เสร็จสิ้นแล้วออก
      const trainings = await getTrainings([], false);
      
      // กรองเฉพาะการฝึกที่เปิดให้สมัคร
      const available = trainings.filter(training => {
        return training.status === 'scheduled';
      });
      setAvailableTrainings(available);
    } catch (error) {
      console.error('Error loading trainings:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUnreadNotificationCount = async () => {
    try {
      const userId = user?.id || user?.uid || user?.userId;
      if (!userId) return;
      
      const count = await getUnreadNotificationCount(userId);
      console.log('🔔 จำนวนการแจ้งเตือนที่ยังไม่ได้อ่าน:', count);
      setUnreadNotificationCount(count);
    } catch (error) {
      console.error('Error loading notification count:', error);
    }
  };

  const checkActiveNotifications = async () => {
    try {
      console.log('🔍 กำลังตรวจสอบการแจ้งเตือนที่ยังไม่เสร็จสิ้น...');
      
      // ดึงการแจ้งเตือนทั้งหมดที่ส่งถึงสมาชิก
      const q = query(
        collection(db, 'notifications'),
        where('targetAudience', 'in', ['all', 'members'])
      );
      
      const querySnapshot = await getDocs(q);
      let hasActive = false;
      
      querySnapshot.forEach((doc) => {
        const notificationData = doc.data();
        
        // ตรวจสอบว่าการแจ้งเตือนนี้ยังไม่เสร็จสิ้น
        const isNotCompleted = notificationData.status !== "completed" && notificationData.isCompleted !== true;
        
        if (isNotCompleted) {
          hasActive = true;
        }
      });
      
      console.log('✅ มีการแจ้งเตือนที่ยังไม่เสร็จสิ้น:', hasActive);
      setHasActiveNotifications(hasActive);
      
    } catch (error) {
      console.error('❌ Error checking active notifications:', error);
      setHasActiveNotifications(false);
    }
  };

  const loadPlayerAverageScore = async () => {
    try {
      const userId = user?.uid;
      if (!userId) return;

      console.log('🔄 กำลังโหลดคะแนนเฉลี่ยสำหรับ userId:', userId);

      // ดึงข้อมูลการฝึกซ้อมของผู้ใช้
      const q = query(
        collection(db, 'trainingHistory'),
        where('userId', '==', userId)
      );

      const querySnapshot = await getDocs(q);
      const trainingRecords = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        trainingRecords.push(data);
      });

      console.log('📊 พบข้อมูลการฝึก:', trainingRecords.length, 'รายการ');

      if (trainingRecords.length === 0) {
        setAverageScore(null);
        return;
      }

      // คำนวณคะแนนเฉลี่ยจากทุกฟิลด์คะแนน
      let totalScore = 0;
      let totalFields = 0;

      trainingRecords.forEach(record => {
        // รายการฟิลด์คะแนนที่เป็นไปได้
        const scoreFields = [
          'speed', 'technique', 'stamina', 'teamwork', 'attitude',
          'passing', 'shooting', 'defending', 'dribbling', 'fitness',
          'score', 'performance', 'rating'
        ];

        scoreFields.forEach(field => {
          if (record[field] !== undefined && record[field] !== null && !isNaN(record[field])) {
            const score = parseFloat(record[field]);
            if (score >= 0 && score <= 10) { // ตรวจสอบว่าคะแนนอยู่ในช่วง 0-10
              totalScore += score;
              totalFields++;
            }
          }
        });
      });

      if (totalFields > 0) {
        const avgScore = totalScore / totalFields;
        setAverageScore(Math.round(avgScore * 10) / 10); // ปัดเศษ 1 ตำแหน่ง
        console.log('✅ คะแนนเฉลี่ย:', avgScore.toFixed(1));
      } else {
        setAverageScore(null);
        console.log('⚠️ ไม่พบคะแนนที่ใช้คำนวณได้');
      }

    } catch (error) {
      console.error('❌ Error loading player average score:', error);
      setAverageScore(null);
    }
  };

  const selectTraining = (training) => {
    Alert.alert(
      'เลือกการฝึกซ้อม',
      `ต้องการเลือกการฝึก "${training.title}" หรือไม่?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        { 
          text: 'เลือก', 
          onPress: () => {
            setSelectedTrainings([...selectedTrainings, training]);
            Alert.alert('สำเร็จ', 'เลือกการฝึกซ้อมแล้ว');
          }
        }
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'ออกจากระบบ',
      'ต้องการออกจากระบบหรือไม่?',
      [
        { text: 'ยกเลิก', style: 'cancel' },
        { 
          text: 'ออกจากระบบ', 
          style: 'destructive',
          onPress: () => {
            setUser(null);
            navigation.reset({
              index: 0,
              routes: [{ name: 'Home' }]
            });
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>แดชบอร์ดสมาชิก</Text>
          
          <View style={styles.headerIcons}>
            {/* Notification Icon */}
            <TouchableOpacity 
              style={styles.notificationIcon} 
              onPress={() => navigation.navigate('MemberNotifications')}
            >
              <Ionicons name="notifications-outline" size={20} color="#fff" />
              {unreadNotificationCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>
                    {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            
            {/* Logout Button */}
            <TouchableOpacity 
              style={styles.logoutButton}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadTrainings}
            colors={['#4CAF50']}
          />
        }
      >
        {/* ข้อมูลผู้ใช้ */}
        <TouchableOpacity 
          style={styles.userSection}
          onPress={() => navigation.navigate('Profile')}
          activeOpacity={0.8}
        >
          <View style={styles.userInfo}>
            <Ionicons name="person-circle" size={64} color="#4CAF50" />
            <View style={styles.userDetails}>
              <Text style={styles.welcomeText}>สวัสดี, {user?.name}</Text>
              <Text style={styles.userEmail}>{user?.email}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </View>
          
          <View style={styles.userStats}>
            <View style={styles.userStatItem}>
              <Ionicons name="football" size={20} color="#4CAF50" />
              <Text style={styles.userStatLabel}>ตำแหน่ง</Text>
              <Text style={styles.userStatValue}>{user?.position || 'ไม่ระบุ'}</Text>
            </View>
            
            <View style={styles.userStatItem}>
              <Ionicons name="star" size={20} color="#FF9800" />
              <Text style={styles.userStatLabel}>คะแนนเฉลี่ย</Text>
              <Text style={styles.userStatValue}>
                {averageScore !== null ? `${averageScore}/10` : 'ยังไม่มีคะแนน'}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* เมนูหลัก */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionTitle}>เมนูหลัก</Text>
          
          <View style={styles.menuGrid}>
            <TouchableOpacity 
              style={styles.menuCard}
              onPress={() => navigation.navigate('TrainingSelection')}
            >
              <View style={styles.menuIconContainer}>
                <View style={[styles.menuIcon, { backgroundColor: '#4CAF50' }]}>
                  <Ionicons name="fitness" size={24} color="#fff" />
                </View>
                {unreadNotificationCount > 0 && (
                  <View style={styles.menuCardBadge}>
                    <Text style={styles.menuCardBadgeText}>
                      {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.menuTitle}>เลือกฝึกซ้อม</Text>
              <Text style={styles.menuSubtitle}>เลือกการฝึกซ้อมที่ต้องการ</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuCard}
              onPress={() => navigation.navigate('TrainingHistory')}
            >
              <View style={[styles.menuIcon, { backgroundColor: '#2196F3' }]}>
                <Ionicons name="list" size={24} color="#fff" />
              </View>
              <Text style={styles.menuTitle}>ประวัติฝึกซ้อม</Text>
              <Text style={styles.menuSubtitle}>ดูประวัติการฝึกซ้อม</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuCard}
              onPress={() => navigation.navigate('Notifications')}
            >
              <View style={styles.menuIconContainer}>
                <View style={[styles.menuIcon, { backgroundColor: '#FF9800' }]}>
                  <Ionicons name="notifications" size={24} color="#fff" />
                </View>
                {hasActiveNotifications && (
                  <View style={styles.redDotIndicator} />
                )}
              </View>
              <Text style={styles.menuTitle}>การแจ้งเตือน</Text>
              <Text style={styles.menuSubtitle}>ดูการแจ้งเตือนทั้งหมด</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuCard}
              onPress={() => navigation.navigate('ChangePassword')}
            >
              <View style={[styles.menuIcon, { backgroundColor: '#F44336' }]}>
                <Ionicons name="key" size={24} color="#fff" />
              </View>
              <Text style={styles.menuTitle}>เปลี่ยนรหัสผ่าน</Text>
              <Text style={styles.menuSubtitle}>เปลี่ยนรหัsผ่าน</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* การฝึกที่เลือก */}
        {selectedTrainings.length > 0 && (
          <View style={styles.selectedSection}>
            <Text style={styles.sectionTitle}>การฝึกที่เลือก</Text>
            {selectedTrainings.map((training) => (
              <View key={training.id} style={styles.trainingCard}>
                <Text style={styles.trainingTitle}>{training.title}</Text>
                <Text style={styles.trainingDescription}>{training.description}</Text>
                <Text style={styles.trainingDuration}>ระยะเวลา: {training.duration}</Text>
              </View>
            ))}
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
    backgroundColor: '#4CAF50',
    paddingTop: 50,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notificationIcon: {
    position: 'relative',
    backgroundColor: 'rgba(255,255,255,0.2)',
    padding: 10,
    borderRadius: 8,
    marginRight: 10,
  },
  notificationBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#ff3b30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  logoutButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    padding: 10,
    borderRadius: 8,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  userSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  userDetails: {
    marginLeft: 16,
    flex: 1,
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
  },
  userStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  userStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  userStatLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    marginBottom: 2,
  },
  userStatValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  menuSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  menuCard: {
    backgroundColor: '#fff',
    width: '48%',
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  menuIconContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  menuIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuCardBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#F44336',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'white',
    paddingHorizontal: 4,
  },
  menuCardBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  redDotIndicator: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ff3b30',
    borderWidth: 3,
    borderColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
    zIndex: 10,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
    textAlign: 'center',
  },
  menuSubtitle: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 16,
  },
  selectedSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  trainingCard: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderLeft: 4,
    borderLeftColor: '#4CAF50',
  },
  trainingTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6,
  },
  trainingDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    lineHeight: 20,
  },
  trainingDuration: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: 'bold',
  },
});

export default MemberDashboardScreen;
