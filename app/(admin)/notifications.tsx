import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { notificationAPI } from "../../services/api";
import { LinearGradient } from "expo-linear-gradient";

const TYPE_ICONS: Record<string, string> = {
  lead_assigned: "📌",
  lead_reassigned: "🔄",
  lead_closed: "✅",
  follow_up: "📞",
  general: "🔔",
};

export default function NotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifs = useCallback(async () => {
    try {
      const data = await notificationAPI.getAll();
      setNotifications(data.notifications);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchNotifs(); }, []);

  const markRead = async (id: string) => {
    await notificationAPI.markRead(id);
    setNotifications((prev) => prev.map((n) => n._id === id ? { ...n, isRead: true } : n));
  };

  const markAll = async () => {
    await notificationAPI.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#1C1C2E", "#0F0F1A"]} style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
        <TouchableOpacity onPress={markAll}>
          <Text style={styles.markAll}>Mark All</Text>
        </TouchableOpacity>
      </LinearGradient>

      {loading ? (
        <ActivityIndicator color="#7C5CFC" size="large" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(n) => n._id}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchNotifs(); }} tintColor="#7C5CFC" />}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, !item.isRead && styles.unread]}
              onPress={() => markRead(item._id)}
            >
              <Text style={styles.icon}>{TYPE_ICONS[item.type] || "🔔"}</Text>
              <View style={styles.content}>
                <Text style={styles.notifTitle}>{item.title}</Text>
                <Text style={styles.notifMsg}>{item.message}</Text>
                <Text style={styles.notifTime}>{new Date(item.createdAt).toLocaleString()}</Text>
              </View>
              {!item.isRead && <View style={styles.dot} />}
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No notifications yet.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F0F1A" },
  header: {
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: 16,
    flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#2A2A40",
  },
  backBtn: { padding: 8, marginRight: 8 },
  backText: { fontSize: 22, color: "#7C5CFC" },
  title: { flex: 1, fontSize: 20, fontWeight: "700", color: "#fff" },
  markAll: { color: "#7C5CFC", fontWeight: "600", fontSize: 14 },
  card: {
    backgroundColor: "#1C1C2E", borderRadius: 14, padding: 14,
    flexDirection: "row", alignItems: "flex-start", marginBottom: 10,
    borderWidth: 1, borderColor: "#2A2A40",
  },
  unread: { borderColor: "#7C5CFC33", backgroundColor: "#1C1C2E" },
  icon: { fontSize: 24, marginRight: 12, marginTop: 2 },
  content: { flex: 1 },
  notifTitle: { fontSize: 14, fontWeight: "700", color: "#fff", marginBottom: 4 },
  notifMsg: { fontSize: 13, color: "#ccc", lineHeight: 18 },
  notifTime: { fontSize: 11, color: "#555", marginTop: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#7C5CFC", marginTop: 4 },
  empty: { color: "#555", textAlign: "center", marginTop: 60, fontSize: 15 },
});
