import { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Modal, TextInput, Alert, Switch, ScrollView, Image } from 'react-native';
import { getMenuItems, addMenuItem, updateMenuItem, deleteMenuItem } from '../../src/services/menuService';
import { API_BASE_URL } from '../../src/constants/api';
import { handleResponse } from '../../src/utils/http';
import { COLORS } from '../../src/constants/theme';


export default function EditMenuScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastText, setBroadcastText] = useState('');
  const [editItem, setEditItem] = useState<any>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    image_url: '',
    available: true,
    quantity: '',
  });  const [broadcastImage, setBroadcastImage] = useState('');
  useEffect(() => {
    loadMenu();
  }, []);

  const loadMenu = async () => {
    try {
      const data = await getMenuItems();
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      Alert.alert('Error', 'Failed to load menu');
    }
  };

  const handleSubmit = async () => {
    if (!form.name || !form.price) {
      Alert.alert('Error', 'Name and price are required');
      return;
    }

    try {
      const payload: any = { ...form, price: parseFloat(form.price) };
      if (form.quantity !== '') payload.quantity = parseInt(form.quantity, 10);

      if (editItem) {
        await updateMenuItem(editItem.id, payload);
      } else {
        await addMenuItem(payload);
      }
      loadMenu();
      closeModal();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save item');
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Item', 'Are you sure you want to delete this item?', [
      { text: 'Cancel' },
      {
        text: 'Delete',
        onPress: async () => {
          try {
            await deleteMenuItem(id);
            loadMenu();
          } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to delete');
          }
        },
      },
    ]);
  };

  const openModal = (item?: any) => {
    if (item) {
      setEditItem(item);
      setForm({
        name: item.name,
        description: item.description || '',
        price: item.price.toString(),
        category: item.category || '',
        image_url: item.image_url || '',
        available: item.available ?? true,
        quantity: item.quantity != null ? String(item.quantity) : '',
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditItem(null);
    setForm({ name: '', description: '', price: '', category: '', image_url: '', available: true, quantity: '' });
  };

  return (
    <View style={styles.container}>
      <View style={styles.titleContainerRow}>
        <View>
          <Text style={styles.headerTitle}>Edit Menu</Text>
          <Text style={styles.headerSubtitle}>{items.length} items</Text>
        </View>
        <TouchableOpacity style={styles.broadcastBtn} onPress={() => setShowBroadcastModal(true)}>
          <Text style={styles.broadcastText}>Broadcast</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card}>
            {item.image_url && <Image source={{ uri: item.image_url }} style={styles.cardImage} />}
            <View style={styles.cardContent}>
              <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
              <Text style={styles.price}>₹{item.price}</Text>
              <View style={[styles.badge, !item.available && styles.badgeInactive]}>
                <Text style={styles.badgeText} numberOfLines={1}>{item.available ? `✓ ${item.quantity ?? 0}` : '✗ OOS'}</Text>
              </View>
            </View>
            <View style={styles.gridActions}>
              <TouchableOpacity onPress={() => openModal(item)} style={styles.editBtn}>
                <Text style={styles.actionIcon}>✏️</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
                <Text style={styles.actionIcon}>🗑️</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.listContent}
      />

      <TouchableOpacity style={styles.fab} onPress={() => openModal()}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editItem ? 'Edit Item' : 'Add New Item'}</Text>
              <TouchableOpacity onPress={closeModal}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScroll}>
              <Text style={styles.label}>Item Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Cappuccino"
                value={form.name}
                onChangeText={(text) => setForm({ ...form, name: text })}
              />

              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Item description"
                value={form.description}
                onChangeText={(text) => setForm({ ...form, description: text })}
                multiline
              />

              <Text style={styles.label}>Price *</Text>
              <TextInput
                style={styles.input}
                placeholder="₹ 0.00"
                keyboardType="numeric"
                value={form.price}
                onChangeText={(text) => setForm({ ...form, price: text })}
              />

              <Text style={styles.label}>Quantity</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., 10"
                keyboardType="numeric"
                value={form.quantity}
                onChangeText={(text) => setForm({ ...form, quantity: text })}
              />

              <Text style={styles.label}>Category</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Beverages"
                value={form.category}
                onChangeText={(text) => setForm({ ...form, category: text })}
              />

              <Text style={styles.label}>Image URL</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..."
                value={form.image_url}
                onChangeText={(text) => setForm({ ...form, image_url: text })}
              />

              <View style={styles.switchContainer}>
                <Text style={styles.label}>Available</Text>
                <Switch
                  value={form.available}
                  onValueChange={(val) => setForm({ ...form, available: val })}
                  trackColor={{ false: '#E0E0E0', true: COLORS.primary }}
                  thumbColor="#fff"
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={closeModal}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSubmit}>
                <Text style={styles.saveBtnText}>Save Item</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showBroadcastModal} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Broadcast Message</Text>
              <TouchableOpacity onPress={() => setShowBroadcastModal(false)}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.formScroll}>
              <Text style={styles.label}>Message</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Enter announcement, offer or news"
                value={broadcastText}
                onChangeText={setBroadcastText}
                multiline
              />
              <Text style={styles.label}>Image URL (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..."
                value={broadcastImage}
                onChangeText={setBroadcastImage}
              />
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowBroadcastModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={async () => {
                  if (!broadcastText.trim()) return Alert.alert('Error', 'Message is required');
                  try {
                    const res = await fetch(`${API_BASE_URL}/admin/broadcast`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ message: broadcastText, title: 'Announcement', image_url: broadcastImage })
                    });
                    await handleResponse(res);
                    Alert.alert('Broadcast sent');
                    setBroadcastText('');
                    setBroadcastImage('');
                    setShowBroadcastModal(false);
                  } catch (err: any) {
                    Alert.alert('Error', err.message || 'Failed to broadcast');
                  }
                }}
              >
                <Text style={styles.saveBtnText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.lightGray },
  titleContainer: { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: COLORS.background },
  titleContainerRow: { paddingHorizontal: 20, paddingVertical: 12, backgroundColor: COLORS.background, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.dark },
  headerSubtitle: { fontSize: 12, color: '#666', marginTop: 2 },
  listContent: { paddingHorizontal: 6, paddingVertical: 12 },
  columnWrapper: { justifyContent: 'space-between' },
  card: { flex: 0.48, backgroundColor: COLORS.background, marginHorizontal: 6, marginVertical: 8, padding: 12, borderRadius: 12, flexDirection: 'column', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  cardImage: { width: '100%', height: 100, borderRadius: 10, marginBottom: 8, backgroundColor: '#F0F0F0' },
  cardContent: { flex: 1 },
  name: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 6 },
  description: { fontSize: 12, color: '#666', marginBottom: 8 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  badge: { backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeInactive: { backgroundColor: '#FFEBEE' },
  badgeText: { fontSize: 10, fontWeight: '600', color: '#2E7D32' },
  actions: { flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center' },
  gridActions: { flexDirection: 'row', gap: 6, marginTop: 8 },
  editBtn: { flex: 1, height: 36, borderRadius: 8, backgroundColor: '#E3F2FD', justifyContent: 'center', alignItems: 'center' },
  deleteBtn: { flex: 1, height: 36, borderRadius: 8, backgroundColor: '#FFEBEE', justifyContent: 'center', alignItems: 'center' },
  actionIcon: { fontSize: 16 },
  fab: { position: 'absolute', right: 20, bottom: 20, width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.accent, justifyContent: 'center', alignItems: 'center', shadowColor: COLORS.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8 },
  fabText: { color: COLORS.background, fontSize: 32, fontWeight: '700' },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.background, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 20, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: COLORS.dark },
  closeIcon: { fontSize: 24, color: '#999' },
  formScroll: { paddingHorizontal: 20, maxHeight: '70%' },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.dark, marginBottom: 8, marginTop: 16 },
  input: { borderWidth: 1.5, borderColor: '#E0E0E0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.dark, backgroundColor: COLORS.lightGray },
  input: { borderWidth: 1.5, borderColor: '#E0E0E0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.dark, backgroundColor: COLORS.lightGray },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  switchContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 16, paddingVertical: 12 },
  modalActions: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: 1, borderTopColor: '#E0E0E0' },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, borderWidth: 1.5, borderColor: COLORS.primary, alignItems: 'center' },
  cancelBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, backgroundColor: COLORS.primary, alignItems: 'center' },
  saveBtnText: { color: COLORS.background, fontWeight: '700', fontSize: 14 },
  broadcastBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  broadcastText: { color: COLORS.background, fontWeight: '700' },
});
