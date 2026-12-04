import DateTimePicker, { DateTimePickerAndroid, DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TextRecognizer from '../modules/text-recognizer/src/TextRecognizerModule';
import { at, Data, DEFAULT_TIMES, dkey, doseLine, fmtDay, fmtTime, hhmm, isData, Item, MEDS, parseD, plural, uid, UNITS } from './lib';
import { EXERCISES, guessExercise, guessMedicine } from './scan';
import { C, R } from './theme';
import { Banner, Button, Card, Choice, Field, H2, H3, Icon, IconName, Input, Small, Stepper, Sub, T, Title } from './ui';

export const SCANNER_AVAILABLE = !!TextRecognizer;

/* ---------- sheet frame: a native card sheet on iPhone ---------- */
export function Sheet({
  visible, title, onClose, onBack, children, footer, closeLabel = 'Cancel',
}: { visible: boolean; title: string; onClose: () => void; onBack?: () => void; children: React.ReactNode; footer?: React.ReactNode; closeLabel?: string }) {
  const insets = useSafeAreaInsets();
  const ios = Platform.OS === 'ios';
  return (
    <Modal visible={visible} animationType="slide" presentationStyle={ios ? 'pageSheet' : 'fullScreen'} onRequestClose={onBack || onClose}>
      <KeyboardAvoidingView behavior={ios ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={[sh.header, { paddingTop: ios ? 14 : insets.top + 10 }]}>
          {onBack ? (
            <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back" style={sh.headerBtn}>
              <Text style={sh.headerBtnT}>Back</Text>
            </Pressable>
          ) : (
            <View style={sh.headerBtn} />
          )}
          <Text style={sh.headerTitle} accessibilityRole="header" numberOfLines={1}>
            {title}
          </Text>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" style={[sh.headerBtn, { alignItems: 'flex-end' }]}>
            <Text style={sh.headerBtnT}>{closeLabel}</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={sh.body} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
          {children}
        </ScrollView>
        {footer ? <View style={[sh.footer, { paddingBottom: 12 + insets.bottom }]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </Modal>
  );
}

function OptionCard({ icon, title, text, onPress, disabled, note }: { icon: IconName; title: string; text: string; onPress: () => void; disabled?: boolean; note?: string }) {
  return (
    <Card onPress={disabled ? undefined : onPress} accessibilityLabel={title + '. ' + text} style={[{ flexDirection: 'row', alignItems: 'center', gap: 14 }, disabled && { opacity: 0.55 }]}>
      <View style={sh.optIcon}>
        <Icon name={icon} size={26} color={C.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <H3>{title}</H3>
        <Small>{note || text}</Small>
      </View>
      {!disabled ? <Icon name="chevron" size={20} color={C.sub} /> : null}
    </Card>
  );
}

/** A time or date that opens the phone's own picker. */
function WhenField({ mode, value, onChange, label }: { mode: 'time' | 'date'; value: Date; onChange: (d: Date) => void; label: string }) {
  if (Platform.OS === 'ios') {
    return (
      <View style={sh.whenIos} accessibilityLabel={label}>
        <DateTimePicker value={value} mode={mode} display="compact" accentColor={C.primary} onChange={(_e, d) => d && onChange(d)} />
      </View>
    );
  }
  const text = mode === 'time' ? fmtTime(hhmm(value)) : fmtDay(dkey(value));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label + ', ' + text}
      style={sh.whenAndroid}
      onPress={() =>
        DateTimePickerAndroid.open({
          value,
          mode,
          onChange: (e: DateTimePickerEvent, d?: Date) => {
            if (e.type === 'set' && d) onChange(d);
          },
        })
      }
    >
      <Text style={{ fontSize: 17, fontWeight: '600', color: C.text }}>{text}</Text>
    </Pressable>
  );
}

/* ---------- add / edit ---------- */
export type Form = {
  type: 'med' | 'physio';
  editId: string | null;
  name: string;
  strength: string;
  qty: number;
  unit: string;
  times: string[];
  start: string;
  days: number;
  notes: string;
  prescriber: string;
  sets: number;
  reps: number;
};
export function newForm(type: 'med' | 'physio', it?: Item): Form {
  const base: Form = {
    type, editId: null, name: '', strength: '', qty: 1, unit: 'tablet', times: DEFAULT_TIMES[2].slice(), start: dkey(new Date()),
    days: 7, notes: '', prescriber: '', sets: 3, reps: 10,
  };
  if (!it) return base;
  return { ...base, ...JSON.parse(JSON.stringify(it)), type: it.type, editId: it.id };
}

const UNIT_LABEL: Record<string, string> = {
  tablet: 'Tablet', capsule: 'Capsule', ml: 'Liquid (ml)', sachet: 'Sachet', puff: 'Inhaler puff', drop: 'Drops', injection: 'Injection', patch: 'Patch', dose: 'Other',
};
const DAY_PRESETS = [5, 7, 14, 28];

type Step = 'type' | 'method' | 'reading' | 'form';
export type AddTarget = { kind: 'new' } | { kind: 'edit'; item: Item } | null;

export function AddSheet({ target, onClose, onSave, onRemove }: { target: AddTarget; onClose: () => void; onSave: (it: Item, isEdit: boolean) => void; onRemove: (it: Item) => void }) {
  if (!target) return null;
  return <AddFlow target={target} onClose={onClose} onSave={onSave} onRemove={onRemove} />;
}

function AddFlow({ target, onClose, onSave, onRemove }: { target: NonNullable<AddTarget>; onClose: () => void; onSave: (it: Item, isEdit: boolean) => void; onRemove: (it: Item) => void }) {
  const editing = target.kind === 'edit' ? target.item : null;
  const [step, setStep] = useState<Step>(editing ? 'form' : 'type');
  const [f, setF] = useState<Form>(() => newForm(editing ? editing.type : 'med', editing || undefined));
  const initial = useRef(JSON.stringify(f));
  const [scan, setScan] = useState<{ found: boolean; candidates: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nameFocus, setNameFocus] = useState(false);
  const [customDays, setCustomDays] = useState(() => !!f.days && !DAY_PRESETS.includes(f.days));
  const set = (p: Partial<Form>) => setF((cur) => ({ ...cur, ...p }));
  const med = f.type === 'med';
  const noun = med ? 'medicine' : 'exercise';

  const close = () => {
    if (step === 'form' && JSON.stringify(f) !== initial.current) {
      Alert.alert('Discard this ' + noun + '?', "What you've entered won't be saved.", [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: onClose },
      ]);
    } else onClose();
  };

  const pickType = (type: 'med' | 'physio') => {
    const fresh = newForm(type);
    setF(fresh);
    initial.current = JSON.stringify(fresh);
    setScan(null);
    setError(null);
    setStep('method');
  };

  const read = async (source: 'camera' | 'library') => {
    setError(null);
    if (!TextRecognizer) {
      setError('Scanning works in the installed License to Pill app, not in Expo Go. Type it in for now.');
      return;
    }
    try {
      if (source === 'camera') {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) {
          Alert.alert('Camera is off for License to Pill', 'To scan labels, allow camera access in Settings.', [
            { text: 'Not now', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ]);
          return;
        }
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9, allowsEditing: false };
      const r = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (r.canceled || !r.assets?.[0]) return;
      setStep('reading');
      const lines = await TextRecognizer.recognize(r.assets[0].uri);
      if (!lines.length) {
        setStep('method');
        setError("Couldn't find any words in that photo. Try again in good light, with the name filling most of the picture.");
        return;
      }
      if (med) {
        const g = guessMedicine(lines);
        set({
          name: g.name || '',
          strength: g.strength || '',
          unit: g.unit || 'tablet',
          qty: g.qty || 1,
          times: g.timesPerDay ? DEFAULT_TIMES[g.timesPerDay].slice() : f.times,
          days: g.days ?? f.days,
          notes: g.notes || '',
        });
        if (g.days && !DAY_PRESETS.includes(g.days)) setCustomDays(true);
        setScan({ found: !!g.name, candidates: g.candidates });
      } else {
        const g = guessExercise(lines);
        set({ name: g.name || '', sets: g.sets || 3, reps: g.reps || 10, times: g.timesPerDay ? DEFAULT_TIMES[g.timesPerDay].slice() : f.times, notes: g.notes || '' });
        setScan({ found: !!g.name, candidates: g.candidates });
      }
      setStep('form');
    } catch (e) {
      setStep('method');
      setError("Couldn't read that photo. Try again, or type it in. (" + (e instanceof Error ? e.message : String(e)) + ')');
    }
  };

  const suggestions = useMemo(() => {
    const q = f.name.trim().toLowerCase();
    if (q.length < 2) return [];
    const pool = med ? MEDS : EXERCISES.map((e) => e.name);
    if (pool.some((m) => m.toLowerCase() === q)) return [];
    return pool
      .filter((m) => m.toLowerCase().includes(q))
      .sort((a, b) => a.toLowerCase().indexOf(q) - b.toLowerCase().indexOf(q) || a.localeCompare(b))
      .slice(0, 5);
  }, [f.name, med]);

  const inc = (fld: 'qty' | 'sets' | 'reps' | 'days', dir: number) => {
    const ml = fld === 'qty' && f.unit === 'ml';
    const lim = ml ? [2.5, 100] : ({ qty: [0.5, 20], sets: [1, 10], reps: [1, 50], days: [1, 365] } as const)[fld];
    const step = ml ? 2.5 : fld === 'qty' && f.qty < 1 ? 0.5 : 1;
    set({ [fld]: Math.max(lim[0], Math.min(lim[1], Math.round(((+f[fld] || 0) + dir * step) * 10) / 10)) } as Partial<Form>);
  };

  const save = () => {
    const name = f.name.trim();
    if (!name) return;
    const times = Array.from(new Set(f.times.filter(Boolean))).sort();
    const common = { id: f.editId || uid(), name, times, start: f.start || dkey(new Date()), days: +f.days || 0, notes: (f.notes || '').trim() };
    const item: Item = med
      ? { ...common, type: 'med', strength: (f.strength || '').trim(), qty: +f.qty || 1, unit: f.unit, prescriber: (f.prescriber || '').trim() }
      : { ...common, type: 'physio', sets: +f.sets, reps: +f.reps };
    onSave(item, !!f.editId);
  };

  const dupTimes = new Set(f.times).size !== f.times.length;
  const title = step === 'type' ? 'Add to your plan' : editing ? 'Edit ' + noun : 'Add a ' + noun;

  /* ----- step: what are you adding ----- */
  if (step === 'type') {
    return (
      <Sheet visible title={title} onClose={close}>
        <H2>What are you adding?</H2>
        <OptionCard icon="pill" title="A medicine" text="Tablets, capsules, liquids, inhalers, patches…" onPress={() => pickType('med')} />
        <OptionCard icon="exercise" title="An exercise" text="Physio or rehab exercises from your plan" onPress={() => pickType('physio')} />
      </Sheet>
    );
  }

  /* ----- step: how ----- */
  if (step === 'method' || step === 'reading') {
    return (
      <Sheet visible title={title} onClose={close} onBack={step === 'method' ? () => setStep('type') : undefined}>
        {step === 'reading' ? (
          <View style={sh.reading} accessibilityLiveRegion="polite">
            <ActivityIndicator size="large" color={C.primary} />
            <H3>Reading the {med ? 'label' : 'sheet'}…</H3>
            <Sub>This happens on your phone. The photo isn’t uploaded.</Sub>
          </View>
        ) : (
          <>
            <H2>How would you like to add it?</H2>
            {error ? <Banner tone="warn" text={error} /> : null}
            <OptionCard
              icon="camera"
              title={med ? 'Scan the box or label' : 'Scan your exercise sheet'}
              text={med ? 'Take a photo of the name. We fill in what we can for you to check.' : 'Take a photo of the exercise. We fill in the name, sets and reps.'}
              onPress={() => read('camera')}
              disabled={!SCANNER_AVAILABLE}
              note={SCANNER_AVAILABLE ? undefined : 'Available in the installed app (not in Expo Go)'}
            />
            <OptionCard icon="photo" title="Use a photo you already took" text="Pick it from your photo library." onPress={() => read('library')} disabled={!SCANNER_AVAILABLE} note={SCANNER_AVAILABLE ? undefined : 'Available in the installed app (not in Expo Go)'} />
            <OptionCard icon="keyboard" title="Type it in" text={med ? 'Search by name, as it appears on the label.' : 'Enter the exercise your physio gave you.'} onPress={() => setStep('form')} />
          </>
        )}
      </Sheet>
    );
  }

  /* ----- step: the form ----- */
  const n = f.times.length;
  return (
    <Sheet
      visible
      title={title}
      onClose={close}
      onBack={editing ? undefined : () => setStep('method')}
      footer={<Button label={editing ? 'Save changes' : 'Add to my plan'} size="lg" full onPress={save} disabled={!f.name.trim()} haptic={false} />}
    >
      {scan ? (
        <Banner
          tone={scan.found ? 'info' : 'warn'}
          title={scan.found ? 'Filled in from your photo' : "We couldn't spot the name"}
          text={scan.found ? 'Please check everything against the label before saving.' : 'Tap the right words below, or type the name.'}
        />
      ) : null}

      <Field label={med ? 'Medicine name' : 'Exercise name'}>
        <Input
          value={f.name}
          onChangeText={(v) => set({ name: v })}
          onFocus={() => setNameFocus(true)}
          onBlur={() => setTimeout(() => setNameFocus(false), 150)}
          placeholder={med ? 'For example, Ibuprofen' : 'For example, Heel slides'}
          autoCapitalize="words"
          autoCorrect={false}
          autoFocus={!editing && !scan}
          returnKeyType="done"
          accessibilityLabel={med ? 'Medicine name' : 'Exercise name'}
        />
        {nameFocus && suggestions.length ? (
          <Card style={{ gap: 0, paddingVertical: 4 }}>
            {suggestions.map((m, i) => (
              <Pressable key={m} onPress={() => set({ name: m })} style={[sh.suggestion, i > 0 && sh.line]} accessibilityRole="button">
                <T>{m}</T>
              </Pressable>
            ))}
          </Card>
        ) : null}
        {scan && scan.candidates.length ? (
          <View style={{ gap: 6 }}>
            <Small>{scan.found ? 'Not right? Other words on the photo:' : 'Words found on the photo:'}</Small>
            <View style={sh.cands}>
              {scan.candidates.slice(0, 5).map((c) => (
                <Pressable key={c} onPress={() => set({ name: c })} style={sh.cand} accessibilityRole="button" accessibilityLabel={'Use ' + c}>
                  <Text style={sh.candT} numberOfLines={1}>{c}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </Field>

      {med ? (
        <>
          <Field label="Strength" hint="As printed on the label, if there is one.">
            <Input value={f.strength} onChangeText={(v) => set({ strength: v })} placeholder="For example, 400 mg" autoCorrect={false} />
          </Field>
          <Field label="Type">
            <Choice
              label="Type"
              options={UNITS.map((u) => [u, UNIT_LABEL[u] || u] as [string, string])}
              value={f.unit}
              onChange={(u) => set({ unit: u, qty: u === 'ml' ? Math.max(2.5, f.qty) : Math.max(1, Math.round(f.qty)) })}
            />
          </Field>
          <Field label="How much each time">
            <Stepper label="amount" value={plural(f.qty, f.unit === 'dose' ? 'dose' : f.unit)} onDec={() => inc('qty', -1)} onInc={() => inc('qty', 1)} />
          </Field>
        </>
      ) : (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Field label="Sets">
              <Stepper label="sets" value={String(f.sets)} onDec={() => inc('sets', -1)} onInc={() => inc('sets', 1)} />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Reps">
              <Stepper label="reps" value={String(f.reps)} onDec={() => inc('reps', -1)} onInc={() => inc('reps', 1)} />
            </Field>
          </View>
        </View>
      )}

      <Field label="How often">
        <Choice
          label="How often"
          options={[[1, 'Once a day'], [2, 'Twice'], [3, '3 times'], [4, '4 times']]}
          value={n}
          onChange={(k) => set({ times: DEFAULT_TIMES[k].map((d, i) => (f.times.length === k ? f.times[i] : d)) })}
        />
      </Field>
      <Field label={n === 1 ? 'Time' : 'Times'} hint={dupTimes ? 'Two times are the same. Change one so you get separate reminders.' : 'Tap a time to change it.'}>
        <View style={sh.times}>
          {f.times.map((t, i) => (
            <WhenField
              key={i + ':' + n}
              mode="time"
              label={'Time ' + (i + 1)}
              value={at(dkey(new Date()), t)}
              onChange={(d) => {
                const times = f.times.slice();
                times[i] = hhmm(d);
                set({ times });
              }}
            />
          ))}
        </View>
      </Field>

      <Field label="Starting">
        <View style={{ alignItems: 'flex-start' }}>
          <WhenField mode="date" label="Start date" value={parseD(f.start)} onChange={(d) => set({ start: dkey(d) })} />
        </View>
      </Field>
      <Field label="For how long">
        <Choice
          label="For how long"
          options={[...DAY_PRESETS.map((d) => [String(d), d + ' days'] as [string, string]), ['0', 'Ongoing'], ['custom', 'Other']]}
          value={customDays ? 'custom' : String(f.days)}
          onChange={(v) => {
            if (v === 'custom') {
              setCustomDays(true);
              if (!f.days) set({ days: 10 });
            } else {
              setCustomDays(false);
              set({ days: +v });
            }
          }}
        />
        {customDays ? <Stepper label="days" value={f.days + ' days'} onDec={() => inc('days', -1)} onInc={() => inc('days', 1)} /> : null}
      </Field>

      <Field label={med ? 'Instructions from the label' : 'Notes from your physio'}>
        <Input value={f.notes} onChangeText={(v) => set({ notes: v })} placeholder={med ? 'For example, take with food' : 'For example, stop if pain goes above 6/10'} multiline />
      </Field>

      {editing ? (
        <Button
          label={'Remove from my plan'}
          variant="danger"
          full
          onPress={() =>
            Alert.alert('Remove ' + editing.name + '?', 'Its reminders stop. Your history is kept.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Remove', style: 'destructive', onPress: () => onRemove(editing) },
            ])
          }
        />
      ) : null}
      <Small>Enter what’s on your prescription label. License to Pill doesn’t check doses.</Small>
    </Sheet>
  );
}

/* ---------- log an exercise session ---------- */
export type PhysioForm = { key: string; sets: number; pain: number; note: string };
export function PhysioSheet({ data, form, setForm, onClose, onSave }: { data: Data; form: PhysioForm | null; setForm: (f: PhysioForm) => void; onClose: () => void; onSave: () => void }) {
  if (!form) return null;
  const it = data.items.find((i) => i.id === form.key.split('@')[0]);
  const max = it && it.type === 'physio' ? it.sets : form.sets;
  return (
    <Sheet visible title="Log session" onClose={onClose} footer={<Button label="Save session" size="lg" full onPress={onSave} haptic={false} />}>
      <View style={{ gap: 4 }}>
        <Title style={{ fontSize: 26 }}>{it ? it.name : 'Exercise'}</Title>
        <Sub>{(it ? doseLine(it) + ' · ' : '') + fmtTime(form.key.split('@')[1])}</Sub>
      </View>
      <Field label="Sets done">
        <Stepper label="sets" value={form.sets + ' of ' + max} onDec={() => setForm({ ...form, sets: Math.max(0, form.sets - 1) })} onInc={() => setForm({ ...form, sets: Math.min(10, form.sets + 1) })} />
      </Field>
      <Field label="Pain during the session" hint="0 means no pain, 10 the worst you can imagine.">
        <View style={sh.pain}>
          {Array.from({ length: 11 }, (_, i) => (
            <Pressable
              key={i}
              onPress={() => setForm({ ...form, pain: i })}
              style={[sh.painB, i === form.pain && { backgroundColor: C.primary, borderColor: C.primary }]}
              accessibilityRole="radio"
              accessibilityState={{ selected: i === form.pain }}
              accessibilityLabel={'Pain ' + i + ' out of 10'}
            >
              <Text style={[sh.painT, i === form.pain && { color: C.onPrimary }]}>{i}</Text>
            </Pressable>
          ))}
        </View>
      </Field>
      <Field label="Note (optional)">
        <Input value={form.note} onChangeText={(v) => setForm({ ...form, note: v })} placeholder="For example, stiff at the start" multiline />
      </Field>
    </Sheet>
  );
}

/* ---------- reminders explainer (before the system prompt) ---------- */
export function ReminderSheet({ visible, canAsk, onEnable, onClose }: { visible: boolean; canAsk: boolean; onEnable: () => void; onClose: () => void }) {
  return (
    <Sheet visible={visible} title="Reminders" onClose={onClose} closeLabel="Not now" footer={<Button label={canAsk ? 'Turn on reminders' : 'Open Settings'} icon="bell" size="lg" full onPress={onEnable} />}>
      <View style={sh.bell}>
        <Icon name="bell" size={34} color={C.primary} />
      </View>
      <Title style={{ fontSize: 26 }}>Never miss a dose</Title>
      <Sub>License to Pill sends a notification at each time in your plan, even when the app is closed and you’re offline.</Sub>
      <Card style={{ gap: 14 }}>
        {[
          'Tap Taken, Snooze or Skip right on the notification.',
          "A second reminder 30 minutes later if you haven't logged it.",
          "Reminders repeat every week, so they keep coming even if you don't open the app.",
        ].map((t) => (
          <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <Icon name="check" size={20} color={C.primary} />
            <T style={{ flex: 1, fontSize: 16 }}>{t}</T>
          </View>
        ))}
      </Card>
      <Small>{canAsk ? 'Your phone will ask you to allow notifications next.' : 'Notifications are turned off for License to Pill. Turn them on in Settings > Notifications.'}</Small>
    </Sheet>
  );
}

/* ---------- restore a backup ---------- */
export function RestoreSheet({ visible, onClose, onRestore }: { visible: boolean; onClose: () => void; onRestore: (d: Data) => void }) {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const choose = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
      if (r.canceled || !r.assets?.[0]) return;
      setText(await new File(r.assets[0].uri).text());
    } catch {
      setMsg("Couldn't open that file. Try pasting the backup text instead.");
    }
  };
  const go = () => {
    try {
      const d = JSON.parse(text);
      if (!isData(d)) throw new Error('bad');
      onRestore(d);
    } catch {
      setMsg("That doesn't look like a backup. Paste the whole text, starting with {");
    }
  };
  return (
    <Sheet visible={visible} title="Restore a backup" onClose={onClose} footer={<Button label="Restore" size="lg" full onPress={go} disabled={!text.trim()} />}>
      <Banner tone="warn" text="Restoring replaces the plan and history on this phone." />
      {msg ? <Banner tone="danger" text={msg} /> : null}
      <Field label="Paste your backup">
        <Input value={text} onChangeText={setText} placeholder="Paste the backup text here" multiline autoCapitalize="none" autoCorrect={false} style={{ minHeight: 160, fontSize: 13 }} />
      </Field>
      <Button label="Choose a backup file" variant="secondary" icon="photo" onPress={choose} />
      <Small>Backups from PillTime and the earlier web version work too.</Small>
    </Sheet>
  );
}

const sh = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.bg },
  headerBtn: { minWidth: 70, minHeight: 44, justifyContent: 'center' },
  headerBtnT: { fontSize: 17, color: C.primary, fontWeight: '600' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: C.text },
  body: { padding: 20, gap: 20, paddingBottom: 40 },
  footer: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.bg },
  optIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' },
  reading: { alignItems: 'center', gap: 14, paddingVertical: 60 },
  suggestion: { minHeight: 48, justifyContent: 'center' },
  line: { borderTopWidth: 1, borderTopColor: C.line },
  cands: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cand: { maxWidth: '100%', minHeight: 40, paddingHorizontal: 14, borderRadius: R.pill, backgroundColor: C.primarySoft, justifyContent: 'center' },
  candT: { fontSize: 15, fontWeight: '600', color: C.primaryDark },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  whenIos: { minHeight: 44, justifyContent: 'center', alignItems: 'flex-start' },
  whenAndroid: { minHeight: 48, paddingHorizontal: 18, borderRadius: R.md, borderWidth: 1.5, borderColor: C.lineStrong, backgroundColor: C.card, justifyContent: 'center' },
  pain: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  painB: { width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: C.lineStrong, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  painT: { fontSize: 17, fontWeight: '600', color: C.text },
  bell: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
