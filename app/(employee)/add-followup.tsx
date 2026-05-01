import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  Alert, ActivityIndicator, ScrollView, Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { customerAPI } from "../../services/api";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../../context/ThemeContext";
import { Colors } from "../../constants/theme";

const OUTCOMES = ["Called", "No Answer", "Callback Requested", "Meeting Scheduled", "Not Interested", "Other"];

export default function AddFollowUpScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isDark } = useTheme();
  const colors = isDark ? Colors.dark : Colors.light;

  const [note, setNote] = useState("");
  const [outcome, setOutcome] = useState("Called");
  const [nextCallDate, setNextCallDate] = useState("");
  const [nextCallTime, setNextCallTime] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!note.trim()) {
      Alert.alert("Error", "Note is required.");
      return;
    }

    let nextCallAt: string | undefined;
    if (nextCallDate.trim()) {
      let formattedDate = nextCallDate.trim();
      if (formattedDate.split("-")[0].length === 2) {
        formattedDate = `20${formattedDate}`;
      }

      const combined = nextCallTime.trim()
        ? `${formattedDate}T${nextCallTime.trim()}:00`
        : `${formattedDate}T09:00:00`;
      const parsed = new Date(combined);
      if (isNaN(parsed.getTime())) {
        Alert.alert("Invalid Date", "Use format YYYY-MM-DD (e.g. 2026-04-20).");
        return;
      }
      nextCallAt = parsed.toISOString();
    }

    setSaving(true);
    try {
      await customerAPI.addFollowUp(id, { note: note.trim(), outcome, nextCallAt });
      Alert.alert("Success", "Follow-up added!");
      router.back();
    } catch (err: any) {
      Alert.alert("Error", err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB" }]}>
      <LinearGradient colors={isDark ? ["#1C1C2E", "#0F0F1A"] : ["#F9F9FB", "#FFFFFF"]} style={[styles.header, { borderBottomColor: isDark ? "#2A2A40" : "#EEE" }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#7C5CFC" />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Add Follow-up</Text>
      </LinearGradient>

      <ScrollView style={styles.body} contentContainerStyle={{ paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
        {/* Note */}
        <Text style={[styles.label, { color: isDark ? "#8888AA" : "#666" }]}>Interaction Note *</Text>
        <TextInput
          style={[styles.input, styles.textarea, { backgroundColor: isDark ? "#1C1C2E" : "#FFF", color: colors.text, borderColor: isDark ? "#2A2A40" : "#EEE" }]}
          placeholder="What happened during the interaction? Be specific..."
          placeholderTextColor="#555"
          value={note}
          onChangeText={setNote}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
        />

        {/* Outcome */}
        <Text style={[styles.label, { color: isDark ? "#8888AA" : "#666" }]}>Call Outcome</Text>
        <View style={styles.outcomesGrid}>
          {OUTCOMES.map((o) => (
            <TouchableOpacity
              key={o}
              style={[
                styles.outcomeChip, 
                outcome === o && styles.outcomeChipActive,
                { backgroundColor: isDark ? "#1C1C2E" : "#FFF", borderColor: isDark ? "#2A2A40" : "#EEE" }
              ]}
              onPress={() => setOutcome(o)}
            >
              <Text style={[styles.outcomeText, outcome === o && styles.outcomeTextActive]}>{o}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Schedule Next Call */}
        <Text style={[styles.label, { color: isDark ? "#8888AA" : "#666" }]}>Schedule Next Call (optional)</Text>
        <View style={styles.dateRow}>
          <TextInput
            style={[styles.input, { flex: 2, marginRight: 8, backgroundColor: isDark ? "#1C1C2E" : "#FFF", color: colors.text, borderColor: isDark ? "#2A2A40" : "#EEE" }]}
            placeholder="Date (YYYY-MM-DD)"
            placeholderTextColor="#555"
            value={nextCallDate}
            onChangeText={setNextCallDate}
            keyboardType="numeric"
          />
          <TextInput
            style={[styles.input, { flex: 1, backgroundColor: isDark ? "#1C1C2E" : "#FFF", color: colors.text, borderColor: isDark ? "#2A2A40" : "#EEE" }]}
            placeholder="Time (HH:MM)"
            placeholderTextColor="#555"
            value={nextCallTime}
            onChangeText={setNextCallTime}
            keyboardType="numeric"
          />
        </View>
        <Text style={styles.hint}>Example: 2026-04-10 and 10:30</Text>

        {/* Summary Preview */}
        {note.trim() && (
          <View style={[styles.previewCard, { backgroundColor: isDark ? "#1C1A30" : "#F0EEFF", borderColor: "#7C5CFC44" }]}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
              <Ionicons name="chatbubbles-outline" size={18} color="#7C5CFC" style={{ marginRight: 8 }} />
              <Text style={styles.previewTitle}>Preview</Text>
            </View>
            <Text style={[styles.previewNote, { color: isDark ? "#ccc" : "#444" }]}>{note}</Text>
            <Text style={styles.previewMeta}>Outcome: {outcome}</Text>
            {nextCallDate && (
              <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}>
                <Ionicons name="calendar-outline" size={14} color="#F59E0B" style={{ marginRight: 6 }} />
                <Text style={styles.previewMeta}>
                  Next Call: {nextCallDate} {nextCallTime || "09:00"}
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Save Button */}
      <View style={[styles.footer, { backgroundColor: isDark ? "#0F0F1A" : "#F9F9FB", borderTopColor: isDark ? "#2A2A40" : "#EEE" }]}>
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          <LinearGradient colors={["#7C5CFC", "#A855F7"]} style={styles.saveGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Ionicons name="save-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.saveText}>Save Follow-up</Text>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F0F1A" },
  header: {
    paddingTop: 56, paddingBottom: 16, paddingHorizontal: 16,
    flexDirection: "row", alignItems: "center",
    borderBottomWidth: 1, borderBottomColor: "#2A2A40",
  },
  backBtn: { padding: 8, marginRight: 8 },
  backText: { fontSize: 22, color: "#7C5CFC" },
  title: { fontSize: 20, fontWeight: "700", color: "#fff" },
  body: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  label: {
    fontSize: 12, color: "#8888AA", marginTop: 20, marginBottom: 8,
    fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.8,
  },
  input: {
    backgroundColor: "#1C1C2E", borderRadius: 12, padding: 14,
    color: "#fff", fontSize: 15, borderWidth: 1, borderColor: "#2A2A40",
  },
  textarea: { minHeight: 140, textAlignVertical: "top" },
  outcomesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  outcomeChip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, borderWidth: 1,
  },
  outcomeChipActive: { backgroundColor: "#7C5CFC", borderColor: "#7C5CFC" },
  outcomeText: { color: "#8888AA", fontSize: 13, fontWeight: "600" },
  outcomeTextActive: { color: "#fff" },
  dateRow: { flexDirection: "row", alignItems: "center" },
  hint: { color: "#8888AA", fontSize: 11, marginTop: 6, fontWeight: "500" },
  previewCard: {
    borderRadius: 16, padding: 18, marginTop: 24, borderWidth: 1,
  },
  previewTitle: { color: "#7C5CFC", fontWeight: "700", fontSize: 14 },
  previewNote: { fontSize: 14, lineHeight: 22, marginTop: 4, marginBottom: 8 },
  previewMeta: { color: "#8888AA", fontSize: 12 },
  footer: { padding: 20, paddingBottom: Platform.OS === "ios" ? 40 : 30, borderTopWidth: 1 },
  saveBtn: { borderRadius: 16, overflow: "hidden" },
  saveGrad: { paddingVertical: 18, alignItems: "center", justifyContent: "center" },
  saveText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
