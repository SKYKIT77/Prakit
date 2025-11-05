import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Alert, Modal, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useUser } from '../contexts/UserContext';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';

const StaffCoachPlayers = () => {
  const navigation = useNavigation();
  const { user } = useUser();
  const [players, setPlayers] = useState([]);
  const [filteredPlayers, setFilteredPlayers] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  // Position mapping for staff coaches - now shows all players regardless of position
  const positionPlayers = {
    'forward_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'midfielder_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'defender_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'goalkeeper_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'admin': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'staff': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู']
  };

  const skillLevelColors = {
    'เริ่มต้น': '#FF9800',
    'ปานกลาง': '#2196F3',
    'ดี': '#4CAF50',
    'ยอดเยี่ยม': '#9C27B0'
  };

  useEffect(() => {
    console.log('StaffCoachPlayers useEffect triggered, user:', user);
    if (user) {
      loadPlayers();
    }
  }, [user]);

  useEffect(() => {
    filterPlayers();
  }, [searchText, players]);

  const loadPlayers = async () => {
    try {
      setLoading(true);
      console.log('Loading players for user:', user);
      
      if (!user) {
        console.log('No user found');
        setPlayers([]);
        setFilteredPlayers([]);
        return;
      }

      console.log('User role:', user.role, 'User position:', user.position);
      
      // Get all members from Firestore
      const membersQuery = query(
        collection(db, 'users'),
        where('role', '==', 'members')
      );
      
      const membersSnapshot = await getDocs(membersQuery);
      console.log('Total members found:', membersSnapshot.size);
      
      const allPlayersData = [];
      
      membersSnapshot.forEach(doc => {
        const playerData = { id: doc.id, ...doc.data() };
        console.log('Member found:', {
          name: playerData.name,
          role: playerData.role,
          position: playerData.position,
          positionName: playerData.positionName,
          email: playerData.email
        });
        allPlayersData.push(playerData);
      });
      
      if (allPlayersData.length === 0) {
        console.log('No members found in database');
        setPlayers([]);
        setFilteredPlayers([]);
        setLoading(false);
        return;
      }
      
      // Get training history for each player
      const playersData = [];
      
      for (const player of allPlayersData) {
        try {
          console.log(`Loading training history for ${player.name} (${player.id})`);
          
          // Try multiple query approaches for training history
          let historySnapshot;
          
          try {
            // First try with composite query
            const trainingHistoryQuery = query(
              collection(db, 'trainingHistory'),
              where('participantUid', '==', player.id),
              orderBy('trainingDate', 'desc')
            );
            historySnapshot = await getDocs(trainingHistoryQuery);
            console.log(`Training history found for ${player.name}: ${historySnapshot.size} records`);
          } catch (indexError) {
            console.log(`Index error for ${player.name}, trying simple query:`, indexError.message);
            // Fallback to simple query without orderBy
            const simpleQuery = query(
              collection(db, 'trainingHistory'),
              where('participantUid', '==', player.id)
            );
            historySnapshot = await getDocs(simpleQuery);
            console.log(`Training history found with simple query for ${player.name}: ${historySnapshot.size} records`);
          }
          
          let totalScore = 0;
          let totalTrainings = historySnapshot.size;
          let lastTraining = null;
          
          historySnapshot.forEach((doc) => {
            const history = doc.data();
            if (history.score) {
              totalScore += history.score;
            }
            if (!lastTraining || (history.trainingDate && history.trainingDate > lastTraining)) {
              lastTraining = history.trainingDate;
            }
          });
          
          const averageScore = totalTrainings > 0 ? totalScore / totalTrainings : 0;
          
          playersData.push({
            ...player,
            averageScore: Math.round(averageScore * 100) / 100,
            totalTrainings,
            lastTraining
          });
          
        } catch (historyError) {
          console.log('Error loading training history for player:', player.id, historyError);
          playersData.push({
            ...player,
            averageScore: 0,
            totalTrainings: 0,
            lastTraining: null
          });
        }
      }
      
      console.log('Final players data:', playersData.length, 'players');
      setPlayers(playersData);
      setFilteredPlayers(playersData);
      
    } catch (error) {
      console.error('Error loading players:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถโหลดรายชื่อสมาชิกได้: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const filterPlayers = () => {
    if (!searchText.trim()) {
      setFilteredPlayers(players);
    } else {
      const filtered = players.filter(player => 
        player.name?.toLowerCase().includes(searchText.toLowerCase()) ||
        (player.positionName && player.positionName.toLowerCase().includes(searchText.toLowerCase()))
      );
      setFilteredPlayers(filtered);
    }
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

  const handleEditPlayer = (player) => {
    setSelectedPlayer(player);
    setModalVisible(true);
  };

  const handleSendMessage = (player) => {
    Alert.alert(
      'ส่งข้อความ',
      `ส่งข้อความถึง ${player.name}`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        { 
          text: 'ส่งข้อความ', 
          onPress: () => {
            // Navigate to messaging screen or open messaging modal
            console.log('Sending message to:', player.name);
          }
        }
      ]
    );
  };

  const formatLastTraining = (timestamp) => {
    if (!timestamp) return 'ยังไม่เคยฝึก';
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffInDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    if (diffInDays === 0) return 'วันนี้';
    if (diffInDays === 1) return 'เมื่อวาน';
    if (diffInDays < 7) return `${diffInDays} วันที่แล้ว`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} สัปดาห์ที่แล้ว`;
    return `${Math.floor(diffInDays / 30)} เดือนที่แล้ว`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>สมาชิกทีม{getPositionTitle()}</Text>
        <TouchableOpacity 
          style={styles.refreshButton}
          onPress={loadPlayers}
        >
          <Ionicons name="refresh" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" />
        <TextInput
          style={styles.searchInput}
          placeholder="ค้นหาชื่อหรือตำแหน่ง..."
          value={searchText}
          onChangeText={setSearchText}
          placeholderTextColor="#999"
        />
      </View>

      {/* Stats Summary */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{filteredPlayers.length}</Text>
          <Text style={styles.statLabel}>สมาชิกทั้งหมด</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{filteredPlayers.filter(p => p.skillLevel === 'ยอดเยี่ยม').length}</Text>
          <Text style={styles.statLabel}>นักเตะเก่ง</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{filteredPlayers.filter(p => p.averageScore >= 8).length}</Text>
          <Text style={styles.statLabel}>คะแนนสูง</Text>
        </View>
      </View>

      {/* Players List */}
      <ScrollView style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>กำลังโหลดข้อมูล...</Text>
          </View>
        ) : filteredPlayers.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>
              {searchText ? 'ไม่พบสมาชิกที่ค้นหา' : 'ไม่มีสมาชิกในระบบ'}
            </Text>
            {!searchText && (
              <View style={styles.debugInfo}>
                <Text style={styles.debugText}>ข้อมูล Debug:</Text>
                <Text style={styles.debugText}>User: {user ? 'มี' : 'ไม่มี'}</Text>
                <Text style={styles.debugText}>User Role: {user?.role || 'ไม่ระบุ'}</Text>
                <Text style={styles.debugText}>User Position: {user?.position || 'ไม่ระบุ'}</Text>
                <Text style={styles.debugText}>Total Players: {players.length}</Text>
                <Text style={styles.debugText}>Filtered Players: {filteredPlayers.length}</Text>
                <Text style={styles.debugText}>Loading: {loading ? 'ใช่' : 'ไม่'}</Text>
                <TouchableOpacity 
                  style={styles.retryButton}
                  onPress={loadPlayers}
                >
                  <Text style={styles.retryButtonText}>ลองโหลดใหม่</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          filteredPlayers.map((player) => (
            <View key={player.id} style={styles.playerCard}>
              <View style={styles.playerHeader}>
                <View style={styles.playerAvatar}>
                  <Text style={styles.playerInitial}>
                    {player.name?.charAt(0).toUpperCase() || 'N'}
                  </Text>
                </View>
                <View style={styles.playerInfo}>
                  <Text style={styles.playerName}>{player.name || 'ไม่ระบุชื่อ'}</Text>
                  <Text style={styles.playerEmail}>{player.email || 'ไม่มีอีเมล'}</Text>
                  <Text style={styles.playerPhone}>{player.phone || 'ไม่มีเบอร์โทร'}</Text>
                  <Text style={styles.playerPosition}>
                    {player.positionName || player.position || 'ไม่ระบุตำแหน่ง'}
                  </Text>
                </View>
                <View style={styles.playerStats}>
                  <View style={[styles.skillBadge, { backgroundColor: skillLevelColors[player.skillLevel] || '#999' }]}>
                    <Text style={styles.skillText}>{player.skillLevel || 'ไม่ระบุ'}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.playerMetrics}>
                <View style={styles.metric}>
                  <Text style={styles.metricValue}>{player.averageScore?.toFixed(1) || '0.0'}</Text>
                  <Text style={styles.metricLabel}>คะแนนเฉลี่ย</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricValue}>{player.totalTrainings || 0}</Text>
                  <Text style={styles.metricLabel}>จำนวนฝึก</Text>
                </View>
                <View style={styles.metric}>
                  <Text style={styles.metricValue}>{formatLastTraining(player.lastTraining)}</Text>
                  <Text style={styles.metricLabel}>ฝึกล่าสุด</Text>
                </View>
              </View>

              <View style={styles.playerActions}>
                <TouchableOpacity 
                  style={styles.viewButton}
                  onPress={() => navigation.navigate('PlayerDetail', { playerId: player.id })}
                >
                  <Ionicons name="eye-outline" size={20} color="#2196F3" />
                  <Text style={styles.actionButtonText}>ดูรายละเอียด</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.editButton}
                  onPress={() => handleEditPlayer(player)}
                >
                  <Ionicons name="create-outline" size={20} color="#4CAF50" />
                  <Text style={styles.actionButtonText}>แก้ไข</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.messageButton}
                  onPress={() => handleSendMessage(player)}
                >
                  <Ionicons name="chatbubble-outline" size={20} color="#FF9800" />
                  <Text style={styles.actionButtonText}>ส่งข้อความ</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#2196F3',
    paddingVertical: 15,
    paddingHorizontal: 20,
    paddingTop: 50,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
    textAlign: 'center',
  },
  refreshButton: {
    padding: 5,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 15,
    marginTop: 15,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
    color: '#333',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 15,
    marginTop: 15,
  },
  statCard: {
    backgroundColor: '#fff',
    flex: 1,
    marginHorizontal: 5,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  content: {
    flex: 1,
    marginTop: 15,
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
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
    textAlign: 'center',
  },
  debugInfo: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    alignSelf: 'stretch',
    marginHorizontal: 20,
  },
  debugText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
    textAlign: 'left',
  },
  retryButton: {
    marginTop: 10,
    backgroundColor: '#2196F3',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  playerCard: {
    backgroundColor: '#fff',
    marginHorizontal: 15,
    marginBottom: 10,
    borderRadius: 12,
    padding: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  playerHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  playerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  playerInitial: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  playerEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  playerPhone: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  playerPosition: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '500',
  },
  playerStats: {
    alignItems: 'flex-end',
  },
  skillBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  skillText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  playerMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    marginVertical: 10,
  },
  metric: {
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  metricLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  playerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    flex: 1,
    marginRight: 5,
    justifyContent: 'center',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 5,
    justifyContent: 'center',
  },
  messageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    flex: 1,
    marginLeft: 5,
    justifyContent: 'center',
  },
  actionButtonText: {
    fontSize: 12,
    marginLeft: 5,
    fontWeight: '500',
  },
});

export default StaffCoachPlayers;