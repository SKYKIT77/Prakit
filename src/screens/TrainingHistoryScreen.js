import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  RefreshControl,
  StyleSheet,
  ActivityIndicator
} from 'react-native';
import { TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUser } from '../contexts/UserContext';
import { collection, getDocs, query, where, orderBy, doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

const TrainingHistoryScreen = ({ navigation }) => {
  const { user } = useUser();
  const [trainingHistory, setTrainingHistory] = useState([]);
  const [playerStats, setPlayerStats] = useState(null);
  const [customRecommendation, setCustomRecommendation] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadTrainingHistory(),
        loadPlayerStats(),
        loadPlayerRecommendation()
      ]);
    } catch (error) {
      console.error('❌ Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTrainingHistory = async () => {
    try {
      console.log('🔄 กำลังโหลดประวัติการฝึกซ้อม...');
      
      // ดึงประวัติการฝึกซ้อมของผู้ใช้คนนี้ (ใช้ userId แทน participantUid)
      const q1 = query(
        collection(db, 'trainingHistory'),
        where('userId', '==', user.uid)
      );
      
      const q2 = query(
        collection(db, 'trainingHistory'),
        where('participantUid', '==', user.uid)
      );
      
      const [querySnapshot1, querySnapshot2] = await Promise.all([
        getDocs(q1),
        getDocs(q2)
      ]);
      
      const historyList = [];
      
      // รวมข้อมูลจากทั้งสอง query
      querySnapshot1.forEach((doc) => {
        const data = doc.data();
        if (data.score && !isNaN(data.score)) {
          historyList.push({ 
            id: doc.id, 
            ...data,
            score: parseInt(data.score) || parseFloat(data.score)
          });
        }
      });
      
      querySnapshot2.forEach((doc) => {
        const data = doc.data();
        if (data.score && !isNaN(data.score)) {
          // ตรวจสอบไม่ให้ซ้ำ
          if (!historyList.find(item => item.id === doc.id)) {
            historyList.push({ 
              id: doc.id, 
              ...data,
              score: parseInt(data.score) || parseFloat(data.score)
            });
          }
        }
      });
      
      // เรียงลำดับตามวันที่เสร็จสิ้น (ใหม่สุดก่อน)
      historyList.sort((a, b) => {
        const dateA = a.completedAt ? new Date(a.completedAt.seconds ? a.completedAt.seconds * 1000 : a.completedAt) : new Date(0);
        const dateB = b.completedAt ? new Date(b.completedAt.seconds ? b.completedAt.seconds * 1000 : b.completedAt) : new Date(0);
        return dateB - dateA;
      });
      
      setTrainingHistory(historyList);
      console.log('✅ โหลดประวัติเสร็จ:', historyList.length, 'รายการ');
      
    } catch (error) {
      console.error('❌ Error loading training history:', error);
      setTrainingHistory([]);
    }
  };

  const loadPlayerStats = async () => {
    try {
      // คำนวณสถิติจากประวัติการฝึก
      if (trainingHistory.length === 0) return;
      
      const validScores = trainingHistory.filter(item => item.score && item.score > 0);
      const totalTrainings = validScores.length;
      const totalScore = validScores.reduce((sum, item) => sum + item.score, 0);
      const averageScore = totalTrainings > 0 ? totalScore / totalTrainings : 0;
      
      const stats = {
        totalTrainings,
        totalScore: totalScore.toFixed(1),
        averageScore: averageScore.toFixed(1),
        performanceStatus: getPerformanceStatus(averageScore)
      };
      
      setPlayerStats(stats);
      console.log('📊 สถิติผู้เล่น:', stats);
      
    } catch (error) {
      console.error('❌ Error calculating player stats:', error);
    }
  };

  const loadPlayerRecommendation = async () => {
    try {
      const recommendationDoc = await getDoc(doc(db, 'playerRecommendations', user.uid));
      if (recommendationDoc.exists()) {
        setCustomRecommendation(recommendationDoc.data().recommendation || '');
      }
    } catch (error) {
      console.error('❌ Error loading recommendation:', error);
    }
  };

  // ฟังก์ชันกำหนดสถานะตามคะแนน (เหมือนหน้า Analytics)
  const getPerformanceStatus = (score) => {
    if (score >= 10) {
      return { text: 'ดีเยี่ยม', color: '#4CAF50', bgColor: '#E8F5E8' };
    } else if (score >= 7) {
      return { text: 'ดี', color: '#8BC34A', bgColor: '#F1F8E9' };
    } else if (score >= 4) {
      return { text: 'พอใช้', color: '#FF9800', bgColor: '#FFF3E0' };
    } else if (score >= 0) {
      return { text: 'ปรับปรุง', color: '#F44336', bgColor: '#FFEBEE' };
    } else {
      return { text: 'ไม่มีข้อมูล', color: '#9E9E9E', bgColor: '#F5F5F5' };
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed': return '✅ เสร็จสิ้น';
      case 'absent': return '❌ ขาดเรียน';
      default: return '📝 เข้าร่วม';
    }
  };

  const getTypeInfo = (type) => {
    const types = {
      'physical': { label: 'การฝึกร่างกาย', color: '#4CAF50', icon: '💪' },
      'tactical': { label: 'การฝึกยุทธวิธี', color: '#2196F3', icon: '�' },
      'technical': { label: 'การฝึกเทคนิค', color: '#FF9800', icon: '⚽' },
      'scrimmage': { label: 'การฝึกแข่งขัน', color: '#9C27B0', icon: '🏆' }
    };
    return types[type] || { label: 'ฝึกซ้อม', color: '#757575', icon: '⚽' };
  };

  const formatDate = (dateInput) => {
    let date;
    if (dateInput && dateInput.seconds) {
      // Firestore Timestamp
      date = new Date(dateInput.seconds * 1000);
    } else if (dateInput) {
      // Regular date string
      date = new Date(dateInput);
    } else {
      return 'ไม่ระบุ';
    }
    return date.toLocaleDateString('th-TH');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return '#4CAF50';
      case 'absent': return '#F44336';
      default: return '#2196F3';
    }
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
        <Text style={styles.title}>ประวัติฝึกซ้อม</Text>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={loadData}
            colors={['#4CAF50']}
          />
        }
      >
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4CAF50" />
            <Text style={styles.loadingText}>กำลังโหลดข้อมูล...</Text>
          </View>
        )}

        {/* สถิติส่วนตัว (เหมือน Analytics) */}
        {playerStats && (
          <View style={styles.statsContainer}>
            <Text style={styles.statsTitle}>สถิติผลงานของคุณ</Text>
            
            <View style={styles.playerCard}>
              <View style={styles.playerInfo}>
                <Text style={styles.playerName}>{user?.name || 'ผู้ใช้'}</Text>
                <View 
                  style={[
                    styles.statusBadge, 
                    { backgroundColor: playerStats.performanceStatus.color }
                  ]}
                >
                  <Text style={styles.statusText}>
                    {playerStats.performanceStatus.text}
                  </Text>
                </View>
              </View>
              
              <View style={styles.playerStats}>
                <View style={styles.scoreInfo}>
                  <Text style={styles.scoreLabel}>คะแนนเฉลี่ย:</Text>
                  <Text style={styles.scoreValue}>{playerStats.averageScore}/10</Text>
                </View>
                <View style={styles.trainingCount}>
                  <Text style={styles.countLabel}>ฝึกซ้อมแล้ว:</Text>
                  <Text style={styles.countValue}>{playerStats.totalTrainings} ครั้ง</Text>
                </View>
              </View>
              
              {customRecommendation && (
                <View style={styles.recommendationSection}>
                  <Text style={styles.recommendationLabel}>คำแนะนำจากโค้ช:</Text>
                  <Text style={styles.recommendationText}>{customRecommendation}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* ประวัติการฝึกทั้งหมด */}
        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>
            ประวัติการฝึกซ้อม ({trainingHistory.length} รายการ)
          </Text>
          
          {trainingHistory.length > 0 ? (
            trainingHistory.map((training) => (
              <View key={training.id} style={styles.historyCard}>
                <View style={styles.cardHeader}>
                  <Text style={styles.trainingTitle}>
                    {training.trainingTitle || training.trainingName || 'การฝึกซ้อม'}
                  </Text>
                  {training.score && (
                    <View style={styles.scoreContainer}>
                      <Text style={styles.scoreText}>{training.score}/10</Text>
                    </View>
                  )}
                </View>

                <View style={styles.cardContent}>
                  {training.completedAt && (
                    <Text style={styles.dateText}>
                      📅 วันที่: {formatDate(training.completedAt)}
                    </Text>
                  )}
                  
                  {training.trainingType && (
                    <Text style={styles.typeText}>
                      �‍♂️ ประเภท: {getTypeInfo(training.trainingType).label}
                    </Text>
                  )}

                  {training.notes && (
                    <Text style={styles.notesText}>
                      📝 หมายเหตุ: {training.notes}
                    </Text>
                  )}
                  
                  <Text 
                    style={[
                      styles.statusTextCard, 
                      { color: getStatusColor(training.status || 'completed') }
                    ]}
                  >
                    {getStatusText(training.status || 'completed')}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>📋</Text>
              <Text style={styles.emptyTitle}>ยังไม่มีประวัติฝึกซ้อม</Text>
              <Text style={styles.emptyDescription}>
                เริ่มเลือกการฝึกซ้อมเพื่อสร้างประวัติของคุณ
              </Text>
              <TouchableOpacity 
                style={styles.selectTrainingButton}
                onPress={() => navigation.navigate('TrainingSelection')}
              >
                <Text style={styles.buttonText}>เลือกการฝึกซ้อม</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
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
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 16,
  },
  statsContainer: {
    marginBottom: 20,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  playerCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  playerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  playerName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginLeft: 8,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  playerStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  scoreInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreLabel: {
    fontSize: 14,
    color: '#666',
    marginRight: 8,
  },
  scoreValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1976D2',
  },
  trainingCount: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countLabel: {
    fontSize: 14,
    color: '#666',
    marginRight: 8,
  },
  countValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  recommendationSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  recommendationLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  recommendationText: {
    fontSize: 14,
    color: '#666',
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
    fontStyle: 'italic',
  },
  historySection: {
    marginTop: 10,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#4CAF50',
  },
  historyCard: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  trainingTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: 10,
  },
  scoreContainer: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  scoreText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  cardContent: {
    gap: 8,
  },
  dateText: {
    fontSize: 14,
    color: '#666',
  },
  typeText: {
    fontSize: 14,
    color: '#666',
  },
  notesText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  statusTextCard: {
    fontSize: 14,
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
    marginBottom: 30,
  },
  selectTrainingButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default TrainingHistoryScreen;
