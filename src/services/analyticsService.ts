import { getSupabase } from '../constants/supabase';

export const getAnalytics = async (period: 'day' | 'week' | 'month' | 'year') => {
  try {
    const supabase = getSupabase();
    if (!supabase) {
      console.warn('Supabase not initialized - returning empty analytics');
      return [];
    }
    let startDate = new Date();
    
    if (period === 'day') {
      startDate.setDate(startDate.getDate() - 1);
    } else if (period === 'week') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === 'month') {
      startDate.setMonth(startDate.getMonth() - 1);
    } else if (period === 'year') {
      startDate.setFullYear(startDate.getFullYear() - 1);
    }

    // Fetch paid orders from the time period
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, status, created_at')
      .eq('status', 'paid')
      .gte('created_at', startDate.toISOString());
    
    if (ordersError) throw ordersError;
    if (!orders || orders.length === 0) return [];
    
    const orderIds = orders.map((o: any) => o.id);
    
    // Fetch order items for these orders
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('id, order_id, menu_item_id, quantity, price')
      .in('order_id', orderIds);
    
    if (itemsError) throw itemsError;
    if (!orderItems || orderItems.length === 0) return [];
    
    // Fetch all menu items
    const { data: menuItems, error: menuError } = await supabase
      .from('menu_items')
      .select('id, name, price');
    
    if (menuError) throw menuError;
    
    // Create menu map
    const menuMap = (menuItems || []).reduce((acc: any, item: any) => {
      acc[item.id] = item;
      return acc;
    }, {});

    // Aggregate data
    const analytics: any = {};
    (orderItems || []).forEach((item: any) => {
      const menuItem = menuMap[item.menu_item_id];
      if (!menuItem) return;
      
      if (!analytics[menuItem.id]) {
        analytics[menuItem.id] = {
          name: menuItem.name,
          price: menuItem.price,
          units: 0,
          revenue: 0
        };
      }
      analytics[menuItem.id].units += item.quantity;
      analytics[menuItem.id].revenue += item.quantity * menuItem.price;
    });

    const result = Object.values(analytics)
      .sort((a: any, b: any) => b.revenue - a.revenue)
      .slice(0, 10);

    return result;
  } catch (error) {
    console.error('Analytics fetch error:', error);
    return [];
  }
};
