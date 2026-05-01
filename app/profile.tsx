import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, ScrollView, Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../context/AuthContext";
import { authAPI } from "../services/api";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../context/ThemeContext";
import { Colors } from "../constants/theme";
import { Ionicons } from "@expo/vector-icons";

export default function ProfileScreen() {
  const { user, updateUser, logout } = useAuth();
  const { isDark } = useTheme();
  const router = useRouter();
  const colors = isDark ? Colors.dark : Colors.light;

  // ... rest of the logic ...
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);

  // Password Change State
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPass, setChangingPass] = useState(false);

  const handleUpdateProfile = async () => {
    if (!name.trim()) return Alert.alert("Error", "Name is required.");
    setSaving(true);
    try {
      await updateUser({ name: name.trim(), phone: phone.trim() });
      Alert.alert("Success", "Profile updated successfully!");
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword) return Alert.alert("Error", "All password fields are required.");
    if (newPassword !== confirmPassword) return Alert.alert("Error", "Passwords do not match.");
    if (newPassword.length < 6) return Alert.alert("Error", "New password must be at least 6 characters.");

    setChangingPass(true);
    try {
      await authAPI.changePassword(oldPassword, newPassword);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      Alert.alert("Success", "Password changed successfully!");
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setChangingPass(false);
    }
  };

  const handleLogout = async () => {
    let shouldLogout = false;
    
    if (Platform.OS === "web") {
      shouldLogout = window.confirm("Are you sure you want to sign out?");
    } else {
      shouldLogout = await new Promise((resolve) => {
        Alert.alert(
          "Logout",
          "Are you sure you want to sign out?",
          [
            { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
            { text: "Logout", style: "destructive", onPress: () => resolve(true) },
          ],
          { cancelable: true }
        );
      });
    }

    if (shouldLogout) {
      try {
        await logout();
        // Force navigate just in case RootGuard is slow
        router.replace("/login");
      } catch (err) {
        console.error("Logout error:", err);
      }
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient 
        colors={isDark ? ["#1C1C2E", "#0F0F1A"] : ["#FFFFFF", "#F5F5F7"]} 
        style={[styles.header, { borderBottomColor: isDark ? "#2A2A40" : "#EEE" }]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#7C5CFC" />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Account Settings</Text>
      </LinearGradient>

      <ScrollView 
        style={styles.body} 
        contentContainerStyle={{ paddingBottom: 150 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Info */}
        <Text style={styles.sectionTitle}>Profile Information</Text>
        <View style={[styles.card, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }]}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={[styles.input, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", color: colors.text, borderColor: isDark ? "#2A2A40" : "#EEE" }]}
            value={name}
            onChangeText={setName}
            placeholder="Your Name"
            placeholderTextColor={isDark ? "#555" : "#AAA"}
          />

          <Text style={styles.label}>Email Address (Login)</Text>
          <TextInput
            style={[styles.input, { opacity: 0.6, backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", color: colors.text, borderColor: isDark ? "#2A2A40" : "#EEE" }]}
            value={user?.email}
            editable={false}
          />

          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={[styles.input, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", color: colors.text, borderColor: isDark ? "#2A2A40" : "#EEE" }]}
            value={phone}
            onChangeText={setPhone}
            placeholder="9876543210"
            placeholderTextColor={isDark ? "#555" : "#AAA"}
            keyboardType="phone-pad"
          />

          <TouchableOpacity style={styles.saveBtn} onPress={handleUpdateProfile} disabled={saving}>
            <LinearGradient colors={["#7C5CFC", "#A855F7"]} style={styles.btnGrad}>
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Update Profile</Text>}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Password Change */}
        <Text style={styles.sectionTitle}>Security</Text>
        <View style={[styles.card, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }]}>
          <Text style={styles.label}>Current Password</Text>
          <TextInput
            style={[styles.input, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", color: colors.text, borderColor: isDark ? "#2A2A40" : "#EEE" }]}
            value={oldPassword}
            onChangeText={setOldPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor={isDark ? "#555" : "#AAA"}
          />

          <Text style={styles.label}>New Password</Text>
          <TextInput
            style={[styles.input, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", color: colors.text, borderColor: isDark ? "#2A2A40" : "#EEE" }]}
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor={isDark ? "#555" : "#AAA"}
          />

          <Text style={styles.label}>Confirm New Password</Text>
          <TextInput
            style={[styles.input, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", color: colors.text, borderColor: isDark ? "#2A2A40" : "#EEE" }]}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor={isDark ? "#555" : "#AAA"}
          />

          <TouchableOpacity style={styles.saveBtn} onPress={handleChangePassword} disabled={changingPass}>
            <LinearGradient colors={["#3B82F6", "#2563EB"]} style={styles.btnGrad}>
              {changingPass ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Change Password</Text>}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Danger Zone */}
        <View style={{ marginTop: 20 }}>
          <TouchableOpacity 
            style={[styles.logoutZone, { backgroundColor: isDark ? "#1C1111" : "#FFF5F5", borderColor: "#EF444466" }]} 
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Ionicons name="log-out-outline" size={20} color="#EF4444" style={{ marginRight: 8 }} />
              <Text style={styles.logoutZoneText}>Logout from Account</Text>
            </View>
          </TouchableOpacity>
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
  title: { fontSize: 20, fontWeight: "700", color: "#fff" },
  body: { flex: 1, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 13, fontWeight: "700", color: "#8888AA", marginTop: 24, marginBottom: 12, textTransform: "uppercase", letterSpacing: 1 },
  card: {
    backgroundColor: "#1C1C2E", borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: "#2A2A40",
  },
  label: { fontSize: 12, color: "#8888AA", marginBottom: 6, fontWeight: "600" },
  input: {
    backgroundColor: "#0F0F1A", borderRadius: 12, padding: 14,
    color: "#fff", fontSize: 15, borderWidth: 1, borderColor: "#2A2A40", marginBottom: 16,
  },
  saveBtn: { borderRadius: 12, overflow: "hidden", marginTop: 4 },
  btnGrad: { paddingVertical: 14, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  logoutZone: {
    marginTop: 40, padding: 16, borderRadius: 16,
    borderWidth: 1, borderColor: "#EF444444", backgroundColor: "#1C1111",
    alignItems: "center",
  },
  logoutZoneText: { color: "#EF4444", fontWeight: "700", fontSize: 15 },
});
