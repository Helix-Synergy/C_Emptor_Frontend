import { Stack } from "expo-router";

export default function AdminLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="employees" />
      <Stack.Screen name="customers" />
      <Stack.Screen name="customer-detail" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="reports" />
    </Stack>
  );
}
