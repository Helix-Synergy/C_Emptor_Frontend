import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  RefreshControl, ActivityIndicator, Alert, TextInput, Platform, ScrollView
} from "react-native";
import { useRouter } from "expo-router";
import { customerAPI } from "../../services/api";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";
import { Colors } from "../../constants/theme";
import { useAuth } from "../../context/AuthContext";
import { Modal } from "react-native";

const STATUS_COLORS: Record<string, string> = {
  New: "#7C5CFC", Contacted: "#3B82F6", "Follow-up": "#F59E0B",
  Negotiation: "#EC4899", "In Progress": "#3B82F6", Converted: "#10B981", 
  "Not Interested": "#EF4444", Invalid: "#6B7280", Closed: "#8B5CF6",
};

const STATUS_FILTER_LIST = ["", "New", "In Progress", "Contacted", "Follow-up", "Negotiation", "Converted", "Closed"];

export default function LeadsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;

  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  
  // Add Lead Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", company: "", source: "Other", priority: "Medium", notes: "" });
  const [saving, setSaving] = useState(false);

  const fetchLeads = useCallback(async () => {
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const data = await customerAPI.getAll(params);
      setLeads(data.customers);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, statusFilter]);

  useEffect(() => { 
    const delay = setTimeout(() => {
      fetchLeads();
    }, 300);
    return () => clearTimeout(delay);
  }, [search, statusFilter]);

  const handleCreate = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      Alert.alert("Error", "Name and phone are required.");
      return;
    }
    setSaving(true);
    try {
      await customerAPI.create({ ...form, assignedTo: user?._id });
      setShowAddModal(false);
      setForm({ name: "", phone: "", email: "", company: "", source: "Other", priority: "Medium", notes: "" });
      fetchLeads();
      Alert.alert("Success", "New lead added and assigned to you.");
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setSaving(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }]}
      onPress={() => router.push({ pathname: "/(employee)/lead-detail", params: { id: item._id } })}
      activeOpacity={0.8}
    >
      <View style={[styles.strip, { backgroundColor: STATUS_COLORS[item.status] || "#555" }]} />
      <View style={styles.body}>
        <View style={styles.cardTop}>
          <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
          <View style={[styles.badge, { backgroundColor: (STATUS_COLORS[item.status] || "#555") + "15" }]}>
            <Text style={[styles.badgeText, { color: STATUS_COLORS[item.status] }]}>{item.status}</Text>
          </View>
        </View>
        <Text style={styles.phone}>📞 <Text style={{ color: isDark ? "#8888AA" : "#444" }}>{item.phone}</Text></Text>
        {item.company ? <Text style={styles.company}>🏢 <Text style={{ color: isDark ? "#8888AA" : "#444" }}>{item.company}</Text></Text> : null}
        <View style={styles.footer}>
          <Text style={styles.source}>🔗 {item.source}</Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Ionicons name="flash-outline" size={12} color={item.priority === "High" ? "#EF4444" : "#F59E0B"} style={{ marginRight: 4 }} />
            <Text style={[styles.priority, {
              color: item.priority === "High" ? "#EF4444" : item.priority === "Medium" ? "#F59E0B" : "#10B981"
            }]}>{item.priority}</Text>
          </View>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#444" style={{ marginRight: 12 }} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB" }]}>
      <LinearGradient colors={isDark ? ["#1C1C2E", "#0F0F1A"] : ["#F5F5F7", "#FFFFFF"]} style={[styles.header, { borderBottomColor: isDark ? "#2A2A40" : "#EEE" }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#7C5CFC" />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>My Leads</Text>
        <TouchableOpacity onPress={() => setShowAddModal(true)} style={[styles.addBtn, { backgroundColor: "#7C5CFC" }]}>
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      {/* Search & Filter */}
      <View style={[styles.searchWrap, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB" }]}>
        <View style={[styles.search, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }]}>
          <Ionicons name="search-outline" size={18} color="#555" style={{ marginRight: 10 }} />
          <TextInput
            style={{ flex: 1, color: colors.text }}
            placeholder="Search name, phone, email..."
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
                styles.chip, 
                statusFilter === s && styles.chipActive,
                { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }
              ]}
              onPress={() => setStatusFilter(s)}
            >
              <Text style={[styles.chipText, statusFilter === s && styles.chipTextActive]}>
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
          data={leads}
          keyExtractor={(i) => i._id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchLeads(); }} tintColor="#7C5CFC" />}
          ListEmptyComponent={
            <View style={{ alignItems: "center", marginTop: 80 }}>
              <Ionicons name="file-tray-outline" size={60} color="#444" />
              <Text style={styles.empty}>No leads found for this criteria.</Text>
            </View>
          }
        />
      )}

      <Modal visible={showAddModal} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={[styles.modal, { backgroundColor: isDark ? "#1C1C2E" : "#FFF" }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <Text style={[styles.modalTitle, { color: colors.text, marginBottom: 0 }]}>Add New Lead</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close-circle" size={28} color="#FF5252" />
              </TouchableOpacity>
            </View>
            
            <ScrollView showsVerticalScrollIndicator={false}>
              {[
                { key: "name", label: "Full Name *", icon: "person-outline" },
                { key: "phone", label: "Phone *", kbType: "phone-pad", icon: "call-outline" },
                { key: "email", label: "Email", kbType: "email-address", icon: "mail-outline" },
                { key: "company", label: "Company", icon: "business-outline" },
                { key: "notes", label: "Initial Notes", multi: true, icon: "create-outline" },
              ].map(({ key, label, kbType, multi, icon }: any) => (
                <View key={key} style={{ marginBottom: 14 }}>
                  <Text style={[styles.label, { marginTop: 0, marginBottom: 6, color: isDark ? "#888" : "#666" }]}>{label}</Text>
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
                        <Ionicons name="checkmark-done" size={20} color="#fff" style={{ marginRight: 8 }} />
                        <Text style={styles.saveText}>Create Lead</Text>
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
  container: { flex: 1, backgroundColor: "#0F0F1A" },
  header: {
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: 16,
    flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#2A2A40",
  },
  backBtn: { padding: 8, marginRight: 8 },
  backText: { fontSize: 22, color: "#7C5CFC" },
  title: { flex: 1, fontSize: 20, fontWeight: "700", color: "#fff" },
  count: {
    backgroundColor: "#7C5CFC", color: "#fff", fontSize: 12, fontWeight: "700",
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 12 },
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
  chip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, marginRight: 10,
    borderWidth: 1, justifyContent: "center", height: 40,
  },
  chipActive: { backgroundColor: "#7C5CFC", borderColor: "#7C5CFC" },
  chipText: { color: "#8888AA", fontSize: 13, fontWeight: "600" },
  chipTextActive: { color: "#fff" },
  card: {
    borderRadius: 16, flexDirection: "row",
    alignItems: "center", marginBottom: 12, overflow: "hidden",
    borderWidth: 1, elevation: 2, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4,
  },
  strip: { width: 5, alignSelf: "stretch" },
  body: { flex: 1, padding: 16 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  name: { fontSize: 16, fontWeight: "700" },
  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  phone: { color: "#8888AA", fontSize: 13, marginBottom: 4 },
  company: { color: "#8888AA", fontSize: 13, marginBottom: 6 },
  footer: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#7C5CFC15", paddingTop: 8 },
  source: { color: "#666", fontSize: 11, fontWeight: "500" },
  priority: { fontWeight: "700", fontSize: 12, letterSpacing: 0.5 },
  chevron: { paddingRight: 12 },
  empty: { color: "#8888AA", textAlign: "center", marginTop: 12, fontSize: 15, fontWeight: "500" },
  addBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center", elevation: 4, shadowColor: "#7C5CFC", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 6 },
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
