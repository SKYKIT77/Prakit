import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, TextInput, Modal, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { db, auth } from '../config/firebase';

const MemberManagement = ({ navigation }) => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [searchText, setSearchText] = useState('');
  
  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    position: 'ST',
    password: '123456'
  });

  const positions = [
    { value: 'ST', label: 'Striker (ST)' },
    { value: 'MD', label: 'Midfielder (MD)' },
    { value: 'DF', label: 'Defender (DF)' },
    { value: 'GK', label: 'Goalkeeper (GK)' }
  ];

  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'users'));
      const membersList = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.role === 'members') { // เฉพาะสมาชิก ไม่ใช่ admin
          membersList.push({
            id: doc.id,
            ...data
          });
        }
      });
      setMembers(membersList);
    } catch (error) {
      console.error('Error loading members:', error);
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูลสมาชิกได้');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveMember = async () => {
    if (!formData.name || !formData.email) {
      Alert.alert('ข้อผิดพลาด', 'กรุณากรอกชื่อและอีเมล');
      return;
    }

    try {
      setLoading(true);
      
      if (editingMember) {
        // แก้ไขสมาชิก
        const memberRef = doc(db, 'users', editingMember.id);
        await updateDoc(memberRef, {
          name: formData.name,
          phone: formData.phone,
          positionName: formData.position,
          updatedAt: new Date().toISOString()
        });
        Alert.alert('สำเร็จ', 'แก้ไขข้อมูลสมาชิกเรียบร้อย');
      } else {
        // เพิ่มสมาชิกใหม่
        const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
        const newUser = userCredential.user;
        
        await addDoc(collection(db, 'users'), {
          uid: newUser.uid,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          positionName: formData.position,
          role: 'members',
          profileImage: '',
          address: '',
          createdBy: 'admin', // ระบุว่าถูกสร้างโดย admin
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        Alert.alert('สำเร็จ', 'เพิ่มสมาชิกใหม่เรียบร้อย');
      }
      
      resetForm();
      setModalVisible(false);
      loadMembers();
    } catch (error) {
      console.error('Error saving member:', error);
      let errorMessage = 'ไม่สามารถบันทึกข้อมูลได้';
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'อีเมลนี้ถูกใช้งานแล้ว';
      }
      Alert.alert('ข้อผิดพลาด', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMember = (member) => {
    Alert.alert(
      'ยืนยันการลบ',
      `คุณต้องการลบสมาชิก "${member.name}" หรือไม่?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'ลบ',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await deleteDoc(doc(db, 'users', member.id));
              Alert.alert('สำเร็จ', 'ลบสมาชิกเรียบร้อย');
              loadMembers();
            } catch (error) {
              console.error('Error deleting member:', error);
              Alert.alert('ข้อผิดพลาด', 'ไม่สามารถลบสมาชิกได้');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleEditMember = (member) => {
    setEditingMember(member);
    setFormData({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
      position: member.positionName || 'ST',
      password: '123456'
    });
    setModalVisible(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      position: 'ST',
      password: '123456'
    });
    setEditingMember(null);
  };

  const filteredMembers = members.filter(member =>
    member.name?.toLowerCase().includes(searchText.toLowerCase()) ||
    member.email?.toLowerCase().includes(searchText.toLowerCase())
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>จัดการสมาชิก</Text>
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
          placeholder="ค้นหาสมาชิก..."
          value={searchText}
          onChangeText={setSearchText}
        />
      </View>

      {/* Members List */}
      <ScrollView style={styles.content}>
        {filteredMembers.map((member) => (
          <View key={member.id} style={styles.memberCard}>
            <View style={styles.memberInfo}>
              <View style={styles.memberHeader}>
                <Text style={styles.memberName}>{member.name}</Text>
                <View style={[styles.positionBadge, { backgroundColor: getPositionColor(member.positionName) }]}>
                  <Text style={styles.positionText}>{member.positionName}</Text>
                </View>
              </View>
              <Text style={styles.memberEmail}>{member.email}</Text>
              {member.phone && <Text style={styles.memberPhone}>{member.phone}</Text>}
              <Text style={styles.memberDate}>สมัครเมื่อ: {new Date(member.createdAt).toLocaleDateString('th-TH')}</Text>
            </View>
            <View style={styles.memberActions}>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => handleEditMember(member)}
              >
                <Ionicons name="create-outline" size={20} color="#2196F3" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeleteMember(member)}
              >
                <Ionicons name="trash-outline" size={20} color="#F44336" />
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {filteredMembers.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={64} color="#ccc" />
            <Text style={styles.emptyText}>ไม่พบสมาชิก</Text>
          </View>
        )}
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingMember ? 'แก้ไขสมาชิก' : 'เพิ่มสมาชิกใหม่'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>ชื่อ-นามสกุล *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.name}
                  onChangeText={(text) => setFormData({...formData, name: text})}
                  placeholder="กรอกชื่อ-นามสกุล"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>อีเมล *</Text>
                <TextInput
                  style={[styles.input, editingMember && styles.disabledInput]}
                  value={formData.email}
                  onChangeText={(text) => setFormData({...formData, email: text})}
                  placeholder="กรอกอีเมล"
                  keyboardType="email-address"
                  editable={!editingMember}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>เบอร์โทร</Text>
                <TextInput
                  style={styles.input}
                  value={formData.phone}
                  onChangeText={(text) => setFormData({...formData, phone: text})}
                  placeholder="กรอกเบอร์โทร"
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>ตำแหน่งที่เล่น</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.positionSelector}>
                  {positions.map((position) => (
                    <TouchableOpacity
                      key={position.value}
                      style={[
                        styles.positionOption,
                        formData.position === position.value && styles.selectedPosition
                      ]}
                      onPress={() => setFormData({...formData, position: position.value})}
                    >
                      <Text style={[
                        styles.positionOptionText,
                        formData.position === position.value && styles.selectedPositionText
                      ]}>
                        {position.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              {!editingMember && (
                <View style={styles.formGroup}>
                  <Text style={styles.label}>รหัสผ่านเริ่มต้น</Text>
                  <TextInput
                    style={styles.input}
                    value={formData.password}
                    onChangeText={(text) => setFormData({...formData, password: text})}
                    placeholder="รหัสผ่านเริ่มต้น"
                    secureTextEntry
                  />
                </View>
              )}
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
                onPress={handleSaveMember}
                disabled={loading}
              >
                <Text style={styles.saveButtonText}>
                  {loading ? 'กำลังบันทึก...' : 'บันทึก'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const getPositionColor = (position) => {
  switch (position) {
    case 'ST': return '#F44336';
    case 'MD': return '#4CAF50';
    case 'DF': return '#2196F3';
    case 'GK': return '#FF9800';
    default: return '#757575';
  }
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
  memberCard: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  memberInfo: {
    flex: 1,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  memberName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  positionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  positionText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  memberEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  memberPhone: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  memberDate: {
    fontSize: 12,
    color: '#999',
  },
  memberActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editButton: {
    padding: 8,
    marginRight: 8,
  },
  deleteButton: {
    padding: 8,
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
    width: '90%',
    maxHeight: '80%',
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
  disabledInput: {
    backgroundColor: '#f5f5f5',
    color: '#999',
  },
  positionSelector: {
    flexDirection: 'row',
  },
  positionOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 10,
  },
  selectedPosition: {
    backgroundColor: '#1976D2',
    borderColor: '#1976D2',
  },
  positionOptionText: {
    fontSize: 14,
    color: '#666',
  },
  selectedPositionText: {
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
  disabledButton: {
    opacity: 0.6,
  },
});

export default MemberManagement;
