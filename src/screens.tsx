import React, { useState } from 'react';
import { StyleSheet, Switch, TextInput, View } from 'react-native';
import {
  activeOn, addDays, adherence, courseText, Data, dkey, Dose, doseLine, dosesFor, fmtDay, fmtLongDate, fmtTime, Item, LogEntry, parseD,
  settingsOf, timesText,
} from './lib';
import { PermState, ScheduleResult } from './notify';
import { C, R } from './theme';
import { Banner, Button, Card, H2, H3, Icon, Label, Progress, SectionHeader, Small, Sub, T, Title } from './ui';

export type Actions = {
  add: () => void;
  take: (key: string) => void;
  takeAll: (keys: string[]) => void;
  skip: (key: string) => void;
  undo: (day: string, key: string) => void;
  logPhysio: (key: string) => void;
  clearSample: () => void;
  edit: (it: Item) => void;
};
export type Alert = { msg: string; label: string; onPress: () => void } | null;

/* ---------- Today ---------- */
function DoseCard({ d, due, a }: { d: Dose; due: boolean; a: Actions }) {
  const it = d.item;
  const physio = it.type === 'physio';
  return (
    <Card style={[due && s.dueCard]}>
      <View style={s.doseTop}>
        <View style={[s.timePill, due && { backgroundColor: C.primary }]}>
          <T style={[s.timeT, due && { color: C.onPrimary }]}>{fmtTime(d.time)}</T>
        </View>
        {physio ? (
          <View style={s.kind}>
            <Icon name="exercise" size={16} color={C.primaryDark} />
            <Small style={{ color: C.primaryDark, fontWeight: '600' }}>Exercise</Small>
          </View>
        ) : null}
      </View>
      <View style={{ gap: 2 }}>
        <H3 style={{ fontSize: 19 }}>{it.name}</H3>
        <Sub>{doseLine(it)}</Sub>
        {it.notes ? <Small>{it.notes}</Small> : null}
      </View>
      <View style={s.doseActs}>
        <Button label="Skip" variant="secondary" size="sm" onPress={() => a.skip(d.key)} accessibilityLabel={'Skip ' + it.name} style={{ flex: 1 }} />
        <Button
          label={physio ? 'Log session' : 'Take'}
          icon={physio ? undefined : 'check'}
          variant={due ? 'primary' : 'secondary'}
          size="sm"
          onPress={() => (physio ? a.logPhysio(d.key) : a.take(d.key))}
          accessibilityLabel={(physio ? 'Log ' : 'Take ') + it.name}
          style={{ flex: 2 }}
          haptic={false}
        />
      </View>
    </Card>
  );
}

function DoneRow({ d, l, day, a }: { d: Dose; l: LogEntry; day: string; a: Actions }) {
  const skipped = l.s === 'skipped';
  const detail = l.pain != null ? (l.sets != null ? l.sets + ' sets · ' : '') + 'pain ' + l.pain + '/10' : '';
  return (
    <View style={s.doneRow}>
      <View style={[s.doneDot, { backgroundColor: skipped ? '#EEF1F4' : C.doneSoft }]}>
        <Icon name={skipped ? 'close' : 'check'} size={16} color={skipped ? C.skip : C.done} />
      </View>
      <View style={{ flex: 1 }}>
        <T style={{ fontWeight: '600' }}>{d.item.name}</T>
        <Small>
          {(skipped ? 'Skipped' : d.item.type === 'physio' ? 'Done' : 'Taken') + (l.at ? ' at ' + fmtTime(l.at) : '') + (detail ? ' · ' + detail : '')}
        </Small>
      </View>
      <Button label="Undo" variant="ghost" size="sm" onPress={() => a.undo(day, d.key)} accessibilityLabel={'Undo ' + d.item.name} />
    </View>
  );
}

