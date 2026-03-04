import { useState, useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Modal, TextInput, Alert, ScrollView } from 'react-native';
import { getOrders, getOrderBill, approveOrder, denyOrder } from '../../src/services/orderService';
import * as Print from 'expo-print';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { COLORS } from '../../src/constants/theme';

export default function OrdersScreen() {
  const [orders, setOrders] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'paid'>('pending');
  const [pendingCount, setPendingCount] = useState(0);
  const [paidCount, setPaidCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [approvingOrderId, setApprovingOrderId] = useState<string | null>(null);

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    loadOrders();
  }, [statusFilter]);

  const loadOrders = async () => {
    try {
      // fetch both pending and paid orders to maintain counts
      const [pendRes, paidRes] = await Promise.all([getOrders('pending'), getOrders('paid')]);
      const pending = Array.isArray(pendRes) ? pendRes : [];
      const paid = Array.isArray(paidRes) ? paidRes : [];
      setPendingCount(pending.length);
      setPaidCount(paid.length);

      const data = statusFilter === 'paid' ? paid : pending;
      setOrders(data);
    } catch (error) {
      console.error('Failed to load orders:', error);
      setOrders([]);
      setPendingCount(0);
      setPaidCount(0);
    }
  };

  const handleQRScan = () => {
    // open scanner modal
    setShowQRScanner(true);
  };

  // scanner states
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  const handleBarCodeScanned = async ({ data }: any) => {
    if (scanned) return;
    setScanned(true);
    try {
      const bill = await getOrderBill(data);
      setShowQRScanner(false);
      setSelectedOrder(bill);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'No data found for this order');
      setScanned(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedOrder?.id) return;
    try {
      setApprovingOrderId(selectedOrder.id);
      await approveOrder(selectedOrder.id);
      // update local selected order status to paid so it moves to Paid tab
      setSelectedOrder({ ...selectedOrder, status: 'paid' });
      // automatically print the bill
      try {
        await handlePrint();
      } catch (e) {
        console.warn('Auto-print failed:', e);
      }
      Alert.alert('Success', 'Order accepted and sent to printer');
      // reload lists and close details
      loadOrders();
      setSelectedOrder(null);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to approve order');
    } finally {
      setApprovingOrderId(null);
    }
  };

  const handleDeny = async () => {
    if (!selectedOrder?.id) return;
    try {
      await denyOrder(selectedOrder.id);
      Alert.alert('Success', 'Order denied');
      setSelectedOrder({ ...selectedOrder, status: 'denied' });
      loadOrders();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to deny order');
    }
  };

  const handlePrint = async () => {
    if (!selectedOrder) return;
    try {
      const itemsHtml = (selectedOrder.order_items || []).map((item: any) => `
        <tr>
          <td style="padding:8px;border:1px solid #ddd">${item.menu_items?.name}</td>
          <td style="padding:8px;border:1px solid #ddd;text-align:center">${item.quantity}</td>
          <td style="padding:8px;border:1px solid #ddd;text-align:right">₹${(item.price * item.quantity).toFixed(2)}</td>
        </tr>
      `).join('');

      const html = `
        <html>
          <body>
            <h2>Order Receipt</h2>
            <p><strong>Order:</strong> ${selectedOrder.order_number || selectedOrder.id}</p>
            <p><strong>Student:</strong> ${selectedOrder.user?.name || 'Unknown'}</p>
            <p><strong>Date:</strong> ${formatDate(selectedOrder.created_at)}</p>
            <table style="border-collapse:collapse;width:100%">${itemsHtml}</table>
            <h3 style="color:#000">Total: ₹${selectedOrder.total_amount}</h3>
          </body>
        </html>`;

      await Print.printAsync({ html });
    } catch (error: any) {
      Alert.alert('Error', 'Failed to print order');
    }
  };

  const filteredOrders = orders.filter((order) => {
    const idVal = order.order_number || order.id || '';
    const orderId = String(idVal).slice(0, 8).toLowerCase();
    const query = searchQuery.toLowerCase();
    return orderId.includes(query);
  });

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString();
  };

  return (
    <View style={styles.container}>
      {/* Header with Search & QR Scanner */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Online Orders</Text>
          <Text style={styles.headerSubtitle}>{filteredOrders.length} orders</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.qrButton} onPress={handleQRScan}>
            <Ionicons name="qr-code" size={22} color={COLORS.dark} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color="#999" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by Order ID..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#999"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearIcon}>
            <Ionicons name="close-circle" size={18} color="#999" />
          </TouchableOpacity>
        )}
      </View>

      {/* Status Tabs */}
      <View style={styles.statusTabs}>
        <TouchableOpacity
          style={[styles.tabBtn, statusFilter === 'pending' && styles.tabBtnActive]}
          onPress={() => setStatusFilter('pending')}
        >
          <Text style={[styles.tabText, statusFilter === 'pending' && styles.tabTextActive]}>Pending ({pendingCount})</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, statusFilter === 'paid' && styles.tabBtnActive]}
          onPress={() => setStatusFilter('paid')}
        >
          <Text style={[styles.tabText, statusFilter === 'paid' && styles.tabTextActive]}>Paid ({paidCount})</Text>
        </TouchableOpacity>
      </View>

      {/* Orders List */}
      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => setSelectedOrder(item)}
            activeOpacity={0.7}
          >
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.orderId}>Order #{item.order_number || item.id.slice(0, 8)}</Text>
                <Text style={styles.user}>👤 {item.user?.name || 'Unknown Student'}</Text>
              </View>
              <Text style={styles.total}>₹{item.total_amount}</Text>
            </View>
            <View style={styles.cardFooter}>
              <Text style={styles.date}>📅 {formatDate(item.created_at)}</Text>
              <Text style={styles.items}>📦 {item.order_items?.length || 0} items</Text>
            </View>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {searchQuery ? 'No orders found' : 'No pending orders'}
            </Text>
          </View>
        }
      />

      {/* Scanner Modal */}
      <Modal visible={showQRScanner} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { paddingTop: 0 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Scan Order QR</Text>
              <TouchableOpacity onPress={() => { setShowQRScanner(false); setScanned(false); }}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            {(!permission || !permission.granted) ? (
              <View style={styles.permissionContainer}>
                <Text style={styles.permissionIcon}>📷</Text>
                <Text style={styles.permissionTitle}>Camera Permission Required</Text>
                <Text style={styles.permissionText}>We need camera access to scan QR codes</Text>
                <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
                  <Text style={styles.permissionBtnText}>Grant Permission</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ height: 420 }}>
                <CameraView
                  style={styles.camera}
                  onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                  barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                />
                <View style={styles.overlay} pointerEvents="none">
                  <View style={styles.scannerFrame}>
                    <View style={styles.corner} />
                    <View style={[styles.corner, styles.cornerTR]} />
                    <View style={[styles.corner, styles.cornerBL]} />
                    <View style={[styles.corner, styles.cornerBR]} />
                  </View>
                  <Text style={styles.scanText}>Point camera at QR code</Text>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={!!selectedOrder} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Order Details</Text>
              <TouchableOpacity onPress={() => setSelectedOrder(null)}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedOrder && (
              <ScrollView style={styles.detailsContainer}>
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Student & Order Info</Text>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Order ID:</Text>
                    <Text style={styles.infoValue}>{selectedOrder.order_number || selectedOrder.id.slice(0, 8)}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Student Name:</Text>
                    <Text style={styles.infoValue}>{selectedOrder.user?.name || 'Unknown'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Phone:</Text>
                    <Text style={styles.infoValue}>{selectedOrder.user?.phone || selectedOrder.user?.email || 'N/A'}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Date:</Text>
                    <Text style={styles.infoValue}>{formatDate(selectedOrder.created_at)}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Status:</Text>
                    <Text style={[styles.infoValue, { color: selectedOrder.status === 'paid' ? '#4CAF50' : selectedOrder.status === 'denied' ? '#C62828' : '#FF9800' }]}>
                      {selectedOrder.status?.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Order Items</Text>
                  {selectedOrder.order_items?.map((item: any, idx: number) => (
                    <View key={idx} style={styles.itemRow}>
                      <View style={styles.itemInfo}>
                        <Text style={styles.itemName}>{item.menu_items?.name}</Text>
                        <Text style={styles.itemQty}>Quantity: {item.quantity}</Text>
                      </View>
                      <Text style={styles.itemPrice}>₹{(item.price * item.quantity).toFixed(2)}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.totalSection}>
                  <Text style={styles.totalLabel}>Total Amount</Text>
                  <Text style={[styles.totalAmount, { color: '#000' }]}>₹{selectedOrder.total_amount}</Text>
                </View>
              </ScrollView>
            )}

            <View style={styles.modalActions}>
              {selectedOrder?.status === 'paid' ? (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ textAlign: 'center', color: '#2E7D32', fontWeight: '700' }}>Paid</Text>
                </View>
              ) : selectedOrder?.status === 'denied' ? (
                <View style={{ flex: 1 }}>
                  <Text style={{ textAlign: 'center', color: '#C62828', fontWeight: '700' }}>Denied</Text>
                </View>
              ) : (
                <>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#4CAF50' }]}
                    onPress={handleApprove}
                    disabled={approvingOrderId !== null}
                  >
                    <Ionicons name="checkmark-circle" size={18} color="#fff" style={{ marginRight: 6 }} />
                    <Text style={styles.actionBtnText}>Accept</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, { backgroundColor: '#C62828' }]}
                    onPress={handleDeny}
                  >
                    <Ionicons name="close-circle" size={18} color="#fff" style={{ marginRight: 6 }} />
                    <Text style={styles.actionBtnText}>Deny</Text>
                  </TouchableOpacity>
                </>
              )}

              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#999' }]}
                onPress={() => setSelectedOrder(null)}
              >
                <Text style={styles.actionBtnText}>Close</Text>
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
  header: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerLeft: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.dark },
  headerSubtitle: { fontSize: 12, color: '#666', marginTop: 2 },
  headerRight: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  qrButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    marginHorizontal: 12,
    marginVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    paddingHorizontal: 12,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.dark,
  },
  clearIcon: { padding: 4 },
  listContent: { paddingHorizontal: 12, paddingVertical: 8, paddingBottom: 20 },
  statusTabs: { flexDirection: 'row', marginHorizontal: 12, marginVertical: 8 },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: { textAlign: 'center', color: COLORS.dark, fontWeight: '500' },
  tabTextActive: { color: COLORS.background, fontWeight: '700' },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 14, color: '#999', fontWeight: '500' },
  card: { backgroundColor: COLORS.background, marginHorizontal: 8, marginVertical: 8, padding: 16, borderRadius: 12, borderLeftWidth: 4, borderLeftColor: COLORS.primary, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  orderId: { fontSize: 16, fontWeight: '700', color: COLORS.dark },
  user: { fontSize: 13, color: '#666', marginTop: 4 },
  total: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  date: { fontSize: 12, color: '#999' },
  items: { fontSize: 12, color: '#999' },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.background, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#E0E0E0' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: COLORS.dark },
  closeIcon: { fontSize: 24, color: '#999' },
  detailsContainer: { paddingHorizontal: 20, paddingVertical: 16, maxHeight: '70%' },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#E0E0E0' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  infoLabel: { fontSize: 13, color: '#666', fontWeight: '600' },
  infoValue: { fontSize: 13, color: COLORS.dark, fontWeight: '700' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 13, fontWeight: '700', color: COLORS.dark },
  itemQty: { fontSize: 12, color: '#666', marginTop: 2 },
  itemPrice: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  totalSection: { backgroundColor: COLORS.lightGray, padding: 16, borderRadius: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 16 },
  totalLabel: { fontSize: 14, fontWeight: '600', color: '#666' },
  totalAmount: { fontSize: 24, fontWeight: '700', color: COLORS.primary },
  detailsContainer: { maxHeight: '70%', paddingHorizontal: 20 },
  modalActions: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: 1, borderTopColor: '#E0E0E0' },
  actionBtn: { flex: 1, flexDirection: 'row', paddingVertical: 12, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  actionBtnText: { color: COLORS.background, fontWeight: '700', fontSize: 13 },
  camera: { flex: 1 },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  scannerFrame: { width: 250, height: 250, borderWidth: 2, borderColor: COLORS.primary, borderRadius: 20, position: 'relative' },
  corner: { position: 'absolute', width: 30, height: 30, borderTopWidth: 3, borderLeftWidth: 3, borderColor: COLORS.primary, top: -2, left: -2 },
  cornerTR: { borderTopWidth: 3, borderRightWidth: 3, borderLeftWidth: 0, top: -2, right: -2, left: 'auto' },
  cornerBL: { borderBottomWidth: 3, borderLeftWidth: 3, borderTopWidth: 0, bottom: -2, left: -2, top: 'auto' },
  cornerBR: { borderBottomWidth: 3, borderRightWidth: 3, borderTopWidth: 0, borderLeftWidth: 0, bottom: -2, right: -2, top: 'auto', left: 'auto' },
  scanText: { color: COLORS.background, fontSize: 16, backgroundColor: 'rgba(0,0,0,0.6)', padding: 12, borderRadius: 8, marginTop: 30, fontWeight: '600' },
  permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  permissionIcon: { fontSize: 60, marginBottom: 20 },
  permissionTitle: { fontSize: 20, fontWeight: '700', color: COLORS.dark, marginBottom: 8, textAlign: 'center' },
  permissionText: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 30 },
  permissionBtn: { backgroundColor: COLORS.primary, paddingVertical: 14, paddingHorizontal: 40, borderRadius: 10 },
  permissionBtnText: { color: COLORS.background, fontWeight: '700', fontSize: 14 },
});
