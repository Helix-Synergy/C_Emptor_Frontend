import React, { useState, useCallback } from "react";
import { useFocusEffect } from "expo-router";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert, Platform, Image,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { adminAPI } from "../../services/api";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../../context/ThemeContext";
import { Colors } from "../../constants/theme";
import { Ionicons } from "@expo/vector-icons";

interface Stats {
  totalCustomers: number;
  totalEmployees: number;
  converted: number;
  notInterested: number;
  invalid: number;
  byStatus: { _id: string; count: number }[];
  byEmployee: { name: string; email: string; count: number }[];
}

const STATUS_COLORS: Record<string, string> = {
  New: "#7C5CFC",
  Contacted: "#3B82F6",
  "Follow-up": "#F59E0B",
  Negotiation: "#EC4899",
  "In Progress": "#3B82F6",
  Converted: "#10B981",
  "Not Interested": "#EF4444",
  Invalid: "#6B7280",
  Closed: "#8B5CF6",
};

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { isDark } = useTheme();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const colors = isDark ? Colors.dark : Colors.light;

  const fetchStats = useCallback(async () => {
    try {
      const data = await adminAPI.getStats();
      setStats(data);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [fetchStats])
  );

  const onRefresh = () => { setRefreshing(true); fetchStats(); };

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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient 
        colors={isDark ? ["#1C1C2E", "#0F0F1A"] : ["#FFFFFF", "#F5F5F7"]} 
        style={[styles.header, { borderBottomColor: isDark ? "#1C1C2E" : "#EEE" }]}
      >
        <View style={styles.headerLeft}>
          <Image 
            source={require("../../assets/images/logo.png")} 
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <View>
            <Text style={[styles.greeting, { color: colors.text }]}>Hello, {user?.name?.split(" ")[0]}</Text>
            <Text style={styles.role}>{user?.tenantCompany || "Admin Dashboard"}</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={22} color="#EF4444" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/profile")} style={styles.profileBtn}>
            <View style={[styles.avatar, { boxShadow: isDark ? "none" : "0px 4px 10px rgba(124, 92, 252, 0.3)" }]}>
              <Text style={styles.avatarText}>{user?.name?.[0]?.toUpperCase()}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.body}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7C5CFC" />}
      >
        {loading ? (
          <ActivityIndicator color="#7C5CFC" size="large" style={{ marginTop: 60 }} />
        ) : (
          <>
            {/* Quick Stats */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Overview</Text>
            <View style={styles.statsGrid}>
              <StatCard label="Total Leads" value={stats?.totalCustomers ?? 0} icon="list-outline" color="#7C5CFC" isDark={isDark} />
              <StatCard label="Employees" value={stats?.totalEmployees ?? 0} icon="people-outline" color="#3B82F6" isDark={isDark} />
              <StatCard label="Converted" value={stats?.converted ?? 0} icon="checkmark-circle-outline" color="#10B981" isDark={isDark} />
              <StatCard label="Closed Lost" value={(stats?.notInterested ?? 0) + (stats?.invalid ?? 0)} icon="close-circle-outline" color="#EF4444" isDark={isDark} />
            </View>

            {/* Lead Status Breakdown */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Lead Status Breakdown</Text>
            <View style={[styles.card, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }]}>
              {stats?.byStatus?.length === 0 && (
                <Text style={styles.emptyText}>No data yet</Text>
              )}
              {stats?.byStatus?.map((s) => (
                <View key={s._id} style={[styles.statusRow, { borderBottomColor: isDark ? "#2A2A40" : "#EEE" }]}>
                  <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[s._id] || "#555" }]} />
                  <Text style={[styles.statusLabel, { color: isDark ? "#ccc" : "#444" }]}>{s._id}</Text>
                  <Text style={[styles.statusCount, { color: colors.text }]}>{s.count}</Text>
                </View>
              ))}
            </View>

            {/* Employee Performance */}
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Employee Performance</Text>
            <View style={[styles.card, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }]}>
              {stats?.byEmployee?.length === 0 && (
                <Text style={styles.emptyText}>No assigned leads yet</Text>
              )}
              {stats?.byEmployee?.slice(0, 5).map((e, i) => (
                <View key={i} style={[styles.empRow, { borderBottomColor: isDark ? "#2A2A40" : "#EEE" }]}>
                  <View style={styles.empAvatar}>
                    <Text style={styles.empAvatarText}>{e.name?.[0]?.toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.empName, { color: colors.text }]}>{e.name}</Text>
                    <Text style={styles.empEmail}>{e.email}</Text>
                  </View>
                  <View style={styles.empBadge}>
                    <Text style={styles.empBadgeText}>{e.count} leads</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {/* Bottom Nav */}
      <View style={[styles.bottomNav, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderTopColor: isDark ? "#2A2A40" : "#EEE" }]}>
        <NavBtn icon="home" label="Home" active onPress={() => {}} />
        <NavBtn icon="people-outline" label="Team" onPress={() => router.push("/(admin)/employees")} />
        <NavBtn icon="list-outline" label="Leads" onPress={() => router.push("/(admin)/customers")} />
        <NavBtn icon="pie-chart-outline" label="Reports" onPress={() => router.push("/(admin)/reports")} />
        <NavBtn icon="notifications-outline" label="Alerts" onPress={() => router.push("/(admin)/notifications")} />
      </View>
    </View>
  );
}

