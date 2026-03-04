import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';

export default function PauseScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.contentContainer}>
        <Text style={styles.icon}>🔧</Text>
        <Text style={styles.title}>App Under Stock Update</Text>
        <Text style={styles.subtitle}>
          We're currently updating our menu and inventory. Please check back shortly!
        </Text>
        <ActivityIndicator size="large" color="#FFC700" style={{ marginTop: 20 }} />
        <Text style={styles.note}>Refreshing status...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  contentContainer: {
    alignItems: 'center',
  },
  icon: {
    fontSize: 80,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333333',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  note: {
    fontSize: 12,
    color: '#999999',
    marginTop: 10,
  },
});
