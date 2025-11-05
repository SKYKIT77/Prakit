import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Alert, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { styles } from '../styles/MainScreen.styles';
import { useUser } from '../contexts/UserContext';
import { useFirebase } from '../contexts/FirebaseContext';
import { signOut } from 'firebase/auth';
import { auth } from '../config/firebase';

const MainScreen = ({ navigation }) => {
  const { user, setUser } = useUser();
  const { getTrainings, updateTraining, createTrainingHistory, getUnreadNotificationCount } = useFirebase();
  const [myTrainings, setMyTrainings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchingTrainings, setFetchingTrainings] = useState(false);
  const [activeTimers, setActiveTimers] = useState({}); // เก็บ timer ของแต่ละการฝึก
  const [timeRemaining, setTimeRemaining] = useState({}); // เก็บเวลาที่เหลือของแต่ละการฝึก
  const [completedTrainings, setCompletedTrainings] = useState(new Set()); // เก็บ ID ของการฝึกที่เสร็จแล้ว
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  // ฟังก์ชันโหลด completed trainings จาก AsyncStorage
  const loadCompletedTrainings = async () => {
    try {
      const userId = user?.id || user?.uid || user?.userId;
      if (!userId) return;
      
      const key = `completedTrainings_${userId}`;
      const stored = await AsyncStorage.getItem(key);
      if (stored) {
        const completedArray = JSON.parse(stored);
        setCompletedTrainings(new Set(completedArray));
        console.log('Loaded completed trainings:', completedArray.length);
      }
    } catch (error) {
      console.error('Error loading completed trainings:', error);
    }
  };

  // ฟังก์ชันโหลด unread notification count
  const loadUnreadNotificationCount = async () => {
    try {
      const userId = user?.id || user?.uid || user?.userId;
      if (!userId) return;
      
      const count = await getUnreadNotificationCount(userId);
      setUnreadNotificationCount(count);
    } catch (error) {
      console.error('Error loading notification count:', error);
    }
  };

  // ฟังก์ชันบันทึก completed trainings ลง AsyncStorage
  const saveCompletedTrainings = async (completedSet) => {
    try {
      const userId = user?.id || user?.uid || user?.userId;
      if (!userId) return;
      
      const key = `completedTrainings_${userId}`;
      const completedArray = Array.from(completedSet);
      await AsyncStorage.setItem(key, JSON.stringify(completedArray));
      console.log('Saved completed trainings:', completedArray.length);
    } catch (error) {
      console.error('Error saving completed trainings:', error);
    }
  };

  // ฟังก์ชันดึงข้อมูลการฝึกของผู้ใช้
  const loadMyTrainings = async () => {
    // ตรวจสอบ user ID จากหลาย field ที่เป็นไปได้
    const userId = user?.id || user?.uid || user?.userId;
    
    if (!userId) {
      return;
    }
    
    try {
      setFetchingTrainings(true);
      
      // ดึงข้อมูลการฝึกทั้งหมดจากตาราง trainings (ไม่รวมที่เสร็จสิ้นแล้ว)
      const allTrainings = await getTrainings([], false);
      
      // กรองข้อมูลเอาเฉพาะของผู้ใช้คนนี้
      const userTrainings = allTrainings.filter(training => {
        const isUserTraining = training.userId === userId || training.userId === user?.id || training.userId === user?.uid;
        const isNotInCompletedSet = !completedTrainings.has(training.id); // ไม่อยู่ใน completed set
        return isUserTraining && isNotInCompletedSet;
      });
      
      setMyTrainings(userTrainings);
    } catch (error) {
      console.error('Error loading trainings:', error);
    } finally {
      setFetchingTrainings(false);
    }
  };

  // โหลดข้อมูลการฝึกเมื่อหน้าโหลดหรือ user เปลี่ยน
  useEffect(() => {
    loadCompletedTrainings();
    loadMyTrainings();
    loadUnreadNotificationCount();
  }, [user?.id, user?.uid, user?.userId]); // รอทั้งหมด field ที่เป็นไปได้

  // ฟังก์ชัน refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await loadMyTrainings();
    await loadUnreadNotificationCount();
    setRefreshing(false);
  };

  // ฟังก์ชันแปลงเวลา เช่น "30 นาที" เป็นวินาที
  const parseTimeToSeconds = (timeString) => {
    const time = timeString.toLowerCase();
    if (time.includes('นาที') || time.includes('minute')) {
      const minutes = parseInt(time.match(/\d+/)?.[0] || 0);
      return minutes * 60;
    } else if (time.includes('ชั่วโมง') || time.includes('hour')) {
      const hours = parseInt(time.match(/\d+/)?.[0] || 0);
      return hours * 3600;
    } else if (time.includes('วินาที') || time.includes('second')) {
      return parseInt(time.match(/\d+/)?.[0] || 0);
    }
    // หากไม่สามารถแปลงได้ ให้เป็น 30 นาทีเป็นค่า default
    return 1800;
  };

  // ฟังก์ชันแปลงวินาทีเป็น format MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // ฟังก์ชันเริ่มฝึก (ไม่อัปเดต Firebase ทันที)
  const startTraining = async (training) => {
    try {
      const totalSeconds = parseTimeToSeconds(training.trainingDuration);
      
      // ตั้งเวลาเริ่มต้น
      setTimeRemaining(prev => ({
        ...prev,
        [training.id]: totalSeconds
      }));

      // เริ่ม timer
      const timerId = setInterval(() => {
        setTimeRemaining(prev => {
          const newTime = (prev[training.id] || 0) - 1;
          
          if (newTime <= 0) {
            // เมื่อเวลาหมด - แสดง modal ยืนยัน
            clearInterval(timerId);
            showCompletionConfirmation(training);
            return {
              ...prev,
              [training.id]: 0
            };
          }
          
          return {
            ...prev,
            [training.id]: newTime
          };
        });
      }, 1000);

      // เก็บ timer ID
      setActiveTimers(prev => ({
        ...prev,
        [training.id]: timerId
      }));

    } catch (error) {
      console.error('Error starting training:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถเริ่มฝึกได้');
    }
  };

  // ฟังก์ชันแสดง modal ยืนยันเมื่อครบเวลา
  const showCompletionConfirmation = (training) => {
    Alert.alert(
      '⏰ หมดเวลาฝึกแล้ว!',
      `คุณได้ฝึก "${training.trainingName}" ครบ ${training.trainingDuration} แล้ว\n\nต้องการบันทึกเข้าประวัติการฝึกหรือไม่?`,
      [
        {
          text: 'ยกเลิก',
          style: 'cancel',
          onPress: () => {
            // ล้าง timer และ state
            pauseTraining(training.id);
            setTimeRemaining(prev => {
              const newTime = { ...prev };
              delete newTime[training.id];
              return newTime;
            });
          }
        },
        {
          text: '✅ ยืนยันการฝึก',
          onPress: () => saveToTrainingHistory(training)
        }
      ]
    );
  };

  // ฟังก์ชันบันทึกเข้าประวัติการฝึก
  const saveToTrainingHistory = async (training) => {
    try {
      const userId = user?.id || user?.uid || user?.userId;
      
      console.log('Saving training history for user:', userId);
      console.log('User object:', user);
      console.log('Training object:', training);
      
      // สร้างข้อมูลประวัติการฝึก
      const historyData = {
        originalTrainingId: training.id,
        userId: userId,
        userName: user?.name || user?.email || 'Unknown',
        userPosition: training.userPosition,
        trainingName: training.trainingName,
        trainingDescription: training.trainingDescription,
        trainingDuration: training.trainingDuration,
        completedAt: new Date().toISOString(),
        assignedAt: training.assignedAt,
        coachId: training.coachId,
        coachName: training.coachName,
        status: 'completed'
      };

      console.log('History data to save:', historyData);

      // บันทึกเข้า collection ใหม่ชื่อ trainingHistory
      console.log('Creating training history document...');
      await createTrainingHistory(historyData);
      console.log('Training history created successfully');

      // ลบการฝึกออกจาก local state เพื่อให้หายไปทันที (ก่อนเรียก API)
      console.log('Removing training from local state:', training.id);
      
      // เพิ่มเข้า completed set เพื่อป้องกันการแสดงอีก
      const newCompletedSet = new Set([...completedTrainings, training.id]);
      setCompletedTrainings(newCompletedSet);
      
      // บันทึกลง AsyncStorage
      await saveCompletedTrainings(newCompletedSet);
      
      setMyTrainings(prev => {
        const filtered = prev.filter(t => t.id !== training.id);
        console.log('Remaining trainings:', filtered.length);
        return filtered;
      });

      // พยายามอัปเดตสถานะใน Firebase (ไม่บังคับ)
      try {
        console.log('Attempting to update training status...');
        await updateTraining(training.id, { 
          status: 'completed',
          completedAt: new Date().toISOString()
        });
        console.log('Training status updated successfully in Firebase');
      } catch (updateError) {
        console.log('Firebase update failed, but training removed from local display');
        // ไม่ต้องกังวล เพราะเราได้ลบออกจาก local state แล้ว
        // รายการจะหายไปจากหน้าจอแล้ว
      }

      // ล้าง timer และ state
      pauseTraining(training.id);
      setTimeRemaining(prev => {
        const newTime = { ...prev };
        delete newTime[training.id];
        return newTime;
      });

      Alert.alert('🎉 ยินดีด้วย!', 'บันทึกประวัติการฝึกเสร็จสิ้นแล้ว!');
      
    } catch (error) {
      console.error('Error saving training history:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      
      let errorMessage = 'ไม่สามารถบันทึกประวัติการฝึกได้';
      if (error.message && error.message.includes('Missing or insufficient permissions')) {
        errorMessage = `ข้อผิดพลาดเรื่องสิทธิ์:\n\nกรุณาอัปเดต Firestore Security Rules ในหน้า Firebase Console เพื่อเพิ่ม collection "trainingHistory"\n\nหรือติดต่อผู้ดูแลระบบ`;
      }
      
      Alert.alert('ข้อผิดพลาด', errorMessage);
    }
  };

  // ฟังก์ชันหยุดฝึก
  const pauseTraining = (trainingId) => {
    if (activeTimers[trainingId]) {
      clearInterval(activeTimers[trainingId]);
      setActiveTimers(prev => {
        const newTimers = { ...prev };
        delete newTimers[trainingId];
        return newTimers;
      });
    }
  };

  // ฟังก์ชันฝึกเสร็จสิ้นด้วยการกดปุ่ม (สำหรับกดเสร็จก่อนเวลา)
  const completeTrainingEarly = (training) => {
    Alert.alert(
      'ยืนยันการฝึก',
      `คุณต้องการจบการฝึก "${training.trainingName}" ตอนนี้หรือไม่?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: '✅ ยืนยัน',
          onPress: () => saveToTrainingHistory(training)
        }
      ]
    );
  };

  // ล้าง timer ทั้งหมดเมื่อออกจากหน้า
  useEffect(() => {
    return () => {
      Object.values(activeTimers).forEach(timerId => {
        clearInterval(timerId);
      });
    };
  }, []);

  const handleLogout = async () => {
    Alert.alert(
      'ออกจากระบบ',
      'คุณต้องการออกจากระบบหรือไม่?',
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'ออกจากระบบ',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut(auth);
              setUser(null);
              navigation.replace('Home');
            } catch (error) {
              console.error('ข้อผิดพลาดในการออกจากระบบ:', error);
              Alert.alert('ข้อผิดพลาด', 'ไม่สามารถออกจากระบบได้');
            }
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ข้อมูลส่วนตัวและการฝึก</Text>
        <View style={styles.headerIcons}>
          {/* Notification Icon */}
          <TouchableOpacity 
            style={styles.notificationIcon} 
            onPress={() => navigation.navigate('MemberNotifications')}
          >
            <Text style={styles.iconText}>🔔</Text>
            {unreadNotificationCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          
          {/* Profile Icon */}
          <TouchableOpacity style={styles.profileIcon} onPress={() => navigation.navigate('Profile')}>
            <Text style={styles.profileText}>👤</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#2E7D32']}
          />
        }
      >
        {/* ข้อมูลส่วนตัว */}
        {user && (
          <View style={styles.userInfoSection}>
            <Text style={styles.sectionTitle}>📋 ข้อมูลส่วนตัว</Text>
            <View style={styles.userInfo}>
              <Text style={styles.userText}>ชื่อ (Name): {user.name || 'ไม่ระบุ'}</Text>
              <Text style={styles.userText}>อีเมล (Email): {user.email || 'ไม่ระบุ'}</Text>
              <Text style={styles.userText}>ชื่อผู้ใช้ (Username): {user.username || 'ไม่ระบุ'}</Text>
              <Text style={styles.userText}>บทบาท (Role): {
                user.role === 'admin' ? 'ผู้ดูแลระบบ' : 
                user.role === 'coach' ? 'โค้ช' : 
                user.role === 'user' ? 'ผู้ใช้' : 'ผู้ใช้'
              }</Text>
              <Text style={styles.userText}>ตำแหน่ง (Position): {user.position || 'ไม่ระบุ'}</Text>
              <Text style={styles.userText}>รูปโปรไฟล์ (Profile Image): {user.profileImage ? '✅ มี' : '❌ ไม่มี'}</Text>
            </View>
          </View>
        )}

        {/* ข้อมูลการฝึก */}
        <View style={styles.trainingSection}>
          <View style={styles.trainingSectionHeader}>
            <Text style={styles.sectionTitle}>⚽ การฝึกที่ได้รับมอบหมาย</Text>
            <TouchableOpacity 
              style={styles.refreshButton} 
              onPress={loadMyTrainings}
              disabled={fetchingTrainings}
            >
              <Text style={styles.refreshText}>
                {fetchingTrainings ? '🔄' : '⟳'} รีเฟรช
              </Text>
            </TouchableOpacity>
          </View>
          
          {fetchingTrainings ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#2E7D32" />
              <Text style={styles.loadingText}>กำลังโหลดข้อมูลการฝึก...</Text>
            </View>
          ) : myTrainings.length > 0 ? (
            <View style={styles.trainingList}>
              {myTrainings.map((training, index) => {
                const isActive = timeRemaining[training.id] !== undefined;
                return (
                  <View key={training.id || index} style={styles.trainingCard}>
                    <View style={styles.trainingHeader}>
                      <Text style={styles.trainingName}>{training.trainingName}</Text>
                      <Text style={styles.trainingStatus}>
                        {isActive ? '🟡 กำลังฝึก' :
                         training.status === 'assigned' ? '🔶 รอดำเนินการ' : 
                         training.status === 'completed' ? '✅ เสร็จสิ้น' : training.status}
                      </Text>
                    </View>
                    <Text style={styles.trainingDescription}>{training.trainingDescription}</Text>
                    
                    {/* Timer Display - แสดงเมื่อกำลังฝึก */}
                    {isActive && (
                      <View style={styles.timerContainer}>
                        <Text style={styles.timerLabel}>⏰ เวลาที่เหลือ:</Text>
                        <Text style={styles.timerText}>
                          {formatTime(timeRemaining[training.id] || 0)}
                        </Text>
                      </View>
                    )}
                    
                    <View style={styles.trainingDetails}>
                      <Text style={styles.trainingDetail}>⏱️ ระยะเวลา: {training.trainingDuration}</Text>
                      <Text style={styles.trainingDetail}>🏃 ตำแหน่ง: {training.userPosition}</Text>
                      <Text style={styles.trainingDetail}>👨‍💼 โค้ช: {training.coachName || 'ไม่ระบุ'}</Text>
                      <Text style={styles.trainingDetail}>📅 วันที่มอบหมาย: {new Date(training.assignedAt).toLocaleDateString('th-TH')}</Text>
                    </View>
                    
                    {/* Action Buttons */}
                    <View style={styles.trainingActions}>
                      {!isActive && training.status === 'assigned' && (
                        <TouchableOpacity 
                          style={[styles.actionButton, styles.startButton]}
                          onPress={() => startTraining(training)}
                        >
                          <Text style={styles.actionButtonText}>🚀 เริ่มฝึก</Text>
                        </TouchableOpacity>
                      )}
                      
                      {isActive && (
                        <View style={styles.inProgressActions}>
                          <TouchableOpacity 
                            style={[styles.actionButton, styles.pauseButton]}
                            onPress={() => {
                              pauseTraining(training.id);
                              setTimeRemaining(prev => {
                                const newTime = { ...prev };
                                delete newTime[training.id];
                                return newTime;
                              });
                            }}
                          >
                            <Text style={styles.actionButtonText}>⏸️ หยุดชั่วคราว</Text>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            style={[styles.actionButton, styles.completeButton]}
                            onPress={() => completeTrainingEarly(training)}
                          >
                            <Text style={styles.actionButtonText}>✅ ฝึกเสร็จแล้ว</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                      
                      {training.status === 'completed' && (
                        <View style={styles.completedBadge}>
                          <Text style={styles.completedText}>🎉 ฝึกเสร็จสิ้นแล้ว</Text>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>🏃‍♂️</Text>
              <Text style={styles.emptyTitle}>ยังไม่มีการฝึกที่ได้รับมอบหมาย</Text>
              <Text style={styles.emptyDescription}>รอโค้ชกำหนดการฝึกให้คุณ</Text>
            </View>
          )}
        </View>

        {/* ปุ่มออกจากระบบ */}
        <View style={styles.logoutSection}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutText}>🚪 ออกจากระบบ</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

export default MainScreen;
