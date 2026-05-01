import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
  ActivityIndicator, Modal, TextInput, FlatList,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { customerAPI, adminAPI } from "../../services/api";
import { LinearGradient } from "expo-linear-gradient";

const STATUS_COLORS: Record<string, string> = {
  New: "#7C5CFC", Contacted: "#3B82F6", "Follow-up": "#F59E0B",
  Negotiation: "#EC4899", Converted: "#10B981", "Not Interested": "#EF4444",
  Invalid: "#6B7280", Closed: "#8B5CF6",
};

export default function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [customer, setCustomer] = useState<any>(null);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAssign, setShowAssign] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [cust, fu, hist, emps] = await Promise.all([
        customerAPI.getById(id),
        customerAPI.getFollowUps(id),
        customerAPI.getHistory(id),
        adminAPI.getEmployees(),
      ]);
      setCustomer(cust.customer);
      setFollowUps(fu.followUps);
      setHistory(hist.history);
      setEmployees(emps.employees);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchAll(); }, []);

  const assignTo = async (empId: string) => {
    setAssigning(true);
    try {
      await customerAPI.assign(id, empId);
      setShowAssign(false);
      fetchAll();
      Alert.alert("Success", "Lead assigned!");
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setAssigning(false);
    }
  };

  if (loading) return <ActivityIndicator color="#7C5CFC" size="large" style={{ flex: 1, marginTop: 200, backgroundColor: "#0F0F1A" }} />;
  if (!customer) return <View style={styles.container}><Text style={{ color: "#fff" }}>Customer not found.</Text></View>;

  const c = customer;

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#1C1C2E", "#0F0F1A"]} style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={1}>{c.name}</Text>
        <View style={[styles.stBadge, { backgroundColor: STATUS_COLORS[c.status] + "33" }]}>
          <Text style={[styles.stBadgeText, { color: STATUS_COLORS[c.status] }]}>{c.status}</Text>
        </View>
      </LinearGradient>

      <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 60 }}>
        {/* Info Card */}
        <View style={styles.card}>
          <Row icon="📞" label="Phone" val={c.phone} />
          <Row icon="✉️" label="Email" val={c.email || "—"} />
          <Row icon="🏢" label="Company" val={c.company || "—"} />
          <Row icon="🔗" label="Source" val={c.source} />
          <Row icon="⚡" label="Priority" val={c.priority} />
          <Row icon="👤" label="Assigned To" val={c.assignedTo?.name || "Unassigned"} />
          {c.closureType && <Row icon="✅" label="Closure" val={c.closureType} />}
        </View>

        {/* Assign Button */}
        {c.status !== "Closed" && (
          <TouchableOpacity style={styles.assignBtn} onPress={() => setShowAssign(true)}>
            <LinearGradient colors={["#3B82F6", "#2563EB"]} style={styles.assignGrad}>
              <Text style={styles.assignText}>📌 Assign / Reassign Lead</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Notes */}
        {c.notes ? (
          <>
            <Text style={styles.sectionTitle}>Notes</Text>
            <View style={styles.card}>
              <Text style={styles.notesText}>{c.notes}</Text>
            </View>
          </>
        ) : null}

        {/* Follow-ups */}
        <Text style={styles.sectionTitle}>Follow-ups ({followUps.length})</Text>
        {followUps.length === 0 ? (
          <Text style={styles.empty}>No follow-ups yet.</Text>
        ) : (
          followUps.map((f) => (
            <View key={f._id} style={styles.fuCard}>
              <View style={styles.fuTop}>
                <Text style={styles.fuEmp}>{f.employee?.name}</Text>
                <Text style={styles.fuDate}>{new Date(f.createdAt).toLocaleDateString()}</Text>
              </View>
              <Text style={styles.fuNote}>{f.note}</Text>
              <Text style={styles.fuOutcome}>Outcome: {f.outcome}</Text>
              {f.nextCallAt && (
                <Text style={styles.fuNext}>📅 Next Call: {new Date(f.nextCallAt).toLocaleDateString()}</Text>
              )}
            </View>
          ))
        )}

        {/* Reassign History */}
        {history.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Reassign History</Text>
            {history.map((h) => (
              <View key={h._id} style={styles.histCard}>
                <Text style={styles.histText}>
                  {h.fromEmployee?.name} → {h.toEmployee?.name}
                </Text>
                <Text style={styles.histReason}>Reason: {h.reason}</Text>
                <Text style={styles.histDate}>{new Date(h.createdAt).toLocaleDateString()}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Assign Modal */}
      <Modal visible={showAssign} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Assign Lead To</Text>
            <FlatList
              data={employees.filter((e) => e.isActive)}
              keyExtractor={(e) => e._id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.empRow, c.assignedTo?._id === item._id && styles.empRowActive]}
                  onPress={() => assignTo(item._id)}
                  disabled={assigning}
                >
                  <View style={styles.empAvt}>
                    <Text style={styles.empAvtText}>{item.name[0]?.toUpperCase()}</Text>
                  </View>
                  <View>
                    <Text style={styles.empName}>{item.name}</Text>
                    <Text style={styles.empEmail}>{item.email}</Text>
                  </View>
                  {assigning && <ActivityIndicator color="#7C5CFC" style={{ marginLeft: "auto" }} />}
                </TouchableOpacity>
              )}
              ListEmptyComponent={<Text style={styles.empty}>No active employees.</Text>}
            />
            <TouchableOpacity onPress={() => setShowAssign(false)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function Row({ icon, label, val }: any) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowIcon}>{icon}</Text>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowVal}>{val}</Text>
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
  title: { flex: 1, fontSize: 18, fontWeight: "700", color: "#fff" },
  stBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  stBadgeText: { fontSize: 11, fontWeight: "700" },
  body: { flex: 1, paddingHorizontal: 16 },
  card: {
    backgroundColor: "#1C1C2E", borderRadius: 16, padding: 16,
    marginTop: 16, borderWidth: 1, borderColor: "#2A2A40",
  },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#2A2A40" },
  rowIcon: { fontSize: 16, marginRight: 10, width: 24 },
  rowLabel: { color: "#8888AA", fontSize: 13, width: 90 },
  rowVal: { color: "#fff", fontSize: 13, flex: 1, fontWeight: "600" },
  assignBtn: { marginTop: 16, borderRadius: 12, overflow: "hidden" },
  assignGrad: { padding: 16, alignItems: "center", borderRadius: 12 },
  assignText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#fff", marginTop: 24, marginBottom: 10 },
  notesText: { color: "#ccc", fontSize: 14, lineHeight: 21 },
  fuCard: {
    backgroundColor: "#1C1C2E", borderRadius: 14, padding: 14,
    marginBottom: 10, borderWidth: 1, borderColor: "#2A2A40",
  },
  fuTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  fuEmp: { color: "#7C5CFC", fontWeight: "700", fontSize: 13 },
  fuDate: { color: "#555", fontSize: 12 },
  fuNote: { color: "#ccc", fontSize: 14, lineHeight: 20 },
  fuOutcome: { color: "#8888AA", fontSize: 12, marginTop: 6 },
  fuNext: { color: "#F59E0B", fontSize: 12, marginTop: 4 },
  histCard: {
    backgroundColor: "#1C1C2E", borderRadius: 12, padding: 12,
    marginBottom: 8, borderWidth: 1, borderColor: "#2A2A40",
  },
  histText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  histReason: { color: "#8888AA", fontSize: 12, marginTop: 4 },
  histDate: { color: "#555", fontSize: 11, marginTop: 4 },
  empty: { color: "#555", fontSize: 14, textAlign: "center", paddingVertical: 20 },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modal: {
    backgroundColor: "#1C1C2E", borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 40, maxHeight: "70%",
  },
  modalTitle: { fontSize: 20, fontWeight: "700", color: "#fff", marginBottom: 16 },
  empRow: {
    flexDirection: "row", alignItems: "center", padding: 14,
    borderRadius: 12, marginBottom: 8, backgroundColor: "#0F0F1A",
    borderWidth: 1, borderColor: "#2A2A40",
  },
  empRowActive: { borderColor: "#7C5CFC" },
  empAvt: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#7C5CFC", justifyContent: "center", alignItems: "center", marginRight: 12 },
  empAvtText: { color: "#fff", fontWeight: "700" },
  empName: { color: "#fff", fontWeight: "600", fontSize: 14 },
  empEmail: { color: "#8888AA", fontSize: 12 },
  cancelBtn: { marginTop: 16, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: "#2A2A40", alignItems: "center" },
  cancelText: { color: "#ccc", fontWeight: "600" },
});
