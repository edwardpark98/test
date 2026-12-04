import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextInput, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { C, R, TYPE } from './theme';

export const tap = () => Haptics.selectionAsync().catch(() => {});
export const success = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

/* ---------- text ---------- */
type TP = TextProps & { style?: StyleProp<TextStyle> };
export const T = ({ style, ...p }: TP) => <Text {...p} style={[TYPE.body, style]} />;
export const Title = ({ style, ...p }: TP) => <Text accessibilityRole="header" {...p} style={[TYPE.title, style]} />;
export const H2 = ({ style, ...p }: TP) => <Text accessibilityRole="header" {...p} style={[TYPE.h2, style]} />;
export const H3 = ({ style, ...p }: TP) => <Text {...p} style={[TYPE.h3, style]} />;
export const Sub = ({ style, ...p }: TP) => <Text {...p} style={[TYPE.sub, style]} />;
export const Small = ({ style, ...p }: TP) => <Text {...p} style={[TYPE.small, style]} />;
export const Label = ({ style, ...p }: TP) => <Text {...p} style={[TYPE.label, style]} />;

/* ---------- icons ---------- */
export type IconName = 'today' | 'plan' | 'history' | 'settings' | 'plus' | 'camera' | 'photo' | 'keyboard' | 'pill' | 'exercise' | 'check' | 'close' | 'chevron' | 'bell' | 'undo';
export function Icon({ name, size = 22, color = C.text, stroke = 2 }: { name: IconName; size?: number; color?: string; stroke?: number }) {
  const p = { fill: 'none', stroke: color, strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      {name === 'today' && (
        <>
          <Circle cx={12} cy={12} r={4} {...p} />
          <Path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" {...p} />
        </>
      )}
      {name === 'plan' && <Path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" {...p} strokeWidth={stroke + 0.4} />}
      {name === 'history' && <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" {...p} />}
      {name === 'settings' && (
        <>
          <Circle cx={12} cy={12} r={3} {...p} />
          <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" {...p} strokeWidth={stroke - 0.4} />
        </>
      )}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...p} strokeWidth={stroke + 0.4} />}
      {name === 'camera' && (
        <>
          <Path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H7l1.5-2h7L17 6h1.5A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" {...p} />
          <Circle cx={12} cy={13} r={3.5} {...p} />
        </>
      )}
      {name === 'photo' && (
        <>
          <Rect x={3} y={4} width={18} height={16} rx={2.5} {...p} />
          <Circle cx={9} cy={10} r={1.6} {...p} />
          <Path d="M21 16l-5-5-8 8" {...p} />
        </>
      )}
      {name === 'keyboard' && (
        <>
          <Rect x={2.5} y={6} width={19} height={12} rx={2} {...p} />
          <Path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" {...p} />
        </>
      )}
      {name === 'pill' && (
        <>
          <Path d="M10.5 20.5a5 5 0 0 1-7.07-7.07l9.9-9.9a5 5 0 0 1 7.07 7.07z" {...p} />
          <Path d="M8.5 8.5l7 7" {...p} />
        </>
      )}
      {name === 'exercise' && (
        <>
          <Circle cx={13} cy={4.5} r={2} {...p} />
          <Path d="M7 21l3-6 3 2v5M10 15l1.5-5L16 12l3-2M11.5 10L8 9l-2.5 3" {...p} />
        </>
      )}
      {name === 'check' && <Path d="M5 12.5l4.5 4.5L19 7.5" {...p} strokeWidth={stroke + 0.4} />}
      {name === 'close' && <Path d="M6 6l12 12M18 6L6 18" {...p} />}
      {name === 'chevron' && <Path d="M9 6l6 6-6 6" {...p} />}
      {name === 'bell' && <Path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0" {...p} />}
      {name === 'undo' && <Path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2" {...p} />}
    </Svg>
  );
}

/* ---------- buttons ---------- */
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
export function Button({
  label, onPress, variant = 'primary', icon, size = 'md', full, style, disabled, accessibilityLabel, haptic = true,
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  size?: 'sm' | 'md' | 'lg';
  full?: boolean;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  accessibilityLabel?: string;
  haptic?: boolean;
}) {
  const fg = variant === 'primary' ? C.onPrimary : variant === 'danger' ? C.danger : C.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        if (haptic) tap();
        onPress();
      }}
      style={({ pressed }) => [
        b.base,
        size === 'sm' ? b.sm : size === 'lg' ? b.lg : b.md,
        variant === 'primary' && { backgroundColor: pressed ? C.primaryDark : C.primary },
        variant === 'secondary' && { backgroundColor: pressed ? C.primarySoft : C.card, borderWidth: 1.5, borderColor: C.lineStrong },
        variant === 'ghost' && { backgroundColor: pressed ? C.primarySoft : 'transparent' },
        variant === 'danger' && { backgroundColor: pressed ? C.dangerSoft : C.card, borderWidth: 1.5, borderColor: C.danger },
        full && { alignSelf: 'stretch' },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={size === 'sm' ? 18 : 20} color={fg} /> : null}
      <Text style={[b.text, size === 'sm' && { fontSize: 15 }, size === 'lg' && { fontSize: 18 }, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}
const b = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: R.md },
  sm: { minHeight: 44, paddingHorizontal: 14 },
  md: { minHeight: 50, paddingHorizontal: 18 },
  lg: { minHeight: 56, paddingHorizontal: 22, borderRadius: R.lg },
  text: { fontSize: 17, fontWeight: '600' },
});

