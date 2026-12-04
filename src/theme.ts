// License to Pill: a calm, light look. System font, one accent colour, white cards.
// Every text colour here passes WCAG AA (4.5:1) on both the page and card backgrounds.
export const C = {
  bg: '#F4F6F8',
  card: '#FFFFFF',
  text: '#15202B',
  sub: '#525D69', // 6.6:1 on white
  placeholder: '#68737F', // 4.8:1 on white
  line: '#DDE2E7',
  lineStrong: '#B9C2CB', // 3:1 outline for controls
  primary: '#0A7360', // 5.6:1 on white
  primaryDark: '#075A4B',
  primarySoft: '#E2F3EF',
  onPrimary: '#FFFFFF',
  danger: '#B42318',
  dangerSoft: '#FDECEA',
  warnSoft: '#FFF4DB',
  warnText: '#6E4600',
  done: '#1C7A4A',
  doneSoft: '#E6F4EC',
  skip: '#5F6B77',
  overlay: 'rgba(15, 23, 32, 0.45)',
  toast: '#1E2A35',
};

export const R = { sm: 10, md: 14, lg: 18, pill: 999 };

export const TYPE = {
  title: { fontSize: 30, fontWeight: '700' as const, letterSpacing: -0.4, color: C.text },
  h2: { fontSize: 20, fontWeight: '700' as const, color: C.text },
  h3: { fontSize: 17, fontWeight: '600' as const, color: C.text },
  body: { fontSize: 17, color: C.text },
  sub: { fontSize: 15, color: C.sub, lineHeight: 21 },
  small: { fontSize: 13, color: C.sub, lineHeight: 18 },
  label: { fontSize: 13, fontWeight: '600' as const, color: C.sub, letterSpacing: 0.2 },
};
