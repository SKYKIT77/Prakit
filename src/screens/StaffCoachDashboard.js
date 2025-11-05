import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../contexts/UserContext';
import { signOut } from 'firebase/auth';
import { auth, db } from '../config/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';

const StaffCoachDashboard = ({ navigation }) => {
  const { user, setUser } = useUser();
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    totalMembers: 0,
    totalTraining: 0,
    todayTraining: 0,
    completedTrainings: 0
  });

  useEffect(() => {
    loadDashboardStats();
  }, []);

  const loadDashboardStats = async () => {
    try {
      setLoading(true);
      console.log('🔄 Staff Coach กำลังโหลดข้อมูลจาก Firebase...');

      // 1. โหลดข้อมูลสมาชิกทั้งหมด (Staff Coach can see all members)
      const allMembersSnapshot = await getDocs(
        query(collection(db, 'users'), where('role', '==', 'members'))
      );
      const members = [];
      allMembersSnapshot.forEach((doc) => {
        members.push({ id: doc.id, ...doc.data() });
      });

      console.log('👥 สมาชิกทั้งหมดที่ Staff Coach เข้าถึงได้:', members.length);

      // 2. โหลดข้อมูลการฝึกซ้อมทั้งหมด (Staff Coach can access all trainings)
      const trainingsSnapshot = await getDocs(collection(db, 'trainings'));
      const trainings = [];
      trainingsSnapshot.forEach((doc) => {
        trainings.push({ id: doc.id, ...doc.data() });
      });

      console.log('📋 การฝึกซ้อมทั้งหมด:', trainings.length);

      // 3. นับการฝึกวันนี้
      const today = new Date().toISOString().split('T')[0];
      const todayTrainings = trainings.filter(training => training.date === today);
      console.log('📅 การฝึกวันนี้:', todayTrainings.length);

      // 4. นับการฝึกที่เสร็จสิ้นแล้ว
      const completedTrainings = trainings.filter(training => training.status === 'completed').length;
      console.log('✅ การฝึกที่เสร็จสิ้น:', completedTrainings);

      // อัปเดตสถิติ
      setStats({
        totalMembers: members.length,
        totalTraining: trainings.length,
        todayTraining: todayTrainings.length,
        completedTrainings: completedTrainings
      });

      console.log('✅ โหลดข้อมูลสำหรับ Staff Coach สำเร็จ');
    } catch (error) {
      console.error('❌ Error loading data from Firebase:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูลจาก Firebase ได้');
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
          onPress: async () => {
            try {
              await signOut(auth);
              setUser(null);
              navigation.reset({
                index: 0,
                routes: [{ name: 'Home' }],
              });
            } catch (error) {
              Alert.alert('ข้อผิดพลาด', 'ไม่สามารถออกจากระบบได้');
            }
          }
        }
      ]
    );
  };

  const getPositionTitle = () => {
    const positionMapping = {
      'forward_coach': 'สต๊าฟโค้ช',
      'midfielder_coach': 'สต๊าฟโค้ช', 
      'defender_coach': 'สต๊าฟโค้ช',
      'goalkeeper_coach': 'สต๊าฟโค้ช',
      'staff_coach': 'สต๊าฟโค้ช'
    };
    return positionMapping[user?.position] || 'สต๊าฟโค้ช';
  };

  const menuItems = [
    {
      title: 'รายชื่อสมาชิก',
      icon: 'people-outline',
      color: '#4CAF50',
      screen: 'StaffCoachPlayers',
      description: 'ดูข้อมูลสมาชิกทีมทั้งหมด'
    },
    {
      title: 'จัดการการฝึกซ้อม',
      icon: 'fitness-outline',
      color: '#2196F3',
      screen: 'StaffCoachTraining',
      description: 'สร้างและจัดการตารางฝึกซ้อม'
    },
    {
      title: 'การแจ้งเตือน',
      icon: 'notifications-outline',
      color: '#FF9800',
      screen: 'StaffCoachNotifications',
      description: 'ส่งการแจ้งเตือนและประกาศ'
    },
    {
      title: 'ผลการฝึกซ้อมและวิเคราะห์ข้อมูล',
      icon: 'analytics-outline',
      color: '#9C27B0',
      screen: 'StaffCoachAnalytics',
      description: 'ดูและบันทึกผลการฝึกซ้อมพร้อมวิเคราะห์ประสิทธิภาพ'
    }
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.welcomeText}>ยินดีต้อนรับ</Text>
          <Text style={styles.coachName}>{user?.name || 'โค้ช'}</Text>
          <Text style={styles.roleText}>{getPositionTitle()}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <View style={styles.statIconContainer}>
            <Ionicons name="people" size={30} color="#4CAF50" />
          </View>
          <View style={styles.statInfo}>
            <Text style={styles.statNumber}>{stats.totalMembers}</Text>
            <Text style={styles.statLabel}>สมาชิกทั้งหมด</Text>
          </View>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIconContainer}>
            <Ionicons name="fitness" size={30} color="#2196F3" />
          </View>
          <View style={styles.statInfo}>
            <Text style={styles.statNumber}>{stats.totalTraining}</Text>
            <Text style={styles.statLabel}>การฝึกทั้งหมด</Text>
          </View>
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <View style={styles.statIconContainer}>
            <Ionicons name="calendar-outline" size={30} color="#FF9800" />
          </View>
          <View style={styles.statInfo}>
            <Text style={styles.statNumber}>{stats.todayTraining}</Text>
            <Text style={styles.statLabel}>การฝึกวันนี้</Text>
          </View>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIconContainer}>
            <Ionicons name="checkmark-circle" size={30} color="#9C27B0" />
          </View>
          <View style={styles.statInfo}>
            <Text style={styles.statNumber}>{stats.completedTrainings}</Text>
            <Text style={styles.statLabel}>เสร็จสิ้นแล้ว</Text>
          </View>
        </View>
      </View>

      {/* Menu Grid */}
      <ScrollView style={styles.menuContainer}>
        <Text style={styles.menuTitle}>เมนูจัดการ</Text>
        
        <View style={styles.menuGrid}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.menuCard, { borderLeftColor: item.color }]}
              onPress={() => navigation.navigate(item.screen)}
              activeOpacity={0.7}
            >
              <View style={[styles.menuIconContainer, { backgroundColor: `${item.color}15` }]}>
                <Ionicons name={item.icon} size={32} color={item.color} />
              </View>
              <View style={styles.menuTextContainer}>
                <Text style={styles.menuItemTitle}>{item.title}</Text>
                <Text style={styles.menuItemDescription}>{item.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#ccc" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Universal Access Notice */}
        <View style={styles.noticeContainer}>
          <View style={styles.noticeHeader}>
            <Ionicons name="shield-checkmark" size={24} color="#4CAF50" />
            <Text style={styles.noticeTitle}>การเข้าถึงแบบ Universal</Text>
          </View>
          <Text style={styles.noticeText}>
            ในฐานะ Staff Coach คุณสามารถเข้าถึงและจัดการข้อมูลของสมาชิกทุกตำแหน่งได้
            รวมทั้งสร้างและจัดการตารางฝึกซ้อมสำหรับทุกตำแหน่ง
          </Text>
        </View>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#2196F3',
    paddingVertical: 20,
    paddingHorizontal: 20,
    paddingTop: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerContent: {
    flex: 1,
  },
  welcomeText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
  },
  coachName: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 5,
  },
  roleText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 16,
    marginTop: 2,
  },
  logoutButton: {
    padding: 10,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 5,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statIconContainer: {
    marginRight: 12,
  },
  statInfo: {
    flex: 1,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  menuContainer: {
    flex: 1,
    paddingHorizontal: 20,
    marginTop: 20,
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  menuGrid: {
    gap: 10,
  },
  menuCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderLeftWidth: 4,
  },
  menuIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuItemTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  menuItemDescription: {
    fontSize: 12,
    color: '#666',
  },
  noticeContainer: {
    backgroundColor: '#E8F5E8',
    borderRadius: 12,
    padding: 15,
    marginTop: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  noticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  noticeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E7D2E',
    marginLeft: 8,
  },
  noticeText: {
    fontSize: 14,
    color: '#2E7D2E',
    lineHeight: 20,
  },
});

export default StaffCoachDashboard;