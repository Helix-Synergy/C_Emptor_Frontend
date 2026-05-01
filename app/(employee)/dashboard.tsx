import React, { useState, useCallback } from "react";
import { useFocusEffect } from "expo-router";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert, Platform, Image,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { customerAPI, notificationAPI } from "../../services/api";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../../context/ThemeContext";
import { Colors } from "../../constants/theme";
import { Ionicons } from "@expo/vector-icons";

const STATUS_COLORS: Record<string, string> = {
  New: "#7C5CFC", Contacted: "#3B82F6", "Follow-up": "#F59E0B",
  Negotiation: "#EC4899", Converted: "#10B981", "Not Interested": "#EF4444",
  Invalid: "#6B7280", Closed: "#8B5CF6",
};

export default function EmployeeDashboard() {
  const { user, logout } = useAuth();
  const { isDark } = useTheme();
  const router = useRouter();
  const [leads, setLeads] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const colors = isDark ? Colors.dark : Colors.light;

  const fetchData = useCallback(async () => {
    try {
      const [leadsData, notifData] = await Promise.all([
        customerAPI.getAll(),
        notificationAPI.getAll(),
      ]);
      setLeads(leadsData.customers || []);
      setUnread(notifData.unreadCount || 0);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const handleLogout = async () => {
    let shouldLogout = false;
    if (Platform.OS === "web") {
      shouldLogout = window.confirm("Are you sure you want to sign out?");
    } else {
      shouldLogout = await new Promise((resolve) => {
        Alert.alert("Logout", "Are you sure you want to sign out?", [
          { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
          { text: "Logout", style: "destructive", onPress: () => resolve(true) },
        ]);
      });
    }

    if (shouldLogout) {
      await logout();
    }
  };

  const activeLeads = leads.filter((l) => l.status !== "Closed");
  const closedLeads = leads.filter((l) => l.status === "Closed");
  const todayFollowUps = leads.filter((l) => {
    if (!l.scheduledCallAt) return false;
    const d = new Date(l.scheduledCallAt);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient 
        colors={isDark ? ["#1C1C2E", "#0F0F1A"] : ["#FFFFFF", "#F5F5F7"]} 
        style={[styles.header, { borderBottomColor: isDark ? "#2A2A40" : "#EEE" }]}
      >
        <View style={styles.headerLeft}>
          <Image 
            source={require("../../assets/images/logo.png")} 
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <View>
            <Text style={[styles.greeting, { color: colors.text }]}>Hello, {user?.name?.split(" ")[0]}</Text>
            <Text style={styles.role}>{user?.tenantCompany || "Employee Dashboard"}</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => router.push("/(employee)/notifications")} style={styles.bellBtn}>
            <Ionicons name="notifications-outline" size={24} color={isDark ? "#fff" : "#333"} />
            {unread > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unread > 9 ? "9+" : unread}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={22} color="#EF4444" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/profile")} style={styles.profileBtn}>
            <View style={[styles.avatar, { boxShadow: isDark ? "none" : "0px 4px 10px rgba(124, 92, 252, 0.5)" }]}>
              <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase()}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.body}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} tintColor="#7C5CFC" />}
      >
        {loading ? (
          <ActivityIndicator color="#7C5CFC" size="large" style={{ marginTop: 60 }} />
        ) : (
          <>
            {/* Stats */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>My Stats</Text>
            <View style={styles.statsRow}>
              <StatCard label="Active Leads" value={activeLeads.length} icon="list-outline" color="#7C5CFC" isDark={isDark} />
              <StatCard label="Closed" value={closedLeads.length} icon="checkmark-circle-outline" color="#10B981" isDark={isDark} />
              <StatCard label="Today's Calls" value={todayFollowUps.length} icon="call-outline" color="#F59E0B" isDark={isDark} />
            </View>

            {/* Today's Follow-ups */}
            {todayFollowUps.length > 0 && (
              <>
                <View style={{ flexDirection: "row", alignItems: "center", marginTop: 24, marginBottom: 12 }}>
                  <Ionicons name="calendar-outline" size={18} color="#7C5CFC" style={{ marginRight: 8 }} />
                  <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 0, marginBottom: 0 }]}>Today's Scheduled Calls</Text>
                </View>
                {todayFollowUps.map((l) => (
                  <TouchableOpacity
                    key={l._id}
                    style={[styles.followupCard, { backgroundColor: isDark ? "#1C1A30" : "#F0EEFF", borderColor: isDark ? "#7C5CFC44" : "#7C5CFC22" }]}
                    onPress={() => router.push({ pathname: "/(employee)/lead-detail", params: { id: l._id } })}
                  >
                    <Text style={[styles.fuName, { color: colors.text }]}>{l.name}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", marginTop: 6 }}>
                      <Ionicons name="call-outline" size={12} color="#8888AA" style={{ marginRight: 4 }} />
                      <Text style={styles.fuPhone}>{l.phone}</Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}>
                      <Ionicons name="time-outline" size={12} color="#F59E0B" style={{ marginRight: 4 }} />
                      <Text style={styles.fuTime}>{new Date(l.scheduledCallAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </>
            )}

            {/* My Active Leads */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>My Assigned Leads</Text>
            {activeLeads.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>📭</Text>
                <Text style={styles.emptyText}>No leads assigned yet.</Text>
              </View>
            ) : (
              activeLeads.slice(0, 5).map((l) => (
                <TouchableOpacity
                  key={l._id}
                  style={[styles.leadCard, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }]}
                  onPress={() => router.push({ pathname: "/(employee)/lead-detail", params: { id: l._id } })}
                >
                  <View style={[styles.statusStrip, { backgroundColor: STATUS_COLORS[l.status] || "#555" }]} />
                  <View style={styles.leadBody}>
                    <Text style={[styles.leadName, { color: colors.text }]}>{l.name}</Text>
                    <Text style={styles.leadPhone}>📞 {l.phone}</Text>
                    {l.company ? <Text style={styles.leadCompany}>🏢 {l.company}</Text> : null}
                    <View style={[styles.stBadge, { backgroundColor: STATUS_COLORS[l.status] + "33" }]}>
                      <Text style={[styles.stText, { color: STATUS_COLORS[l.status] }]}>{l.status}</Text>
                    </View>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </TouchableOpacity>
              ))
            )}

            {activeLeads.length > 5 && (
              <TouchableOpacity style={styles.seeAll} onPress={() => router.push("/(employee)/leads")}>
                <Text style={styles.seeAllText}>See All {activeLeads.length} Leads →</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>

      {/* Bottom Nav */}
      <View style={[styles.bottomNav, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderTopColor: isDark ? "#2A2A40" : "#EEE" }]}>
        <NavBtn icon="home" label="Home" active onPress={() => {}} />
        <NavBtn icon="list-outline" label="Leads" onPress={() => router.push("/(employee)/leads")} />
        <NavBtn icon="notifications-outline" label="Alerts" onPress={() => router.push("/(employee)/notifications")} />
      </View>
    </View>
  );
}

function StatCard({ label, value, icon, color, isDark }: any) {
  return (
    <View style={[styles.statCard, { borderTopColor: color, backgroundColor: isDark ? "#1C1C2E" : "#FFF" }]}>
      <Ionicons name={icon} size={22} color={color} style={{ marginBottom: 6 }} />
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function NavBtn({ icon, label, onPress, active }: any) {
  return (
    <TouchableOpacity style={styles.navBtn} onPress={onPress}>
      <Ionicons name={icon as any} size={22} color={active ? "#7C5CFC" : "#8888AA"} />
      <Text style={[styles.navLabel, active && { color: "#7C5CFC" }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F0F1A" },
  header: {
    paddingTop: 56, paddingBottom: 20, paddingHorizontal: 20,
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    borderBottomWidth: 1, borderBottomColor: "#2A2A40",
  },
  headerLeft: { flexDirection: "row", alignItems: "center" },
  headerLogo: { width: 36, height: 36, marginRight: 12 },
  greeting: { fontSize: 18, fontWeight: "700", color: "#fff" },
  role: { fontSize: 12, color: "#3B82F6", marginTop: 0, fontWeight: "600" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 12 },
  bellBtn: { position: "relative", padding: 4 },
  bellIcon: { fontSize: 24 },
  badge: {
    position: "absolute", top: 0, right: 0,
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: "#EF4444", justifyContent: "center", alignItems: "center",
  },
  badgeText: { color: "#fff", fontSize: 9, fontWeight: "700" },
  logoutBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#2A1A3E", justifyContent: "center", alignItems: "center" },
  logoutText: { fontSize: 20 },
  profileBtn: { padding: 4 },
  avatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: "#7C5CFC",
    justifyContent: "center", alignItems: "center",
  },
  avatarText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  body: { flex: 1, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#fff", marginTop: 24, marginBottom: 12 },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1, backgroundColor: "#1C1C2E", borderRadius: 14,
    padding: 14, alignItems: "center", borderTopWidth: 3,
  },
  statIcon: { fontSize: 20, marginBottom: 6 },
  statValue: { fontSize: 24, fontWeight: "800" },
  statLabel: { fontSize: 10, color: "#8888AA", marginTop: 4, textAlign: "center" },
  followupCard: {
    backgroundColor: "#1C1A30", borderRadius: 12, padding: 14, marginBottom: 8,
    borderWidth: 1, borderColor: "#7C5CFC44",
  },
  fuName: { color: "#fff", fontWeight: "700", fontSize: 14 },
  fuPhone: { color: "#8888AA", fontSize: 12, marginTop: 4 },
  fuTime: { color: "#F59E0B", fontSize: 12, marginTop: 4 },
  leadCard: {
    backgroundColor: "#1C1C2E", borderRadius: 14, flexDirection: "row",
    alignItems: "center", marginBottom: 10, overflow: "hidden",
    borderWidth: 1, borderColor: "#2A2A40",
  },
  statusStrip: { width: 4, alignSelf: "stretch" },
  leadBody: { flex: 1, padding: 14 },
  leadName: { color: "#fff", fontWeight: "700", fontSize: 15 },
  leadPhone: { color: "#8888AA", fontSize: 12, marginTop: 4 },
  leadCompany: { color: "#8888AA", fontSize: 12, marginTop: 2 },
  stBadge: { alignSelf: "flex-start", borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, marginTop: 8 },
  stText: { fontSize: 11, fontWeight: "700" },
  chevron: { fontSize: 24, color: "#444", paddingRight: 12 },
  emptyCard: { alignItems: "center", paddingVertical: 40 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyText: { color: "#555", fontSize: 15 },
  seeAll: { alignItems: "center", marginTop: 12 },
  seeAllText: { color: "#7C5CFC", fontWeight: "600", fontSize: 14 },
  bottomNav: {
    flexDirection: "row", backgroundColor: "#1C1C2E", paddingBottom: 20,
    paddingTop: 12, borderTopWidth: 1, borderTopColor: "#2A2A40",
  },
  navBtn: { flex: 1, alignItems: "center" },
  navIcon: { fontSize: 22 },
  navLabel: { fontSize: 10, color: "#8888AA", marginTop: 4, fontWeight: "600" },
});
