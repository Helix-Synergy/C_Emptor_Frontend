import React, { useState, useRef, useEffect } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
  Animated, Dimensions, Image,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useTheme } from "../context/ThemeContext";
import { Colors } from "../constants/theme";
import { Ionicons } from "@expo/vector-icons"; // ✅ already in Expo — no install needed

const { width } = Dimensions.get("window");

// ─── Toast Types ────────────────────────────────────────────────
type ToastType = "success" | "error" | "warning" | "info";

interface ToastConfig {
  type: ToastType;
  title: string;
  message: string;
}

const TOAST_ICONS: Record<ToastType, keyof typeof Ionicons.glyphMap> = {
  success: "checkmark-circle",
  error: "close-circle",
  warning: "warning",
  info: "information-circle",
};

const TOAST_COLORS: Record<ToastType, { bg: string; border: string; icon: string }> = {
  success: { bg: "#0D2E1A", border: "#22C55E", icon: "#22C55E" },
  error: { bg: "#2E0D0D", border: "#EF4444", icon: "#EF4444" },
  warning: { bg: "#2E1F0D", border: "#F59E0B", icon: "#F59E0B" },
  info: { bg: "#0D1A2E", border: "#3B82F6", icon: "#3B82F6" },
};

// ─── Toast Component ─────────────────────────────────────────────
function Toast({ config, onHide }: { config: ToastConfig | null; onHide: () => void }) {
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!config) return;

    // Slide in
    Animated.parallel([
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true, damping: 15, stiffness: 150 }),
      Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
    ]).start();

    // Auto-dismiss after 3.5s
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(translateY, { toValue: -120, duration: 300, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start(onHide);
    }, 3500);

    return () => clearTimeout(timer);
  }, [config]);

  if (!config) return null;

  const colors = TOAST_COLORS[config.type];

  return (
    <Animated.View
      style={[
        styles.toast,
        { transform: [{ translateY }], opacity, backgroundColor: colors.bg, borderColor: colors.border },
      ]}
    >
      <Ionicons name={TOAST_ICONS[config.type]} size={26} color={colors.icon} style={{ marginRight: 12 }} />
      <View style={{ flex: 1 }}>
        <Text style={styles.toastTitle}>{config.title}</Text>
        <Text style={styles.toastMessage}>{config.message}</Text>
      </View>
      <TouchableOpacity onPress={onHide} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Ionicons name="close" size={18} color="#666" />
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────
export default function LoginScreen() {
  const { login, register } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const router = useRouter();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("employee");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  // Toast state
  const [toast, setToast] = useState<ToastConfig | null>(null);

  const colors = isDark ? Colors.dark : Colors.light;

  const showToast = (config: ToastConfig) => {
    setToast(null);                            // reset first for re-trigger
    setTimeout(() => setToast(config), 50);
  };

  const handleSubmit = async () => {
    // ── Validation toasts ──────────────────────────────────────
    if (!email.trim()) {
      return showToast({ type: "warning", title: "Email Required", message: "Please enter your email address." });
    }
    if (!password.trim()) {
      return showToast({ type: "warning", title: "Password Required", message: "Please enter your password." });
    }
    if (!isLogin && !name.trim()) {
      return showToast({ type: "warning", title: "Name Required", message: "Please enter your full name." });
    }
    if (!isLogin && password.length < 6) {
      return showToast({ type: "warning", title: "Weak Password", message: "Password must be at least 6 characters." });
    }

    setLoading(true);
    try {
      if (isLogin) {
        await login(email.trim(), password);
        showToast({ type: "success", title: "Welcome Back!", message: "Signed in successfully." });
      } else {
        await register({ name: name.trim(), email: email.trim(), password, phone: phone.trim(), role } as any);
        showToast({ type: "success", title: "Account Created!", message: "Please sign in with your new account." });
        setTimeout(() => { setIsLogin(true); setPassword(""); }, 1800);
      }
    } catch (err: any) {
      // ── Map common errors to friendly messages ──────────────
      const msg: string = err?.message || "";

      if (msg.toLowerCase().includes("invalid credentials") || msg.toLowerCase().includes("wrong password")) {
        showToast({ type: "error", title: "Wrong Credentials", message: "Email or password is incorrect." });
      } else if (msg.toLowerCase().includes("not found") || msg.toLowerCase().includes("no user")) {
        showToast({ type: "error", title: "Account Not Found", message: "No account with this email exists." });
      } else if (msg.toLowerCase().includes("already exists") || msg.toLowerCase().includes("duplicate")) {
        showToast({ type: "error", title: "Email Taken", message: "An account with this email already exists." });
      } else if (msg.toLowerCase().includes("network") || msg.toLowerCase().includes("fetch")) {
        showToast({ type: "error", title: "Network Error", message: "Check your connection and try again." });
      } else if (msg.toLowerCase().includes("inactive") || msg.toLowerCase().includes("disabled")) {
        showToast({ type: "error", title: "Account Disabled", message: "Contact your admin to reactivate." });
      } else {
        showToast({ type: "error", title: isLogin ? "Login Failed" : "Signup Failed", message: msg || "Something went wrong." });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={isDark ? ["#0F0F1A", "#1A1030", "#0F0F1A"] : ["#F5F5F7", "#FFFFFF", "#F5F5F7"]}
      style={styles.container}
    >
      {/* ── Toast ── */}
      <Toast config={toast} onHide={() => setToast(null)} />

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.inner}>

        {/* Theme Toggle */}
        <TouchableOpacity style={styles.themeToggle} onPress={toggleTheme}>
          <Ionicons name={isDark ? "sunny" : "moon"} size={20} color="#7C5CFC" />
        </TouchableOpacity>

        {/* Brand */}
        <View style={styles.brand}>
          <View style={[styles.logoContainer, !isDark && styles.logoContainerLight]}>
            <Image
              source={require("../assets/images/logo.png")}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <Text style={[styles.appName, { color: colors.text }]}>C-Emptor</Text>
          <Text style={styles.tagline}>CRM That Closes Deals</Text>
        </View>

        {/* Card */}
        <View style={[styles.card, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#E5E5E5" }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{isLogin ? "Welcome Back" : "Join C-Emptor"}</Text>
          <Text style={styles.cardSub}>{isLogin ? "Login to your account" : "Create your account to get started"}</Text>

          {!isLogin && (
            <View style={styles.inputWrapper}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={[styles.input, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", color: colors.text, borderColor: isDark ? "#2A2A40" : "#E5E5E5" }]}
                placeholder="John Doe"
                placeholderTextColor={isDark ? "#555" : "#AAA"}
                value={name}
                onChangeText={setName}
              />
            </View>
          )}

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={[styles.input, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", color: colors.text, borderColor: isDark ? "#2A2A40" : "#E5E5E5" }]}
              placeholder="you@company.com"
              placeholderTextColor={isDark ? "#555" : "#AAA"}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          {!isLogin && (
            <View style={styles.inputWrapper}>
              <Text style={styles.label}>Phone (Optional)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", color: colors.text, borderColor: isDark ? "#2A2A40" : "#E5E5E5" }]}
                placeholder="+1 234 567 890"
                placeholderTextColor={isDark ? "#555" : "#AAA"}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />
            </View>
          )}

          {/* Password with professional eye icon */}
          <View style={styles.inputWrapper}>
            <Text style={styles.label}>Password</Text>
            <View style={[
              styles.passRow,
              { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", borderColor: isDark ? "#2A2A40" : "#E5E5E5" }
            ]}>
              <TextInput
                style={[styles.passInput, { color: colors.text }]}
                placeholder="••••••••"
                placeholderTextColor={isDark ? "#555" : "#AAA"}
                secureTextEntry={!showPass}
                value={password}
                onChangeText={setPassword}
              />
              {/* ✅ Professional eye icon — replaces emoji */}
              <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                <Ionicons
                  name={showPass ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={isDark ? "#555" : "#AAA"}
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.85}
          >
            <LinearGradient colors={["#7C5CFC", "#A855F7"]} style={styles.gradient}>
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.loginBtnText}>{isLogin ? "Sign In" : "Create Account"}</Text>
              }
            </LinearGradient>
          </TouchableOpacity>

          {!isLogin && (
            <View style={[styles.inputWrapper, { marginTop: 16 }]}>
              <Text style={styles.label}>Role</Text>
              <View style={styles.roleRow}>
                {["employee", "admin"].map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[styles.roleBtn, role === r && styles.roleBtnActive]}
                    onPress={() => setRole(r)}
                  >
                    <Ionicons
                      name={r === "admin" ? "shield-checkmark-outline" : "person-outline"}
                      size={14}
                      color={role === r ? "#fff" : "#8888AA"}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.roleBtnText, role === r && styles.roleBtnTextActive]}>
                      {r.charAt(0).toUpperCase() + r.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <TouchableOpacity style={styles.toggleBtn} onPress={() => setIsLogin(!isLogin)} disabled={loading}>
            <Text style={styles.toggleText}>
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <Text style={styles.toggleLink}>{isLogin ? "Sign Up" : "Sign In"}</Text>
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.footer, { color: isDark ? "#444" : "#AAA" }]}>© 2026 C-Emptor All rights reserved.</Text>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, justifyContent: "center", paddingHorizontal: 24 },

  // ── Toast ──────────────────────────────────────────────────────
  toast: {
    position: "absolute", top: 52, left: 16, right: 16, zIndex: 999,
    flexDirection: "row", alignItems: "center",
    borderWidth: 1, borderRadius: 14, padding: 14,
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 10,
  },
  toastTitle: { color: "#fff", fontWeight: "700", fontSize: 14, marginBottom: 2 },
  toastMessage: { color: "#AAA", fontSize: 12, lineHeight: 16 },

  // ── Header ─────────────────────────────────────────────────────
  themeToggle: {
    position: "absolute", top: 50, right: 24,
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "rgba(124, 92, 252, 0.1)",
    justifyContent: "center", alignItems: "center", zIndex: 10,
  },

  // ── Brand ──────────────────────────────────────────────────────
  brand: { alignItems: "center", marginBottom: 32 },
  logoContainer: {
    width: 100, height: 100,
    justifyContent: "center",
    alignItems: "center", marginBottom: 8,
  },
  logoContainerLight: {},
  logoImage: { width: 100, height: 100 },
  appName: { fontSize: 28, fontWeight: "800", letterSpacing: 0.5, marginTop: 4 },
  tagline: { fontSize: 13, color: "#8888AA", marginTop: 2 },

  // ── Card ───────────────────────────────────────────────────────
  card: {
    borderRadius: 20, padding: 24, elevation: 10,
    borderWidth: 1,
  },
  cardTitle: { fontSize: 22, fontWeight: "700", marginBottom: 4 },
  cardSub: { fontSize: 13, color: "#8888AA", marginBottom: 24 },

  // ── Inputs ─────────────────────────────────────────────────────
  inputWrapper: { marginBottom: 16 },
  label: {
    fontSize: 12, color: "#8888AA", marginBottom: 6,
    fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.8,
  },
  input: {
    borderRadius: 12, padding: 14,
    fontSize: 15, borderWidth: 1,
  },

  // ── Password row ───────────────────────────────────────────────
  passRow: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 12, borderWidth: 1,
  },
  passInput: { flex: 1, padding: 14, fontSize: 15 },
  eyeBtn: { paddingHorizontal: 14, paddingVertical: 14 },

  // ── Submit ─────────────────────────────────────────────────────
  loginBtn: { marginTop: 8, borderRadius: 14, overflow: "hidden" },
  loginBtnDisabled: { opacity: 0.6 },
  gradient: { paddingVertical: 16, alignItems: "center", borderRadius: 14 },
  loginBtnText: { color: "#fff", fontSize: 16, fontWeight: "700", letterSpacing: 0.5 },

  // ── Role ───────────────────────────────────────────────────────
  roleRow: { flexDirection: "row", gap: 10, marginTop: 4 },
  roleBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: "#2A2A40", alignItems: "center", flexDirection: "row", justifyContent: "center" },
  roleBtnActive: { backgroundColor: "#7C5CFC", borderColor: "#7C5CFC" },
  roleBtnText: { color: "#8888AA", fontWeight: "600", fontSize: 13 },
  roleBtnTextActive: { color: "#fff" },

  // ── Footer ─────────────────────────────────────────────────────
  toggleBtn: { marginTop: 16, alignItems: "center" },
  toggleText: { color: "#8888AA", fontSize: 14 },
  toggleLink: { color: "#7C5CFC", fontWeight: "700" },
  footer: { textAlign: "center", fontSize: 12, marginTop: 24 },
});