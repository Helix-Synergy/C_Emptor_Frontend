import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
  ActivityIndicator, Modal, TextInput, FlatList,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { customerAPI, adminAPI } from "../../services/api";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";
import { Colors } from "../../constants/theme";

const STATUS_COLORS: Record<string, string> = {
  New: "#7C5CFC", Contacted: "#3B82F6", "Follow-up": "#F59E0B",
  Negotiation: "#EC4899", Converted: "#10B981", "Not Interested": "#EF4444",
  Invalid: "#6B7280", Closed: "#8B5CF6", "In Progress": "#3B82F6",
};

const STATUSES = ["New", "In Progress", "Contacted", "Follow-up", "Negotiation"];

export default function LeadDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;

  const [customer, setCustomer] = useState<any>(null);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showReassign, setShowReassign] = useState(false);
  const [showClose, setShowClose] = useState(false);

  // Reassign state
  const [reassignTo, setReassignTo] = useState("");
  const [reassignReason, setReassignReason] = useState("");
  const [reassigning, setReassigning] = useState(false);

  // Close state
  const [closureType, setClosureType] = useState("");
  const [closeNotes, setCloseNotes] = useState("");
  const [closing, setClosing] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [cust, fu, emps] = await Promise.all([
        customerAPI.getById(id),
        customerAPI.getFollowUps(id),
        adminAPI.getEmployees(),
      ]);
      setCustomer(cust.customer);
      setFollowUps(fu.followUps);
      setEmployees(emps.employees.filter((e: any) => e.isActive));
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchAll(); }, []);

  const updateStatus = async (status: string) => {
    try {
      await customerAPI.update(id, { status });
      setCustomer((c: any) => ({ ...c, status }));
      setShowStatusModal(false);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    }
  };

  const handleReassign = async () => {
    if (!reassignTo) return Alert.alert("Error", "Select an employee.");
    if (!reassignReason.trim()) return Alert.alert("Error", "Reason is mandatory.");
    setReassigning(true);
    try {
      await customerAPI.reassign(id, reassignTo, reassignReason.trim());
      setShowReassign(false);
      setReassignTo("");
      setReassignReason("");
      Alert.alert("Success", "Lead reassigned.");
      router.back();
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setReassigning(false);
    }
  };

  const handleClose = async () => {
    if (!closureType) return Alert.alert("Error", "Select a closure type.");
    setClosing(true);
    try {
      await customerAPI.close(id, closureType, closeNotes);
      setShowClose(false);
      Alert.alert("Lead Closed", `Marked as: ${closureType}`);
      router.back();
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setClosing(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: "#0F0F1A", justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color="#7C5CFC" size="large" />
      </View>
    );
  }
  if (!customer) {
    return (
      <View style={[styles.container, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB" }]}>
        <LinearGradient colors={isDark ? ["#1C1C2E", "#0F0F1A"] : ["#F9F9FB", "#FFFFFF"]} style={[styles.header, { borderBottomColor: isDark ? "#2A2A40" : "#EEE" }]}>
          <TouchableOpacity onPress={() => router.replace("/(employee)/dashboard")} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#7C5CFC" />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>Lead Not Found</Text>
        </LinearGradient>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 40 }}>
          <Ionicons name="alert-circle-outline" size={64} color="#EF4444" />
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: "700", marginTop: 16 }}>Lead Missing</Text>
          <Text style={{ color: "#8888AA", textAlign: "center", marginTop: 8 }}>
            This lead may have been deleted or reassigned to another employee.
          </Text>
          <TouchableOpacity 
            style={{ marginTop: 32, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 12, backgroundColor: "#7C5CFC" }}
            onPress={() => router.replace("/(employee)/dashboard")}
          >
            <Text style={{ color: "#fff", fontWeight: "700" }}>Go to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const c = customer;
  const isClosed = c.status === "Closed";

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={isDark ? ["#1C1C2E", "#0F0F1A"] : ["#F9F9FB", "#FFFFFF"]} style={[styles.header, { borderBottomColor: isDark ? "#2A2A40" : "#EEE" }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#7C5CFC" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{c.name}</Text>
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}>
            <Ionicons name="call-outline" size={12} color="#8888AA" style={{ marginRight: 4 }} />
            <Text style={styles.phone}>{c.phone}</Text>
          </View>
        </View>
        <View style={[styles.stBadge, { backgroundColor: (STATUS_COLORS[c.status] || "#555") + "33" }]}>
          <Text style={[styles.stText, { color: STATUS_COLORS[c.status] }]}>{c.status}</Text>
        </View>
      </LinearGradient>

      <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 150 }}>
        {/* Quick Actions Bar */}
        {!isClosed && (
          <View style={styles.quickActions}>
            <TouchableOpacity style={styles.qBtn} onPress={() => updateStatus("New")}>
              <Ionicons name="radio-button-off" size={20} color="#7C5CFC" />
              <Text style={styles.qBtnText}>Open</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.qBtn} onPress={() => updateStatus("In Progress")}>
              <Ionicons name="sync" size={20} color="#3B82F6" />
              <Text style={styles.qBtnText}>In Progress</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.qBtn, { backgroundColor: "#EF444415" }]} onPress={() => setShowClose(true)}>
              <Ionicons name="checkmark-done-circle" size={20} color="#EF4444" />
              <Text style={[styles.qBtnText, { color: "#EF4444" }]}>Close</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Info */}
        <View style={[styles.card, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }]}>
          <InfoRow icon="mail-outline" label="Email" val={c.email || "No Email"} color="#3B82F6" />
          <InfoRow icon="business-outline" label="Company" val={c.company || "Not specified"} color="#A855F7" />
          <InfoRow icon="globe-outline" label="Source" val={c.source} color="#10B981" />
          <InfoRow icon="flash-outline" label="Priority" val={c.priority} color="#F59E0B" />
          {c.scheduledCallAt && (
            <InfoRow icon="calendar-outline" label="Next Call" val={new Date(c.scheduledCallAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} color="#7C5CFC" />
          )}
        </View>

        {/* Section Actions */}
        {!isClosed && (
          <>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Actions</Text>
            <View style={styles.actions}>
              <ActionBtn
                icon="add-circle-outline"
                label="Add Follow-up"
                color="#7C5CFC"
                onPress={() => router.push({ pathname: "/(employee)/add-followup", params: { id } })}
              />
              <ActionBtn
                icon="swap-horizontal-outline"
                label="Transfer Lead"
                color="#F59E0B"
                onPress={() => setShowReassign(true)}
              />
              <ActionBtn
                icon="refresh-outline"
                label="Full Status List"
                color="#3B82F6"
                onPress={() => setShowStatusModal(true)}
              />
            </View>
          </>
        )}

        {/* Follow-ups */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Follow-up History ({followUps.length})</Text>
        {followUps.length === 0 ? (
          <View style={[styles.card, { alignItems: "center", paddingVertical: 30, backgroundColor: isDark ? "#1C1C2E" : "#FFF" }]}>
            <Ionicons name="chatbox-ellipses-outline" size={32} color="#444" />
            <Text style={styles.empty}>No follow-ups recorded yet.</Text>
          </View>
        ) : (
          followUps.map((f) => (
            <View key={f._id} style={[styles.fuCard, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }]}>
              <View style={styles.fuTop}>
                <Text style={styles.fuEmp}>{f.employee?.name}</Text>
                <Text style={styles.fuDate}>{new Date(f.createdAt).toLocaleDateString()}</Text>
              </View>
              <Text style={[styles.fuNote, { color: isDark ? "#ccc" : "#444" }]}>{f.note}</Text>
              <View style={styles.fuMeta}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Ionicons name={f.outcome === "Converted" ? "checkmark-circle" : f.outcome === "Not Interested" ? "close-circle" : "alert-circle"} size={14} color={STATUS_COLORS[f.outcome] || "#888"} style={{ marginRight: 4 }} />
                  <Text style={styles.fuOutcome}>{f.outcome}</Text>
                </View>
                {f.nextCallAt && (
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Ionicons name="calendar-outline" size={14} color="#F59E0B" style={{ marginRight: 4 }} />
                    <Text style={styles.fuNext}>{new Date(f.nextCallAt).toLocaleDateString()}</Text>
                  </View>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Update Status Modal */}
      <Modal visible={showStatusModal} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Update Status</Text>
            {STATUSES.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.statusOption, c.status === s && styles.statusOptionActive]}
                onPress={() => updateStatus(s)}
              >
                <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[s] }]} />
                <Text style={styles.statusOptionText}>{s}</Text>
                {c.status === s && <Text style={{ color: "#7C5CFC", marginLeft: "auto" }}>✓</Text>}
              </TouchableOpacity>
            ))}
            <TouchableOpacity onPress={() => setShowStatusModal(false)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Reassign Modal */}
      <Modal visible={showReassign} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Reassign Lead</Text>
            <Text style={styles.modalSub}>Select employee to reassign to:</Text>
            <View style={{ maxHeight: 300 }}>
              <FlatList
                data={employees.filter((e) => String(e._id) !== String(c.assignedTo?._id))}
                keyExtractor={(e) => e._id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.empRow, 
                      reassignTo === item._id && styles.empRowActive,
                      { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", borderColor: isDark ? "#2A2A40" : "#EEE" }
                    ]}
                    onPress={() => setReassignTo(item._id)}
                  >
                    <View style={styles.empAvt}>
                      <Text style={styles.empAvtText}>{item.name[0].toUpperCase()}</Text>
                    </View>
                    <Text style={[styles.empName, { color: colors.text }]}>{item.name}</Text>
                    {reassignTo === item._id && <Ionicons name="checkmark-circle" size={20} color="#7C5CFC" style={{ marginLeft: "auto" }} />}
                  </TouchableOpacity>
                )}
                ListEmptyComponent={<Text style={styles.empty}>No other employees available.</Text>}
              />
            </View>
            <TextInput
              style={[styles.input, { marginTop: 12, backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", color: colors.text, borderColor: isDark ? "#2A2A40" : "#EEE" }]}
              placeholder="Reason for reassignment *"
              placeholderTextColor={isDark ? "#555" : "#AAA"}
              value={reassignReason}
              onChangeText={setReassignReason}
              multiline
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setShowReassign(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleReassign} style={styles.confirmBtn} disabled={reassigning}>
                <LinearGradient colors={["#F59E0B", "#D97706"]} style={styles.confirmGrad}>
                  {reassigning ? <ActivityIndicator color="#fff" /> : <Text style={styles.confirmText}>Reassign</Text>}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Close Lead Modal */}
      <Modal visible={showClose} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Close Lead</Text>
            <Text style={styles.modalSub}>Select closure type:</Text>
            {[
              { type: "Converted", icon: "checkmark-circle-outline", color: "#10B981" },
              { type: "Not Interested", icon: "help-circle-outline", color: "#F59E0B" },
              { type: "Invalid", icon: "close-circle-outline", color: "#EF4444" }
            ].map((item) => (
              <TouchableOpacity
                key={item.type}
                style={[styles.statusOption, closureType === item.type && styles.statusOptionActive]}
                onPress={() => setClosureType(item.type)}
              >
                <Ionicons name={item.icon as any} size={20} color={item.color} style={{ marginRight: 10 }} />
                <Text style={styles.statusOptionText}>{item.type}</Text>
                {closureType === item.type && <Ionicons name="checkmark" size={20} color="#7C5CFC" style={{ marginLeft: "auto" }} />}
              </TouchableOpacity>
            ))}
            <TextInput
              style={[styles.input, { marginTop: 12, backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", color: colors.text }]}
              placeholder="Additional notes (optional)"
              placeholderTextColor="#555"
              value={closeNotes}
              onChangeText={setCloseNotes}
              multiline
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setShowClose(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleClose} style={styles.confirmBtn} disabled={closing}>
                <LinearGradient colors={["#EF4444", "#DC2626"]} style={styles.confirmGrad}>
                  {closing ? <ActivityIndicator color="#fff" /> : <Text style={styles.confirmText}>Close Lead</Text>}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function InfoRow({ icon, label, val, color }: any) {
  return (
    <View style={styles.infoRow}>
      <View style={[styles.infoIconBg, { backgroundColor: color + "15" }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <View>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={[styles.infoVal, { color: "#fff" }]}>{val}</Text>
      </View>
    </View>
  );
}

function ActionBtn({ icon, label, color, onPress }: any) {
  return (
    <TouchableOpacity style={[styles.actionBtn, { borderColor: color + "33" }]} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.aIconCircle, { backgroundColor: color + "15" }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.actionLabel, { color }]}>{label}</Text>
    </TouchableOpacity>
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
  title: { fontSize: 18, fontWeight: "700", color: "#fff" },
  phone: { color: "#8888AA", fontSize: 12, marginTop: 2 },
  stBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  stText: { fontSize: 11, fontWeight: "700" },
  body: { flex: 1, paddingHorizontal: 16 },
  card: {
    borderRadius: 16, padding: 16,
    marginTop: 16, borderWidth: 1,
  },
  quickActions: {
    flexDirection: "row", gap: 10, marginTop: 16,
  },
  qBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: "#1C1C2E", borderRadius: 12, paddingVertical: 12, borderWidth: 1, borderColor: "#2A2A40",
  },
  qBtnText: { color: "#fff", fontWeight: "700", fontSize: 13, marginLeft: 8 },
  infoRow: {
    flexDirection: "row", alignItems: "center",
    paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#2A2A40",
  },
  infoIconBg: { width: 36, height: 36, borderRadius: 10, justifyContent: "center", alignItems: "center", marginRight: 12 },
  infoLabel: { color: "#8888AA", fontSize: 11, fontWeight: "600", textTransform: "uppercase" },
  infoVal: { fontSize: 14, fontWeight: "700", marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: "700", marginTop: 24, marginBottom: 12 },
  notesText: { color: "#ccc", fontSize: 14, lineHeight: 21 },
  actions: {
    flexDirection: "row", flexWrap: "wrap", gap: 10,
  },
  actionBtn: {
    flex: 1, minWidth: "44%", backgroundColor: "#1C1C2E", borderRadius: 14,
    padding: 16, alignItems: "center", borderWidth: 1,
  },
  aIconCircle: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center", marginBottom: 8 },
  actionLabel: { fontSize: 12, fontWeight: "700" },
  fuCard: {
    borderRadius: 14, padding: 14,
    marginBottom: 10, borderWidth: 1,
  },
  fuTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  fuEmp: { color: "#7C5CFC", fontWeight: "700", fontSize: 13 },
  fuDate: { color: "#555", fontSize: 12 },
  fuNote: { fontSize: 14, lineHeight: 20 },
  fuMeta: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
  fuOutcome: { color: "#8888AA", fontSize: 12, fontWeight: "600" },
  fuNext: { color: "#F59E0B", fontSize: 12, fontWeight: "600" },
  empty: { color: "#555", fontSize: 14, textAlign: "center", marginTop: 10 },
  // Modals
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "flex-end" },
  modal: {
    backgroundColor: "#1C1C2E", borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 40, maxHeight: "85%",
  },
  modalTitle: { fontSize: 20, fontWeight: "700", color: "#fff", marginBottom: 4 },
  modalSub: { color: "#8888AA", fontSize: 13, marginBottom: 16 },
  statusOption: {
    flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 12,
    marginBottom: 8, backgroundColor: "#0F0F1A", borderWidth: 1, borderColor: "#2A2A40",
  },
  statusOptionActive: { borderColor: "#7C5CFC" },
  statusDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  statusOptionText: { color: "#fff", fontWeight: "600", fontSize: 15, flex: 1 },
  empRow: {
    flexDirection: "row", alignItems: "center", padding: 12,
    borderRadius: 12, marginBottom: 8, backgroundColor: "#0F0F1A",
    borderWidth: 1, borderColor: "#2A2A40",
  },
  empRowActive: { borderColor: "#7C5CFC" },
  empAvt: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#7C5CFC", justifyContent: "center", alignItems: "center", marginRight: 10 },
  empAvtText: { color: "#fff", fontWeight: "700" },
  empName: { color: "#fff", fontWeight: "600", fontSize: 14 },
  input: {
    backgroundColor: "#0F0F1A", borderRadius: 12, padding: 14, color: "#fff",
    fontSize: 15, borderWidth: 1, borderColor: "#2A2A40", minHeight: 60, textAlignVertical: "top",
  },
  modalActions: { flexDirection: "row", gap: 12, marginTop: 16 },
  cancelBtn: {
    flex: 1, padding: 14, borderRadius: 12,
    borderWidth: 1, borderColor: "#2A2A40", alignItems: "center",
  },
  cancelText: { color: "#ccc", fontWeight: "600" },
  confirmBtn: { flex: 1, borderRadius: 12, overflow: "hidden" },
  confirmGrad: { padding: 14, alignItems: "center" },
  confirmText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