function StatCard({ label, value, icon, color, isDark }: any) {
  return (
    <View style={[styles.statCard, { borderTopColor: color, backgroundColor: isDark ? "#1C1C2E" : "#FFF" }]}>
      <Ionicons name={icon} size={24} color={color} style={{ marginBottom: 8 }} />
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
    borderBottomWidth: 1, borderBottomColor: "#1C1C2E",
  },
  headerLeft: { flexDirection: "row", alignItems: "center" },
  headerLogo: { width: 36, height: 36, marginRight: 12 },
  greeting: { fontSize: 18, fontWeight: "700", color: "#fff" },
  role: { fontSize: 12, color: "#7C5CFC", marginTop: 0, fontWeight: "600" },
  logoutBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: "#2A1A3E",
    justifyContent: "center", alignItems: "center",
  },
  logoutText: { fontSize: 20 },
  profileBtn: { padding: 4 },
  avatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: "#7C5CFC",
    justifyContent: "center", alignItems: "center",
    boxShadow: "0px 4px 10px rgba(124, 92, 252, 0.4)",
  },
  avatarText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  body: { flex: 1, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: "#fff", marginTop: 24, marginBottom: 12 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  statCard: {
    flex: 1, minWidth: "44%", backgroundColor: "#1C1C2E", borderRadius: 16,
    padding: 16, alignItems: "center", borderTopWidth: 3,
    boxShadow: "0px 4px 12px rgba(0, 0, 0, 0.3)",
  },
  statIcon: { fontSize: 24, marginBottom: 8 },
  statValue: { fontSize: 28, fontWeight: "800" },
  statLabel: { fontSize: 12, color: "#8888AA", marginTop: 4, fontWeight: "600" },
  card: {
    backgroundColor: "#1C1C2E", borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: "#2A2A40",
  },
  statusRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#2A2A40" },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  statusLabel: { flex: 1, color: "#ccc", fontSize: 14 },
  statusCount: { color: "#fff", fontWeight: "700", fontSize: 15 },
  empRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#2A2A40" },
  empAvatar: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: "#7C5CFC",
    justifyContent: "center", alignItems: "center", marginRight: 12,
  },
  empAvatarText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  empName: { color: "#fff", fontWeight: "600", fontSize: 14 },
  empEmail: { color: "#8888AA", fontSize: 12, marginTop: 2 },
  empBadge: { backgroundColor: "#2A1A3E", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  empBadgeText: { color: "#7C5CFC", fontWeight: "700", fontSize: 12 },
  emptyText: { color: "#555", textAlign: "center", paddingVertical: 20 },
  bottomNav: {
    flexDirection: "row", backgroundColor: "#1C1C2E", paddingBottom: 20,
    paddingTop: 12, borderTopWidth: 1, borderTopColor: "#2A2A40",
  },
  navBtn: { flex: 1, alignItems: "center" },
  navIcon: { fontSize: 22 },
  navLabel: { fontSize: 10, color: "#8888AA", marginTop: 4, fontWeight: "600" },
});
