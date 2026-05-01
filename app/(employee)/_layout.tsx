import { Stack } from "expo-router";

export default function EmployeeLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="leads" />
      <Stack.Screen name="lead-detail" />
      <Stack.Screen name="add-followup" />
      <Stack.Screen name="notifications" />
    </Stack>
  );
}
