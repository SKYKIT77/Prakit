import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, Alert, TextInput, Modal, ActivityIndicator, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useUser } from '../contexts/UserContext';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, getDocs, orderBy, doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

const DataAnalytics = () => {
  const navigation = useNavigation();
  const { user } = useUser();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [playerScores, setPlayerScores] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Modal states
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [recommendationText, setRecommendationText] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      await calculatePlayerScores();
    } catch (error) {
      console.error('Error loading data:', error);
      setError('เกิดข้อผิดพลาดในการโหลดข้อมูล');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadData();
    setIsRefreshing(false);
  };

  // ฟังก์ชันคำนวณคะแนนเฉลี่ยของนักเตะ (ใช้วิธีเดียวกับ StaffCoachAnalytics)
  const calculatePlayerScores = async () => {
    try {
      console.log('🔍 Admin Analytics เริ่มคำนวณคะแนนนักเตะ...');
      
      // ดึงข้อมูลสมาชิกทั้งหมดที่มี role เป็น 'members'
      const membersQuery = query(
        collection(db, 'users'),
        where('role', '==', 'members')
      );
      
      const membersSnapshot = await getDocs(membersQuery);
      console.log(`📊 พบสมาชิก: ${membersSnapshot.size} คน`);
      
      if (membersSnapshot.empty) {
        console.log('❌ ไม่พบสมาชิก');
        setPlayerScores([]);
        return;
      }

      const playersData = membersSnapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));

      // โหลดประวัติการฝึกทั้งหมดจาก trainingHistory collection
      console.log('🔍 กำลังโหลดประวัติการฝึกซ้อมจาก collection trainingHistory...');
      const historySnapshot = await getDocs(collection(db, 'trainingHistory'));
      const historyData = [];
      
      historySnapshot.forEach(doc => {
        const data = doc.data();
        // ตรวจสอบว่ามี userId และ score
        if (data.userId && data.score && !isNaN(data.score)) {
          historyData.push({ 
            id: doc.id, 
            ...data,
            // ใช้ userId เป็นหลักในการอ้างอิง
            userId: data.userId || data.participantUid,
            participantName: data.participantName,
            score: parseInt(data.score) || parseFloat(data.score)
          });
        }
      });
      
      console.log('📋 พบประวัติการฝึกที่มีคะแนน:', historyData.length);

      // คำนวณคะแนนสำหรับแต่ละนักเตะ (วิธีเดียวกับ StaffCoachAnalytics)
      const playerScoreData = playersData
      // เรียงลำดับตามชื่อก่อน
      .sort((a, b) => {
        const nameA = a.name || '';
        const nameB = b.name || '';
        return nameA.localeCompare(nameB);
      })
      .map(player => {
        // ใช้ player.uid เพื่อหาประวัติใน trainingHistory ที่ field userId ตรงกัน  
        let playerHistory = historyData.filter(item => item.userId === player.uid);
        
        console.log(`📝 นักเตะ ${player.name} (UID: ${player.uid}, Document ID: ${player.id}): พบประวัติ ${playerHistory.length} รายการ`);
        
        // เพิ่มการตรวจสอบ alternative field names หากไม่เจอจาก userId
        if (playerHistory.length === 0) {
          // ลองค้นหาด้วย field อื่น ๆ ที่อาจใช้
          const alternativeHistory1 = historyData.filter(item => item.participantUid === player.uid);
          const alternativeHistory2 = historyData.filter(item => item.userId === player.id); // document ID
          const alternativeHistory3 = historyData.filter(item => item.participantUid === player.id);
          
          console.log(`   🔄 ลองค้นหาด้วย participantUid === player.uid: ${alternativeHistory1.length} รายการ`);
          console.log(`   � ลองค้นหาด้วย userId === player.id: ${alternativeHistory2.length} รายการ`);
          console.log(`   🔄 ลองค้นหาด้วย participantUid === player.id: ${alternativeHistory3.length} รายการ`);
          
          // ใช้ผลลัพธ์ที่มีข้อมูล
          const foundHistory = alternativeHistory1.length > 0 ? alternativeHistory1 : 
                             alternativeHistory2.length > 0 ? alternativeHistory2 : 
                             alternativeHistory3.length > 0 ? alternativeHistory3 : [];
          
          if (foundHistory.length === 0) {
            console.log(`   ⚠️ ไม่พบประวัติคะแนนสำหรับ ${player.name} ใน field ใดๆ`);
            console.log(`   🔍 player.uid: ${player.uid}, player.id: ${player.id}`);
            return {
              player,
              totalTrainings: 0,
              totalScore: 0,
              averageScore: '0.0',
              performanceStatus: getPerformanceStatus(0),
              customRecommendation: ''
            };
          } else {
            console.log(`   ✅ พบประวัติใน field อื่น: ${foundHistory.length} รายการ`);
            playerHistory.push(...foundHistory);
          }
        }

        // คำนวณคะแนนจากประวัติที่พบ
        const validScores = playerHistory.map(item => {
          const score = parseInt(item.score) || parseFloat(item.score) || 0;
          console.log(`   📊 การฝึก: ${item.trainingTitle || item.trainingName || 'N/A'} - คะแนน: ${score} - วันที่: ${item.completedAt ? new Date(item.completedAt.seconds * 1000).toLocaleDateString() : 'N/A'}`);
          return score;
        }).filter(score => score > 0);

        const totalTrainings = validScores.length;
        const totalScore = validScores.reduce((sum, score) => sum + score, 0);
        const averageScore = totalTrainings > 0 ? totalScore / totalTrainings : 0;

        console.log(`🎯 ${player.name}: การฝึกที่มีคะแนน ${totalTrainings} ครั้ง, คะแนนรวม ${totalScore}, เฉลี่ย ${averageScore.toFixed(1)}`);

        const avgScore = averageScore.toFixed(1);
        const performanceStatus = getPerformanceStatus(parseFloat(avgScore));

        return {
          player,
          totalTrainings,
          totalScore: totalScore.toFixed(1),
          averageScore: avgScore,
          performanceStatus,
          customRecommendation: '' // จะโหลดทีหลัง
        };
      })
      // เรียงลำดับจากคะแนนสูงสุดไปต่ำสุด
      .sort((a, b) => parseFloat(b.averageScore) - parseFloat(a.averageScore));

      const playersWithScores = playerScoreData.filter(p => p.totalTrainings > 0).length;
      console.log(`✅ คำนวณเสร็จสิ้น - นักเตะที่มีคะแนน: ${playersWithScores}/${playerScoreData.length}`);
      
      // โหลดคำแนะนำที่บันทึกไว้สำหรับแต่ละคน
      const playersWithRecommendations = await Promise.all(
        playerScoreData.map(async (playerData) => {
          const recommendation = await loadPlayerRecommendation(playerData.player.uid || playerData.player.id);
          return {
            ...playerData,
            customRecommendation: recommendation
          };
        })
      );
      
      setPlayerScores(playersWithRecommendations);
    } catch (error) {
      console.error('❌ Error in calculatePlayerScores:', error);
      throw error;
    }
  };

  // ฟังก์ชันโหลดคำแนะนำที่บันทึกไว้
  const loadPlayerRecommendation = async (playerId) => {
    try {
      const recommendationDoc = await getDoc(doc(db, 'playerRecommendations', playerId));
      if (recommendationDoc.exists()) {
        return recommendationDoc.data().recommendation || '';
      }
      return '';
    } catch (error) {
      console.error('Error loading recommendation:', error);
      return '';
    }
  };

  // ฟังก์ชันบันทึกคำแนะนำ
  const savePlayerRecommendation = async (playerId, recommendation) => {
    try {
      await setDoc(doc(db, 'playerRecommendations', playerId), {
        recommendation,
        updatedAt: new Date().toISOString(),
        updatedBy: user?.uid || user?.id || 'admin',
      });
      
      // อัปเดต state
      setPlayerScores(prevScores => 
        prevScores.map(playerData => 
          (playerData.player.uid || playerData.player.id) === playerId
            ? { ...playerData, customRecommendation: recommendation }
            : playerData
        )
      );
      
      return true;
    } catch (error) {
      console.error('Error saving recommendation:', error);
      return false;
    }
  };

  // ฟังก์ชันกำหนดสถานะตามคะแนน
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

  // ฟังก์ชันเปิด Modal คำแนะนำ
  const openRecommendationModal = (playerData) => {
    setSelectedPlayer(playerData);
    setRecommendationText(playerData.customRecommendation || '');
    setModalVisible(true);
  };

  // ฟังก์ชันบันทึกคำแนะนำจาก Modal
  const handleSaveRecommendation = async () => {
    if (!selectedPlayer) return;

    const success = await savePlayerRecommendation(
      selectedPlayer.player.uid || selectedPlayer.player.id,
      recommendationText
    );

    if (success) {
      Alert.alert('สำเร็จ', 'บันทึกคำแนะนำเรียบร้อยแล้ว');
      setModalVisible(false);
    } else {
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถบันทึกคำแนะนำได้');
    }
  };

  // ฟังก์ชันยกเลิกการแก้ไข
  const handleCancelRecommendation = () => {
    setModalVisible(false);
    setSelectedPlayer(null);
    setRecommendationText('');
  };

  // Component สำหรับแสดงข้อมูลสถิติรวม
  const StatsOverview = () => {
    const totalPlayers = playerScores.length;
    const playersWithScores = playerScores.filter(p => p.totalTrainings > 0).length;
    const averageScore = playersWithScores > 0 
      ? (playerScores
          .filter(p => p.totalTrainings > 0)
          .reduce((sum, p) => sum + parseFloat(p.averageScore), 0) / playersWithScores)
          .toFixed(1)
      : '0.0';
    
    const excellentPlayers = playerScores.filter(p => parseFloat(p.averageScore) >= 10).length;
    const goodPlayers = playerScores.filter(p => parseFloat(p.averageScore) >= 7 && parseFloat(p.averageScore) < 10).length;
    const averagePlayers = playerScores.filter(p => parseFloat(p.averageScore) >= 4 && parseFloat(p.averageScore) < 7).length;
    const needImprovementPlayers = playerScores.filter(p => parseFloat(p.averageScore) > 0 && parseFloat(p.averageScore) < 4).length;

    return (
      <View style={styles.statsContainer}>
        <Text style={styles.statsTitle}>สถิติรวม</Text>
        
        <View style={styles.statsRow}>
          <Text style={styles.statsLabel}>นักเตะทั้งหมด</Text>
          <Text style={styles.statsValue}>{totalPlayers} คน</Text>
        </View>
        
        <View style={styles.statsRow}>
          <Text style={styles.statsLabel}>มีคะแนนการฝึก</Text>
          <Text style={styles.statsValue}>{playersWithScores} คน</Text>
        </View>
        
        <View style={styles.statsRow}>
          <Text style={styles.statsLabel}>คะแนนเฉลี่ย</Text>
          <Text style={styles.statsValue}>{averageScore}/10</Text>
        </View>
        
        <View style={styles.statsRow}>
          <Text style={styles.statsLabel}>ดีเยี่ยม (10)</Text>
          <Text style={[styles.statsValue, { color: '#4CAF50' }]}>{excellentPlayers} คน</Text>
        </View>
        
        <View style={styles.statsRow}>
          <Text style={styles.statsLabel}>ดี (7-9)</Text>
          <Text style={[styles.statsValue, { color: '#8BC34A' }]}>{goodPlayers} คน</Text>
        </View>
        
        <View style={styles.statsRow}>
          <Text style={styles.statsLabel}>พอใช้ (4-6)</Text>
          <Text style={[styles.statsValue, { color: '#FF9800' }]}>{averagePlayers} คน</Text>
        </View>
        
        <View style={styles.statsRow}>
          <Text style={styles.statsLabel}>ปรับปรุง (0-3)</Text>
          <Text style={[styles.statsValue, { color: '#F44336' }]}>{needImprovementPlayers} คน</Text>
        </View>
      </View>
    );
  };

  // Component แสดงการ์ดนักเตะ
  const PlayerCard = ({ item }) => (
    <View style={styles.playerCard}>
      <View style={styles.playerInfo}>
        <Text style={styles.playerName}>{item.player.name}</Text>
        <View 
          style={[
            styles.statusBadge, 
            { backgroundColor: item.performanceStatus.color }
          ]}
        >
          <Text style={styles.statusText}>
            {item.performanceStatus.text}
          </Text>
        </View>
      </View>
      
      <View style={styles.playerStats}>
        <View style={styles.scoreInfo}>
          <Text style={styles.scoreLabel}>คะแนนเฉลี่ย:</Text>
          <Text style={styles.scoreValue}>{item.averageScore}/10</Text>
        </View>
        
        <TouchableOpacity
          style={styles.recommendationButton}
          onPress={() => openRecommendationModal(item)}
        >
          <Ionicons name="create-outline" size={14} color="#fff" />
          <Text style={styles.recommendationButtonText}>
            {item.customRecommendation ? 'แก้ไขคำแนะนำ' : 'เขียนคำแนะนำ'}
          </Text>
        </TouchableOpacity>
      </View>
      
      {item.customRecommendation ? (
        <View style={{ marginTop: 12 }}>
          <Text style={styles.recommendationLabel}>คำแนะนำ:</Text>
          <Text style={styles.recommendationText}>{item.customRecommendation}</Text>
        </View>
      ) : null}
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>การวิเคราะห์ข้อมูล</Text>
          <View style={{ width: 40 }} />
        </View>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1976D2" />
          <Text style={styles.loadingText}>กำลังโหลดข้อมูล...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>การวิเคราะห์ข้อมูล</Text>
          <View style={{ width: 40 }} />
        </View>
        
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadData}>
            <Text style={styles.retryButtonText}>ลองใหม่</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>การวิเคราะห์ข้อมูล</Text>
        <TouchableOpacity 
          style={styles.refreshButton} 
          onPress={handleRefresh}
          disabled={isRefreshing}
        >
          <Ionicons 
            name={isRefreshing ? "hourglass" : "refresh"} 
            size={24} 
            color="#fff" 
          />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <StatsOverview />
        
        {isRefreshing && (
          <View style={styles.refreshContainer}>
            <ActivityIndicator size="small" color="#1976D2" />
            <Text style={styles.refreshText}>กำลังอัปเดตข้อมูล...</Text>
          </View>
        )}
        
        <Text style={styles.sectionTitle}>รายชื่อนักเตะ ({playerScores.length} คน)</Text>
        
        {playerScores.length === 0 ? (
          <View style={styles.noDataContainer}>
            <Ionicons name="people-outline" size={64} color="#ccc" />
            <Text style={styles.noDataText}>ไม่พบข้อมูลนักเตะ</Text>
          </View>
        ) : (
          playerScores.map((item, index) => (
            <PlayerCard key={item.player.id || index} item={item} />
          ))
        )}
      </ScrollView>

      {/* Modal สำหรับเขียนคำแนะนำ */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={handleCancelRecommendation}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              คำแนะนำสำหรับ {selectedPlayer?.player.name}
            </Text>
            
            <TextInput
              style={styles.textInput}
              multiline
              numberOfLines={6}
              value={recommendationText}
              onChangeText={setRecommendationText}
              placeholder="เขียนคำแนะนำสำหรับนักเตะคนนี้..."
              placeholderTextColor="#999"
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={handleCancelRecommendation}
              >
                <Text style={styles.modalButtonText}>ยกเลิก</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveRecommendation}
              >
                <Text style={styles.modalButtonText}>บันทึก</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#1976D2',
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
  refreshButton: {
    padding: 5,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#f44336',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#1976D2',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 5,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  statsContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statsLabel: {
    fontSize: 14,
    color: '#666',
  },
  statsValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1976D2',
  },
  refreshContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  refreshText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#1976D2',
  },
  playerCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginVertical: 8,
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
    alignItems: 'center',
    justifyContent: 'space-between',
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
  recommendationButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  recommendationButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 4,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333',
    minHeight: 120,
    textAlignVertical: 'top',
    backgroundColor: '#f8f9fa',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#666',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  noDataContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 50,
  },
  noDataText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginTop: 10,
  },
});

export default DataAnalytics;