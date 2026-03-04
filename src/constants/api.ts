import Constants from 'expo-constants';

// Manual IP for development - use localhost for web, or set to your machine's IP for native
const MANUAL_IP = process.env.EXPO_PUBLIC_API_IP || 'localhost';

const getHost = () => {
  // Use localhost for web by default
  return 'localhost';
};

export const API_BASE_URL = `http://${getHost()}:3006`;
export const WS_URL = `ws://${getHost()}:3006`;

export const ENDPOINTS = {
  SEND_OTP: "/auth/send-otp",
  VERIFY_OTP: "/auth/verify-otp",
  MENU: "/menu",
  ADMIN_MENU: "/admin/menu",
  ADMIN_ORDERS: "/admin/orders",
  ADMIN_ANALYTICS: "/admin/analytics",
  ORDER_BILL: "/admin/orders/:id/bill",
};
