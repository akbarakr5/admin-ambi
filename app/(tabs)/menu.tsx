import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Modal, Alert, ScrollView, TextInput, Image } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getMenuItems } from '../../src/services/menuService';
import { COLORS } from '../../src/constants/theme';

export default function MenuScreen() {
  const [items, setItems] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('');

  useEffect(() => {
    loadMenu();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadMenu();
    }, [])
  );

  const loadMenu = async () => {
    try {
      const data = await getMenuItems();
      setItems(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load menu:', error);
      setItems([]);
    }
  };

  const addToCart = (item: any) => {
    if (!item.available) {
      Alert.alert('Info', 'This item is not available');
      return;
    }

    const existingItem = cart.find((ci) => ci.id === item.id);
    if (existingItem) {
      // Increase quantity
      setCart(
        cart.map((ci) =>
          ci.id === item.id ? { ...ci, quantity: ci.quantity + 1 } : ci
        )
      );
    } else {
      // Add new item
      setCart([...cart, { ...item, quantity: 1 }]);
    }

    Alert.alert('Success', `${item.name} added to cart`);
  };

  const removeFromCart = (itemId: string) => {
    setCart(cart.filter((ci) => ci.id !== itemId));
  };

  const updateQuantity = (itemId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(itemId);
    } else {
      setCart(
        cart.map((ci) => (ci.id === itemId ? { ...ci, quantity: qty } : ci))
      );
    }
  };

  const totalCost = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const processOrder = async () => {
    if (cart.length === 0) {
      Alert.alert('Error', 'Cart is empty');
      return;
    }

    if (!paymentMethod) {
      Alert.alert('Error', 'Please select a payment method');
      return;
    }

    // TODO: Save order to backend
    Alert.alert(
      'Order Placed',
      `Total: ₹${totalCost.toFixed(2)}\nPayment: ${paymentMethod}`
    );

    // Reset
    setCart([]);
    setPaymentMethod('');
    setShowCart(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.titleContainer}>
        <View>
          <Text style={styles.headerTitle}>Menu Items</Text>
          <Text style={styles.headerSubtitle}>{items.length} items available</Text>
        </View>
        <TouchableOpacity
          style={[styles.cartButton, cart.length === 0 && styles.cartButtonDisabled]}
          onPress={() => setShowCart(true)}
          disabled={cart.length === 0}
        >
          <Text style={styles.cartButtonEmoji}>🛒</Text>
          <Text style={styles.cartButtonBadge}>{totalItems}</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        key="menuGrid"
        data={items}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.itemCard}
            onPress={() => addToCart(item)}
            activeOpacity={0.7}
          >
            {item.image_url && (
              <Image source={{ uri: item.image_url }} style={styles.itemImage} />
            )}
            <View style={styles.itemInfo}>
              <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
              {item.description && (
                <Text style={styles.itemDescription} numberOfLines={1}>{item.description}</Text>
              )}
              <View style={styles.itemFooter}>
                <Text style={styles.itemPrice}>₹{item.price}</Text>
              </View>
              <View
                style={[
                  styles.availabilityBadge,
                  !item.available && styles.unavailableBadge,
                ]}
              >
                <Text style={styles.availabilityText} numberOfLines={1}>
                  {item.available ? `✓ ${item.quantity || 0}` : '✗ OOS'}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No items available</Text>
          </View>
        }
      />

      {/* Cart Modal */}
      <Modal visible={showCart} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Order Cart</Text>
              <TouchableOpacity onPress={() => setShowCart(false)}>
                <Text style={styles.closeIcon}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.cartScroll}>
              {/* Cart Items */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Items ({totalItems})</Text>
                {cart.length === 0 ? (
                  <Text style={styles.emptyCartText}>No items in cart</Text>
                ) : (
                  cart.map((cartItem) => (
                    <View key={cartItem.id} style={styles.cartItemRow}>
                      <View style={styles.cartItemInfo}>
                        <Text style={styles.cartItemName}>{cartItem.name}</Text>
                        <Text style={styles.cartItemPrice}>
                          ₹{cartItem.price} × {cartItem.quantity} = ₹
                          {(cartItem.price * cartItem.quantity).toFixed(2)}
                        </Text>
                      </View>
                      <View style={styles.quantityControls}>
                        <TouchableOpacity
                          onPress={() =>
                            updateQuantity(cartItem.id, cartItem.quantity - 1)
                          }
                          style={styles.qtyBtn}
                        >
                          <Text style={styles.qtyBtnText}>−</Text>
                        </TouchableOpacity>
                        <Text style={styles.qtyDisplay}>{cartItem.quantity}</Text>
                        <TouchableOpacity
                          onPress={() =>
                            updateQuantity(cartItem.id, cartItem.quantity + 1)
                          }
                          style={styles.qtyBtn}
                        >
                          <Text style={styles.qtyBtnText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>

              {/* Payment Method */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Payment Method</Text>
                {['Cash', 'Online Pay', 'Both'].map((method) => (
                  <TouchableOpacity
                    key={method}
                    style={styles.paymentOption}
                    onPress={() => setPaymentMethod(method)}
                  >
                    <View
                      style={[
                        styles.radioButton,
                        paymentMethod === method && styles.radioButtonSelected,
                      ]}
                    >
                      {paymentMethod === method && (
                        <View style={styles.radioButtonInner} />
                      )}
                    </View>
                    <Text style={styles.paymentText}>{method}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Total */}
              <View style={styles.totalSection}>
                <Text style={styles.totalLabel}>Total Amount</Text>
                <Text style={styles.totalAmount}>₹{totalCost.toFixed(2)}</Text>
              </View>
            </ScrollView>

            {/* Action Buttons */}
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowCart(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.checkoutBtn,
                  (cart.length === 0 || !paymentMethod) && styles.checkoutBtnDisabled,
                ]}
                onPress={processOrder}
                disabled={cart.length === 0 || !paymentMethod}
              >
                <Text style={styles.checkoutBtnText}>Complete Order</Text>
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
  titleContainer: { 
    paddingHorizontal: 20, 
    paddingVertical: 12, 
    backgroundColor: COLORS.background,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.dark },
  headerSubtitle: { fontSize: 12, color: '#666', marginTop: 2 },
  cartButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cartButtonDisabled: { opacity: 0.4 },
  cartButtonEmoji: { fontSize: 18 },
  cartButtonBadge: { fontSize: 14, fontWeight: '700', color: COLORS.dark },
  listContent: { paddingHorizontal: 12, paddingVertical: 12, paddingBottom: 20 },
  itemCard: {
    backgroundColor: COLORS.background,
    marginHorizontal: 8,
    marginVertical: 8,
    padding: 12,
    borderRadius: 12,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  itemImage: {
    width: 100,
    height: 100,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: '#F0F0F0',
  },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: '700', color: COLORS.dark, marginBottom: 4 },
  itemDescription: { fontSize: 12, color: '#666', marginBottom: 8 },
  itemFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemPrice: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  availabilityBadge: { backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  unavailableBadge: { backgroundColor: '#FFEBEE' },
  availabilityText: { fontSize: 11, fontWeight: '600', color: '#2E7D32' },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 14, color: '#999', fontWeight: '500' },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: COLORS.background, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '95%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#E0E0E0' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: COLORS.dark },
  closeIcon: { fontSize: 24, color: '#999' },
  cartScroll: { paddingHorizontal: 20, maxHeight: '70%' },
  section: { marginVertical: 16 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.dark, marginBottom: 12 },
  input: { borderWidth: 1.5, borderColor: '#E0E0E0', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: COLORS.dark, backgroundColor: COLORS.lightGray, marginBottom: 8 },
  cartItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  cartItemInfo: { flex: 1 },
  cartItemName: { fontSize: 13, fontWeight: '700', color: COLORS.dark, marginBottom: 4 },
  cartItemPrice: { fontSize: 12, color: '#666' },
  quantityControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: { width: 28, height: 28, borderRadius: 6, backgroundColor: COLORS.lightGray, justifyContent: 'center', alignItems: 'center' },
  qtyBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.dark },
  qtyDisplay: { width: 30, textAlign: 'center', fontSize: 12, fontWeight: '700', color: COLORS.dark },
  emptyCartText: { fontSize: 12, color: '#999', textAlign: 'center', paddingVertical: 20 },
  paymentOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  radioButton: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: COLORS.primary, marginRight: 12, justifyContent: 'center', alignItems: 'center' },
  radioButtonSelected: { backgroundColor: COLORS.primary },
  radioButtonInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.background },
  paymentText: { fontSize: 14, color: COLORS.dark, fontWeight: '500' },
  totalSection: { backgroundColor: COLORS.lightGray, padding: 16, borderRadius: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 16 },
  totalLabel: { fontSize: 14, fontWeight: '600', color: '#666' },
  totalAmount: { fontSize: 24, fontWeight: '700', color: COLORS.primary },
  modalActions: { flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: 1, borderTopColor: '#E0E0E0' },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, borderWidth: 1.5, borderColor: COLORS.primary, alignItems: 'center' },
  cancelBtnText: { color: COLORS.primary, fontWeight: '700', fontSize: 14 },
  checkoutBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, backgroundColor: COLORS.primary, alignItems: 'center' },
  checkoutBtnDisabled: { opacity: 0.5 },
  checkoutBtnText: { color: COLORS.background, fontWeight: '700', fontSize: 14 },
});
