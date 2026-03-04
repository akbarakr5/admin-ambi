import { getSupabase } from '../constants/supabase';

export const getOrders = async (status: string = 'pending') => {
  try {
    const supabase = getSupabase();
    if (!supabase) {
      console.warn('Supabase not initialized - returning empty orders');
      return [];
    }
    
    // Fetch orders first
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('*')
      .eq('status', status)
      .order('created_at', { ascending: false });
    
    if (ordersError) throw ordersError;
    if (!orders || orders.length === 0) return [];
    
    // get unique user ids and fetch users
    const userIds = Array.from(new Set(orders.map((o: any) => o.user_id).filter(Boolean)));
    let userMap: Record<string, any> = {};
    if (userIds.length > 0) {
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('id, name, phone, email')
        .in('id', userIds);
      if (usersError) throw usersError;
      userMap = (users || []).reduce((acc: any, u: any) => { acc[u.id] = u; return acc; }, {});
    }
    
    // Fetch all order items for these orders
    const orderIds = orders.map((o: any) => o.id);
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('id, order_id, menu_item_id, quantity, price')
      .in('order_id', orderIds);
    
    if (itemsError) throw itemsError;
    
    // Fetch menu items
    const menuIds = (orderItems || []).map((i: any) => i.menu_item_id).filter(Boolean);
    let menuItems: any[] = [];
    if (menuIds.length > 0) {
      const { data: items, error: menuError } = await supabase
        .from('menu_items')
        .select('id, name, price');
      if (menuError) throw menuError;
      menuItems = items || [];
    }
    
    // Create maps for quick lookup
    const menuMap = menuItems.reduce((acc: any, item: any) => {
      acc[item.id] = item;
      return acc;
    }, {});
    
    const itemsMap = (orderItems || []).reduce((acc: any, item: any) => {
      if (!acc[item.order_id]) acc[item.order_id] = [];
      acc[item.order_id].push({
        ...item,
        menu_items: menuMap[item.menu_item_id] || { name: 'Unknown', price: 0 }
      });
      return acc;
    }, {});
    
    // Merge data
    return orders.map((order: any) => ({
      ...order,
      user: userMap[order.user_id] || null,
      order_items: itemsMap[order.id] || []
    }));
  } catch (error) {
    console.error('Orders fetch error:', error);
    return [];
  }
};

export const getOrderBill = async (orderId: string) => {
  try {
    const supabase = getSupabase();
    if (!supabase) throw new Error('Supabase not initialized');
    
    // Try to parse as order number first (numeric), fallback to UUID
    let order: any;
    let orderError: any;
    
    if (/^\d+$/.test(orderId)) {
      // Numeric: query by order_number
      const result = await supabase
        .from('orders')
        .select('*')
        .eq('order_number', parseInt(orderId, 10))
        .single();
      order = result.data;
      orderError = result.error;
    } else {
      // UUID: query by id
      const result = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();
      order = result.data;
      orderError = result.error;
    }
    
    if (orderError) throw orderError;
    // fetch user record if available
    let userData: any = null;
    if (order?.user_id) {
      const { data: u, error: uErr } = await supabase
        .from('users')
        .select('id, name, phone, email')
        .eq('id', order.user_id)
        .single();
      if (!uErr) userData = u;
    }
    
    // Fetch order items using the found order's ID
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('id, order_id, menu_item_id, quantity, price')
      .eq('order_id', order.id);
    
    if (itemsError) throw itemsError;
    
    // Fetch menu items for this order
    const menuIds = (orderItems || []).map((i: any) => i.menu_item_id).filter(Boolean);
    let menuItems: any[] = [];
    if (menuIds.length > 0) {
      const { data: items, error: menuError } = await supabase
        .from('menu_items')
        .select('id, name, price')
        .in('id', menuIds);
      if (menuError) throw menuError;
      menuItems = items || [];
    }
    
    // Create menu map
    const menuMap = menuItems.reduce((acc: any, item: any) => {
      acc[item.id] = item;
      return acc;
    }, {});
    
    // Merge items with menu data
    const enrichedItems = (orderItems || []).map((item: any) => ({
      ...item,
      menu_items: menuMap[item.menu_item_id] || { name: 'Unknown', price: 0 }
    }));
    
    return {
      ...order,
      user: userData,
      order_items: enrichedItems
    };
  } catch (error) {
    throw error;
  }
};

export const approveOrder = async (orderId: string) => {
  try {
    const supabase = getSupabase();
    if (!supabase) throw new Error('Supabase not initialized');
    
    const { data, error } = await supabase
      .from('orders')
      .update({ status: 'paid', updated_at: new Date() })
      .eq('id', orderId)
      .select();
    
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error approving order:', error);
    throw error;
  }
};

export const denyOrder = async (orderId: string) => {
  try {
    const supabase = getSupabase();
    if (!supabase) throw new Error('Supabase not initialized');

    const { data, error } = await supabase
      .from('orders')
      .update({ status: 'denied', updated_at: new Date() })
      .eq('id', orderId)
      .select();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error denying order:', error);
    throw error;
  }
};