/* ---------- surfaces ---------- */
export function Card({ children, style, onPress, accessibilityLabel }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  if (!onPress) return <View style={[u.card, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [u.card, pressed && { backgroundColor: '#F7F9FA' }, style]}>
      {children}
    </Pressable>
  );
}

export function Banner({ tone, title, text, action }: { tone: 'danger' | 'warn' | 'info'; title?: string; text: string; action?: { label: string; onPress: () => void } }) {
  const bg = tone === 'danger' ? C.dangerSoft : tone === 'warn' ? C.warnSoft : C.primarySoft;
  const fg = tone === 'danger' ? C.danger : tone === 'warn' ? C.warnText : C.primaryDark;
  return (
    <View style={[u.banner, { backgroundColor: bg }]} accessibilityRole={tone === 'danger' ? 'alert' : undefined}>
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <H3 style={{ color: fg }}>{title}</H3> : null}
        <Sub style={{ color: fg }}>{text}</Sub>
      </View>
      {action ? <Button label={action.label} onPress={action.onPress} size="sm" variant={tone === 'danger' ? 'danger' : 'secondary'} /> : null}
    </View>
  );
}

export function Progress({ value, color = C.primary }: { value: number; color?: string }) {
  return (
    <View style={u.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}>
      <View style={[u.fill, { width: `${Math.max(0, Math.min(1, value)) * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

export function SectionHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={u.section}>
      <H2 style={{ fontSize: 18 }}>{title}</H2>
      {right}
    </View>
  );
}

/* ---------- form controls ---------- */
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Label>{label}</Label>
      {children}
      {hint ? <Small>{hint}</Small> : null}
    </View>
  );
}

export function Input(p: React.ComponentProps<typeof TextInput>) {
  return <TextInput placeholderTextColor={C.placeholder} {...p} style={[u.input, p.multiline && u.multiline, p.style]} />;
}

export function Choice<V extends string | number>({ options, value, onChange, label }: { options: [V, string][]; value: V; onChange: (v: V) => void; label?: string }) {
  return (
    <View style={u.choices} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map(([v, text]) => {
        const on = v === value;
        return (
          <Pressable
            key={String(v)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => {
              tap();
              onChange(v);
            }}
            style={[u.choice, on && u.choiceOn]}
          >
            <Text style={[u.choiceT, on && { color: C.onPrimary }]}>{text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stepper({ value, onDec, onInc, label }: { value: string; onDec: () => void; onInc: () => void; label: string }) {
  return (
    <View style={u.stepper}>
      <Pressable style={u.stepB} onPress={() => { tap(); onDec(); }} accessibilityRole="button" accessibilityLabel={'Less ' + label}>
        <Text style={u.stepBT}>−</Text>
      </Pressable>
      <Text style={u.stepT} accessibilityLiveRegion="polite">{value}</Text>
      <Pressable style={u.stepB} onPress={() => { tap(); onInc(); }} accessibilityRole="button" accessibilityLabel={'More ' + label}>
        <Text style={u.stepBT}>+</Text>
      </Pressable>
    </View>
  );
}

export const u = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 16, gap: 12, borderWidth: 1, borderColor: C.line },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: R.lg, padding: 16 },
  track: { height: 10, borderRadius: 5, backgroundColor: '#E5EAEE', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  input: { minHeight: 52, paddingHorizontal: 14, borderRadius: R.md, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.lineStrong, fontSize: 17, color: C.text },
  multiline: { minHeight: 96, paddingTop: 14, paddingBottom: 14, textAlignVertical: 'top' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 44, paddingHorizontal: 16, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.lineStrong, backgroundColor: C.card, justifyContent: 'center' },
  choiceOn: { backgroundColor: C.primary, borderColor: C.primary },
  choiceT: { fontSize: 16, fontWeight: '600', color: C.text },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, paddingHorizontal: 4, borderRadius: R.md, backgroundColor: C.card, borderWidth: 1.5, borderColor: C.lineStrong },
  stepB: { width: 48, height: 44, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center' },
  stepBT: { fontSize: 26, color: C.primary, fontWeight: '500' },
  stepT: { flex: 1, fontSize: 17, fontWeight: '600', color: C.text, textAlign: 'center' },
});
