import React, { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  RefreshControl, Alert, Modal, TextInput, ActivityIndicator, Switch,
} from "react-native";
import { useRouter } from "expo-router";
import { adminAPI } from "../../services/api";
import { LinearGradient } from "expo-linear-gradient";

interface Employee {
  _id: string;
  name: string;
  email: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
}

export default function EmployeesScreen() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [saving, setSaving] = useState(false);

  const fetchEmployees = useCallback(async () => {
    try {
      const data = await adminAPI.getEmployees();
      setEmployees(data.employees);
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { fetchEmployees(); }, []);

  const handleCreate = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      Alert.alert("Error", "Name, email, and password are required.");
      return;
    }
    setSaving(true);
    try {
      await adminAPI.createEmployee(form);
      setShowModal(false);
      setForm({ name: "", email: "", password: "", phone: "" });
      fetchEmployees();
      Alert.alert("Success", "Employee created successfully.");
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (emp: Employee) => {
    try {
      await adminAPI.updateEmployee(emp._id, { isActive: !emp.isActive });
      fetchEmployees();
    } catch (err: any) {
      Alert.alert("Error", err.message);
    }
  };

  const renderItem = ({ item }: { item: Employee }) => (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <View style={[styles.avatar, { backgroundColor: item.isActive ? "#7C5CFC" : "#444" }]}>
          <Text style={styles.avatarText}>{item.name[0]?.toUpperCase()}</Text>
        </View>
        <View>
          <Text style={styles.empName}>{item.name}</Text>
          <Text style={styles.empEmail}>{item.email}</Text>
          {item.phone ? <Text style={styles.empPhone}>📞 {item.phone}</Text> : null}
        </View>
      </View>
      <View style={styles.cardRight}>
        <Switch
          value={item.isActive}
          onValueChange={() => toggleActive(item)}
          trackColor={{ false: "#444", true: "#7C5CFC" }}
          thumbColor="#fff"
        />
        <Text style={[styles.activeBadge, { color: item.isActive ? "#10B981" : "#EF4444" }]}>
          {item.isActive ? "Active" : "Inactive"}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#1C1C2E", "#0F0F1A"]} style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Employees</Text>
        <TouchableOpacity onPress={() => setShowModal(true)} style={styles.addBtn}>
          <Text style={styles.addText}>＋</Text>
        </TouchableOpacity>
      </LinearGradient>

      {loading ? (
        <ActivityIndicator color="#7C5CFC" size="large" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={employees}
          keyExtractor={(i) => i._id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchEmployees(); }} tintColor="#7C5CFC" />}
          ListEmptyComponent={<Text style={styles.empty}>No employees yet. Add one!</Text>}
        />
      )}

      {/* Add Employee Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Add Employee</Text>
            {["name", "email", "phone"].map((field) => (
              <TextInput
                key={field}
                style={styles.input}
                placeholder={field.charAt(0).toUpperCase() + field.slice(1)}
                placeholderTextColor="#555"
                color="#fff"
                value={(form as any)[field]}
                onChangeText={(v) => setForm((f) => ({ ...f, [field]: v }))}
                keyboardType={field === "email" ? "email-address" : field === "phone" ? "phone-pad" : "default"}
                autoCapitalize={field === "email" ? "none" : "words"}
              />
            ))}
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#555"
              color="#fff"
              secureTextEntry
              value={form.password}
              onChangeText={(v) => setForm((f) => ({ ...f, password: v }))}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setShowModal(false)} style={styles.cancelBtn}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleCreate} style={styles.saveBtn} disabled={saving}>
                <LinearGradient colors={["#7C5CFC", "#A855F7"]} style={styles.saveBtnGrad}>
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Create</Text>}
                </LinearGradient>
              </TouchableOpacity>
            </View>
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
  addBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: "#7C5CFC",
    justifyContent: "center", alignItems: "center",
  },
  addText: { fontSize: 20, color: "#fff", lineHeight: 22 },
  card: {
    backgroundColor: "#1C1C2E", borderRadius: 16, padding: 16, marginBottom: 12,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    borderWidth: 1, borderColor: "#2A2A40",
  },
  cardLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  avatar: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center", marginRight: 12 },
  avatarText: { color: "#fff", fontWeight: "700", fontSize: 18 },
  empName: { color: "#fff", fontWeight: "700", fontSize: 15 },
  empEmail: { color: "#8888AA", fontSize: 12, marginTop: 2 },
  empPhone: { color: "#8888AA", fontSize: 12, marginTop: 2 },
  cardRight: { alignItems: "center" },
  activeBadge: { fontSize: 10, fontWeight: "700", marginTop: 4 },
  empty: { color: "#555", textAlign: "center", marginTop: 60, fontSize: 15 },
  // Modal
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modal: {
    backgroundColor: "#1C1C2E", borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 40,
  },
  modalTitle: { fontSize: 20, fontWeight: "700", color: "#fff", marginBottom: 20 },
  input: {
    backgroundColor: "#0F0F1A", borderRadius: 12, padding: 14, color: "#fff",
    fontSize: 15, borderWidth: 1, borderColor: "#2A2A40", marginBottom: 12,
  },
  modalActions: { flexDirection: "row", gap: 12, marginTop: 8 },
  cancelBtn: { flex: 1, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: "#2A2A40", alignItems: "center" },
  cancelText: { color: "#ccc", fontWeight: "600" },
  saveBtn: { flex: 1, borderRadius: 12, overflow: "hidden" },
  saveBtnGrad: { padding: 16, alignItems: "center" },
  saveText: { color: "#fff", fontWeight: "700" },
});
