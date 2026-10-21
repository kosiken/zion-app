import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, Switch, ScrollView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { colors, radius } from "../src/theme";
import { Card, Button } from "../src/components/ui";
import { getJSON, setJSON, KEYS } from "../src/lib/storage";
import { rescheduleAll, sendTestNotification } from "../src/lib/notify";
import type { ComponentProps } from "react";
import type { Reminder, Settings } from "../src/types";

const DEFAULT_REMINDERS: Reminder[] = [
  { id: "morning-devotion", title: "Morning Devotion Prayer", body: "Start your day with Jesus — join us live.", hour: 6, minute: 0, enabled: true, prayer: true },
  { id: "morning-prayer", title: "Personal Prayer", body: "Begin the day in His presence.", hour: 6, minute: 30, enabled: true, prayer: true },
  { id: "bible-study", title: "Bible Study", body: "Open the Word and feed your spirit.", hour: 19, minute: 0, enabled: true },
  { id: "evening-prayer", title: "Evening Prayer", body: "End the day giving thanks.", hour: 21, minute: 30, enabled: false, prayer: true },
];

function fmt(h: number, m: number): string {
  const am = h < 12;
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${am ? "AM" : "PM"}`;
}

export default function Reminders() {
  const router = useRouter();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [picker, setPicker] = useState<string | null>(null); // id of reminder being edited
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const s = (await getJSON(KEYS.settings)) || {};
      if (!s.reminders) s.reminders = DEFAULT_REMINDERS;
      if (s.devotional === undefined) s.devotional = true;
      if (s.verses === undefined) s.verses = true;
      setSettings(s);
    })();
  }, []);

  const persist = async (next: Settings) => {
    setSettings(next);
    await setJSON(KEYS.settings, next);
    await rescheduleAll();
  };

  const toggleTop = (key: "devotional" | "verses") => {
    if (!settings) return;
    persist({ ...settings, [key]: !settings[key] });
  };

  const toggleReminder = (id: string) => {
    if (!settings) return;
    const reminders = (settings.reminders ?? []).map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
    persist({ ...settings, reminders });
  };

  const onTime = (id: string, _event: DateTimePickerEvent, date?: Date) => {
    setPicker(null);
    if (!date || !settings) return;
    const reminders = (settings.reminders ?? []).map((r) =>
      r.id === id ? { ...r, hour: date.getHours(), minute: date.getMinutes() } : r
    );
    persist({ ...settings, reminders });
  };

  if (!settings) return <View style={{ flex: 1, backgroundColor: colors.pine }} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#1C2E23", colors.pine]} style={styles.header}>
          <SafeAreaView edges={["top"]}>
            <Pressable onPress={() => router.back()} style={styles.back}>
              <MaterialCommunityIcons name="chevron-left" size={26} color={colors.cream} />
            </Pressable>
            <Text className="text-eyebrow font-body-medium uppercase text-accent">Reminders & Alarms</Text>
            <Text className="mt-md text-title font-display text-primary">Never miss time{"\n"}with Him.</Text>
          </SafeAreaView>
        </LinearGradient>

        <View style={{ padding: 20 }}>
          {/* Core toggles */}
          <Card style={{ marginBottom: 14 }}>
            <ToggleRow
              icon="weather-sunset-up"
              title="Dear Christlike at 6:00 AM"
              sub="A daily nudge to start your day with Jesus"
              value={settings.devotional}
              onValueChange={() => toggleTop("devotional")}
            />
            <View style={styles.divider} />
            <ToggleRow
              icon="message-text"
              title="Scripture pop-ups"
              sub="Short verses to stir you up through the day"
              value={settings.verses}
              onValueChange={() => toggleTop("verses")}
            />
          </Card>

          <Text className="mb-xl mt-md text-eyebrow font-body-medium uppercase text-accent">Prayer & study alarms</Text>
          {(settings.reminders ?? []).map((r) => (
            <Card key={r.id} style={{ marginBottom: 12 }}>
              <View style={styles.remRow}>
                <View style={styles.remIcon}>
                  <MaterialCommunityIcons name={r.prayer ? "hands-pray" : "bell-ring"} size={20} color={colors.sand} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text className="text-label font-body-medium text-primary">{r.title}</Text>
                    {r.prayer ? (
                      <View style={styles.prayerTag}>
                        <MaterialCommunityIcons name="video" size={11} color={colors.sand} />
                        <Text className="font-body-medium text-[9px] tracking-[0.5px] text-accent">Live</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text className="mt-xxs text-caption font-body text-secondary">{r.body}</Text>
                </View>
                <Switch
                  value={r.enabled}
                  onValueChange={() => toggleReminder(r.id)}
                  trackColor={{ true: colors.forest, false: "#2a3a30" }}
                  thumbColor={r.enabled ? colors.sand : "#889"}
                />
              </View>
              <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
                <Pressable onPress={() => setPicker(r.id)} style={styles.timeChip}>
                  <MaterialCommunityIcons name="clock-outline" size={16} color={colors.sand} />
                  <Text className="font-body-bold text-[14px] text-primary">{fmt(r.hour, r.minute)}</Text>
                  <Text className="ml-xs font-body text-[12px] text-accent">Change</Text>
                </Pressable>
                {r.prayer ? (
                  <Pressable onPress={() => router.push("/prayer")} style={styles.joinChip}>
                    <MaterialCommunityIcons name="video" size={16} color={colors.pine} />
                    <Text className="text-body-sm font-body-medium text-pine">Join prayer</Text>
                  </Pressable>
                ) : null}
              </View>
              {picker === r.id ? (
                <DateTimePicker
                  mode="time"
                  value={new Date(2020, 0, 1, r.hour, r.minute)}
                  onChange={(e, d) => onTime(r.id, e, d)}
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                />
              ) : null}
            </Card>
          ))}

          <View style={{ marginTop: 10 }}>
            <Button
              title="Send a test notification"
              variant="ghost"
              onPress={async () => {
                setSaving(true);
                const ok = await sendTestNotification();
                setSaving(false);
              }}
              icon={<MaterialCommunityIcons name="bell-check" size={18} color={colors.cream} />}
            />
          </View>
          <Text className="mt-3xl text-caption font-body text-muted">
            Reminders use your phone's clock and work offline. On a real device you'll be asked to
            allow notifications the first time.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

interface ToggleRowProps {
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
  title: string;
  sub: string;
  value: boolean | undefined;
  onValueChange: (value: boolean) => void;
}

function ToggleRow({ icon, title, sub, value, onValueChange }: ToggleRowProps) {
  return (
    <View style={styles.remRow}>
      <View style={styles.remIcon}>
        <MaterialCommunityIcons name={icon} size={20} color={colors.sand} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text className="text-label font-body-medium text-primary">{title}</Text>
        <Text className="mt-xxs text-caption font-body text-secondary">{sub}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: colors.forest, false: "#2a3a30" }}
        thumbColor={value ? colors.sand : "#889"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.06)", alignItems: "center", justifyContent: "center", marginTop: 6, marginBottom: 12 },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 14 },
  remRow: { flexDirection: "row", alignItems: "center" },
  remIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center" },
  timeChip: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14, alignSelf: "flex-start", backgroundColor: "rgba(233,206,159,0.08)", paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: "rgba(233,206,159,0.2)" },
  joinChip: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 14, alignSelf: "flex-start", backgroundColor: colors.sand, paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.pill },
  prayerTag: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(233,206,159,0.14)", paddingVertical: 2, paddingHorizontal: 7, borderRadius: 100 },
});
