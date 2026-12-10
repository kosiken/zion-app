import { useCallback, useState } from "react";
import { View, Text, StyleSheet, Pressable, Switch, Platform, Linking, TextInput, Alert, AppState } from "react-native";
import { ScrollView } from "../src/components/core";
import { useFocusEffect, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { colors, fonts, radius, themed } from "../src/theme";
import { Card, Button } from "../src/components/ui";
import { ScreenHeader } from "../src/components/form";
import { NOTIFY } from "../src/config";
import {
  getReminderSettings, saveReminderSettings, sendTestNotification, notificationStatus, registerForNotifications,
  LEAD_CHOICES, DEFAULT_LEAD,
} from "../src/lib/notify";
import type { Reminder, ReminderSettings, NotificationStatus } from "../src/lib/notify";
import type { CommunityPrefs } from "../src/lib/community";

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;
import { getCommunityPrefs, setCommunityPrefs, registerPushToken } from "../src/lib/community";

// Two "get ready" heads-ups before a time. Tap a chip to change it (0 = off).
function LeadPicker({ lead, onChange }: { lead?: number[]; onChange: (lead: number[]) => void }) {
  const cur = Array.isArray(lead) ? lead : DEFAULT_LEAD;
  const slots = [cur[0] ?? 0, cur[1] ?? 0];
  const bump = (i: number) => {
    const ix = LEAD_CHOICES.indexOf(Number(slots[i]));
    const next = [...slots];
    next[i] = LEAD_CHOICES[(ix + 1) % LEAD_CHOICES.length];
    onChange(next);
  };
  return (
    <View style={styles.leadRow}>
      <MaterialCommunityIcons name="bell-ring-outline" size={15} color={colors.sage} />
      <Text style={styles.leadLabel}>Get-ready alerts</Text>
      {slots.map((m, i) => (
        <Pressable key={i} onPress={() => bump(i)} style={[styles.leadChip, !m && { opacity: 0.55 }]} accessibilityLabel={`Heads-up ${i + 1}: ${m ? `${m} minutes before` : "off"}. Tap to change`}>
          <Text style={styles.leadTxt}>{m ? (m >= 60 ? `${m / 60} h` : `${m} min`) + " before" : "Off"}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function fmt(h: number, m: number) {
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

const TYPES = [
  { key: "prayer", label: "Prayer", icon: "hands-pray" },
  { key: "study", label: "Bible study", icon: "book-cross" },
  { key: "other", label: "Other", icon: "bell-ring" },
] as const satisfies readonly { key: string; label: string; icon: IconName }[];
type ReminderType = (typeof TYPES)[number]["key"];
// Custom reminders carry extra fields beyond the stored Reminder shape.
type ReminderRow = Reminder & { custom?: boolean; type?: ReminderType };
interface ReminderDraft { title: string; type: ReminderType; live: boolean; date: Date }

export default function Reminders() {
  const router = useRouter();
  const [settings, setSettings] = useState<ReminderSettings | null>(null);
  const [status, setStatus] = useState<NotificationStatus | null>(null);
  const [picker, setPicker] = useState<{ id: string; date: Date } | null>(null); // { id, date }
  const [adding, setAdding] = useState<ReminderDraft | null>(null); // draft custom reminder
  const [msg, setMsg] = useState("");
  const [community, setCommunity] = useState<CommunityPrefs>({ share: true, push: true });

  const load = useCallback(async () => {
    setSettings(await getReminderSettings());
    setStatus(await notificationStatus());
    setCommunity(await getCommunityPrefs());
  }, []);
  useFocusEffect(useCallback(() => {
    load();
    // Re-check after the member returns from the phone's Settings app.
    const sub = AppState.addEventListener("change", (s) => s === "active" && load());
    return () => sub.remove();
  }, [load]));

  const persist = async (next: ReminderSettings) => {
    setSettings(next);
    const ok = await saveReminderSettings(next);
    if (!ok) setStatus(await notificationStatus());
  };

  const toggleTop = (key: "devotional" | "verses") => persist({ ...settings!, [key]: !settings![key] });
  const setLead = (id: string, lead: number[]) =>
    persist({ ...settings!, reminders: settings!.reminders.map((r) => (r.id === id ? { ...r, lead } : r)) });
  const toggleReminder = (id: string) =>
    persist({ ...settings!, reminders: settings!.reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)) });
  const setTime = (id: string, date: Date) =>
    persist({ ...settings!, reminders: settings!.reminders.map((r) => (r.id === id ? { ...r, hour: date.getHours(), minute: date.getMinutes() } : r)) });
  const removeReminder = (r: ReminderRow) => {
    const go = () => persist({ ...settings!, reminders: settings!.reminders.filter((x) => x.id !== r.id) });
    if (Platform.OS === "web") return go();
    Alert.alert("Remove reminder?", `“${r.title}” will be deleted.`, [{ text: "Cancel", style: "cancel" }, { text: "Remove", style: "destructive", onPress: go }]);
  };

  const onPick = (id: string, event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === "android") {
      setPicker(null);
      if (event?.type === "set" && date) setTime(id, date);
      return;
    }
    if (date) setPicker({ id, date }); // iOS: keep spinning until Done
  };

  const allow = async () => {
    if (status === "denied") return Linking.openSettings();
    await registerForNotifications({ prompt: true });
    await persist(settings!);
    setStatus(await notificationStatus());
  };

  const test = async () => {
    const ok = await sendTestNotification();
    setMsg(ok ? "Sent — it should appear in a couple of seconds." : "Notifications are off for Zion. Turn them on to get alarms.");
    setStatus(await notificationStatus());
    setTimeout(() => setMsg(""), 5000);
  };

  const saveNew = () => {
    if (!adding!.title.trim()) return setMsg("Give your reminder a name.");
    const r: ReminderRow = {
      id: `custom-${Date.now()}`,
      title: adding!.title.trim(),
      body: adding!.type === "prayer" ? "Your prayer time — He's waiting for you." : adding!.type === "study" ? "Time to open the Word." : "A moment with God.",
      hour: adding!.date.getHours(),
      minute: adding!.date.getMinutes(),
      enabled: true,
      lead: DEFAULT_LEAD,
      prayer: adding!.type === "prayer" && adding!.live,
      study: adding!.type === "study",
      custom: true,
      type: adding!.type,
    };
    persist({ ...settings!, reminders: [...settings!.reminders, r] });
    setAdding(null);
  };

  if (!settings) return <View style={{ flex: 1, backgroundColor: colors.pine }} />;
  const off = status === "denied" || status === "undetermined";

  return (
    <View style={{ flex: 1, backgroundColor: colors.pine }}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <ScreenHeader tint={["#3A2D52", "#1A1D24", colors.scrim]} onBack={() => router.back()} eyebrow="Reminders & Alarms" title={"Never miss time\nwith Him."} />

        <View style={{ padding: 20 }}>
          {off && (
            <Card style={styles.warn}>
              <MaterialCommunityIcons name="bell-off-outline" size={22} color={colors.sand} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.remTitle}>Notifications are off</Text>
                <Text style={styles.remSub}>Turn them on so your alarms and the morning devotional can reach you.</Text>
              </View>
              <Pressable onPress={allow} style={styles.allowBtn}><Text style={styles.allowTxt}>{status === "denied" ? "Settings" : "Allow"}</Text></Pressable>
            </Card>
          )}
          {status === "unsupported" && (
            <Text style={styles.note}>Alarms ring on your phone. This preview can't show notifications, but your choices here are saved.</Text>
          )}

          <Card style={{ marginBottom: 14 }}>
            <ToggleRow
              icon="weather-sunset-up"
              title={`Dear Christlike at ${fmt(Number(NOTIFY.devotionalHour) || 6, Number(NOTIFY.devotionalMinute) || 0)}`}
              sub="Names that morning's devotional"
              value={settings.devotional}
              onValueChange={() => toggleTop("devotional")}
            />
            {settings.devotional && <LeadPicker lead={settings.devotionalLead} onChange={(l) => persist({ ...settings, devotionalLead: l })} />}
            <View style={styles.divider} />
            <ToggleRow
              icon="message-text"
              title="Scripture pop-ups"
              sub={`${NOTIFY.dailyVerseCount || 3} times a day, between ${fmt(Number(NOTIFY.verseWindowStart) || 9, 0)} and ${fmt(Number(NOTIFY.verseWindowEnd) || 21, 0)}`}
              value={settings.verses}
              onValueChange={() => toggleTop("verses")}
            />
            {settings.verses && (
              <>
                <View style={styles.divider} />
                <ToggleRow
                  icon="star-four-points-outline"
                  title="Faith affirmations"
                  sub="Mix short “I am…” confessions from Scripture in with the verses"
                  value={settings.affirmations !== false}
                  onValueChange={() => persist({ ...settings, affirmations: settings.affirmations === false })}
                />
              </>
            )}
            <View style={styles.divider} />
            <ToggleRow
              icon="sprout"
              title="Roots class reminders"
              sub="An hour and 10 minutes before each of your live classes"
              value={settings.rootsClass !== false}
              onValueChange={() => persist({ ...settings, rootsClass: settings.rootsClass === false })}
            />
          </Card>

          <Card style={{ marginBottom: 14 }}>
            <Text style={styles.remTitle}>How reminders work</Text>
            <Text style={styles.howText}>
              Every prayer and study time sends two “get ready” alerts first (30 and 10 minutes before, unless you change them),
              then the reminder itself at the time. Prayer alarms with a live link let you join straight from the notification.
              Through the day you'll also get a few scriptures and faith affirmations. Everything runs on your phone's clock, so it
              works offline, and nothing rings between your evening and morning times unless you set it.
            </Text>
          </Card>

          <Text style={styles.sectionLabel}>Your Tribe</Text>
          <Card style={{ marginBottom: 14 }}>
            <ToggleRow
              icon="account-group"
              title="Share my activity"
              sub="Your first name + what you did (e.g. “read today's devotional”). Never your notes."
              value={community.share}
              onValueChange={async () => setCommunity(await setCommunityPrefs({ share: !community.share }))}
            />
            <View style={styles.divider} />
            <ToggleRow
              icon="bell-badge-outline"
              title="Family notifications"
              sub="Waves, hypes & milestones — at most 3 a day, never at night"
              value={community.push}
              onValueChange={async () => {
                const next = await setCommunityPrefs({ push: !community.push });
                setCommunity(next);
                if (next.push) registerPushToken().catch(() => {});
              }}
            />
          </Card>

          <Text style={styles.sectionLabel}>Prayer & study alarms</Text>
          {settings.reminders.map((r: ReminderRow) => (
            <Card key={r.id} style={{ marginBottom: 12 }}>
              <View style={styles.remRow}>
                <View style={styles.remIcon}>
                  <MaterialCommunityIcons name={r.prayer || r.type === "prayer" ? "hands-pray" : r.study ? "book-cross" : "bell-ring"} size={20} color={colors.sand} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <Text style={styles.remTitle}>{r.title}</Text>
                    {r.prayer ? (
                      <View style={styles.prayerTag}>
                        <MaterialCommunityIcons name="video" size={11} color={colors.sand} />
                        <Text style={styles.prayerTagText}>Live link</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.remSub}>{r.body}</Text>
                </View>
                <Switch value={r.enabled} onValueChange={() => toggleReminder(r.id)} trackColor={{ true: colors.forest, false: "#2a3a30" }} thumbColor={r.enabled ? colors.sand : "#889"} />
              </View>
              <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <Pressable onPress={() => setPicker({ id: r.id, date: new Date(2020, 0, 1, r.hour, r.minute) })} style={styles.timeChip}>
                  <MaterialCommunityIcons name="clock-outline" size={16} color={colors.sand} />
                  <Text style={styles.timeText}>{fmt(r.hour, r.minute)}</Text>
                  <Text style={styles.timeEdit}>Change</Text>
                </Pressable>
                {r.prayer ? (
                  <Pressable onPress={() => router.push("/prayer")} style={styles.joinChip}>
                    <MaterialCommunityIcons name="video" size={16} color={colors.pine} />
                    <Text style={styles.joinText}>Join prayer</Text>
                  </Pressable>
                ) : null}
                {r.custom ? (
                  <Pressable onPress={() => removeReminder(r)} hitSlop={8} style={{ marginTop: 14, marginLeft: "auto" }} accessibilityLabel="Remove reminder">
                    <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.sageDim} />
                  </Pressable>
                ) : null}
              </View>
              <LeadPicker lead={r.lead} onChange={(l) => setLead(r.id, l)} />
              {picker?.id === r.id && (
                <View>
                  <DateTimePicker mode="time" value={picker.date} onChange={(e, d) => onPick(r.id, e, d)} display={Platform.OS === "ios" ? "spinner" : "default"} themeVariant="dark" />
                  {Platform.OS === "ios" && (
                    <Button title="Done" variant="green" onPress={() => { setTime(r.id, picker.date); setPicker(null); }} />
                  )}
                </View>
              )}
            </Card>
          ))}

          {adding ? (
            <Card style={{ marginBottom: 12 }}>
              <Text style={styles.remTitle}>New reminder</Text>
              <TextInput value={adding.title} onChangeText={(t) => setAdding({ ...adding, title: t })} placeholder="e.g. Lunchtime prayer" placeholderTextColor={colors.sageDim} style={styles.input} maxLength={40} />
              <View style={styles.typeRow}>
                {TYPES.map((t) => (
                  <Pressable key={t.key} onPress={() => setAdding({ ...adding, type: t.key })} style={[styles.typeBtn, adding.type === t.key && styles.typeOn]}>
                    <MaterialCommunityIcons name={t.icon} size={15} color={adding.type === t.key ? colors.pine : colors.sage} />
                    <Text style={[styles.typeTxt, adding.type === t.key && { color: colors.pine }]}>{t.label}</Text>
                  </Pressable>
                ))}
              </View>
              {adding.type === "prayer" && (
                <View style={[styles.remRow, { marginTop: 12 }]}>
                  <Text style={[styles.remSub, { flex: 1 }]}>Include the live prayer link in the alarm</Text>
                  <Switch value={!!adding.live} onValueChange={(v) => setAdding({ ...adding, live: v })} trackColor={{ true: colors.forest, false: "#2a3a30" }} thumbColor={adding.live ? colors.sand : "#889"} />
                </View>
              )}
              <DateTimePicker mode="time" value={adding.date} onChange={(e, d) => d && (Platform.OS !== "android" || e?.type === "set") && setAdding({ ...adding, date: d })} display={Platform.OS === "ios" ? "spinner" : "default"} themeVariant="dark" />
              <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
                <Button title="Cancel" variant="ghost" onPress={() => setAdding(null)} style={{ flex: 1 }} />
                <Button title="Add" onPress={saveNew} style={{ flex: 1 }} />
              </View>
            </Card>
          ) : (
            <Button
              title="Add my own prayer or study time"
              variant="ghost"
              onPress={() => setAdding({ title: "", type: "prayer", live: false, date: new Date(2020, 0, 1, 12, 0) })}
              icon={<MaterialCommunityIcons name="plus" size={18} color={colors.cream} />}
            />
          )}

          <View style={{ marginTop: 10 }}>
            <Button title="Send a test notification" variant="ghost" onPress={test} icon={<MaterialCommunityIcons name="bell-check" size={18} color={colors.cream} />} />
          </View>
          {!!msg && <Text style={[styles.note, { color: colors.sand }]}>{msg}</Text>}
          <Text style={styles.note}>
            Alarms use your phone's clock and work offline. Prayer alarms marked “Live link” include the morning prayer link so you can join straight from the notification.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function ToggleRow({ icon, title, sub, value, onValueChange }: { icon: IconName; title: string; sub: string; value: boolean; onValueChange: (v: boolean) => void }) {
  return (
    <View style={styles.remRow}>
      <View style={styles.remIcon}>
        <MaterialCommunityIcons name={icon} size={20} color={colors.sand} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={styles.remTitle}>{title}</Text>
        <Text style={styles.remSub}>{sub}</Text>
      </View>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ true: colors.forest, false: "#2a3a30" }} thumbColor={value ? colors.sand : "#889"} />
    </View>
  );
}

const styles = themed(() => ({
  warn: { flexDirection: "row", alignItems: "center", marginBottom: 14, borderColor: "rgba(233,206,159,0.35)" },
  allowBtn: { backgroundColor: colors.sand, paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.pill, marginLeft: 8 },
  allowTxt: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.pine },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 14 },
  sectionLabel: { fontFamily: fonts.bodyMed, fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: colors.sand, marginBottom: 12, marginTop: 8 },
  remRow: { flexDirection: "row", alignItems: "center" },
  remIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: "rgba(233,206,159,0.1)", alignItems: "center", justifyContent: "center" },
  remTitle: { fontFamily: fonts.bodyMed, fontSize: 15, color: colors.cream },
  remSub: { fontFamily: fonts.body, fontSize: 12, color: colors.sage, marginTop: 2 },
  timeChip: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14, alignSelf: "flex-start", backgroundColor: "rgba(233,206,159,0.08)", paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: "rgba(233,206,159,0.2)" },
  timeText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.cream },
  timeEdit: { fontFamily: fonts.body, fontSize: 12, color: colors.sand, marginLeft: 4 },
  joinChip: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 14, alignSelf: "flex-start", backgroundColor: colors.sand, paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.pill },
  joinText: { fontFamily: fonts.bodyMed, fontSize: 13, color: colors.pine },
  prayerTag: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(233,206,159,0.14)", paddingVertical: 2, paddingHorizontal: 7, borderRadius: 100 },
  prayerTagText: { fontFamily: fonts.bodyMed, fontSize: 9, color: colors.sand, letterSpacing: 0.5 },
  input: { backgroundColor: colors.pine, borderWidth: 1, borderColor: colors.lineHi, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 11, color: colors.cream, fontFamily: fonts.body, fontSize: 15, marginTop: 12 },
  typeRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  typeBtn: { flex: 1, flexDirection: "row", gap: 5, alignItems: "center", justifyContent: "center", paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line },
  typeOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  typeTxt: { fontFamily: fonts.bodyMed, fontSize: 12.5, color: colors.sage },
  leadRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 12 },
  leadLabel: { fontFamily: fonts.body, fontSize: 12, color: colors.sage, marginRight: 2 },
  leadChip: { paddingVertical: 6, paddingHorizontal: 11, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineHi },
  leadTxt: { fontFamily: fonts.bodyMed, fontSize: 12, color: colors.sand },
  howText: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 19, color: colors.sage, marginTop: 6 },
  note: { fontFamily: fonts.body, fontSize: 12, color: colors.sageDim, lineHeight: 18, marginTop: 16 },
}));
