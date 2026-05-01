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

const TYPE_COLORS: Record<string, string> = {
  lead_assigned: "#7C5CFC",
  lead_reassigned: "#F59E0B",
  lead_closed: "#10B981",
  follow_up: "#3B82F6",
  general: "#8888AA",
};

export default function EmployeeNotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifs = useCallback(async () => {
    try {
      const data = await notificationAPI.getAll();
      setNotifications(data.notifications);
      setUnread(data.unreadCount);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchNotifs(); }, []);

  const markRead = async (id: string) => {
    try {
      await notificationAPI.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnread((u) => Math.max(0, u - 1));
    } catch (_) {}
  };

  const markAll = async () => {
    try {
      await notificationAPI.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#1C1C2E", "#0F0F1A"]} style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Notifications</Text>
          {unread > 0 && <Text style={styles.unreadCount}>{unread} unread</Text>}
        </View>
        {unread > 0 && (
          <TouchableOpacity onPress={markAll} style={styles.markAllBtn}>
            <Text style={styles.markAllText}>Mark All Read</Text>
          </TouchableOpacity>
        )}
      </LinearGradient>

      {loading ? (
        <ActivityIndicator color="#7C5CFC" size="large" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(n) => n._id}
          contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); fetchNotifs(); }}
              tintColor="#7C5CFC"
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.card, !item.isRead && styles.unread]}
              onPress={() => !item.isRead && markRead(item._id)}
              activeOpacity={0.8}
            >
              <View style={[styles.iconWrap, { backgroundColor: (TYPE_COLORS[item.type] || "#555") + "22" }]}>
                <Text style={styles.icon}>{TYPE_ICONS[item.type] || "🔔"}</Text>
              </View>
              <View style={styles.content}>
                <View style={styles.notifHeader}>
                  <Text style={styles.notifTitle}>{item.title}</Text>
                  {!item.isRead && <View style={styles.dot} />}
                </View>
                <Text style={styles.notifMsg}>{item.message}</Text>
                {item.relatedCustomer && (
                  <Text style={styles.relatedLead}>
                    👤 {item.relatedCustomer.name} · {item.relatedCustomer.phone}
                  </Text>
                )}
                <Text style={styles.notifTime}>
                  {new Date(item.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
                </Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyIcon}>🔕</Text>
              <Text style={styles.emptyText}>No notifications yet.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F0F1A" },
  header: {
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: 16,
    flexDirection: "row", alignItems: "center",
    borderBottomWidth: 1, borderBottomColor: "#2A2A40",
  },
  backBtn: { padding: 8, marginRight: 8 },
  backText: { fontSize: 22, color: "#7C5CFC" },
  title: { fontSize: 20, fontWeight: "700", color: "#fff" },
  unreadCount: { fontSize: 12, color: "#7C5CFC", fontWeight: "600", marginTop: 2 },
  markAllBtn: {
    backgroundColor: "#2A1A3E", paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1, borderColor: "#7C5CFC44",
  },
  markAllText: { color: "#7C5CFC", fontWeight: "600", fontSize: 12 },
  card: {
    backgroundColor: "#1C1C2E", borderRadius: 16, padding: 14,
    flexDirection: "row", alignItems: "flex-start", marginBottom: 10,
    borderWidth: 1, borderColor: "#2A2A40",
  },
  unread: { borderColor: "#7C5CFC55", backgroundColor: "#1C1A2E" },
  iconWrap: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: "center", alignItems: "center", marginRight: 12,
  },
  icon: { fontSize: 20 },
  content: { flex: 1 },
  notifHeader: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  notifTitle: { flex: 1, fontSize: 14, fontWeight: "700", color: "#fff" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#7C5CFC" },
  notifMsg: { fontSize: 13, color: "#ccc", lineHeight: 18, marginBottom: 6 },
  relatedLead: { fontSize: 11, color: "#7C5CFC", marginBottom: 4 },
  notifTime: { fontSize: 11, color: "#555" },
  emptyWrap: { alignItems: "center", marginTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyText: { color: "#555", fontSize: 15 },
});