export function Today({ data, a, now, alert }: { data: Data; a: Actions; now: Date; alert?: Alert }) {
  const [showDone, setShowDone] = useState(false);
  const k = dkey(now);
  const nm = now.getHours() * 60 + now.getMinutes();
  const doses = dosesFor(data, k);
  const log = data.logs[k] || {};
  const greet = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const due = doses.filter((d) => !log[d.key] && d.m <= nm);
  const later = doses.filter((d) => !log[d.key] && d.m > nm);
  const done = doses.filter((d) => log[d.key]);
  const taken = done.filter((d) => log[d.key].s !== 'skipped').length;
  const dueMeds = due.filter((d) => d.item.type === 'med');

  return (
    <>
      <View style={s.header}>
        <View style={{ flex: 1, gap: 4 }}>
          <Sub>{fmtLongDate(now)}</Sub>
          <Title>{greet + (data.name ? ', ' + data.name : '')}</Title>
        </View>
        <Button label="Add" icon="plus" size="sm" onPress={a.add} accessibilityLabel="Add a medicine or exercise" />
      </View>

      {alert ? <Banner tone="danger" title="Reminders are off" text={alert.msg} action={{ label: alert.label, onPress: alert.onPress }} /> : null}
      {data.sample ? (
        <Banner tone="info" title="This is an example plan" text="Have a look around, then add your own medicines." action={{ label: 'Start mine', onPress: a.clearSample }} />
      ) : null}

      {!doses.length ? (
        <Card style={{ alignItems: 'flex-start', gap: 14, paddingVertical: 24 }}>
          <View style={s.bigIcon}>
            <Icon name="pill" size={30} color={C.primary} />
          </View>
          <H2>Nothing to take today</H2>
          <Sub>Add a medicine or exercise and License to Pill will remind you when it’s time.</Sub>
          <Button label="Add a medicine or exercise" icon="plus" onPress={a.add} full />
        </Card>
      ) : (
        <>
          <Card>
            <View style={s.summaryTop}>
              <View style={{ flex: 1 }}>
                <H2>{taken + ' of ' + doses.length + ' done'}</H2>
                <Sub>
                  {due.length
                    ? due.length === 1
                      ? '1 due now'
                      : due.length + ' due now'
                    : later.length
                      ? 'Next: ' + later[0].item.name + ' at ' + fmtTime(later[0].time)
                      : 'All done for today. Nice work.'}
                </Sub>
              </View>
              <AdherenceBadge data={data} />
            </View>
            <Progress value={doses.length ? done.length / doses.length : 0} />
          </Card>

          {due.length ? (
            <View style={s.group}>
              <SectionHeader
                title="Due now"
                right={dueMeds.length > 1 ? <Button label={'Take all ' + dueMeds.length} variant="ghost" size="sm" onPress={() => a.takeAll(dueMeds.map((d) => d.key))} haptic={false} /> : undefined}
              />
              {due.map((d) => <DoseCard key={d.key} d={d} due a={a} />)}
            </View>
          ) : null}

          {later.length ? (
            <View style={s.group}>
              <SectionHeader title="Later today" />
              {later.map((d) => <DoseCard key={d.key} d={d} due={false} a={a} />)}
            </View>
          ) : null}

          {done.length ? (
            <View style={s.group}>
              <SectionHeader
                title={'Done (' + done.length + ')'}
                right={<Button label={showDone ? 'Hide' : 'Show'} variant="ghost" size="sm" onPress={() => setShowDone((v) => !v)} />}
              />
              {showDone ? <Card style={{ gap: 0, paddingVertical: 4 }}>{done.map((d) => <DoneRow key={d.key} d={d} l={log[d.key]} day={k} a={a} />)}</Card> : null}
            </View>
          ) : null}
        </>
      )}
      <Small style={{ textAlign: 'center', marginTop: 8 }}>Always follow your pharmacy label and your clinician’s advice.</Small>
    </>
  );
}

