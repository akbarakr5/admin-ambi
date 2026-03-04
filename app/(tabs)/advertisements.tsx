import { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Modal, TextInput, Alert, ScrollView, Image, Switch } from 'react-native';
import { advertisementService, Advertisement } from '../../src/services/advertisementService';
import { COLORS } from '../../src/constants/theme';

export default function AdvertisementsScreen() {
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingAd, setEditingAd] = useState<Advertisement | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [form, setForm] = useState({
    title: '',
    description: '',
    image_url: '',
    text_color: '#FFFFFF',
    gradient_colors_str: '',
    priority: '0',
    is_active: true,
  });

  useEffect(() => {
    loadAdvertisements();
  }, []);

  const loadAdvertisements = async () => {
    try {
      setIsLoading(true);
      const data = await advertisementService.getAllAdvertisements();
      setAds(Array.isArray(data) ? data : []);
    } catch (error) {
      Alert.alert('Error', 'Failed to load advertisements');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      Alert.alert('Error', 'Title is required');
      return;
    }

    try {
      const gradientColors = form.gradient_colors_str
        ? form.gradient_colors_str.split(',').map(c => c.trim())
        : ["#8B4513", "#D4A574"];

      const payload = {
        title: form.title,
        description: form.description || null,
        image_url: form.image_url || null,
        text_color: form.text_color,
        gradient_colors: gradientColors,
        priority: parseInt(form.priority, 10) || 0,
        is_active: form.is_active,
      };

      if (editingAd) {
        await advertisementService.updateAdvertisement(editingAd.id, payload);
        Alert.alert('Success', 'Advertisement updated!');
      } else {
        await advertisementService.createAdvertisement(payload);
        Alert.alert('Success', 'Advertisement created!');
      }

      loadAdvertisements();
      closeModal();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save advertisement');
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert('Delete Advertisement', 'Are you sure?', [
      { text: 'Cancel' },
      {
        text: 'Delete',
        onPress: async () => {
          try {
            await advertisementService.deleteAdvertisement(id);
            loadAdvertisements();
            Alert.alert('Success', 'Advertisement deleted!');
          } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to delete');
          }
        },
        style: 'destructive',
      },
    ]);
  };

  const handleToggle = async (id: number) => {
    try {
      await advertisementService.toggleAdvertisement(id);
      loadAdvertisements();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to toggle');
    }
  };

  const openModal = (ad?: Advertisement) => {
    if (ad) {
      setEditingAd(ad);
      setForm({
        title: ad.title,
        description: ad.description || '',
        image_url: ad.image_url || '',
        text_color: ad.text_color,
        gradient_colors_str: (ad.gradient_colors || []).join(', '),
        priority: ad.priority.toString(),
        is_active: ad.is_active,
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingAd(null);
    setForm({
      title: '',
      description: '',
      image_url: '',
      text_color: '#FFFFFF',
      gradient_colors_str: '',
      priority: '0',
      is_active: true,
    });
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading advertisements...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Banners & Offers</Text>
        <Text style={styles.headerSubtitle}>{ads.length} total</Text>
      </View>

      <FlatList
        data={ads}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.card}>
            {item.image_url && (
              <Image source={{ uri: item.image_url }} style={styles.cardImage} />
            )}
            <View
              style={[
                styles.cardGradient,
                {
                  backgroundColor: item.gradient_colors?.[0] || '#8B4513',
                },
              ]}
            >
              <Text style={[styles.cardTitle, { color: item.text_color }]}>
                {item.title}
              </Text>
              {item.description && (
                <Text
                  style={[styles.cardDescription, { color: item.text_color }]}
                  numberOfLines={2}
                >
                  {item.description}
                </Text>
              )}
            </View>

            <View style={styles.cardFooter}>
              <View style={styles.statusContainer}>
                <Text style={styles.statusLabel}>
                  {item.is_active ? '✓ Active' : '✗ Inactive'}
                </Text>
                <Text style={styles.priorityLabel}>Priority: {item.priority}</Text>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.toggleBtn}
                  onPress={() => handleToggle(item.id)}
                >
                  <Text style={styles.actionIcon}>{item.is_active ? '✓' : '○'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.editBtn} onPress={() => openModal(item)}>
                  <Text style={styles.actionIcon}>✏️</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDelete(item.id)}
                >
                  <Text style={styles.actionIcon}>🗑️</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No advertisements yet</Text>
            <Text style={styles.emptySubtext}>Create one to get started!</Text>
          </View>
        }
      />

      <TouchableOpacity style={styles.fab} onPress={() => openModal()}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingAd ? 'Edit Banner' : 'Create Banner'}
              </Text>
              <TouchableOpacity onPress={closeModal}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.formScroll}>
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Special Offer"
                value={form.title}
                onChangeText={(text) => setForm({ ...form, title: text })}
              />

              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="e.g., Get 20% off on all beverages"
                value={form.description}
                onChangeText={(text) => setForm({ ...form, description: text })}
                multiline
              />

              <Text style={styles.label}>Image URL (optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..."
                value={form.image_url}
                onChangeText={(text) => setForm({ ...form, image_url: text })}
              />

              <Text style={styles.label}>Text Color</Text>
              <View style={styles.colorPicker}>
                <TextInput
                  style={styles.colorInput}
                  placeholder="#FFFFFF"
                  value={form.text_color}
                  onChangeText={(text) => setForm({ ...form, text_color: text })}
                />
                <View
                  style={[styles.colorPreview, { backgroundColor: form.text_color }]}
                />
              </View>

              <Text style={styles.label}>Gradient Colors (comma-separated hex)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="#8B4513, #D4A574"
                value={form.gradient_colors_str}
                onChangeText={(text) => setForm({ ...form, gradient_colors_str: text })}
                multiline
              />

              <Text style={styles.label}>Priority (higher = shown first)</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                keyboardType="numeric"
                value={form.priority}
                onChangeText={(text) => setForm({ ...form, priority: text })}
              />

              <View style={styles.switchContainer}>
                <Text style={styles.label}>Active</Text>
                <Switch
                  value={form.is_active}
                  onValueChange={(val) => setForm({ ...form, is_active: val })}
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
                <Text style={styles.saveBtnText}>Save</Text>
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
  header: { paddingHorizontal: 20, paddingVertical: 16, backgroundColor: COLORS.primary },
  headerTitle: { fontSize: 24, fontWeight: '700', color: COLORS.background },
  headerSubtitle: { fontSize: 13, color: '#DDD', marginTop: 4 },
  listContent: { paddingHorizontal: 12, paddingVertical: 12 },
  card: {
    backgroundColor: COLORS.background,
    marginHorizontal: 6,
    marginVertical: 8,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardImage: { width: '100%', height: 150, backgroundColor: '#F0F0F0' },
  cardGradient: { padding: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  cardDescription: { fontSize: 12, marginBottom: 8, lineHeight: 16 },
  cardFooter: { padding: 12, borderTopWidth: 1, borderTopColor: '#F0F0F0' },
  statusContainer: { marginBottom: 8 },
  statusLabel: { fontSize: 12, fontWeight: '600', color: COLORS.dark },
  priorityLabel: { fontSize: 11, color: '#999', marginTop: 2 },
  actions: { flexDirection: 'row', gap: 6, justifyContent: 'flex-end' },
  toggleBtn: { width: 36, height: 36, borderRadius: 8, backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center' },
  editBtn: { width: 36, height: 36, borderRadius: 8, backgroundColor: '#E3F2FD', justifyContent: 'center', alignItems: 'center' },
  deleteBtn: { width: 36, height: 36, borderRadius: 8, backgroundColor: '#FFEBEE', justifyContent: 'center', alignItems: 'center' },
  actionIcon: { fontSize: 16 },
  fab: { position: 'absolute', right: 20, bottom: 20, width: 60, height: 60, borderRadius: 30, backgroundColor: COLORS.accent, justifyContent: 'center', alignItems: 'center', shadowColor: COLORS.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 8 },
  fabText: { color: COLORS.background, fontSize: 32, fontWeight: '700' },
  loadingText: { fontSize: 16, color: '#999', textAlign: 'center', marginTop: 40 },
  emptyContainer: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 16, fontWeight: '600', color: COLORS.dark },
  emptySubtext: { fontSize: 13, color: '#999', marginTop: 8 },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.background, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 20, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: COLORS.dark },
  closeIcon: { fontSize: 24, color: '#999' },
  formScroll: { paddingHorizontal: 20, maxHeight: '70%' },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.dark, marginBottom: 8, marginTop: 16 },
  input: { borderWidth: 1.5, borderColor: '#E0E0E0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.dark, backgroundColor: COLORS.lightGray },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  colorPicker: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  colorInput: { flex: 1, borderWidth: 1.5, borderColor: '#E0E0E0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.dark, backgroundColor: COLORS.lightGray },
  colorPreview: { width: 50, height: 44, borderRadius: 10, borderWidth: 2, borderColor: '#E0E0E0' },
  switchContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 16, paddingVertical: 12 },
  modalActions: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: 1, borderTopColor: '#E0E0E0' },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, borderWidth: 1.5, borderColor: COLORS.primary, alignItems: 'center' },
  cancelBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, backgroundColor: COLORS.primary, alignItems: 'center' },
  saveBtnText: { color: COLORS.background, fontWeight: '700', fontSize: 14 },
});
