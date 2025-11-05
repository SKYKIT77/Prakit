import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Modal, Alert, StyleSheet, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useUser } from '../contexts/UserContext';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { db } from '../config/firebase';

const StaffCoachTraining = () => {
  const navigation = useNavigation();
  const { user } = useUser();
  const [trainings, setTrainings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTraining, setEditingTraining] = useState(null);
  const [searchText, setSearchText] = useState('');
  
  // Score Modal States
  const [scoreModalVisible, setScoreModalVisible] = useState(false);
  const [currentTrainingForScore, setCurrentTrainingForScore] = useState(null);
  const [participantScores, setParticipantScores] = useState({});
  
  // Date/Time Picker States
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [timePickerType, setTimePickerType] = useState('start'); // 'start' or 'end'
  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());
  const [tempTime, setTempTime] = useState('');
  
  // Form states
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    startTime: '',
    endTime: '',
    location: '',
    type: 'physical', // physical, tactical, technical
    description: '',
    maxParticipants: '30',
    targetPositions: []
  });

  const trainingTypes = [
    { value: 'physical', label: 'การฝึกร่างกาย', color: '#4CAF50' },
    { value: 'tactical', label: 'การฝึกยุทธวิธี', color: '#2196F3' },
    { value: 'technical', label: 'การฝึกเทคนิค', color: '#FF9800' },
    { value: 'scrimmage', label: 'การฝึกแข่งขัน', color: '#9C27B0' }
  ];

  // Position mapping for staff coaches - now includes all positions
  const positionPlayers = {
    'forward_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'midfielder_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'defender_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู'],
    'goalkeeper_coach': ['กองหน้าซ้าย', 'กองหน้าขวา', 'กองหน้ากลาง', 'หัวหอก', 'กองกลางรุก', 'กองกลางรับ', 'กองกลางซ้าย', 'กองกลางขวา', 'กองกลางกลาง', 'กองหลังซ้าย', 'กองหลังขวา', 'กองหลังกลาง', 'กองหลังตัวกดับ', 'ผู้รักษาประตู']
  };

  useEffect(() => {
    loadTrainings();
  }, [user]);

  const loadTrainings = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      // Get all trainings for Staff Coach (universal access)
      const querySnapshot = await getDocs(collection(db, 'trainings'));
      const trainingsList = [];
      
      querySnapshot.forEach((doc) => {
        trainingsList.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      // เรียงตามวันที่ (ใหม่สุดก่อน)
      trainingsList.sort((a, b) => new Date(b.date) - new Date(a.date));
      setTrainings(trainingsList);
      
      console.log('Staff Coach can access all trainings:', trainingsList.length);
    } catch (error) {
      console.error('Error loading trainings:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูลการฝึกซ้อมได้');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTraining = async () => {
    if (!formData.name || !formData.date || !formData.startTime || !formData.location) {
      Alert.alert('ข้อผิดพลาด', 'กรุณากรอกข้อมูลที่จำเป็น');
      return;
    }

    try {
      setLoading(true);
      
      // Get all positions for Staff Coach (universal access)
      const availablePositions = positionPlayers[user.position] || [];
      
      const trainingData = {
        ...formData,
        maxParticipants: parseInt(formData.maxParticipants) || 30,
        participants: editingTraining ? editingTraining.participants || [] : [],
        targetPosition: availablePositions, // Staff Coach can target all positions
        status: 'scheduled',
        createdBy: user.uid,
        createdByName: user.name,
        createdByRole: 'staff_coach',
        createdAt: editingTraining ? editingTraining.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      if (editingTraining) {
        // แก้ไขการฝึกซ้อม
        const trainingRef = doc(db, 'trainings', editingTraining.id);
        await updateDoc(trainingRef, trainingData);
        Alert.alert('สำเร็จ', 'แก้ไขการฝึกซ้อมเรียบร้อย');
      } else {
        // เพิ่มการฝึกซ้อมใหม่
        await addDoc(collection(db, 'trainings'), trainingData);
        Alert.alert('สำเร็จ', 'เพิ่มการฝึกซ้อมใหม่เรียบร้อย');
      }
      
      resetForm();
      setModalVisible(false);
      loadTrainings();
    } catch (error) {
      console.error('Error saving training:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถบันทึกข้อมูลได้');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTraining = (training) => {
    Alert.alert(
      'ยืนยันการลบ',
      `คุณต้องการลบการฝึกซ้อม "${training.name}" หรือไม่?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'ลบ',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await deleteDoc(doc(db, 'trainings', training.id));
              Alert.alert('สำเร็จ', 'ลบการฝึกซ้อมเรียบร้อย');
              loadTrainings();
            } catch (error) {
              console.error('Error deleting training:', error);
              Alert.alert('ข้อผิดพลาด', 'ไม่สามารถลบการฝึกซ้อมได้');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const openScoreModal = (training) => {
    setCurrentTrainingForScore(training);
    
    // Initialize scores for each participant
    const initialScores = {};
    training.participants.forEach(participant => {
      initialScores[participant.uid] = {
        score: '',
        feedback: ''
      };
    });
    setParticipantScores(initialScores);
    setScoreModalVisible(true);
  };

  const updateParticipantScore = (participantUid, field, value) => {
    setParticipantScores(prev => ({
      ...prev,
      [participantUid]: {
        ...prev[participantUid],
        [field]: value
      }
    }));
  };

  const submitScoresAndComplete = async () => {
    try {
      // Validate scores
      const hasEmptyScores = currentTrainingForScore.participants.some(participant => {
        const score = participantScores[participant.uid]?.score;
        return !score || score === '' || isNaN(score) || score < 0 || score > 10;
      });

      if (hasEmptyScores) {
        Alert.alert('ข้อผิดพลาด', 'กรุณาให้คะแนน 0-10 สำหรับทุกคน');
        return;
      }

      setLoading(true);
      console.log('🏁 กำลังปิดการฝึกซ้อมพร้อมคะแนน...');
      
      const completedAt = new Date().toISOString();
      
      // Update training status
      const trainingRef = doc(db, 'trainings', currentTrainingForScore.id);
      await updateDoc(trainingRef, {
        status: 'completed',
        completedAt: completedAt,
        updatedAt: completedAt,
        completedBy: user.uid,
        completedByName: user.name
      });

      // Save training history with scores for each participant
      console.log(`🏃‍♂️ กำลังบันทึกประวัติพร้อมคะแนนสำหรับ ${currentTrainingForScore.participants.length} คน`);
      
      const trainingHistoryPromises = currentTrainingForScore.participants.map(async (participant) => {
        const participantScore = participantScores[participant.uid];
        
        const historyData = {
          // Training information
          trainingId: currentTrainingForScore.id,
          trainingName: currentTrainingForScore.name,
          trainingType: currentTrainingForScore.type,
          trainingDate: currentTrainingForScore.date,
          startTime: currentTrainingForScore.startTime,
          endTime: currentTrainingForScore.endTime,
          location: currentTrainingForScore.location,
          description: currentTrainingForScore.description,
          targetPositions: currentTrainingForScore.targetPositions || [],
          
          // Participant information
          userId: participant.uid,
          participantUid: participant.uid,
          participantName: participant.name,
          participantEmail: participant.email,
          playerPosition: participant.positionName || participant.position || '',
          participantPosition: participant.positionName || participant.position || '',
          userPosition: participant.positionName || participant.position || '',
          
          // Participation details
          enrolledAt: participant.enrolledAt,
          completedAt: completedAt,
          status: 'completed',
          
          // Coach information
          coachUid: user.uid || user.id,
          coachName: user.name,
          coachRole: user.role,
          coachPosition: user.position,
          
          // Training statistics
          totalParticipants: currentTrainingForScore.participants.length,
          maxParticipants: currentTrainingForScore.maxParticipants,
          
          // Score and feedback
          score: parseInt(participantScore.score),
          feedback: participantScore.feedback || '',
          attendanceStatus: 'present',
          
          // Metadata
          createdAt: completedAt,
          updatedAt: completedAt,
          createdBy: user.uid || user.id,
          recordType: 'training_completion'
        };

        console.log(`📝 บันทึกประวัติพร้อมคะแนน ${participantScore.score} สำหรับ: ${participant.name}`);
        return addDoc(collection(db, 'trainingHistory'), historyData);
      });

      await Promise.all(trainingHistoryPromises);
      console.log(`✅ บันทึกประวัติการฝึกซ้อมพร้อมคะแนนเรียบร้อยแล้ว`);

      setScoreModalVisible(false);
      setCurrentTrainingForScore(null);
      setParticipantScores({});
      
      Alert.alert(
        'เสร็จสิ้น! 🎉', 
        `ปิดการฝึกซ้อม "${currentTrainingForScore.name}" เรียบร้อยแล้ว\nบันทึกคะแนนสำหรับ ${currentTrainingForScore.participants.length} คน`,
        [{ text: 'ตกลง', onPress: () => loadTrainings() }]
      );
      
    } catch (error) {
      console.error('❌ Error completing training with scores:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถบันทึกคะแนนได้');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteTraining = (training) => {
    if (!training.participants || training.participants.length === 0) {
      Alert.alert('ไม่มีผู้เข้าร่วม', 'ไม่มีสมาชิกเข้าร่วมการฝึกนี้');
      return;
    }

    Alert.alert(
      'ยืนยันการเสร็จสิ้น',
      `คุณต้องการปิดการฝึกซ้อม "${training.name}" และให้คะแนนหรือไม่?\n\nผู้เข้าร่วม: ${training.participants.length} คน`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'เสร็จสิ้นและให้คะแนน',
          style: 'default',
          onPress: () => openScoreModal(training)
        }
      ]
    );
  };

  const handleEditTraining = (training) => {
    setEditingTraining(training);
    setFormData({
      name: training.name || '',
      date: training.date || '',
      startTime: training.startTime || '',
      endTime: training.endTime || '',
      location: training.location || '',
      type: training.type || 'physical',
      description: training.description || '',
      maxParticipants: training.maxParticipants?.toString() || '30',
      targetPositions: training.targetPosition || []
    });
    setModalVisible(true);
  };

  // DateTimePicker handlers
  const openDatePicker = () => {
    setShowDatePicker(true);
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      const formattedDate = selectedDate.toISOString().split('T')[0];
      setFormData({...formData, date: formattedDate});
      setCurrentDate(selectedDate);
    }
  };

  const openTimePicker = (type) => {
    setTimePickerType(type);
    setShowTimePicker(true);
  };

  const onTimeChange = (event, selectedTime) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (selectedTime) {
      const hours = selectedTime.getHours().toString().padStart(2, '0');
      const minutes = selectedTime.getMinutes().toString().padStart(2, '0');
      const timeString = `${hours}:${minutes}`;
      
      if (timePickerType === 'start') {
        setFormData({...formData, startTime: timeString});
      } else {
        setFormData({...formData, endTime: timeString});
      }
      setCurrentTime(selectedTime);
    }
  };

  // Date/Time Picker Handlers (old - to be replaced)
  const handleDatePicker = (selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      const formattedDate = selectedDate.toISOString().split('T')[0];
      setFormData({...formData, date: formattedDate});
    }
  };

  const getQuickDate = (type) => {
    const today = new Date();
    switch (type) {
      case 'today':
        return today.toISOString().split('T')[0];
      case 'tomorrow':
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        return tomorrow.toISOString().split('T')[0];
      case 'next_week':
        const nextWeek = new Date(today);
        nextWeek.setDate(today.getDate() + 7);
        return nextWeek.toISOString().split('T')[0];
      default:
        return '';
    }
  };

  const handleQuickDateSelect = (type) => {
    const selectedDate = getQuickDate(type);
    setFormData({...formData, date: selectedDate});
    setTempDate(selectedDate);
  };

  const handleQuickTimeSelect = (time) => {
    if (timePickerType === 'start') {
      setFormData({...formData, startTime: time});
    } else {
      setFormData({...formData, endTime: time});
    }
    setTempTime(time);
  };

  const handleTimePicker = (selectedTime) => {
    setShowTimePicker(false);
    if (selectedTime) {
      const hours = selectedTime.getHours().toString().padStart(2, '0');
      const minutes = selectedTime.getMinutes().toString().padStart(2, '0');
      const timeString = `${hours}:${minutes}`;
      
      if (timePickerType === 'start') {
        setFormData({...formData, startTime: timeString});
      } else {
        setFormData({...formData, endTime: timeString});
      }
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      date: '',
      startTime: '',
      endTime: '',
      location: '',
      type: 'physical',
      description: '',
      maxParticipants: '30',
      targetPositions: []
    });
    setEditingTraining(null);
  };

  const getTypeInfo = (type) => {
    return trainingTypes.find(t => t.value === type) || trainingTypes[0];
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return '#2196F3';
      case 'ongoing': return '#4CAF50';
      case 'completed': return '#9E9E9E';
      case 'cancelled': return '#F44336';
      default: return '#757575';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'scheduled': return 'กำหนดการ';
      case 'ongoing': return 'กำลังดำเนินการ';
      case 'completed': return 'เสร็จสิ้น';
      case 'cancelled': return 'ยกเลิก';
      default: return 'ไม่ระบุ';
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
    return positionMapping[user?.position] || 'โค้ช';
  };

  const filteredTrainings = trainings.filter(training =>
    training.name?.toLowerCase().includes(searchText.toLowerCase()) ||
    training.location?.toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>การฝึกซ้อม - {getPositionTitle()}</Text>
        <TouchableOpacity onPress={() => {
          resetForm();
          setModalVisible(true);
        }} style={styles.addButton}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" />
        <TextInput
          style={styles.searchInput}
          placeholder="ค้นหาการฝึกซ้อม..."
          value={searchText}
          onChangeText={setSearchText}
        />
      </View>

      {/* Stats Summary */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{filteredTrainings.length}</Text>
          <Text style={styles.statLabel}>การฝึกทั้งหมด</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{filteredTrainings.filter(t => t.status === 'scheduled').length}</Text>
          <Text style={styles.statLabel}>กำหนดการ</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{filteredTrainings.filter(t => t.status === 'completed').length}</Text>
          <Text style={styles.statLabel}>เสร็จสิ้น</Text>
        </View>
      </View>

      {/* Trainings List */}
      <ScrollView style={styles.content}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>กำลังโหลดข้อมูล...</Text>
          </View>
        ) : filteredTrainings.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>
              {searchText ? 'ไม่พบการฝึกซ้อมที่ค้นหา' : 'ไม่มีการฝึกซ้อม'}
            </Text>
          </View>
        ) : (
          filteredTrainings.map((training) => (
            <View key={training.id} style={styles.trainingCard}>
              <View style={styles.trainingHeader}>
                <View style={styles.trainingTitleContainer}>
                  <Text style={styles.trainingName}>{training.name}</Text>
                  <View style={[styles.typeBadge, { backgroundColor: getTypeInfo(training.type).color }]}>
                    <Text style={styles.typeText}>{getTypeInfo(training.type).label}</Text>
                  </View>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(training.status) }]}>
                  <Text style={styles.statusText}>{getStatusText(training.status)}</Text>
                </View>
              </View>
              
              <View style={styles.trainingDetails}>
                <View style={styles.trainingDetailRow}>
                  <Ionicons name="calendar" size={16} color="#666" />
                  <Text style={styles.trainingDetailText}>
                    {new Date(training.date).toLocaleDateString('th-TH')}
                  </Text>
                </View>
                
                <View style={styles.trainingDetailRow}>
                  <Ionicons name="time" size={16} color="#666" />
                  <Text style={styles.trainingDetailText}>
                    {training.startTime} - {training.endTime || 'ไม่ระบุ'}
                  </Text>
                </View>
                
                <View style={styles.trainingDetailRow}>
                  <Ionicons name="location" size={16} color="#666" />
                  <Text style={styles.trainingDetailText}>{training.location}</Text>
                </View>
                
                <View style={styles.trainingDetailRow}>
                  <Ionicons name="people" size={16} color="#666" />
                  <Text style={styles.trainingDetailText}>
                    {training.participants?.length || 0}/{training.maxParticipants} คน
                  </Text>
                </View>
                
                {training.description && (
                  <Text style={styles.trainingDescription}>{training.description}</Text>
                )}
              </View>
              
              <View style={styles.trainingActions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => handleEditTraining(training)}
                >
                  <Ionicons name="create-outline" size={20} color="#2196F3" />
                  <Text style={styles.actionButtonText}>แก้ไข</Text>
                </TouchableOpacity>
                
                {training.status === 'scheduled' && (
                  <TouchableOpacity
                    style={styles.completeButton}
                    onPress={() => handleCompleteTraining(training)}
                  >
                    <Ionicons name="checkmark-circle-outline" size={20} color="#4CAF50" />
                    <Text style={styles.actionButtonText}>เสร็จสิ้น</Text>
                  </TouchableOpacity>
                )}
                
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteTraining(training)}
                >
                  <Ionicons name="trash-outline" size={20} color="#F44336" />
                  <Text style={styles.actionButtonText}>ลบ</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingTraining ? 'แก้ไขการฝึกซ้อม' : 'เพิ่มการฝึกซ้อมใหม่'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>ชื่อการฝึกซ้อม *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.name}
                  onChangeText={(text) => setFormData({...formData, name: text})}
                  placeholder="กรอกชื่อการฝึกซ้อม"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>ประเภทการฝึกซ้อม</Text>
                <View style={styles.typeSelector}>
                  {trainingTypes.map((type) => (
                    <TouchableOpacity
                      key={type.value}
                      style={[
                        styles.typeButton,
                        { backgroundColor: formData.type === type.value ? type.color : '#f0f0f0' }
                      ]}
                      onPress={() => setFormData({...formData, type: type.value})}
                    >
                      <Text style={[
                        styles.typeButtonText,
                        { color: formData.type === type.value ? '#fff' : '#333' }
                      ]}>
                        {type.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>วันที่ *</Text>
                <TouchableOpacity 
                  style={[styles.input, styles.datePickerButton]}
                  onPress={openDatePicker}
                >
                  <Text style={[styles.datePickerText, !formData.date && styles.placeholderText]}>
                    {formData.date ? new Date(formData.date + 'T00:00:00').toLocaleDateString('th-TH') : 'เลือกวันที่'}
                  </Text>
                  <Ionicons name="calendar" size={20} color="#666" />
                </TouchableOpacity>
              </View>

              <View style={styles.formRow}>
                <View style={styles.formHalf}>
                  <Text style={styles.label}>เวลาเริ่ม *</Text>
                  <TouchableOpacity 
                    style={[styles.input, styles.datePickerButton]}
                    onPress={() => openTimePicker('start')}
                  >
                    <Text style={[styles.datePickerText, !formData.startTime && styles.placeholderText]}>
                      {formData.startTime || 'เลือกเวลาเริ่ม'}
                    </Text>
                    <Ionicons name="time" size={20} color="#666" />
                  </TouchableOpacity>
                </View>
                <View style={styles.formHalf}>
                  <Text style={styles.label}>เวลาสิ้นสุด</Text>
                  <TouchableOpacity 
                    style={[styles.input, styles.datePickerButton]}
                    onPress={() => openTimePicker('end')}
                  >
                    <Text style={[styles.datePickerText, !formData.endTime && styles.placeholderText]}>
                      {formData.endTime || 'เลือกเวลาสิ้นสุด'}
                    </Text>
                    <Ionicons name="time" size={20} color="#666" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>สถานที่ *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.location}
                  onChangeText={(text) => setFormData({...formData, location: text})}
                  placeholder="สนามฟุตบอล"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>จำนวนผู้เข้าร่วมสูงสุด</Text>
                <TextInput
                  style={styles.input}
                  value={formData.maxParticipants}
                  onChangeText={(text) => setFormData({...formData, maxParticipants: text})}
                  placeholder="30"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>คำอธิบาย</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={formData.description}
                  onChangeText={(text) => setFormData({...formData, description: text})}
                  placeholder="รายละเอียดการฝึกซ้อม..."
                  multiline
                  numberOfLines={4}
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveTraining}
              >
                <Text style={styles.saveButtonText}>
                  {editingTraining ? 'อัปเดต' : 'บันทึก'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Score Modal */}
      <Modal visible={scoreModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.scoreModalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                ให้คะแนนผู้เข้าร่วม {currentTrainingForScore?.name}
              </Text>
              <TouchableOpacity onPress={() => setScoreModalVisible(false)}>
                <Ionicons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.scoreModalBody}>
              <Text style={styles.scoreInstructions}>
                ให้คะแนน 0-10 สำหรับแต่ละผู้เข้าร่วมการฝึกซ้อม
              </Text>
              
              {currentTrainingForScore?.participants?.map((participant) => (
                <View key={participant.uid} style={styles.participantScoreCard}>
                  <View style={styles.participantInfo}>
                    <Text style={styles.participantName}>{participant.name}</Text>
                    <Text style={styles.participantPosition}>
                      {participant.positionName || participant.position || 'ไม่ระบุตำแหน่ง'}
                    </Text>
                  </View>
                  
                  <View style={styles.scoreInputSection}>
                    <Text style={styles.scoreLabel}>คะแนน (0-10):</Text>
                    <TextInput
                      style={styles.scoreInput}
                      placeholder="0-10"
                      keyboardType="numeric"
                      value={participantScores[participant.uid]?.score || ''}
                      onChangeText={(value) => {
                        // Validate input (0-10 only)
                        const numValue = parseInt(value);
                        if (value === '' || (numValue >= 0 && numValue <= 10)) {
                          updateParticipantScore(participant.uid, 'score', value);
                        }
                      }}
                      maxLength={2}
                    />
                  </View>
                  
                  <View style={styles.feedbackSection}>
                    <Text style={styles.feedbackLabel}>ความคิดเห็น (ถ้ามี):</Text>
                    <TextInput
                      style={styles.feedbackInput}
                      placeholder="ความคิดเห็นเพิ่มเติม..."
                      multiline
                      numberOfLines={2}
                      value={participantScores[participant.uid]?.feedback || ''}
                      onChangeText={(value) => updateParticipantScore(participant.uid, 'feedback', value)}
                    />
                  </View>
                </View>
              ))}
            </ScrollView>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={() => setScoreModalVisible(false)}
                disabled={loading}
              >
                <Text style={styles.cancelButtonText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.saveButton, loading && styles.disabledButton]} 
                onPress={submitScoresAndComplete}
                disabled={loading}
              >
                <Text style={styles.saveButtonText}>
                  {loading ? 'กำลังบันทึก...' : 'บันทึกคะแนน'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* DateTimePicker Components */}
      {showDatePicker && (
        <DateTimePicker
          value={currentDate}
          mode="date"
          display="default"
          onChange={onDateChange}
          minimumDate={new Date()}
        />
      )}

      {showTimePicker && (
        <DateTimePicker
          value={currentTime}
          mode="time"
          display="default"
          onChange={onTimeChange}
        />
      )}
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
  addButton: {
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
  trainingCard: {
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
  trainingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  trainingTitleContainer: {
    flex: 1,
    marginRight: 10,
  },
  trainingName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  typeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  trainingDetails: {
    marginBottom: 15,
  },
  trainingDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  trainingDetailText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  trainingDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    fontStyle: 'italic',
  },
  trainingActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 10,
  },
  editButton: {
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
  completeButton: {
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
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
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
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 15,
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
    fontWeight: 'bold',
    color: '#333',
  },
  modalBody: {
    maxHeight: 400,
    paddingHorizontal: 20,
  },
  formGroup: {
    marginVertical: 10,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  formHalf: {
    flex: 1,
    marginHorizontal: 5,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#333',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  typeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  typeButton: {
    flex: 1,
    margin: 5,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '500',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    marginRight: 10,
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: '500',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#2196F3',
    alignItems: 'center',
    marginLeft: 10,
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '500',
  },
  datePickerButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  datePickerText: {
    fontSize: 16,
    color: '#333',
  },
  placeholderText: {
    color: '#999',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerModal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    width: '85%',
    maxHeight: '70%',
  },
  pickerHeader: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    alignItems: 'center',
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  pickerContent: {
    padding: 20,
  },
  quickDateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  quickDateButton: {
    flex: 1,
    backgroundColor: '#E3F2FD',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  quickDateButtonText: {
    color: '#1976D2',
    fontWeight: 'bold',
    fontSize: 12,
  },
  quickTimeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  quickTimeButton: {
    width: '30%',
    backgroundColor: '#E8F5E8',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  quickTimeButtonText: {
    color: '#4CAF50',
    fontWeight: 'bold',
    fontSize: 14,
  },
  manualInputSection: {
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 20,
  },
  manualInputLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  manualInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  pickerFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  pickerCancelButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    marginRight: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  pickerCancelButtonText: {
    fontSize: 16,
    color: '#666',
  },
  pickerConfirmButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    marginLeft: 10,
    borderRadius: 8,
    backgroundColor: '#2196F3',
  },
  pickerConfirmButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
  // Score Modal Styles
  scoreModalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    width: '90%',
    maxHeight: '85%',
  },
  scoreModalBody: {
    maxHeight: 400,
  },
  scoreInstructions: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  participantScoreCard: {
    backgroundColor: '#f8f9fa',
    marginHorizontal: 20,
    marginBottom: 15,
    borderRadius: 8,
    padding: 15,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  participantInfo: {
    marginBottom: 12,
  },
  participantName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  participantPosition: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  scoreInputSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  scoreLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginRight: 10,
    minWidth: 80,
  },
  scoreInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    backgroundColor: '#fff',
    textAlign: 'center',
    minWidth: 60,
    maxWidth: 80,
  },
  feedbackSection: {
    marginTop: 5,
  },
  feedbackLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  feedbackInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    backgroundColor: '#fff',
    textAlignVertical: 'top',
    minHeight: 60,
  },
  disabledButton: {
    opacity: 0.6,
  },
});

export default StaffCoachTraining;