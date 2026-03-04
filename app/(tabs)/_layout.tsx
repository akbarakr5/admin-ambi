import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../src/constants/theme';
import { View, Text, Image, StyleSheet, TouchableOpacity, ImageBackground } from 'react-native';
import headerBg from '../../assets/header-bg.png';

const CafeHeader = () => {
  const router = useRouter();
  return (
    <>
      <View style={styles.topSpacer} />
      <ImageBackground
        source={headerBg}
        style={styles.headerContainer}
        resizeMode="cover"
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Image source={require('../../assets/logo.png')} style={styles.headerLogo} />
          <Text style={styles.headerBrand}>Ambi's Cafe</Text>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/settings')}
          style={styles.settingsBtn}
          accessibilityLabel="Open settings"
        >
          <Ionicons name="settings" size={22} color={COLORS.dark} />
        </TouchableOpacity>
      </ImageBackground>
    </>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primary, // fallback yellow if image transparent
    paddingHorizontal: 16,
    paddingVertical: 8,
    width: '100%',
  },
  topSpacer: {
    height: 12,
    backgroundColor: COLORS.background,
    width: '100%',
  },
  headerLogo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  headerBrand: {
    color: '#000',
    fontSize: 18,
    fontWeight: '700',
  },
  settingsBtn: {
    padding: 8,
    borderRadius: 8,
  },
});

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: COLORS.primary }}>
      <Tabs.Screen
        name="menu"
        options={{
          header: () => <CafeHeader />,
          tabBarIcon: ({ color }) => <Ionicons name="restaurant" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          header: () => <CafeHeader />,
          tabBarIcon: ({ color }) => <Ionicons name="receipt" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="edit-menu"
        options={{
          header: () => <CafeHeader />,
          tabBarIcon: ({ color }) => <Ionicons name="create" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          header: () => <CafeHeader />,
          tabBarIcon: ({ color }) => <Ionicons name="bar-chart" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="advertisements"
        options={{
          header: () => <CafeHeader />,
          tabBarIcon: ({ color }) => <Ionicons name="image" size={24} color={color} />,
          title: 'Banners',
        }}
      />
    </Tabs>
  );
}
