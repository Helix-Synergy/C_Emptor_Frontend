import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View, ActivityIndicator, Image } from "react-native";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { ThemeProvider, useTheme } from "../context/ThemeContext";

function RootGuard() {
  const { user, loading } = useAuth();
  const { isDark } = useTheme();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;

    const rootSegment = segments[0];
    const inLogin = rootSegment === "login";
    const inAdmin = rootSegment === "(admin)";
    const inEmployee = rootSegment === "(employee)";

    if (!user) {
      // If not logged in and not already on login screen, redirect to login
      if (!inLogin) {
        router.replace("/login");
      }
    } else {
      // If logged in:
      if (inLogin) {
        // 1. Move away from login screen
        router.replace(user.role === "admin" ? "/(admin)/dashboard" : "/(employee)/dashboard");
      } else if (user.role === "admin" && inEmployee) {
        // 2. Admin should not be in employee routes
        router.replace("/(admin)/dashboard");
      } else if (user.role !== "admin" && inAdmin) {
        // 3. Employees/Sales should not be in admin routes
        router.replace("/(employee)/dashboard");
      }
    }
  }, [user, loading, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: isDark ? "#0F0F1A" : "#F5F5F7" }}>
        <Image 
          source={require("../assets/images/logo.png")} 
          style={{ width: 120, height: 120, marginBottom: 24 }}
          resizeMode="contain"
        />
        <ActivityIndicator size="large" color="#7C5CFC" />
      </View>
    );
  }
  return null;
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RootGuard />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="(admin)" options={{ headerShown: false }} />
          <Stack.Screen name="(employee)" options={{ headerShown: false }} />
        </Stack>
        <StatusBar style="auto" />
      </AuthProvider>
    </ThemeProvider>
  );
}