function AdherenceBadge({ data }: { data: Data }) {
  const wk = adherence(data, 7);
  if (wk == null) return null;
  return (
    <View style={s.badge} accessibilityLabel={'Last 7 days: ' + wk + ' percent done'}>
      <T style={{ fontSize: 20, fontWeight: '700', color: C.primaryDark }}>{wk}%</T>
      <Small style={{ color: C.primaryDark }}>last 7 days</Small>
    </View>
  );
}

/* ---------- My plan ---------- */
export function Plan({ data, a }: { data: Data; a: Actions }) {
  const k = dkey(new Date());
  const current = data.items.filter((it) => !it.days || addDays(it.start, it.days - 1) >= k);
  const finished = data.items.filter((it) => !current.includes(it));
  const group = (title: string, its: Item[]) =>
    its.length ? (
      <View style={s.group} key={title}>
        <SectionHeader title={title} />
        {its.map((it) => (
          <Card key={it.id} onPress={() => a.edit(it)} accessibilityLabel={'Edit ' + it.name}>
            <View style={s.planRow}>
              <View style={s.bigIconSm}>
                <Icon name={it.type === 'physio' ? 'exercise' : 'pill'} size={22} color={C.primary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <H3 style={{ fontSize: 18 }}>{it.name}</H3>
                <Sub>{doseLine(it)}</Sub>
                <Sub>{timesText(it.times.length) + ' · ' + it.times.map(fmtTime).join(', ')}</Sub>
                <Small style={{ marginTop: 2, color: activeOn(it, k) ? C.primaryDark : C.sub, fontWeight: '600' }}>{courseText(it, k)}</Small>
              </View>
              <Icon name="chevron" size={20} color={C.sub} />
            </View>
          </Card>
        ))}
      </View>
    ) : null;
  return (
    <>
      <View style={s.header}>
        <View style={{ flex: 1, gap: 4 }}>
          <Title>My plan</Title>
          <Sub>Tap anything to change or remove it.</Sub>
        </View>
        <Button label="Add" icon="plus" size="sm" onPress={a.add} accessibilityLabel="Add a medicine or exercise" />
      </View>
      {!data.items.length ? (
        <Card style={{ alignItems: 'flex-start', gap: 14, paddingVertical: 24 }}>
          <H2>Your plan is empty</H2>
          <Sub>Scan a medicine box, pharmacy label or exercise sheet, or type it in.</Sub>
          <Button label="Add a medicine or exercise" icon="plus" onPress={a.add} full />
        </Card>
      ) : (
        <>
          {group('Medicines', current.filter((i) => i.type === 'med'))}
          {group('Exercises', current.filter((i) => i.type === 'physio'))}
          {group('Finished', finished)}
        </>
      )}
    </>
  );
}

/* ---------- History ---------- */
export function History({ data }: { data: Data }) {
  const t = dkey(new Date());
  const bars = [];
  for (let i = 13; i >= 0; i--) {
    const k = addDays(t, -i);
    const ds = dosesFor(data, k);
    const lg = data.logs[k] || {};
    const n = ds.length;
    const tk = ds.filter((d) => lg[d.key] && lg[d.key].s !== 'skipped').length;
    bars.push({ k, n, tk, p: n ? tk / n : 0, today: i === 0 });
  }
  const a7 = adherence(data, 7);
  const a14 = adherence(data, 14);
  const days = [];
  for (let j = 0; j < 14; j++) {
    const dk = addDays(t, -j);
    const lg = data.logs[dk];
    if (!lg || !Object.keys(lg).length) continue;
    const entries = Object.keys(lg)
      .map((key) => {
        const [id, time] = key.split('@');
        return { key, time, it: data.items.find((x) => x.id === id), l: lg[key] };
      })
      .sort((x, y) => (x.time < y.time ? -1 : 1));
    days.push(
      <View key={dk} style={s.group}>
        <Label>{fmtDay(dk).toUpperCase()}</Label>
        <Card style={{ gap: 0, paddingVertical: 4 }}>
          {entries.map((e, i) => {
            const skipped = e.l.s === 'skipped';
            return (
              <View key={e.key} style={[s.histRow, i > 0 && s.rowLine]}>
                <Small style={{ width: 72, fontWeight: '600' }}>{fmtTime(e.time)}</Small>
                <T style={{ flex: 1 }}>{(e.it ? e.it.name : 'Removed item') + (e.l.pain != null ? ' · pain ' + e.l.pain + '/10' : '')}</T>
                <Small style={{ color: skipped ? C.skip : C.done, fontWeight: '600' }}>{skipped ? 'Skipped' : 'Done'}</Small>
              </View>
            );
          })}
        </Card>
      </View>,
    );
  }
  return (
    <>
      <View style={{ gap: 4 }}>
        <Title>History</Title>
        <Sub>How you’ve been getting on.</Sub>
      </View>
      <View style={s.stats}>
        <Card style={{ flex: 1, gap: 2 }}>
          <T style={s.statNum}>{a7 == null ? '–' : a7 + '%'}</T>
          <Small>done, last 7 days</Small>
        </Card>
        <Card style={{ flex: 1, gap: 2 }}>
          <T style={s.statNum}>{a14 == null ? '–' : a14 + '%'}</T>
          <Small>done, last 14 days</Small>
        </Card>
      </View>
      <Card>
        <H3>Last 14 days</H3>
        <View style={s.bars}>
          {bars.map((b) => (
            <View key={b.k} style={s.barCol} accessible accessibilityLabel={fmtDay(b.k) + ': ' + (b.n ? b.tk + ' of ' + b.n + ' done' : 'nothing scheduled')}>
              <View style={[s.bar, { height: `${b.n ? Math.max(4, b.p * 100) : 4}%`, backgroundColor: !b.n ? C.line : b.today ? C.primaryDark : C.primary }]} />
            </View>
          ))}
        </View>
        <View style={s.barLbls}>
          {bars.map((b) => (
            <Small key={b.k} style={s.barLbl}>{b.today ? 'T' : ['S', 'M', 'T', 'W', 'T', 'F', 'S'][parseD(b.k).getDay()]}</Small>
          ))}
        </View>
      </Card>
      {days.length ? days : <Sub>Nothing logged yet. When you tap Take on the Today screen, it shows up here.</Sub>}
    </>
  );
}

/* ---------- Settings ---------- */
export type SettingsActions = {
  setName: (n: string) => void;
  enableReminders: () => void;
  allowExact: () => void;
  test: () => void;
  setNag: (v: boolean) => void;
  backup: () => void;
  restore: () => void;
  wipe: () => void;
};
function dayWord(k: string) {
  const f = fmtDay(k);
  return f === 'Today' || f === 'Tomorrow' ? f.toLowerCase() : 'on ' + f;
}
function Row({ title, text, right, last }: { title: string; text?: string; right?: React.ReactNode; last?: boolean }) {
  return (
    <View style={[s.setRow, !last && s.rowLine]}>
      <View style={{ flex: 1, gap: 2 }}>
        <T style={{ fontWeight: '600' }}>{title}</T>
        {text ? <Small>{text}</Small> : null}
      </View>
      {right}
    </View>
  );
}
export function Settings({ data, m, perm, sched, version }: { data: Data; m: SettingsActions; perm: PermState | null; sched: ScheduleResult | null; version: string }) {
  const [name, setName] = useState(data.name);
  const next = sched?.next;
  const reminderText = !perm
    ? 'Checking…'
    : data.sample
      ? 'Reminders start when you add your own medicines.'
      : !perm.granted
        ? 'Off. Turn on to get a notification at each dose time, even when the app is closed.'
        : next
          ? 'On. Next: ' + next.doses.map((d) => d.item.name).join(', ') + ', ' + dayWord(next.day) + ' at ' + fmtTime(next.time) + '.'
          : 'On. Nothing coming up in your plan.';
  return (
    <>
      <Title>Settings</Title>

      <View style={s.group}>
        <Label>YOUR NAME</Label>
        <Card style={{ paddingVertical: 4 }}>
          <TextInput
            value={name}
            onChangeText={setName}
            onEndEditing={() => m.setName(name.trim())}
            onBlur={() => m.setName(name.trim())}
            placeholder="First name, for the greeting (optional)"
            placeholderTextColor={C.placeholder}
            autoComplete="given-name"
            textContentType="givenName"
            returnKeyType="done"
            style={s.nameInput}
            accessibilityLabel="Your first name"
          />
        </Card>
      </View>

      <View style={s.group}>
        <Label>REMINDERS</Label>
        <Card style={{ gap: 0, paddingVertical: 4 }}>
          <Row
            title="Phone reminders"
            text={reminderText}
            right={
              data.sample ? null : perm && !perm.granted ? (
                <Button label={perm.canAsk ? 'Turn on' : 'Settings'} size="sm" onPress={m.enableReminders} />
              ) : perm?.granted ? (
                <Button label="Test" variant="secondary" size="sm" onPress={m.test} />
              ) : null
            }
          />
          {perm?.granted && !perm.exact ? (
            <Row title="Exact timing" text="Your phone may deliver reminders a few minutes late until you allow alarms and reminders." right={<Button label="Allow" size="sm" onPress={m.allowExact} />} />
          ) : null}
          <Row
            title="Remind me again"
            text="A second reminder 30 minutes later if you haven't tapped Take or Skip."
            right={<Switch value={settingsOf(data).nag} onValueChange={m.setNag} trackColor={{ true: C.primary, false: C.lineStrong }} accessibilityLabel="Remind me again" />}
            last
          />
        </Card>
        {sched?.mode === 'window' && sched.until ? (
          <Small>Your plan is busy, so reminders are set up to {fmtDay(dkey(sched.until))}. Open the app before then to schedule more.</Small>
        ) : null}
      </View>

      <View style={s.group}>
        <Label>YOUR DATA</Label>
        <Card style={{ gap: 0, paddingVertical: 4 }}>
          <Row title="Back up" text="Your plan and history are stored only on this phone. Save a copy now and then." right={<Button label="Back up" variant="secondary" size="sm" onPress={m.backup} />} />
          <Row title="Restore" text="Load a backup. This replaces what's here." right={<Button label="Restore" variant="secondary" size="sm" onPress={m.restore} />} />
          <Row title="Erase everything" text="Removes your plan, history and reminders from this phone." right={<Button label="Erase" variant="danger" size="sm" onPress={m.wipe} />} last />
        </Card>
      </View>

      <View style={s.group}>
        <Label>ABOUT</Label>
        <Small>
          License to Pill {version}. It shows the plan you enter, reminds you, and records what you did. It doesn’t give medical advice or change your
          treatment. Photos you scan are read on your phone and never uploaded. Medicine names follow the NHS Dictionary of Medicines and Devices (dm+d),
          used under the Open Government Licence v3.0.
        </Small>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  group: { gap: 10 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  dueCard: { borderColor: C.primary, borderWidth: 2 },
  doseTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  timePill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: R.pill, backgroundColor: C.primarySoft },
  timeT: { fontSize: 15, fontWeight: '700', color: C.primaryDark },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  doseActs: { flexDirection: 'row', gap: 10 },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  doneDot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: R.md, backgroundColor: C.primarySoft },
  bigIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' },
  bigIconSm: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stats: { flexDirection: 'row', gap: 12 },
  statNum: { fontSize: 30, fontWeight: '700', color: C.text },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 120 },
  barCol: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: { borderRadius: 4 },
  barLbls: { flexDirection: 'row', gap: 5 },
  barLbl: { flex: 1, textAlign: 'center', fontSize: 12 },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: C.line },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  nameInput: { minHeight: 48, fontSize: 17, color: C.text },
});

