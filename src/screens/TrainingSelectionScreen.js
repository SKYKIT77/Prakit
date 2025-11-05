import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  Alert,
  RefreshControl,
  StyleSheet 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../contexts/UserContext';
import { collection, getDocs, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../config/firebase';

const TrainingSelectionScreen = ({ navigation }) => {
  const { user } = useUser();
  const [availableTrainings, setAvailableTrainings] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTrainings();
  }, []);

  const loadTrainings = async () => {
    setLoading(true);
    try {
      console.log('🔄 กำลังโหลดข้อมูลการฝึกซ้อม...');
      
      // ดึงข้อมูลการฝึกซ้อมทั้งหมดจาก Firebase
      const querySnapshot = await getDocs(collection(db, 'trainings'));
      const trainings = [];
      
      querySnapshot.forEach((doc) => {
        const trainingData = { id: doc.id, ...doc.data() };
        trainings.push(trainingData);
      });

      // กรองเฉพาะการฝึกที่เปิดให้สมัคร (ยกเว้นการฝึกที่เสร็จสิ้นแล้ว)
      const available = trainings.filter(training => {
        // แสดงเฉพาะการฝึกที่มีสถานะ scheduled และยังไม่เสร็จสิ้น
        return training.status === 'scheduled';
      });

      // เรียงตามวันที่ (เก่าสุดก่อน)
      available.sort((a, b) => new Date(a.date) - new Date(b.date));
      
      setAvailableTrainings(available);
      console.log('✅ โหลดการฝึกซ้อมเสร็จ:', available.length, 'รายการ');
      
    } catch (error) {
      console.error('❌ Error loading trainings:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูลการฝึกซ้อมได้');
    } finally {
      setLoading(false);
    }
  };

  const selectTraining = async (training) => {
    // ตรวจสอบสถานะการฝึกซ้อม
    if (training.status === 'completed') {
      Alert.alert('ไม่สามารถลงทะเบียนได้', 'การฝึกซ้อมนี้เสร็จสิ้นแล้ว');
      return;
    }

    if (training.status !== 'scheduled') {
      Alert.alert('ไม่สามารถลงทะเบียนได้', 'การฝึกซ้อมนี้ไม่เปิดให้ลงทะเบียน');
      return;
    }

    // ตรวจสอบว่าผู้ใช้ได้ลงทะเบียนแล้วหรือไม่
    const isAlreadyEnrolled = training.participants?.some(
      participant => participant.uid === user.uid
    );

    if (isAlreadyEnrolled) {
      Alert.alert('แจ้งเตือน', 'คุณได้ลงทะเบียนการฝึกซ้อมนี้แล้ว');
      return;
    }

    // ตรวจสอบจำนวนผู้เข้าร่วม
    const currentParticipants = training.participants?.length || 0;
    if (currentParticipants >= training.maxParticipants) {
      Alert.alert('เต็มแล้ว', 'การฝึกซ้อมนี้มีผู้เข้าร่วมเต็มแล้ว');
      return;
    }

    Alert.alert(
      'ลงทะเบียนการฝึกซ้อม',
      `ต้องการลงทะเบียนการฝึก "${training.name}" หรือไม่?\n\nวันที่: ${new Date(training.date).toLocaleDateString('th-TH')}\nเวลา: ${training.startTime} - ${training.endTime}\nสถานที่: ${training.location}\nผู้เข้าร่วม: ${currentParticipants}/${training.maxParticipants} คน`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        { 
          text: 'ลงทะเบียน', 
          onPress: async () => {
            try {
              console.log('🔄 กำลังลงทะเบียนการฝึกซ้อม...');
              
              // เพิ่มผู้ใช้เข้าไปในรายการผู้เข้าร่วม
              const participantData = {
                uid: user.uid,
                name: user.name,
                email: user.email,
                phone: user.phone || '',
                positionName: user.positionName || '',
                enrolledAt: new Date().toISOString()
              };

              const trainingRef = doc(db, 'trainings', training.id);
              await updateDoc(trainingRef, {
                participants: arrayUnion(participantData)
              });
              
              Alert.alert(
                'สำเร็จ! 🎉', 
                'ลงทะเบียนการฝึกซ้อมเรียบร้อยแล้ว\nคุณสามารถดูการฝึกของคุณได้ในหน้าประวัติฝึกซ้อม',
                [{ text: 'ตกลง', onPress: () => loadTrainings() }]
              );

              console.log('✅ ลงทะเบียนสำเร็จ');
              
            } catch (error) {
              console.error('❌ Error selecting training:', error);
              Alert.alert('ข้อผิดพลาด', 'ไม่สามารถลงทะเบียนการฝึกซ้อมได้');
            }
          }
        }
      ]
    );
  };

  const getTypeInfo = (type) => {
    const types = {
      'physical': { label: 'การฝึกร่างกาย', color: '#4CAF50', icon: '💪' },
      'tactical': { label: 'การฝึกยุทธวิธี', color: '#2196F3', icon: '🎯' },
      'technical': { label: 'การฝึกเทคนิค', color: '#FF9800', icon: '⚽' },
      'scrimmage': { label: 'การฝึกแข่งขัน', color: '#9C27B0', icon: '🏆' }
    };
    return types[type] || { label: 'ฝึกซ้อม', color: '#757575', icon: '⚽' };
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>← กลับ</Text>
        </TouchableOpacity>
        <Text style={styles.title}>เลือกการฝึกซ้อม</Text>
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
        {availableTrainings.length > 0 ? (
          availableTrainings.map((training) => {
            const typeInfo = getTypeInfo(training.type);
            const currentParticipants = training.participants?.length || 0;
            const isEnrolled = training.participants?.some(p => p.uid === user?.uid);
            
            return (
              <View key={training.id} style={styles.trainingCard}>
                <View style={styles.cardHeader}>
                  <View style={styles.titleContainer}>
                    <Text style={styles.trainingTitle}>{training.name}</Text>
                    <View style={[styles.typeBadge, { backgroundColor: typeInfo.color }]}>
                      <Text style={styles.typeText}>{typeInfo.icon} {typeInfo.label}</Text>
                    </View>
                  </View>
                  <View style={styles.participantsInfo}>
                    <Text style={styles.participantsText}>
                      {currentParticipants}/{training.maxParticipants}
                    </Text>
                    <Ionicons name="people" size={16} color="#666" />
                  </View>
                </View>

                <View style={styles.trainingDetails}>
                  <View style={styles.detailRow}>
                    <Ionicons name="calendar" size={16} color="#666" />
                    <Text style={styles.detailText}>
                      {new Date(training.date).toLocaleDateString('th-TH')}
                    </Text>
                  </View>
                  
                  <View style={styles.detailRow}>
                    <Ionicons name="time" size={16} color="#666" />
                    <Text style={styles.detailText}>
                      {training.startTime} - {training.endTime || 'ไม่ระบุ'}
                    </Text>
                  </View>
                  
                  <View style={styles.detailRow}>
                    <Ionicons name="location" size={16} color="#666" />
                    <Text style={styles.detailText}>{training.location}</Text>
                  </View>
                  
                  {training.description && (
                    <Text style={styles.trainingDescription}>{training.description}</Text>
                  )}
                </View>

                {/* แสดงปุ่มเฉพาะการฝึกที่ยังไม่เสร็จสิ้น */}
                {training.status !== 'completed' && (
                  <TouchableOpacity 
                    style={[
                      styles.selectButton,
                      isEnrolled && styles.enrolledButton,
                      currentParticipants >= training.maxParticipants && !isEnrolled && styles.fullButton
                    ]}
                    onPress={() => selectTraining(training)}
                    disabled={isEnrolled || currentParticipants >= training.maxParticipants}
                  >
                    <Text style={[
                      styles.selectButtonText,
                      isEnrolled && styles.enrolledButtonText,
                      currentParticipants >= training.maxParticipants && !isEnrolled && styles.fullButtonText
                    ]}>
                      {isEnrolled 
                        ? '✅ ลงทะเบียนแล้ว' 
                        : currentParticipants >= training.maxParticipants
                        ? '🚫 เต็มแล้ว'
                        : '📝 ลงทะเบียน'
                      }
                    </Text>
                  </TouchableOpacity>
                )}
                
                {/* แสดงสถานะเสร็จสิ้นแทนปุ่ม */}
                {training.status === 'completed' && (
                  <View style={styles.completedBadge}>
                    <Text style={styles.completedText}>🏁 การฝึกซ้อมเสร็จสิ้นแล้ว</Text>
                  </View>
                )}
              </View>
            );
          })
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar-outline" size={64} color="#ccc" />
            <Text style={styles.emptyTitle}>ไม่มีการฝึกซ้อม</Text>
            <Text style={styles.emptyDescription}>
              ขณะนี้ไม่มีการฝึกซ้อมที่เปิดให้ลงทะเบียน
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
    backgroundColor: '#4CAF50',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 15,
  },
  backText: {
    color: 'white',
    fontSize: 16,
  },
  title: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  trainingCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  trainingTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  trainingDescription: {
    fontSize: 16,
    color: '#666',
    marginBottom: 15,
    lineHeight: 24,
  },
  trainingDetails: {
    marginBottom: 20,
  },
  detailText: {
    fontSize: 14,
    color: '#555',
    marginBottom: 5,
  },
  selectButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  selectButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  emptyDescription: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  // เพิ่ม styles ใหม่
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleContainer: {
    flex: 1,
    marginRight: 12,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  typeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  participantsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  participantsText: {
    fontSize: 12,
    color: '#666',
    marginRight: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  enrolledButton: {
    backgroundColor: '#2196F3',
  },
  enrolledButtonText: {
    color: '#fff',
  },
  fullButton: {
    backgroundColor: '#9E9E9E',
  },
  fullButtonText: {
    color: '#fff',
  },
  completedBadge: {
    backgroundColor: '#E8F5E8',
    borderWidth: 1,
    borderColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  completedText: {
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default TrainingSelectionScreen;
