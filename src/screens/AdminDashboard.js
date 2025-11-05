import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  SafeAreaView,
  Alert 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../contexts/UserContext';
import { useNavigation } from '@react-navigation/native';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';

const AdminDashboard = () => {
  const navigation = useNavigation();
  const { user, logout } = useUser();
  const [stats, setStats] = useState({
    totalMembers: 0,
    totalTrainings: 0,
    totalNotifications: 0,
    activeTrainings: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardStats();
  }, []);

  const loadDashboardStats = async () => {
    try {
      setLoading(true);
      
      // โหลดจำนวนสมาชิก
      const membersQuery = query(collection(db, 'users'), where('role', '==', 'members'));
      const membersSnapshot = await getDocs(membersQuery);
      
      // โหลดจำนวนการฝึก
      const trainingsSnapshot = await getDocs(collection(db, 'trainings'));
      
      // โหลดจำนวนการแจ้งเตือน
      const notificationsSnapshot = await getDocs(collection(db, 'notifications'));
      
      // นับการฝึกที่ยังไม่เสร็จสิ้น
      const activeTrainings = trainingsSnapshot.docs.filter(doc => {
        const data = doc.data();
        return data.status !== 'completed';
      }).length;

      setStats({
        totalMembers: membersSnapshot.size,
        totalTrainings: trainingsSnapshot.size,
        totalNotifications: notificationsSnapshot.size,
        activeTrainings: activeTrainings
      });
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูลได้');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'ออกจากระบบ',
      'คุณต้องการออกจากระบบหรือไม่?',
      [
        { text: 'ยกเลิก', style: 'cancel' },
        { 
          text: 'ออกจากระบบ', 
          onPress: () => {
            logout();
            navigation.reset({
              index: 0,
              routes: [{ name: 'Home' }]
            });
          }
        }
      ]
    );
  };

  const menuItems = [
    {
      title: 'จัดการสมาชิก',
      icon: 'people',
      color: '#48bb78',
      onPress: () => navigation.navigate('MemberManagement')
    },
    {
      title: 'จัดการการฝึก',
      icon: 'fitness',
      color: '#4299e1',
      onPress: () => navigation.navigate('TrainingManagement')
    },
    {
      title: 'การแจ้งเตือน',
      icon: 'notifications',
      color: '#ed8936',
      onPress: () => navigation.navigate('NotificationManagement')
    },
    {
      title: 'วิเคราะห์ข้อมูล',
      icon: 'analytics',
      color: '#9f7aea',
      onPress: () => navigation.navigate('DataAnalytics')
    },
    {
      title: 'โปรไฟล์',
      icon: 'person',
      color: '#718096',
      onPress: () => navigation.navigate('Profile')
    }
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.welcomeText}>สวัสดี, ผู้ดูแล</Text>
            <Text style={styles.userText}>{user?.name || 'Admin'}</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Ionicons name="log-out-outline" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#48bb78' }]}>
              <Ionicons name="people" size={26} color="#fff" />
            </View>
            <Text style={styles.statNumber}>{loading ? '-' : stats.totalMembers}</Text>
            <Text style={styles.statLabel}>สมาชิกทั้งหมด</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#4299e1' }]}>
              <Ionicons name="fitness" size={26} color="#fff" />
            </View>
            <Text style={styles.statNumber}>{loading ? '-' : stats.totalTrainings}</Text>
            <Text style={styles.statLabel}>การฝึกทั้งหมด</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#ed8936' }]}>
              <Ionicons name="play-circle" size={26} color="#fff" />
            </View>
            <Text style={styles.statNumber}>{loading ? '-' : stats.activeTrainings}</Text>
            <Text style={styles.statLabel}>การฝึกที่กำลังดำเนิน</Text>
          </View>

          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#9f7aea' }]}>
              <Ionicons name="notifications" size={26} color="#fff" />
            </View>
            <Text style={styles.statNumber}>{loading ? '-' : stats.totalNotifications}</Text>
            <Text style={styles.statLabel}>การแจ้งเตือน</Text>
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.menuContainer}>
          <Text style={styles.sectionTitle}>เมนูจัดการ</Text>
          <View style={styles.menuGrid}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.menuItem}
                onPress={item.onPress}
              >
                <View style={[styles.menuIcon, { backgroundColor: item.color }]}>
                  <Ionicons name={item.icon} size={32} color="#fff" />
                </View>
                <Text style={styles.menuText}>{item.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f7fafc',
  },
  header: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    backgroundColor: '#667eea',
    paddingTop: 20,
    paddingBottom: 25,
    elevation: 8,
    shadowColor: '#667eea',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  welcomeText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  userText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  logoutButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  content: {
    flex: 1,
    padding: 20,
    paddingTop: 24,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  statCard: {
    backgroundColor: '#fff',
    width: '48%',
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  statIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  statNumber: {
    fontSize: 36,
    fontWeight: '700',
    color: '#2d3748',
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: 13,
    color: '#718096',
    textAlign: 'center',
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  menuContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2d3748',
    marginBottom: 24,
    paddingLeft: 4,
    letterSpacing: 0.2,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  menuItem: {
    backgroundColor: '#fff',
    width: '48%',
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    transform: [{ scale: 1 }],
  },
  menuIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  menuText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2d3748',
    textAlign: 'center',
    lineHeight: 20,
    letterSpacing: 0.1,
  },
});

export default AdminDashboard;
