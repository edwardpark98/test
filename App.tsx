import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Pressable, ScrollView, ScrollViewInstance, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { blank, Data, dkey, hhmm, Item, itemByKey, load, LogEntry, persist, sample, settingsOf } from './src/lib';
import {
  ACT_SKIP, ACT_SNOOZE, ACT_TAKE, cancelAll, getPermState, PermState, ReminderData, reminderDay, requestExact, requestPermission,
  reschedule, ScheduleResult, sendTest, snooze, SNOOZE_MIN,
} from './src/notify';
import { Actions, History, Plan, Settings, SettingsActions, Today } from './src/screens';
import { AddSheet, AddTarget, PhysioForm, PhysioSheet, ReminderSheet, RestoreSheet } from './src/sheets';
import { C, R } from './src/theme';
import { Icon, IconName, success, tap } from './src/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});

type Tab = 'today' | 'plan' | 'history' | 'settings';
type Toast = { msg: string; undo?: { day: string; keys: string[] } } | null;
const APP_NAME = 'License to Pill';

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<Data | null>(null);
  const dataRef = useRef<Data | null>(null);
  dataRef.current = data;
  const [tab, setTab] = useState<Tab>('today');
  const [adding, setAdding] = useState<AddTarget>(null);
  const [physio, setPhysio] = useState<PhysioForm | null>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [toast, setToastState] = useState<Toast>(null);
  const [now, setNow] = useState(new Date());
  const [perm, setPerm] = useState<PermState | null>(null);
  const [sched, setSched] = useState<ScheduleResult | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);

  /* ---------- load ---------- */
  useEffect(() => {
    load().then((d) => {
      const first = d || sample();
      if (!d) persist(first);
      setData(first);
    });
  }, []);
  useEffect(() => {
    if (data) SplashScreen.hideAsync().catch(() => {});
  }, [data]);

  /* ---------- clock ---------- */
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  /* ---------- toast ---------- */
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const showToast = useCallback((t: Toast) => {
    setToastState(t);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastState(null), 5000);
  }, []);

  /* ---------- data updates ---------- */
  const update = useCallback((fn: (d: Data) => Data) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      persist(next);
      return next;
    });
  }, []);
  const setLogs = useCallback(
    (day: string, entries: [string, LogEntry | null][]) =>
      update((d) => {
        const logs = { ...d.logs, [day]: { ...(d.logs[day] || {}) } };
        for (const [key, val] of entries) {
          if (val) logs[day][key] = val;
          else delete logs[day][key];
        }
        return { ...d, logs };
      }),
    [update],
  );

  /* ---------- reminders ---------- */
  const refreshPerm = useCallback(() => getPermState().then(setPerm).catch(() => {}), []);
  useEffect(() => {
    if (!data) return;
    const t = setTimeout(() => {
      reschedule(data).then(setSched).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [data]);
  useEffect(() => {
    refreshPerm();
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      setNow(new Date());
      refreshPerm();
      if (dataRef.current) reschedule(dataRef.current).then(setSched).catch(() => {});
    });
    return () => sub.remove();
  }, [refreshPerm]);

  // Explain reminders before the system prompt: once per launch when there is a real plan
  // and the person hasn't decided yet, and right after they add their first entry.
  const [askOpen, setAskOpen] = useState(false);
  const asked = useRef(false);
  useEffect(() => {
    if (!data || asked.current || !perm || perm.granted || !perm.canAsk) return;
    if (data.sample || !data.items.length) return;
    asked.current = true;
    setAskOpen(true);
  }, [perm, data]);

  /* ---------- notification taps and buttons ---------- */
  const handled = useRef(new Set<string>());
  const pending = useRef<Notifications.NotificationResponse[]>([]);
  const handleResponse = useCallback(
    (r: Notifications.NotificationResponse) => {
      const d = dataRef.current;
      if (!d) {
        pending.current.push(r);
        return;
      }
      const id = r.notification.request.identifier + '|' + r.actionIdentifier + '|' + r.notification.date;
      if (handled.current.has(id)) return;
      handled.current.add(id);
      Notifications.clearLastNotificationResponseAsync().catch(() => {});
      Notifications.dismissNotificationAsync(r.notification.request.identifier).catch(() => {});

      const raw = r.notification.request.content.data as Partial<ReminderData> | undefined;
      setTab('today');
      const day = reminderDay(r.notification);
      if (!raw?.keys?.length || !day) return;
      const rd = { ...raw, day } as ReminderData; // a weekly reminder logs against the day it arrived
      const keys = rd.keys.filter((k) => !(d.logs[rd.day] || {})[k] && itemByKey(d, k));
      const nowT = hhmm(new Date());
      if (r.actionIdentifier === ACT_TAKE) {
        setLogs(
          rd.day,
          keys.map((k) => {
            const it = itemByKey(d, k)!;
            return [k, it.type === 'physio' ? { s: 'done', at: nowT, sets: it.sets } : { s: 'taken', at: nowT }];
          }),
        );
        if (keys.length) showToast({ msg: keys.length === 1 ? itemByKey(d, keys[0])!.name + ' taken' : keys.length + ' doses taken', undo: { day: rd.day, keys } });
      } else if (r.actionIdentifier === ACT_SKIP) {
        setLogs(rd.day, keys.map((k) => [k, { s: 'skipped', at: nowT }]));
        if (keys.length) showToast({ msg: 'Marked as skipped', undo: { day: rd.day, keys } });
      } else if (r.actionIdentifier === ACT_SNOOZE) {
        if (keys.length) snooze(d, { ...rd, keys }).then(() => showToast({ msg: `I'll remind you again in ${SNOOZE_MIN} minutes` }));
      } else if (keys.length === 1 && rd.day === dkey(new Date())) {
        const it = itemByKey(d, keys[0])!;
        if (it.type === 'physio') setPhysio({ key: keys[0], sets: it.sets, pain: 2, note: '' });
      }
    },
    [setLogs, showToast],
  );
  useEffect(() => {
    Notifications.getLastNotificationResponseAsync().then((r) => r && handleResponse(r)).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => sub.remove();
  }, [handleResponse]);
  useEffect(() => {
    if (!data || !pending.current.length) return;
    const q = pending.current;
    pending.current = [];
    q.forEach(handleResponse);
  }, [data, handleResponse]);

  /* ---------- actions ---------- */
  const today = dkey(now);
  const nameOf = (key: string) => (data && itemByKey(data, key)?.name) || 'Dose';
  const a: Actions = {
    add: () => setAdding({ kind: 'new' }),
    take: (key) => {
      success();
      const day = dkey(new Date());
      setLogs(day, [[key, { s: 'taken', at: hhmm(new Date()) }]]);
      showToast({ msg: nameOf(key) + ' taken', undo: { day, keys: [key] } });
    },
    takeAll: (keys) => {
      success();
      const day = dkey(new Date());
      const at = hhmm(new Date());
      setLogs(day, keys.map((k) => [k, { s: 'taken', at }]));
      showToast({ msg: keys.length + ' doses taken', undo: { day, keys } });
    },
    skip: (key) => {
      const day = dkey(new Date());
      setLogs(day, [[key, { s: 'skipped', at: hhmm(new Date()) }]]);
      showToast({ msg: nameOf(key) + ' skipped', undo: { day, keys: [key] } });
    },
    undo: (day, key) => {
      setLogs(day, [[key, null]]);
      setToastState(null);
    },
    logPhysio: (key) => {
      const it = data && itemByKey(data, key);
      if (it && it.type === 'physio') setPhysio({ key, sets: it.sets, pain: 2, note: '' });
    },
    clearSample: () => update(() => blank()),
    edit: (it: Item) => setAdding({ kind: 'edit', item: it }),
  };
  const m: SettingsActions = {
    setName: (n) => {
      if (dataRef.current && n !== dataRef.current.name) update((d) => ({ ...d, name: n }));
    },
    enableReminders: async () => {
      setAskOpen(false);
      if (perm && !perm.granted && !perm.canAsk) {
        Linking.openSettings().catch(() => {});
        return;
      }
      const p = await requestPermission();
      setPerm(p);
      if (!p.granted) showToast({ msg: 'Reminders are still off. You can turn them on in Settings.' });
      if (dataRef.current) reschedule(dataRef.current).then(setSched);
    },
    allowExact: async () => {
      await requestExact();
      refreshPerm();
    },
    test: async () => {
      await sendTest();
      showToast({ msg: 'A test reminder arrives in 5 seconds. Lock your phone to see it.' });
    },
    setNag: (v) => update((d) => ({ ...d, settings: { ...settingsOf(d), nag: v } })),
    backup: () => {
      if (!data) return;
      Share.share({ title: APP_NAME + ' backup ' + dkey(new Date()), message: JSON.stringify(data) }).catch(() => {});
    },
    restore: () => setRestoreOpen(true),
    wipe: () =>
      Alert.alert('Erase everything?', 'Your plan, history and reminders are removed from this phone. Back up first if you might want them again.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Erase',
          style: 'destructive',
          onPress: () => {
            cancelAll().catch(() => {});
            update(() => blank());
            go('today');
            showToast({ msg: 'Everything was erased' });
          },
        },
      ]),
  };

  const go = (t: Tab) => {
    setTab(t);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  if (!data) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  // A clear warning on Today whenever reminders can't be trusted.
  const alert =
    data.sample || !data.items.length || !perm
      ? null
      : !perm.granted
        ? { msg: "We can't notify you at dose times.", label: perm.canAsk ? 'Turn on' : 'Settings', onPress: m.enableReminders }
        : !perm.exact
          ? { msg: 'Reminders may arrive a few minutes late on this phone.', label: 'Fix', onPress: m.allowExact }
          : null;

  return (
    <View style={st.root}>
      <StatusBar style="dark" />
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={[st.main, { paddingTop: insets.top + 16, paddingLeft: Math.max(20, insets.left), paddingRight: Math.max(20, insets.right), paddingBottom: 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        {tab === 'plan' ? (
          <Plan data={data} a={a} />
        ) : tab === 'history' ? (
          <History data={data} />
        ) : tab === 'settings' ? (
          <Settings data={data} m={m} perm={perm} sched={sched} version={Constants.expoConfig?.version || ''} />
        ) : (
          <Today data={data} a={a} now={now} alert={alert} />
        )}
      </ScrollView>

      {toast ? (
        <View style={[st.toast, { bottom: 84 + insets.bottom }]} accessibilityLiveRegion="polite">
          <Text style={st.toastT}>{toast.msg}</Text>
          {toast.undo ? (
            <Pressable
              onPress={() => {
                setLogs(toast.undo!.day, toast.undo!.keys.map((k) => [k, null]));
                setToastState(null);
              }}
              accessibilityRole="button"
              hitSlop={10}
            >
              <Text style={st.toastB}>Undo</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <TabBar tab={tab} go={go} bottom={insets.bottom} />

      <AddSheet
        target={adding}
        onClose={() => setAdding(null)}
        onSave={(item, isEdit) => {
          update((d) => {
            const base = d.sample ? blank() : d;
            return {
              ...base,
              settings: base.settings || d.settings,
              items: isEdit ? base.items.map((x) => (x.id === item.id ? item : x)) : [...base.items, item],
            };
          });
          setAdding(null);
          success();
          showToast({ msg: isEdit ? 'Changes saved' : item.name + ' added to your plan' });
          if (!isEdit && perm && !perm.granted) setTimeout(() => setAskOpen(true), 600);
        }}
        onRemove={(item) => {
          update((d) => ({ ...d, items: d.items.filter((x) => x.id !== item.id) }));
          setAdding(null);
          showToast({ msg: item.name + ' removed' });
        }}
      />
      <PhysioSheet
        data={data}
        form={physio}
        setForm={setPhysio}
        onClose={() => setPhysio(null)}
        onSave={() => {
          if (!physio) return;
          success();
          setLogs(today, [[physio.key, { s: 'done', at: hhmm(new Date()), sets: physio.sets, pain: physio.pain, note: physio.note.trim() }]]);
          setPhysio(null);
          showToast({ msg: 'Session logged', undo: { day: today, keys: [physio.key] } });
        }}
      />
      <ReminderSheet visible={askOpen} canAsk={!perm || perm.canAsk} onEnable={m.enableReminders} onClose={() => setAskOpen(false)} />
      {restoreOpen ? (
        <RestoreSheet
          visible
          onClose={() => setRestoreOpen(false)}
          onRestore={(d) => {
            update(() => d);
            setRestoreOpen(false);
            go('today');
            showToast({ msg: 'Backup restored' });
          }}
        />
      ) : null}
    </View>
  );
}

function TabBar({ tab, go, bottom }: { tab: Tab; go: (t: Tab) => void; bottom: number }) {
  const items: [Tab, string, IconName][] = [
    ['today', 'Today', 'today'],
    ['plan', 'My plan', 'plan'],
    ['history', 'History', 'history'],
    ['settings', 'Settings', 'settings'],
  ];
  return (
    <View style={[st.tabs, { paddingBottom: Math.max(8, bottom) }]} accessibilityRole="tablist">
      {items.map(([t, label, icon]) => {
        const on = tab === t;
        return (
          <Pressable
            key={t}
            style={st.tab}
            onPress={() => {
              if (!on) tap();
              go(t);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={label}
          >
            <Icon name={icon} size={24} color={on ? C.primary : C.sub} stroke={on ? 2.2 : 1.8} />
            <Text style={[st.tabT, on && { color: C.primary, fontWeight: '700' }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  main: { gap: 18, maxWidth: 640, width: '100%', alignSelf: 'center' },
  tabs: { flexDirection: 'row', paddingTop: 8, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 52 },
  tabT: { fontSize: 12, color: C.sub, fontWeight: '500' },
  toast: {
    position: 'absolute', left: 20, right: 20, alignSelf: 'center', maxWidth: 480, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 18,
    borderRadius: R.md, backgroundColor: C.toast, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  toastT: { flex: 1, color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  toastB: { color: '#8FE3CF', fontSize: 16, fontWeight: '700' },
});
