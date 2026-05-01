import React, { useEffect, useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, Dimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { adminAPI } from "../../services/api";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../../context/ThemeContext";
import { Colors } from "../../constants/theme";

const { width } = Dimensions.get("window");

const STATUS_COLORS: Record<string, string> = {
  New: "#7C5CFC", Contacted: "#3B82F6", "Follow-up": "#F59E0B",
  Negotiation: "#EC4899", Converted: "#10B981", "Not Interested": "#EF4444",
  Invalid: "#6B7280", Closed: "#8B5CF6",
};

export default function ReportsScreen() {
  const { isDark } = useTheme();
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const colors = isDark ? Colors.dark : Colors.light;

  useEffect(() => {
    adminAPI.getStats()
      .then((d) => setStats(d))
      .catch((e) => Alert.alert("Error", e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <ActivityIndicator color="#7C5CFC" size="large" style={{ flex: 1, marginTop: 200, backgroundColor: colors.background }} />;

  const total = stats?.totalCustomers || 1;
  const convRate = ((stats?.converted / total) * 100).toFixed(1);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient 
        colors={isDark ? ["#1C1C2E", "#0F0F1A"] : ["#FFFFFF", "#F5F5F7"]} 
        style={[styles.header, { borderBottomColor: isDark ? "#2A2A40" : "#EEE" }]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Reports & Analytics</Text>
      </LinearGradient>

      <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 60 }}>
        {/* Conversion Overview */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Conversion Overview</Text>
        <View style={styles.overviewRow}>
          {[
            { label: "Total Leads", value: stats?.totalCustomers, color: "#7C5CFC" },
            { label: "Converted", value: stats?.converted, color: "#10B981" },
            { label: "Not Interested", value: stats?.notInterested, color: "#EF4444" },
            { label: "Invalid", value: stats?.invalid, color: "#6B7280" },
          ].map((item) => (
            <View key={item.label} style={[styles.overviewCard, { borderTopColor: item.color, backgroundColor: isDark ? "#1C1C2E" : "#FFF" }]}>
              <Text style={[styles.overviewVal, { color: item.color }]}>{item.value ?? 0}</Text>
              <Text style={styles.overviewLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Conversion Rate Banner */}
        <LinearGradient colors={["#7C5CFC", "#A855F7"]} style={[styles.rateBanner, { boxShadow: "0px 10px 20px rgba(124, 92, 252, 0.4)", elevation: 10 }]}>
          <Text style={styles.rateVal}>{convRate}%</Text>
          <Text style={styles.rateLabel}>Conversion Rate</Text>
        </LinearGradient>

        {/* Status Bar Chart */}
        <View style={styles.card}>
          {stats?.byStatus?.map((s: any) => {
            const pct = Math.max((s.count / total) * 100, 2);
            return (
              <View key={s._id} style={styles.barRow}>
                <Text style={styles.barLabel}>{s._id}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: STATUS_COLORS[s._id] || "#555" }]} />
                </View>
                <Text style={styles.barCount}>{s.count}</Text>
              </View>
            );
          })}
          {(!stats?.byStatus || stats.byStatus.length === 0) && (
            <Text style={styles.empty}>No data yet.</Text>
          )}
        </View>

        {/* Top Employees */}
        <Text style={styles.sectionTitle}>Top Employees by Leads</Text>
        <View style={styles.card}>
          {stats?.byEmployee?.slice(0, 8).map((e: any, i: number) => (
            <View key={i} style={styles.empRow}>
              <Text style={styles.rank}>#{i + 1}</Text>
              <View style={styles.empAvt}>
                <Text style={styles.empAvtText}>{e.name[0]?.toUpperCase()}</Text>
              </View>
              <Text style={styles.empName}>{e.name}</Text>
              <View style={styles.empBadge}>
                <Text style={styles.empBadgeText}>{e.count}</Text>
              </View>
            </View>
          ))}
          {(!stats?.byEmployee || stats.byEmployee.length === 0) && (
            <Text style={styles.empty}>No data yet.</Text>
          )}
        </View>
      </ScrollView>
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
  body: { flex: 1, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#fff", marginTop: 24, marginBottom: 12 },
  overviewRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  overviewCard: {
    flex: 1, minWidth: "44%", backgroundColor: "#1C1C2E", borderRadius: 14,
    padding: 16, alignItems: "center", borderTopWidth: 3,
  },
  overviewVal: { fontSize: 26, fontWeight: "800" },
  overviewLabel: { color: "#8888AA", fontSize: 11, marginTop: 4, textAlign: "center" },
  rateBanner: {
    borderRadius: 16, padding: 24, alignItems: "center",
    marginTop: 16, boxShadow: "0px 10px 20px rgba(124, 92, 252, 0.4)",
  },
  rateVal: { fontSize: 48, fontWeight: "900", color: "#fff" },
  rateLabel: { fontSize: 14, color: "rgba(255,255,255,0.8)", marginTop: 4, fontWeight: "600" },
  card: {
    backgroundColor: "#1C1C2E", borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: "#2A2A40",
  },
  barRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  barLabel: { width: 110, color: "#ccc", fontSize: 12 },
  barTrack: { flex: 1, height: 8, backgroundColor: "#2A2A40", borderRadius: 4, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 4 },
  barCount: { width: 30, color: "#fff", fontWeight: "700", fontSize: 12, textAlign: "right" },
  empRow: {
    flexDirection: "row", alignItems: "center", paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: "#2A2A40",
  },
  rank: { color: "#555", fontSize: 13, width: 28 },
  empAvt: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#7C5CFC", justifyContent: "center", alignItems: "center", marginRight: 10 },
  empAvtText: { color: "#fff", fontWeight: "700" },
  empName: { flex: 1, color: "#fff", fontWeight: "600", fontSize: 14 },
  empBadge: { backgroundColor: "#2A1A3E", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  empBadgeText: { color: "#7C5CFC", fontWeight: "700", fontSize: 13 },
  empty: { color: "#555", textAlign: "center", paddingVertical: 20 },
});
