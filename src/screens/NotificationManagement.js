import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Modal, Alert, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useUser } from '../contexts/UserContext';

const NotificationManagement = ({ navigation }) => {
  const { user } = useUser();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingNotification, setEditingNotification] = useState(null);
  const [searchText, setSearchText] = useState('');
  
  // Date/Time Picker States
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Form states
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'training', // training, event, announcement
    priority: 'normal', // low, normal, high, urgent
    targetAudience: 'all', // all, specific_positions, specific_members
    scheduledDate: '',
    scheduledTime: ''
  });

  const notificationTypes = [
    { value: 'training', label: 'ตารางฝึกซ้อม', icon: 'fitness-outline', color: '#4CAF50' },
    { value: 'event', label: 'กิจกรรมพิเศษ', icon: 'calendar-outline', color: '#2196F3' },
    { value: 'announcement', label: 'ประกาศสำคัญ', icon: 'megaphone-outline', color: '#FF9800' },
    { value: 'emergency', label: 'เหตุการณ์ฉุกเฉิน', icon: 'warning-outline', color: '#F44336' }
  ];

  const priorityLevels = [
    { value: 'low', label: 'ต่ำ', color: '#9E9E9E' },
    { value: 'normal', label: 'ปกติ', color: '#2196F3' },
    { value: 'high', label: 'สูง', color: '#FF9800' },
    { value: 'urgent', label: 'เร่งด่วน', color: '#F44336' }
  ];

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'notifications'));
      const notificationsList = [];
      querySnapshot.forEach((doc) => {
        notificationsList.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      // เรียงตามวันที่สร้าง (ใหม่สุดก่อน)
      notificationsList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setNotifications(notificationsList);
    } catch (error) {
      console.error('Error loading notifications:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูลการแจ้งเตือนได้');
    } finally {
      setLoading(false);
    }
  };

  const handleSendNotification = async () => {
    if (!formData.title || !formData.message) {
      Alert.alert('ข้อผิดพลาด', 'กรุณากรอกหัวข้อและข้อความ');
      return;
    }

    try {
      setLoading(true);
      const notificationData = {
        ...formData,
        status: formData.scheduledDate ? 'scheduled' : 'sent',
        sentAt: formData.scheduledDate ? null : new Date().toISOString(),
        readBy: [],
        createdBy: editingNotification ? editingNotification.createdBy : user?.uid,
        createdByName: editingNotification ? editingNotification.createdByName : user?.displayName || user?.email,
        createdByRole: editingNotification ? editingNotification.createdByRole : (user?.role || 'admin'),
        createdAt: editingNotification ? editingNotification.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      if (editingNotification) {
        // แก้ไขการแจ้งเตือน
        const notificationRef = doc(db, 'notifications', editingNotification.id);
        await updateDoc(notificationRef, notificationData);
        Alert.alert('สำเร็จ', 'แก้ไขการแจ้งเตือนเรียบร้อย');
      } else {
        // ส่งการแจ้งเตือนใหม่
        await addDoc(collection(db, 'notifications'), notificationData);
        Alert.alert('สำเร็จ', 
          formData.scheduledDate ? 
          'กำหนดการแจ้งเตือนเรียบร้อย' : 
          'ส่งการแจ้งเตือนเรียบร้อย'
        );
      }
      
      resetForm();
      setModalVisible(false);
      loadNotifications();
    } catch (error) {
      console.error('Error sending notification:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถส่งการแจ้งเตือนได้');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteNotification = (notification) => {
    Alert.alert(
      'ยืนยันการเสร็จสิ้น',
      `คุณต้องการปิดการแจ้งเตือน "${notification.title}" และทำเครื่องหมายเป็นเสร็จสิ้นหรือไม่?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'เสร็จสิ้น',
          style: 'default',
          onPress: async () => {
            try {
              setLoading(true);
              const completedAt = new Date().toISOString();
              
              const notificationRef = doc(db, 'notifications', notification.id);
              await updateDoc(notificationRef, {
                status: 'completed',
                completedAt: completedAt,
                updatedAt: completedAt
              });

              Alert.alert('สำเร็จ! 🎉', 'ปิดการแจ้งเตือนเรียบร้อยแล้ว');
              loadNotifications();
            } catch (error) {
              console.error('Error completing notification:', error);
              Alert.alert('ข้อผิดพลาด', 'ไม่สามารถปิดการแจ้งเตือนได้');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleDeleteNotification = (notification) => {
    Alert.alert(
      'ยืนยันการลบ',
      `คุณต้องการลบการแจ้งเตือน "${notification.title}" หรือไม่?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'ลบ',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await deleteDoc(doc(db, 'notifications', notification.id));
              Alert.alert('สำเร็จ', 'ลบการแจ้งเตือนเรียบร้อย');
              loadNotifications();
            } catch (error) {
              console.error('Error deleting notification:', error);
              Alert.alert('ข้อผิดพลาด', 'ไม่สามารถลบการแจ้งเตือนได้');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleEditNotification = (notification) => {
    setEditingNotification(notification);
    setFormData({
      title: notification.title || '',
      message: notification.message || '',
      type: notification.type || 'training',
      priority: notification.priority || 'normal',
      targetAudience: notification.targetAudience || 'all',
      scheduledDate: notification.scheduledDate || '',
      scheduledTime: notification.scheduledTime || ''
    });
    setModalVisible(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      message: '',
      type: 'training',
      priority: 'normal',
      targetAudience: 'all',
      scheduledDate: '',
      scheduledTime: ''
    });
    setEditingNotification(null);
  };

  // DateTimePicker handlers
  const openDatePicker = () => {
    setShowDatePicker(true);
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      const formattedDate = selectedDate.toISOString().split('T')[0];
      setFormData({...formData, scheduledDate: formattedDate});
      setCurrentDate(selectedDate);
    }
  };

  const openTimePicker = () => {
    setShowTimePicker(true);
  };

  const onTimeChange = (event, selectedTime) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (selectedTime) {
      const hours = selectedTime.getHours().toString().padStart(2, '0');
      const minutes = selectedTime.getMinutes().toString().padStart(2, '0');
      setFormData({...formData, scheduledTime: `${hours}:${minutes}`});
      setCurrentTime(selectedTime);
    }
  };

  const getTypeInfo = (type) => {
    return notificationTypes.find(t => t.value === type) || notificationTypes[0];
  };

  const getPriorityInfo = (priority) => {
    return priorityLevels.find(p => p.value === priority) || priorityLevels[1];
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'sent': return '#4CAF50';
      case 'scheduled': return '#2196F3';
      case 'completed': return '#9E9E9E';
      case 'failed': return '#F44336';
      default: return '#9E9E9E';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'sent': return 'ส่งแล้ว';
      case 'scheduled': return 'กำหนดการ';
      case 'completed': return 'เสร็จสิ้น';
      case 'failed': return 'ส่งไม่สำเร็จ';
      default: return 'ไม่ทราบสถานะ';
    }
  };

  const filteredNotifications = notifications.filter(notification =>
    notification.title?.toLowerCase().includes(searchText.toLowerCase()) ||
    notification.message?.toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>การแจ้งเตือน</Text>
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
          placeholder="ค้นหาการแจ้งเตือน..."
          value={searchText}
          onChangeText={setSearchText}
        />
      </View>

      {/* Notifications List */}
      <ScrollView style={styles.content}>
        {filteredNotifications.map((notification) => {
          const typeInfo = getTypeInfo(notification.type);
          const priorityInfo = getPriorityInfo(notification.priority);
          
          return (
            <View key={notification.id} style={styles.notificationCard}>
              <View style={styles.notificationHeader}>
                <View style={styles.notificationTitleContainer}>
                  <View style={styles.typeIconContainer}>
                    <Ionicons name={typeInfo.icon} size={20} color={typeInfo.color} />
                  </View>
                  <View style={styles.titleAndPriority}>
                    <Text style={styles.notificationTitle}>{notification.title}</Text>
                    <View style={[styles.priorityBadge, { backgroundColor: priorityInfo.color }]}>
                      <Text style={styles.priorityText}>{priorityInfo.label}</Text>
                    </View>
                  </View>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(notification.status) }]}>
                  <Text style={styles.statusText}>{getStatusText(notification.status)}</Text>
                </View>
              </View>
              
              <Text style={styles.notificationMessage} numberOfLines={3}>
                {notification.message}
              </Text>
              
              <View style={styles.notificationDetails}>
                <View style={styles.notificationDetailRow}>
                  <Ionicons name="time" size={14} color="#666" />
                  <Text style={styles.notificationDetailText}>
                    {notification.sentAt ? 
                      `ส่งเมื่อ: ${new Date(notification.sentAt).toLocaleString('th-TH')}` :
                      notification.scheduledDate ?
                      `กำหนดส่ง: ${new Date(notification.scheduledDate).toLocaleDateString('th-TH')} ${notification.scheduledTime || ''}` :
                      `สร้างเมื่อ: ${new Date(notification.createdAt).toLocaleString('th-TH')}`
                    }
                  </Text>
                </View>
                
                <View style={styles.notificationDetailRow}>
                  <Ionicons name="people" size={14} color="#666" />
                  <Text style={styles.notificationDetailText}>
                    กลุ่มเป้าหมาย: {notification.targetAudience === 'all' ? 'ทุกคน' : 'เฉพาะกลุ่ม'}
                  </Text>
                </View>
                
                {/* Creator Information */}
                <View style={styles.notificationDetailRow}>
                  <Ionicons name={notification.createdByRole === 'admin' ? 'shield' : 'person'} size={14} color="#4CAF50" />
                  <Text style={[styles.notificationDetailText, { color: '#4CAF50' }]}>
                    สร้างโดย: {notification.createdByName || 'ไม่ระบุ'} ({notification.createdByRole === 'admin' ? 'แอดมิน' : 'โค้ช'})
                  </Text>
                </View>
                
                {notification.readBy && notification.readBy.length > 0 && (
                  <View style={styles.notificationDetailRow}>
                    <Ionicons name="checkmark-done" size={14} color="#4CAF50" />
                    <Text style={styles.notificationDetailText}>
                      อ่านแล้ว: {notification.readBy.length} คน
                    </Text>
                  </View>
                )}
              </View>
              
              <View style={styles.notificationActions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => handleEditNotification(notification)}
                >
                  <Ionicons name="create-outline" size={18} color="#2196F3" />
                  <Text style={styles.actionButtonText}>แก้ไข</Text>
                </TouchableOpacity>
                
                {(notification.status === 'sent' || notification.status === 'scheduled') && (
                  <TouchableOpacity
                    style={styles.completeButton}
                    onPress={() => handleCompleteNotification(notification)}
                  >
                    <Ionicons name="checkmark-circle-outline" size={18} color="#4CAF50" />
                    <Text style={styles.actionButtonText}>เสร็จสิ้น</Text>
                  </TouchableOpacity>
                )}
                
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteNotification(notification)}
                >
                  <Ionicons name="trash-outline" size={18} color="#F44336" />
                  <Text style={styles.actionButtonText}>ลบ</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}

        {filteredNotifications.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="notifications-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>ไม่พบการแจ้งเตือน</Text>
          </View>
        )}
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingNotification ? 'แก้ไขการแจ้งเตือน' : 'สร้างการแจ้งเตือนใหม่'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>หัวข้อ *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.title}
                  onChangeText={(text) => setFormData({...formData, title: text})}
                  placeholder="กรอกหัวข้อการแจ้งเตือน"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>ข้อความ *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={formData.message}
                  onChangeText={(text) => setFormData({...formData, message: text})}
                  placeholder="กรอกรายละเอียดการแจ้งเตือน"
                  multiline
                  numberOfLines={4}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>ประเภทการแจ้งเตือน</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeSelector}>
                  {notificationTypes.map((type) => (
                    <TouchableOpacity
                      key={type.value}
                      style={[
                        styles.typeOption,
                        formData.type === type.value && [styles.selectedType, { borderColor: type.color }]
                      ]}
                      onPress={() => setFormData({...formData, type: type.value})}
                    >
                      <Ionicons 
                        name={type.icon} 
                        size={20} 
                        color={formData.type === type.value ? type.color : '#666'} 
                      />
                      <Text style={[
                        styles.typeOptionText,
                        formData.type === type.value && styles.selectedTypeText
                      ]}>
                        {type.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>ระดับความสำคัญ</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.prioritySelector}>
                  {priorityLevels.map((priority) => (
                    <TouchableOpacity
                      key={priority.value}
                      style={[
                        styles.priorityOption,
                        formData.priority === priority.value && [styles.selectedPriority, { borderColor: priority.color }]
                      ]}
                      onPress={() => setFormData({...formData, priority: priority.value})}
                    >
                      <View style={[styles.priorityColorDot, { backgroundColor: priority.color }]} />
                      <Text style={[
                        styles.priorityOptionText,
                        formData.priority === priority.value && styles.selectedPriorityText
                      ]}>
                        {priority.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.formRow}>
                <View style={styles.formHalf}>
                  <Text style={styles.label}>วันที่ส่ง (ไม่จำเป็น)</Text>
                  <TouchableOpacity 
                    style={[styles.input, styles.datePickerButton]}
                    onPress={openDatePicker}
                  >
                    <Text style={[styles.datePickerText, !formData.scheduledDate && styles.placeholderText]}>
                      {formData.scheduledDate ? new Date(formData.scheduledDate + 'T00:00:00').toLocaleDateString('th-TH') : 'เลือกวันที่'}
                    </Text>
                    <Ionicons name="calendar" size={16} color="#666" />
                  </TouchableOpacity>
                </View>
                <View style={styles.formHalf}>
                  <Text style={styles.label}>เวลาส่ง (ไม่จำเป็น)</Text>
                  <TouchableOpacity 
                    style={[styles.input, styles.datePickerButton]}
                    onPress={openTimePicker}
                  >
                    <Text style={[styles.datePickerText, !formData.scheduledTime && styles.placeholderText]}>
                      {formData.scheduledTime || 'เลือกเวลา'}
                    </Text>
                    <Ionicons name="time" size={16} color="#666" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>กลุ่มเป้าหมาย</Text>
                <View style={styles.audienceSelector}>
                  <TouchableOpacity
                    style={[
                      styles.audienceOption,
                      formData.targetAudience === 'all' && styles.selectedAudience
                    ]}
                    onPress={() => setFormData({...formData, targetAudience: 'all'})}
                  >
                    <Text style={[
                      styles.audienceOptionText,
                      formData.targetAudience === 'all' && styles.selectedAudienceText
                    ]}>
                      ทุกคน
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.audienceOption,
                      formData.targetAudience === 'specific_positions' && styles.selectedAudience
                    ]}
                    onPress={() => setFormData({...formData, targetAudience: 'specific_positions'})}
                  >
                    <Text style={[
                      styles.audienceOptionText,
                      formData.targetAudience === 'specific_positions' && styles.selectedAudienceText
                    ]}>
                      เฉพาะตำแหน่ง
                    </Text>
                  </TouchableOpacity>
                </View>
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
                style={[styles.saveButton, loading && styles.disabledButton]}
                onPress={handleSendNotification}
                disabled={loading}
              >
                <Text style={styles.saveButtonText}>
                  {loading ? 'กำลังส่ง...' : 
                   formData.scheduledDate ? 'กำหนดการส่ง' : 'ส่งทันที'}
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
  addButton: {
    padding: 5,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 20,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  notificationCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  notificationTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginRight: 12,
  },
  typeIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  titleAndPriority: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6,
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  priorityText: {
    color: '#fff',
    fontSize: 10,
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
  notificationMessage: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  notificationDetails: {
    marginBottom: 12,
  },
  notificationDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  notificationDetailText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 6,
  },
  notificationActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 12,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 12,
  },
  completeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 12,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  actionButtonText: {
    fontSize: 12,
    marginLeft: 4,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#ccc',
    marginTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    width: '95%',
    maxHeight: '90%',
    borderRadius: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalBody: {
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  formHalf: {
    width: '48%',
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  typeSelector: {
    flexDirection: 'row',
  },
  typeOption: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 12,
    minWidth: 80,
  },
  selectedType: {
    borderWidth: 2,
    backgroundColor: '#f8f9fa',
  },
  typeOptionText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    textAlign: 'center',
  },
  selectedTypeText: {
    color: '#333',
    fontWeight: 'bold',
  },
  prioritySelector: {
    flexDirection: 'row',
  },
  priorityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 12,
  },
  selectedPriority: {
    borderWidth: 2,
    backgroundColor: '#f8f9fa',
  },
  priorityColorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  priorityOptionText: {
    fontSize: 14,
    color: '#666',
  },
  selectedPriorityText: {
    color: '#333',
    fontWeight: 'bold',
  },
  audienceSelector: {
    flexDirection: 'row',
  },
  audienceOption: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 12,
  },
  selectedAudience: {
    backgroundColor: '#1976D2',
    borderColor: '#1976D2',
  },
  audienceOptionText: {
    fontSize: 14,
    color: '#666',
  },
  selectedAudienceText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    marginRight: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#666',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    marginLeft: 10,
    borderRadius: 8,
    backgroundColor: '#1976D2',
  },
  saveButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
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
    width: '22%',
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
    backgroundColor: '#1976D2',
  },
  pickerConfirmButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.6,
  },
});

export default NotificationManagement;
