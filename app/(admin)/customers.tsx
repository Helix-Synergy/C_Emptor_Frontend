import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  RefreshControl, Alert, TextInput, ActivityIndicator, Modal, ScrollView, Platform
} from "react-native";
import { useRouter } from "expo-router";
import { customerAPI, adminAPI } from "../../services/api";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";
import { Colors } from "../../constants/theme";

const STATUS_COLORS: Record<string, string> = {
  New: "#7C5CFC", Contacted: "#3B82F6", "Follow-up": "#F59E0B",
  Negotiation: "#EC4899", "In Progress": "#3B82F6", Converted: "#10B981", 
  "Not Interested": "#EF4444", Invalid: "#6B7280", Closed: "#8B5CF6",
};

const STATUS_FILTER_LIST = ["", "New", "In Progress", "Contacted", "Follow-up", "Negotiation", "Converted", "Closed"];

export default function CustomersScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;

  const [customers, setCustomers] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", company: "", source: "Other", priority: "Medium", notes: "" });
  const [saving, setSaving] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const [custData, empData] = await Promise.all([
        customerAPI.getAll(params),
        adminAPI.getEmployees(),
      ]);
      setCustomers(custData.customers);
      setEmployees(empData.employees);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, statusFilter]);

  useEffect(() => { 
    const delay = setTimeout(() => {
      fetchAll();
    }, 400);
    return () => clearTimeout(delay);
  }, [search, statusFilter]);

  const handleCreate = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      Alert.alert("Error", "Name and phone are required.");
      return;
    }
    setSaving(true);
    try {
      await customerAPI.create(form);
      setShowAddModal(false);
      setForm({ name: "", phone: "", email: "", company: "", source: "Other", priority: "Medium", notes: "" });
      fetchAll();
      Alert.alert("Success", "New lead created successfully.");
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setSaving(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={[styles.card, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }]} 
      onPress={() => router.push({ pathname: "/(admin)/customer-detail", params: { id: item._id } })}
      activeOpacity={0.8}
    >
      <View style={[styles.statusBar, { backgroundColor: STATUS_COLORS[item.status] || "#555" }]} />
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <Text style={[styles.custName, { color: colors.text }]}>{item.name}</Text>
          <View style={[styles.badge, { backgroundColor: (STATUS_COLORS[item.status] || "#555") + "15" }]}>
            <Text style={[styles.badgeText, { color: STATUS_COLORS[item.status] }]}>{item.status}</Text>
          </View>
        </View>
        <Text style={styles.custPhone}>📞 <Text style={{ color: isDark ? "#8888AA" : "#444" }}>{item.phone}</Text></Text>
        {item.company ? <Text style={styles.custCompany}>🏢 <Text style={{ color: isDark ? "#8888AA" : "#444" }}>{item.company}</Text></Text> : null}
        
        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}>
          <Ionicons name={item.assignedTo ? "person-outline" : "alert-circle-outline"} size={12} color={item.assignedTo ? "#7C5CFC" : "#EF4444"} style={{ marginRight: 4 }} />
          <Text style={[styles.custAssigned, { color: item.assignedTo ? "#7C5CFC" : "#EF4444" }]}>
            {item.assignedTo ? item.assignedTo.name : "Unassigned"}
          </Text>
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.src}>🔗 {item.source}</Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Ionicons name="flash-outline" size={12} color={item.priority === "High" ? "#EF4444" : "#F59E0B"} style={{ marginRight: 4 }} />
            <Text style={[styles.priority, {
              color: item.priority === "High" ? "#EF4444" : item.priority === "Medium" ? "#F59E0B" : "#10B981"
            }]}>
              {item.priority}
            </Text>
          </View>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#444" style={{ marginRight: 12 }} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB" }]}>
      <LinearGradient colors={isDark ? ["#1C1C2E", "#0F0F1A"] : ["#F5F5F7", "#FFFFFF"]} style={[styles.header, { borderBottomColor: isDark ? "#2A2A40" : "#EEE" }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#7C5CFC" />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>All Leads</Text>
        <TouchableOpacity onPress={() => setShowAddModal(true)} style={[styles.addBtn, { backgroundColor: "#7C5CFC" }]}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      {/* Search & Filter */}
      <View style={[styles.searchWrapper, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB" }]}>
        <View style={[styles.search, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }]}>
          <Ionicons name="search-outline" size={18} color="#555" style={{ marginRight: 10 }} />
          <TextInput
            style={{ flex: 1, color: colors.text }}
            placeholder="Search leads..."
            placeholderTextColor="#555"
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      <View style={{ height: 50 }}>
        <FlatList
          horizontal showsHorizontalScrollIndicator={false}
          data={STATUS_FILTER_LIST}
          keyExtractor={(s) => s || "all"}
          style={styles.filterRow}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          renderItem={({ item: s }) => (
            <TouchableOpacity
              style={[
                styles.filterChip, 
                statusFilter === s && styles.filterChipActive,
                { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }
              ]}
              onPress={() => setStatusFilter(s)}
            >
              <Text style={[styles.filterText, statusFilter === s && styles.filterTextActive]}>
                {s || "All"}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading && !refreshing ? (
        <ActivityIndicator color="#7C5CFC" size="large" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={customers}
          keyExtractor={(i) => i._id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchAll(); }} tintColor="#7C5CFC" />}
          ListEmptyComponent={
            <View style={{ alignItems: "center", marginTop: 80 }}>
              <Ionicons name="documents-outline" size={60} color="#444" />
              <Text style={styles.empty}>No leads found in database.</Text>
            </View>
          }
        />
      )}

      {/* Add Customer Modal */}
      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={[styles.modal, { backgroundColor: isDark ? "#1C1C2E" : "#FFF" }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <Text style={[styles.modalTitle, { color: colors.text, marginBottom: 0 }]}>New Lead Intake</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close-circle" size={28} color="#EF4444" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {[
                { key: "name", label: "Full Name *", icon: "person-outline" },
                { key: "phone", label: "Phone *", kbType: "phone-pad", icon: "call-outline" },
                { key: "email", label: "Email", kbType: "email-address", icon: "mail-outline" },
                { key: "company", label: "Company Name", icon: "business-outline" },
                { key: "notes", label: "Initial Requirement", multi: true, icon: "document-text-outline" },
              ].map(({ key, label, kbType, multi, icon }: any) => (
                <View key={key} style={{ marginBottom: 16 }}>
                  <Text style={[styles.label, { marginBottom: 6, color: isDark ? "#888" : "#666" }]}>{label}</Text>
                  <View style={[styles.modalInput, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", borderColor: isDark ? "#2A2A40" : "#EEE", flexDirection: "row", alignItems: multi ? "flex-start" : "center" }]}>
                    <Ionicons name={icon} size={18} color="#7C5CFC" style={{ marginRight: 10, marginTop: multi ? 2 : 0 }} />
                    <TextInput
                      style={{ flex: 1, color: colors.text, height: multi ? 80 : "auto", textAlignVertical: multi ? "top" : "center" }}
                      placeholder={`Enter ${label.toLowerCase().replace(" *", "")}`}
                      placeholderTextColor="#555"
                      value={(form as any)[key]}
                      onChangeText={(v: string) => setForm((f) => ({ ...f, [key]: v }))}
                      keyboardType={kbType || "default"}
                      autoCapitalize={kbType === "email-address" ? "none" : "sentences"}
                      multiline={multi}
                    />
                  </View>
                </View>
              ))}

              <View style={styles.modalActions}>
                <TouchableOpacity onPress={handleCreate} style={styles.saveBtn} disabled={saving}>
                  <LinearGradient colors={["#7C5CFC", "#A855F7"]} style={styles.saveBtnGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                    {saving ? <ActivityIndicator color="#fff" /> : (
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <Ionicons name="checkmark-circle" size={20} color="#fff" style={{ marginRight: 8 }} />
                        <Text style={styles.saveText}>Generate Lead</Text>
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: 16,
    flexDirection: "row", alignItems: "center", borderBottomWidth: 1,
  },
  backBtn: { padding: 8, marginRight: 8 },
  title: { flex: 1, fontSize: 20, fontWeight: "800" },
  addBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center", elevation: 4, shadowColor: "#7C5CFC", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 },
  searchWrapper: { paddingHorizontal: 16, paddingVertical: 12 },
  search: {
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: Platform.OS === "ios" ? 12 : 6,
    flexDirection: "row", alignItems: "center", borderWidth: 1,
  },
  filterRow: { 
    maxHeight: 50, 
    marginBottom: 8,
    ...Platform.select({
      web: {
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }
    })
  },
  filterChip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, marginRight: 10,
    borderWidth: 1, justifyContent: "center", height: 40,
  },
  filterChipActive: { backgroundColor: "#7C5CFC", borderColor: "#7C5CFC" },
  filterText: { color: "#8888AA", fontSize: 13, fontWeight: "600" },
  filterTextActive: { color: "#fff" },
  card: {
    borderRadius: 16, marginBottom: 12,
    flexDirection: "row", overflow: "hidden", borderWidth: 1,
    elevation: 2, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4,
  },
  statusBar: { width: 5, alignSelf: "stretch" },
  cardBody: { flex: 1, padding: 16 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  custName: { fontSize: 16, fontWeight: "700" },
  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  custPhone: { color: "#8888AA", fontSize: 13, marginBottom: 4 },
  custCompany: { color: "#8888AA", fontSize: 13, marginBottom: 4 },
  custAssigned: { fontSize: 12, fontWeight: "600" },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#7C5CFC15", paddingTop: 8, marginTop: 10 },
  src: { color: "#666", fontSize: 11, fontWeight: "500" },
  priority: { fontWeight: "700", fontSize: 12, letterSpacing: 0.5 },
  empty: { color: "#8888AA", textAlign: "center", marginTop: 12, fontSize: 15, fontWeight: "500" },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "flex-end" },
  modal: {
    borderTopLeftRadius: 30, borderTopRightRadius: 30,
    padding: 24, paddingBottom: 40, height: "85%",
  },
  modalTitle: { fontSize: 22, fontWeight: "800" },
  modalInput: {
    borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
    borderWidth: 1,
  },
  modalActions: { marginTop: 20 },
  saveBtn: { borderRadius: 16, overflow: "hidden", elevation: 5 },
  saveBtnGrad: { paddingVertical: 18, alignItems: "center" },
  saveText: { color: "#fff", fontWeight: "700", fontSize: 16, letterSpacing: 0.5 },
  label: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
});
