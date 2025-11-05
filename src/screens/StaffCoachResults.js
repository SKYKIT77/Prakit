import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, SafeAreaView, Modal, TextInput, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useUser } from '../contexts/UserContext';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, getDocs, orderBy, doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

const StaffCoachResults = () => {
  const navigation = useNavigation();
  const { user } = useUser();
  const [players, setPlayers] = useState([]);
  const [trainingHistory, setTrainingHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState('all'); // all, week, month
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [scoreValue, setScoreValue] = useState('');

  // Position mapping for staff coaches - now includes all positions
  const positionPlayers = {
    'forward_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'midfielder_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'defender_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'goalkeeper_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู']
  };

  const scoreColors = {
    excellent: '#4CAF50',
    good: '#8BC34A',
    fair: '#FF9800',
    poor: '#F44336'
  };

  const getScoreCategory = (score) => {
    if (score === null || score === undefined || isNaN(score)) return 'poor';
    if (score >= 90) return 'excellent';
    if (score >= 80) return 'good';
    if (score >= 70) return 'fair';
    return 'poor';
  };

  const getScoreLabel = (score) => {
    if (score === null || score === undefined || isNaN(score)) return 'ยังไม่ให้คะแนน';
    if (score >= 90) return 'ยอดเยี่ยม';
    if (score >= 80) return 'ดี';
    if (score >= 70) return 'ปานกลาง';
    return 'ต้องปรับปรุง';
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    await loadPlayers();
    await loadTrainingHistory();
    setLoading(false);
  };

  const loadPlayers = async () => {
    if (!user || !user.position) return;
    
    try {
      const playersPositions = positionPlayers[user.position] || [];
      
      if (playersPositions.length === 0) {
        setPlayers([]);
        return;
      }

      const playersQuery = query(
        collection(db, 'users'),
        where('role', '==', 'user'),
        where('position', 'in', playersPositions)
      );
      
      const playersSnapshot = await getDocs(playersQuery);
      const playersData = [];
      
      playersSnapshot.forEach(doc => {
        playersData.push({ id: doc.id, ...doc.data() });
      });
      
      playersData.sort((a, b) => a.name.localeCompare(b.name));
      setPlayers(playersData);
    } catch (error) {
      console.error('Error loading players:', error);
    }
  };

  const loadTrainingHistory = async () => {
    if (!user || !user.position) return;
    
    try {
      const playersPositions = positionPlayers[user.position] || [];
      
      if (playersPositions.length === 0) {
        console.log('No players positions found for:', user.position);
        setTrainingHistory([]);
        return;
      }

      console.log('Loading training history for positions:', playersPositions);

      // Try with complex query first
      let historySnapshot;
      try {
        const historyQuery = query(
          collection(db, 'trainingHistory'),
          where('playerPosition', 'in', playersPositions),
          orderBy('completedAt', 'desc')
        );
        
        historySnapshot = await getDocs(historyQuery);
        console.log('Complex query successful, found:', historySnapshot.docs.length);
      } catch (indexError) {
        console.log('Complex query failed, trying simple query:', indexError.message);
        
        // Fallback: Try without orderBy
        const simpleHistoryQuery = query(
          collection(db, 'trainingHistory'),
          where('playerPosition', 'in', playersPositions)
        );
        
        historySnapshot = await getDocs(simpleHistoryQuery);
        console.log('Simple query successful, found:', historySnapshot.docs.length);
      }
      
      const historyData = [];
      
      for (const historyDoc of historySnapshot.docs) {
        const data = historyDoc.data();
        
        // Get player info
        const playerInfo = players.find(p => p.id === data.userId) || 
          await getPlayerInfo(data.userId);
        
        // Get training info (if trainingId exists)
        let trainingInfo = null;
        if (data.trainingId) {
          trainingInfo = await getTrainingInfo(data.trainingId);
        }
        
        historyData.push({
          id: historyDoc.id,
          ...data,
          playerInfo,
          trainingInfo
        });
      }
      
      // Sort in JavaScript if we didn't use orderBy
      historyData.sort((a, b) => {
        const aTime = a.completedAt?.toDate?.() || new Date(a.completedAt || 0);
        const bTime = b.completedAt?.toDate?.() || new Date(b.completedAt || 0);
        return bTime - aTime;
      });
      
      console.log('Training history loaded successfully:', historyData.length);
      setTrainingHistory(historyData);
      
    } catch (error) {
      console.error('Error loading training history:', error);
      
      // Ultimate fallback: Load all training history and filter in JavaScript
      try {
        console.log('Trying ultimate fallback: load all and filter');
        const playersPositions = positionPlayers[user.position] || [];
        
        const allHistoryQuery = query(collection(db, 'trainingHistory'));
        const allHistorySnapshot = await getDocs(allHistoryQuery);
        
        const filteredHistory = [];
        
        for (const historyDoc of allHistorySnapshot.docs) {
          const data = historyDoc.data();
          
          // Filter by position in JavaScript
          if (playersPositions.includes(data.playerPosition) || playersPositions.includes(data.userPosition)) {
            const playerInfo = players.find(p => p.id === data.userId) || 
              await getPlayerInfo(data.userId);
            
            let trainingInfo = null;
            if (data.trainingId) {
              trainingInfo = await getTrainingInfo(data.trainingId);
            }
            
            filteredHistory.push({
              id: historyDoc.id,
              ...data,
              playerInfo,
              trainingInfo
            });
          }
        }
        
        // Sort in JavaScript
        filteredHistory.sort((a, b) => {
          const aTime = a.completedAt?.toDate?.() || new Date(a.completedAt || 0);
          const bTime = b.completedAt?.toDate?.() || new Date(b.completedAt || 0);
          return bTime - aTime;
        });
        
        console.log('Ultimate fallback successful, found:', filteredHistory.length);
        setTrainingHistory(filteredHistory);
        
      } catch (fallbackError) {
        console.error('Ultimate fallback also failed:', fallbackError);
        setTrainingHistory([]);
      }
    }
  };

  const getPlayerInfo = async (userId) => {
    try {
      const playerQuery = query(collection(db, 'users'), where('__name__', '==', userId));
      const playerSnapshot = await getDocs(playerQuery);
      if (!playerSnapshot.empty) {
        return { id: userId, ...playerSnapshot.docs[0].data() };
      }
    } catch (error) {
      console.error('Error getting player info:', error);
    }
    return { id: userId, name: 'ไม่ทราบชื่อ', position: 'ไม่ทราบตำแหน่ง' };
  };

  const getTrainingInfo = async (trainingId) => {
    try {
      const trainingQuery = query(collection(db, 'trainings'), where('__name__', '==', trainingId));
      const trainingSnapshot = await getDocs(trainingQuery);
      if (!trainingSnapshot.empty) {
        return { id: trainingId, ...trainingSnapshot.docs[0].data() };
      }
    } catch (error) {
      console.error('Error getting training info:', error);
    }
    return { id: trainingId, name: 'ไม่ทราบชื่อการฝึก' };
  };

  const getFilteredHistory = () => {
    const now = new Date();
    let filteredData = trainingHistory;

    switch (selectedFilter) {
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        filteredData = trainingHistory.filter(item => {
          const itemDate = item.completedAt?.toDate?.() || new Date(item.completedAt);
          return itemDate >= weekAgo;
        });
        break;
      case 'month':
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        filteredData = trainingHistory.filter(item => {
          const itemDate = item.completedAt?.toDate?.() || new Date(item.completedAt);
          return itemDate >= monthAgo;
        });
        break;
      default:
        filteredData = trainingHistory;
    }

    return filteredData;
  };

  const getPlayerStats = () => {
    const filteredHistory = getFilteredHistory();
    const playerStats = {};

    filteredHistory.forEach(item => {
      if (!playerStats[item.userId]) {
        playerStats[item.userId] = {
          playerInfo: item.playerInfo,
          totalTrainings: 0,
          totalScore: 0,
          scores: []
        };
      }

      playerStats[item.userId].totalTrainings++;
      if (item.score !== null && item.score !== undefined && !isNaN(item.score)) {
        playerStats[item.userId].totalScore += parseFloat(item.score);
        playerStats[item.userId].scores.push(parseFloat(item.score));
      }
    });

    // Calculate averages
    Object.keys(playerStats).forEach(playerId => {
      const stats = playerStats[playerId];
      stats.averageScore = stats.scores.length > 0 ? 
        (stats.totalScore / stats.scores.length).toFixed(1) : 0;
    });

    return Object.values(playerStats).sort((a, b) => b.averageScore - a.averageScore);
  };

  const openFeedbackModal = (historyItem) => {
    setSelectedHistory(historyItem);
    setFeedbackText(historyItem.feedback || '');
    setShowFeedbackModal(true);
  };

  const openScoreModal = (historyItem) => {
    setSelectedHistory(historyItem);
    setScoreValue(historyItem.score ? historyItem.score.toString() : '');
    setShowScoreModal(true);
  };

  const saveScore = async () => {
    if (!selectedHistory || !scoreValue) {
      Alert.alert('ข้อผิดพลาด', 'กรุณาใส่คะแนน');
      return;
    }

    const score = parseFloat(scoreValue);
    if (isNaN(score) || score < 0 || score > 100) {
      Alert.alert('ข้อผิดพลาด', 'คะแนนต้องอยู่ระหว่าง 0-100');
      return;
    }

    try {
      await updateDoc(doc(db, 'trainingHistory', selectedHistory.id), {
        score: score,
        scoreBy: user.uid || user.id,
        scoreAt: new Date(),
        updatedAt: new Date()
      });

      Alert.alert('สำเร็จ', 'บันทึกคะแนนเรียบร้อยแล้ว');
      setShowScoreModal(false);
      loadTrainingHistory(); // Reload to show updated score
    } catch (error) {
      console.error('Error saving score:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถบันทึกคะแนนได้');
    }
  };

  const saveFeedback = async () => {
    if (!selectedHistory) return;

    try {
      await updateDoc(doc(db, 'trainingHistory', selectedHistory.id), {
        feedback: feedbackText.trim(),
        feedbackBy: user.uid,
        feedbackAt: new Date()
      });

      Alert.alert('สำเร็จ', 'บันทึกความคิดเห็นเรียบร้อยแล้ว');
      setShowFeedbackModal(false);
      loadTrainingHistory(); // Reload to show updated feedback
    } catch (error) {
      console.error('Error saving feedback:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถบันทึกความคิดเห็นได้');
    }
  };

  const formatDate = (timestamp) => {
    const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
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
          <Text style={styles.headerTitle}>ผลการฝึก</Text>
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>กำลังโหลด...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const playerStats = getPlayerStats();
  const filteredHistory = getFilteredHistory();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>ผลการฝึกทีม{getPositionTitle()}</Text>
      </View>

      <View style={styles.content}>
        {/* Filter Buttons */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={[styles.filterButton, selectedFilter === 'all' && styles.filterButtonActive]}
            onPress={() => setSelectedFilter('all')}
          >
            <Text style={[styles.filterButtonText, selectedFilter === 'all' && styles.filterButtonTextActive]}>
              ทั้งหมด
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, selectedFilter === 'week' && styles.filterButtonActive]}
            onPress={() => setSelectedFilter('week')}
          >
            <Text style={[styles.filterButtonText, selectedFilter === 'week' && styles.filterButtonTextActive]}>
              7 วันล่าสุด
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, selectedFilter === 'month' && styles.filterButtonActive]}
            onPress={() => setSelectedFilter('month')}
          >
            <Text style={[styles.filterButtonText, selectedFilter === 'month' && styles.filterButtonTextActive]}>
              30 วันล่าสุด
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Player Performance Summary */}
          <View style={styles.summaryContainer}>
            <Text style={styles.sectionTitle}>สรุปผลการฝึก</Text>
            {playerStats.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="analytics-outline" size={64} color="#ccc" />
                <Text style={styles.emptyText}>ยังไม่มีข้อมูลผลการฝึก</Text>
              </View>
            ) : (
              playerStats.map((stat, index) => (
                <View key={stat.playerInfo.id} style={styles.playerStatCard}>
                  <View style={styles.playerStatHeader}>
                    <View style={styles.playerStatInfo}>
                      <Text style={styles.playerStatName}>{stat.playerInfo.name}</Text>
                      <Text style={styles.playerStatPosition}>{stat.playerInfo.position}</Text>
                    </View>
                    <View style={styles.playerStatScore}>
                      <Text style={[
                        styles.averageScore,
                        { color: scoreColors[getScoreCategory(stat.averageScore)] }
                      ]}>
                        {stat.averageScore}
                      </Text>
                      <Text style={styles.scoreLabel}>
                        {getScoreLabel(stat.averageScore)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.playerStatDetails}>
                    <Text style={styles.statDetail}>จำนวนการฝึก: {stat.totalTrainings} ครั้ง</Text>
                  </View>
                </View>
              ))
            )}
          </View>

          {/* Training History */}
          <View style={styles.historyContainer}>
            <Text style={styles.sectionTitle}>ประวัติการฝึก ({filteredHistory.length})</Text>
            {filteredHistory.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="time-outline" size={64} color="#ccc" />
                <Text style={styles.emptyText}>ไม่มีประวัติการฝึกในช่วงที่เลือก</Text>
              </View>
            ) : (
              filteredHistory.map((historyItem, index) => (
                <View key={historyItem.id} style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <View style={styles.historyPlayerInfo}>
                      <Text style={styles.historyPlayerName}>
                        {historyItem.playerInfo.name}
                      </Text>
                      <Text style={styles.historyTrainingName}>
                        {historyItem.trainingInfo.name}
                      </Text>
                    </View>
                    <View style={styles.historyScore}>
                      {historyItem.score !== null && historyItem.score !== undefined ? (
                        <>
                          <Text style={[
                            styles.scoreValue,
                            { color: scoreColors[getScoreCategory(historyItem.score)] }
                          ]}>
                            {historyItem.score}/100
                          </Text>
                          <Text style={styles.scoreLabel}>
                            {getScoreLabel(historyItem.score)}
                          </Text>
                        </>
                      ) : (
                        <>
                          <Text style={styles.noScoreValue}>ยังไม่ให้คะแนน</Text>
                          <Text style={styles.noScoreLabel}>รอการประเมิน</Text>
                        </>
                      )}
                      <Text style={styles.historyDate}>
                        {formatDate(historyItem.completedAt)}
                      </Text>
                    </View>
                  </View>

                  {historyItem.feedback && (
                    <View style={styles.feedbackContainer}>
                      <Text style={styles.feedbackLabel}>ความคิดเห็น:</Text>
                      <Text style={styles.feedbackText}>{historyItem.feedback}</Text>
                    </View>
                  )}

                  <View style={styles.historyActions}>
                    <TouchableOpacity
                      style={styles.scoreButton}
                      onPress={() => openScoreModal(historyItem)}
                    >
                      <Ionicons name="trophy-outline" size={16} color="#FF9800" />
                      <Text style={styles.scoreButtonText}>
                        {historyItem.score ? 'แก้ไขคะแนน' : 'ให้คะแนน'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.addFeedbackButton}
                      onPress={() => openFeedbackModal(historyItem)}
                    >
                      <Ionicons name="chatbubble-outline" size={16} color="#4CAF50" />
                      <Text style={styles.addFeedbackText}>
                        {historyItem.feedback ? 'แก้ไขคำแนะนำ' : 'เพิ่มคำแนะนำ'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </View>

      {/* Feedback Modal */}
      <Modal
        visible={showFeedbackModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFeedbackModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>เพิ่มคำแนะนำ</Text>
              <TouchableOpacity onPress={() => setShowFeedbackModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {selectedHistory && (
                <View style={styles.feedbackContext}>
                  <Text style={styles.contextLabel}>สมาชิก:</Text>
                  <Text style={styles.contextValue}>{selectedHistory.playerInfo.name}</Text>
                  <Text style={styles.contextLabel}>การฝึก:</Text>
                  <Text style={styles.contextValue}>{selectedHistory.trainingInfo.name}</Text>
                  <Text style={styles.contextLabel}>คะแนน:</Text>
                  <Text style={[
                    styles.contextScore,
                    { color: scoreColors[getScoreCategory(selectedHistory.score)] }
                  ]}>
                    {selectedHistory.score}/100 ({getScoreLabel(selectedHistory.score)})
                  </Text>
                </View>
              )}

              <Text style={styles.feedbackInputLabel}>ความคิดเห็นและคำแนะนำ:</Text>
              <TextInput
                style={styles.feedbackInput}
                value={feedbackText}
                onChangeText={setFeedbackText}
                placeholder="เขียนคำแนะนำหรือความคิดเห็นเพื่อช่วยในการปรับปรุง..."
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={() => setShowFeedbackModal(false)}
              >
                <Text style={styles.cancelButtonText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={saveFeedback}>
                <Text style={styles.saveButtonText}>บันทึก</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Score Modal */}
      <Modal
        visible={showScoreModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowScoreModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>ให้คะแนนการฝึก</Text>
              <TouchableOpacity onPress={() => setShowScoreModal(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {selectedHistory && (
                <View style={styles.feedbackContext}>
                  <Text style={styles.contextLabel}>สมาชิก:</Text>
                  <Text style={styles.contextValue}>{selectedHistory.playerInfo?.name || 'ไม่ทราบชื่อ'}</Text>
                  <Text style={styles.contextLabel}>การฝึก:</Text>
                  <Text style={styles.contextValue}>{selectedHistory.trainingName || selectedHistory.trainingInfo?.name || 'ไม่ทราบชื่อการฝึก'}</Text>
                  <Text style={styles.contextLabel}>วันที่:</Text>
                  <Text style={styles.contextValue}>{formatDate(selectedHistory.completedAt)}</Text>
                </View>
              )}

              <Text style={styles.scoreInputLabel}>คะแนน (0-100):</Text>
              <TextInput
                style={styles.scoreInput}
                value={scoreValue}
                onChangeText={setScoreValue}
                placeholder="ใส่คะแนน เช่น 85"
                keyboardType="numeric"
                maxLength={3}
              />
              
              <View style={styles.scoreGuide}>
                <Text style={styles.scoreGuideTitle}>คำแนะนำการให้คะแนน:</Text>
                <Text style={styles.scoreGuideText}>• 90-100: ยอดเยี่ยม (สีเขียว)</Text>
                <Text style={styles.scoreGuideText}>• 80-89: ดี (สีเขียวอ่อน)</Text>
                <Text style={styles.scoreGuideText}>• 70-79: ปานกลาง (สีส้ม)</Text>
                <Text style={styles.scoreGuideText}>• 0-69: ต้องปรับปรุง (สีแดง)</Text>
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={() => setShowScoreModal(false)}
              >
                <Text style={styles.cancelButtonText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveButton} onPress={saveScore}>
                <Text style={styles.saveButtonText}>บันทึกคะแนน</Text>
              </TouchableOpacity>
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
  },
  filterContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 4,
    marginTop: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#4CAF50',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  filterButtonTextActive: {
    color: 'white',
  },
  summaryContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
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
  playerStatCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  playerStatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  playerStatInfo: {
    flex: 1,
  },
  playerStatName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  playerStatPosition: {
    fontSize: 14,
    color: '#666',
  },
  playerStatScore: {
    alignItems: 'flex-end',
  },
  averageScore: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 2,
  },
  scoreLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  playerStatDetails: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
  },
  statDetail: {
    fontSize: 14,
    color: '#666',
  },
  historyContainer: {
    marginBottom: 24,
  },
  historyCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  historyPlayerInfo: {
    flex: 1,
  },
  historyPlayerName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  historyTrainingName: {
    fontSize: 14,
    color: '#666',
  },
  historyScore: {
    alignItems: 'flex-end',
  },
  scoreValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 2,
  },
  historyDate: {
    fontSize: 12,
    color: '#999',
  },
  feedbackContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  feedbackLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
  },
  feedbackText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  historyActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  scoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 0.48,
    justifyContent: 'center',
  },
  scoreButtonText: {
    color: '#FF9800',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 6,
  },
  addFeedbackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#E8F5E8',
    borderRadius: 6,
    flex: 0.48,
  },
  addFeedbackText: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 6,
  },
  scoreInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  scoreInputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  scoreGuide: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  scoreGuideTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  scoreGuideText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  noScoreValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#999',
    textAlign: 'right',
  },
  noScoreLabel: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 2,
  },
  scoreLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'right',
    marginTop: 2,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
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
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  modalBody: {
    padding: 20,
  },
  feedbackContext: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  contextLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 2,
  },
  contextValue: {
    fontSize: 16,
    color: '#1a1a1a',
    marginBottom: 8,
  },
  contextScore: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  feedbackInputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  feedbackInput: {
    borderWidth: 1,
    borderColor: '#e1e1e1',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    backgroundColor: '#fafafa',
    color: '#333',
    minHeight: 120,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    marginRight: 12,
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
};

export default StaffCoachResults;