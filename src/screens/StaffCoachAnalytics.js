import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, Alert, TextInput, Modal } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useUser } from '../contexts/UserContext';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, getDocs, orderBy, doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

const StaffCoachAnalytics = () => {
  const navigation = useNavigation();
  const { user } = useUser();
  const [players, setPlayers] = useState([]);
  const [trainingHistory, setTrainingHistory] = useState([]);
  const [playerScores, setPlayerScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [recommendationModal, setRecommendationModal] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [customRecommendation, setCustomRecommendation] = useState('');

  // Position mapping for staff coaches - now includes all positions
  const positionPlayers = {
    'forward_coach': ['กองหน้าซ้าย', 'กองหน้าโขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางโขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังโขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'midfielder_coach': ['กองหน้าซ้าย', 'กองหน้าโขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางโขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังโขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'defender_coach': ['กองหน้าซ้าย', 'กองหน้าโขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางโขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังโขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'goalkeeper_coach': ['กองหน้าซ้าย', 'กองหน้าโขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางโขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังโขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู']
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    console.log('🔄 Staff Coach Analytics กำลังโหลดข้อมูล...');
    await loadPlayers();
    setLoading(false);
  };

  const loadPlayers = async () => {
    if (!user || !user.position) {
      console.log('❌ ไม่มีข้อมูลผู้ใช้หรือตำแหน่ง');
      return;
    }
    
    try {
      console.log('🔍 กำลังโหลดนักเตะสำหรับ Staff Coach position:', user.position);
      
      // Staff Coach สามารถเข้าถึงนักเตะทุกตำแหน่งได้ (role เป็น 'members')
      const playersQuery = query(
        collection(db, 'users'),
        where('role', '==', 'members')
      );
      
      const playersSnapshot = await getDocs(playersQuery);
      const playersData = [];
      
      playersSnapshot.forEach(doc => {
        const playerData = { id: doc.id, ...doc.data() };
        playersData.push(playerData);
      });
      
      console.log('👥 พบนักเตะทั้งหมด:', playersData.length);
      
      // แสดงตัวอย่างข้อมูลนักเตะ
      if (playersData.length > 0) {
        console.log('📋 ตัวอย่างข้อมูลนักเตะ:');
        playersData.slice(0, 3).forEach((player, index) => {
          console.log(`  ${index + 1}. ID: ${player.id}, Name: ${player.name}, Position: ${player.position}, Role: ${player.role}`);
        });
      }
      
      setPlayers(playersData);
      
      // โหลดประวัติการฝึกหลังจากได้ข้อมูลนักเตะแล้ว
      await loadTrainingHistory(playersData);
      
    } catch (error) {
      console.error('❌ Error loading players:', error);
    }
  };

  const loadTrainingHistory = async (playersData) => {
    try {
      console.log('🔍 กำลังโหลดประวัติการฝึกซ้อมจาก collection trainingHistory...');
      
      // โหลดประวัติการฝึกทั้งหมดจาก trainingHistory collection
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
      
      // แสดงตัวอย่างข้อมูล
      if (historyData.length > 0) {
        console.log('📊 ตัวอย่างข้อมูลประวัติ:');
        historyData.slice(0, 5).forEach((item, index) => {
          console.log(`  ${index + 1}. userId: ${item.userId}, name: ${item.participantName}, score: ${item.score}, training: ${item.trainingTitle || 'N/A'}, date: ${item.completedAt ? new Date(item.completedAt.seconds * 1000).toLocaleDateString() : 'N/A'}`);
        });
        
        // แสดง userId ที่ไม่ซ้ำกัน
        const uniqueUserIds = [...new Set(historyData.map(item => item.userId))];
        console.log('👥 นักเตะที่มีประวัติคะแนน (userId):', uniqueUserIds.length, 'คน');
        console.log('📝 รายการ userId:', uniqueUserIds.slice(0, 10));
        
        // ตรวจสอบ field ที่มีในข้อมูล
        if (historyData[0]) {
          console.log('🔍 Fields ที่มีในข้อมูลประวัติ:', Object.keys(historyData[0]));
        }
      } else {
        console.log('⚠️ ไม่พบข้อมูลประวัติการฝึกที่มีคะแนน');
      }
      
      setTrainingHistory(historyData);
      await calculatePlayerScores(playersData, historyData);
    } catch (error) {
      console.error('❌ Error loading training history:', error);
      setTrainingHistory([]);
      await calculatePlayerScores(playersData, []);
    }
  };

  // ฟังก์ชันประเมินสถานะตามคะแนน
  const getPerformanceStatus = (averageScore) => {
    const score = parseFloat(averageScore);
    if (score >= 10) return { status: 'ดีเยี่ยม', color: '#4CAF50', bgColor: '#E8F5E8' };
    if (score >= 7) return { status: 'ดี', color: '#8BC34A', bgColor: '#F3F8E3' };
    if (score >= 4) return { status: 'พอใช้', color: '#FF9800', bgColor: '#FFF3E0' };
    if (score >= 0) return { status: 'ปรับปรุง', color: '#F44336', bgColor: '#FFEBEE' };
    return { status: 'ไม่มีข้อมูล', color: '#9E9E9E', bgColor: '#F5F5F5' };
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
        updatedBy: user.uid || user.id,
        coachName: user.name,
        coachPosition: user.position
      });
      
      // อัปเดต playerScores ด้วยคำแนะนำใหม่
      setPlayerScores(prevScores => 
        prevScores.map(playerData => 
          playerData.player.uid === playerId || playerData.player.id === playerId
            ? { ...playerData, customRecommendation: recommendation }
            : playerData
        )
      );
      
      console.log('✅ บันทึกคำแนะนำสำเร็จ');
      return true;
    } catch (error) {
      console.error('❌ Error saving recommendation:', error);
      return false;
    }
  };

  // เปิด Modal สำหรับเขียนคำแนะนำ
  const openRecommendationModal = async (player) => {
    setSelectedPlayer(player);
    
    // โหลดคำแนะนำเดิมถ้ามี
    const existingRecommendation = await loadPlayerRecommendation(player.uid || player.id);
    setCustomRecommendation(existingRecommendation);
    
    setRecommendationModal(true);
  };

  // บันทึกคำแนะนำและปิด Modal
  const handleSaveRecommendation = async () => {
    if (!selectedPlayer) return;
    
    const success = await savePlayerRecommendation(
      selectedPlayer.uid || selectedPlayer.id, 
      customRecommendation
    );
    
    if (success) {
      setRecommendationModal(false);
      setSelectedPlayer(null);
      setCustomRecommendation('');
      Alert.alert('สำเร็จ', 'บันทึกคำแนะนำเรียบร้อยแล้ว');
    } else {
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถบันทึกคำแนะนำได้');
    }
  };

  const calculatePlayerScores = async (playersData, historyData) => {
    console.log('🔢 คำนวณคะแนนนักเตะ...');
    console.log('👥 จำนวนนักเตะ:', playersData.length);
    console.log('📊 จำนวนประวัติ:', historyData.length);
    
    if (!playersData.length) {
      console.log('❌ ไม่มีข้อมูลนักเตะ');
      setPlayerScores([]);
      return;
    }

    const playerScoreData = playersData.map(player => {
      // ใช้ player.uid เพื่อหาประวัติใน trainingHistory ที่ field userId ตรงกัน  
      // จาก Firebase: player.uid = "UavGu5lMEbMNtDZMZU3P3HMg0S43" และ trainingHistory.userId = "UavGu5lMEbMNtDZMZU3P3HMg0S43"
      const playerHistory = historyData.filter(item => item.userId === player.uid);
      
      console.log(`📝 นักเตะ ${player.name} (UID: ${player.uid}, Document ID: ${player.id}): พบประวัติ ${playerHistory.length} รายการ`);
      
      // เพิ่มการตรวจสอบ alternative field names หากไม่เจอจาก userId
      if (playerHistory.length === 0) {
        // ลองค้นหาด้วย field อื่น ๆ ที่อาจใช้
        const alternativeHistory1 = historyData.filter(item => item.participantUid === player.uid);
        const alternativeHistory2 = historyData.filter(item => item.userId === player.id); // document ID
        const alternativeHistory3 = historyData.filter(item => item.participantUid === player.id);
        
        console.log(`   🔄 ลองค้นหาด้วย participantUid === player.uid: ${alternativeHistory1.length} รายการ`);
        console.log(`   🔄 ลองค้นหาด้วย userId === player.id: ${alternativeHistory2.length} รายการ`);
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
            averageScore: 0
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
      const performanceStatus = getPerformanceStatus(avgScore);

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
    .sort((a, b) => parseFloat(b.averageScore) - parseFloat(a.averageScore))
    // แสดงเฉพาะนักเตะที่มีคะแนน หรือแสดงทั้งหมด
    .filter(playerData => playerData.totalTrainings > 0 || true);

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
  };

  const getPositionTitle = () => {
    const positionMapping = {
      'forward_coach': 'สต๊าฟโค้ช',
      'midfielder_coach': 'สต๊าฟโค้ช', 
      'defender_coach': 'สต๊าฟโค้ช',
      'goalkeeper_coach': 'สต๊าฟโค้ช',
      'staff_coach': 'สต๊าฟโค้ช'
    };
    return positionMapping[user?.position] || 'ทีม';
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>ผลการฝึกซ้อม</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>กำลังโหลดข้อมูล...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>ผลการฝึกซ้อม - ทีม{getPositionTitle()}</Text>
      </View>

      <View style={styles.content}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={styles.pageTitle}>รายชื่อนักเตะและคะแนนเฉลี่ย</Text>
          
          {playerScores.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={64} color="#ccc" />
              <Text style={styles.emptyText}>กำลังโหลดข้อมูลคะแนน...</Text>
              <Text style={styles.emptyText}>หากไม่มีข้อมูล ตรวจสอบ Console เพื่อดูรายละเอียด</Text>
            </View>
          ) : (
            playerScores.map((playerData, index) => (
              <View key={playerData.player.id} style={styles.playerCard}>
                <View style={styles.playerInfo}>
                  <Text style={styles.playerName}>{playerData.player.name}</Text>
                  <Text style={styles.playerPosition}>{playerData.player.position}</Text>
                  
                  {/* สถานะการปฏิบัติงาน */}
                  {playerData.performanceStatus && (
                    <View style={[
                      styles.statusBadge,
                      { backgroundColor: playerData.performanceStatus.bgColor }
                    ]}>
                      <Text style={[
                        styles.statusText,
                        { color: playerData.performanceStatus.color }
                      ]}>
                        {playerData.performanceStatus.status}
                      </Text>
                    </View>
                  )}
                  
                  <Text style={styles.playerIdInfo}>UID: {playerData.player.uid}</Text>
                </View>
                
                <View style={styles.scoreInfo}>
                  <Text style={styles.averageScore}>
                    {playerData.averageScore === '0.0' ? 'ไม่มีคะแนน' : playerData.averageScore}
                  </Text>
                  <Text style={styles.scoreLabel}>
                    {playerData.averageScore === '0.0' ? '' : 'คะแนนเฉลี่ย'}
                  </Text>
                  {playerData.totalTrainings > 0 && (
                    <Text style={styles.scoreDetail}>
                      ({playerData.totalScore} ÷ {playerData.totalTrainings})
                    </Text>
                  )}
                </View>
                
                {/* คำแนะนำ */}
                <View style={styles.recommendationsContainer}>
                  <View style={styles.recommendationHeader}>
                    <Text style={styles.recommendationsTitle}>📝 คำแนะนำ:</Text>
                    <TouchableOpacity 
                      style={styles.editButton}
                      onPress={() => openRecommendationModal(playerData.player)}
                    >
                      <Ionicons name="create-outline" size={18} color="#4CAF50" />
                      <Text style={styles.editButtonText}>แก้ไข</Text>
                    </TouchableOpacity>
                  </View>
                  
                  {playerData.customRecommendation ? (
                    <Text style={styles.recommendationText}>
                      {playerData.customRecommendation}
                    </Text>
                  ) : (
                    <Text style={styles.noRecommendationText}>
                      ยังไม่มีคำแนะนำ กดแก้ไขเพื่อเพิ่มคำแนะนำ
                    </Text>
                  )}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>

      {/* Modal สำหรับเขียนคำแนะนำ */}
      <Modal
        visible={recommendationModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setRecommendationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                เขียนคำแนะนำสำหรับ {selectedPlayer?.name}
              </Text>
              <TouchableOpacity 
                onPress={() => setRecommendationModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalContent}>
              <Text style={styles.inputLabel}>คำแนะนำ:</Text>
              <TextInput
                style={styles.textInput}
                value={customRecommendation}
                onChangeText={setCustomRecommendation}
                multiline={true}
                numberOfLines={6}
                placeholder="เขียนคำแนะนำสำหรับนักเตะคนนี้..."
                textAlignVertical="top"
              />
              
              <View style={styles.modalButtons}>
                <TouchableOpacity 
                  style={styles.cancelButton}
                  onPress={() => setRecommendationModal(false)}
                >
                  <Text style={styles.cancelButtonText}>ยกเลิก</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.saveButton}
                  onPress={handleSaveRecommendation}
                >
                  <Text style={styles.saveButtonText}>บันทึก</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = {
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 15,
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 20,
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    backgroundColor: 'white',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginTop: 16,
  },
  playerCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  playerPosition: {
    fontSize: 14,
    color: '#666',
  },
  playerIdInfo: {
    fontSize: 10,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  scoreInfo: {
    alignItems: 'center',
    minWidth: 80,
  },
  averageScore: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4CAF50',
    marginBottom: 4,
  },
  scoreLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  scoreDetail: {
    fontSize: 10,
    color: '#999',
    fontStyle: 'italic',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  recommendationsContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    width: '100%',
  },
  recommendationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  recommendationsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  editButtonText: {
    fontSize: 12,
    color: '#4CAF50',
    marginLeft: 4,
    fontWeight: '600',
  },
  recommendationText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    paddingLeft: 8,
  },
  noRecommendationText: {
    fontSize: 13,
    color: '#999',
    fontStyle: 'italic',
    paddingLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  modalContent: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#333',
    height: 120,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    flex: 1,
    marginRight: 10,
  },
  cancelButtonText: {
    textAlign: 'center',
    color: '#666',
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    flex: 1,
    marginLeft: 10,
  },
  saveButtonText: {
    textAlign: 'center',
    color: 'white',
    fontWeight: '600',
  },
};

export default StaffCoachAnalytics;