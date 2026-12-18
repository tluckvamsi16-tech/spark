import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useApp, useColors } from '../state/AppContext';
import { READING_WIDTH, radius, spacing, typeScale, type TypeVariant } from '../theme/tokens';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

// ───────── Typography ─────────
interface TProps extends TextProps {
  variant?: TypeVariant;
  color?: string;
  muted?: boolean;
  center?: boolean;
}

/** Text that follows the in-app text-size setting on top of the system font scale. */
export function T({ variant = 'body', color, muted, center, style, ...rest }: TProps) {
  const { settings, colors } = useApp();
  const base = typeScale[variant];
  const scale = settings.textScale;
  return (
    <Text
      maxFontSizeMultiplier={2}
      {...rest}
      style={[
        {
          fontSize: base.fontSize * scale,
          lineHeight: base.lineHeight * scale,
          fontWeight: base.fontWeight as TextStyle['fontWeight'],
          color: color ?? (muted ? colors.textMuted : colors.text),
          textAlign: center ? 'center' : undefined,
          fontVariant: variant === 'mono' ? ['tabular-nums'] : undefined,
        },
        style,
      ]}
    />
  );
}

// ───────── Layout ─────────
export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  contentStyle,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const inner = <View style={[styles.reading, contentStyle]}>{children}</View>;
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: colors.background }}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {inner}
        </ScrollView>
      ) : (
        <View style={[styles.scroll, { flex: 1 }]}>{inner}</View>
      )}
    </SafeAreaView>
  );
}

export function Gap({ size = 'md' }: { size?: keyof typeof spacing }) {
  return <View style={{ height: spacing[size] }} />;
}

export function Row({
  children,
  style,
  gap = spacing.sm,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  gap?: number;
  accessibilityLabel?: string;
}) {
  return (
    <View
      accessible={accessibilityLabel ? true : undefined}
      accessibilityLabel={accessibilityLabel}
      style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}
    >
      {children}
    </View>
  );
}

// ───────── Surfaces ─────────
interface CardProps extends Omit<PressableProps, 'style' | 'children'> {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'default' | 'alt' | 'primary';
  accessibilityLabel?: string;
}

export function Card({ children, style, onPress, tone = 'default', ...rest }: CardProps) {
  const colors = useColors();
  const bg = tone === 'primary' ? colors.primarySoft : tone === 'alt' ? colors.surfaceAlt : colors.surface;
  const content = (pressed: boolean) => [
    styles.card,
    { backgroundColor: bg, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
    style,
  ];
  if (!onPress) return <View style={content(false)}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => content(pressed)} {...rest}>
      {children}
    </Pressable>
  );
}

// ───────── Controls ─────────
interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}

export function Button({ label, onPress, kind = 'primary', icon, disabled, loading, style, accessibilityHint }: ButtonProps) {
  const colors = useColors();
  const palette = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
    secondary: { bg: colors.surface, fg: colors.primary, border: colors.primary },
    ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
    danger: { bg: colors.surface, fg: colors.danger, border: colors.danger },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <Row gap={spacing.sm} style={{ justifyContent: 'center' }}>
          {icon ? <Ionicons name={icon} size={20} color={palette.fg} /> : null}
          <T variant="bodyStrong" color={palette.fg}>
            {label}
          </T>
        </Row>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
}) {
  const colors = useColors();
  const fg = selected ? colors.onPrimary : color ?? colors.text;
  const body = (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.primary : colors.surfaceAlt,
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
    >
      <T variant="label" color={fg}>
        {label}
      </T>
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      hitSlop={6}
      style={{ minHeight: 44, justifyContent: 'center' }}
    >
      {body}
    </Pressable>
  );
}

export function ProgressBar({ value, color, label }: { value: number; color?: string; label?: string }) {
  const colors = useColors();
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={[styles.track, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
    >
      <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: color ?? colors.primary, borderRadius: radius.pill }} />
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const colors = useColors();
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: spacing.xl, marginBottom: spacing.sm }}>
      <T variant="heading" accessibilityRole="header">
        {title}
      </T>
      {action && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={10} style={{ minHeight: 44, justifyContent: 'center' }}>
          <T variant="label" color={colors.primary}>
            {action}
          </T>
        </Pressable>
      ) : null}
    </Row>
  );
}

export function IconBadge({ name, color, size = 22 }: { name: IconName; color: string; size?: number }) {
  return (
    <View style={[styles.iconBadge, { backgroundColor: color + '22', width: size + 18, height: size + 18 }]}>
      <Ionicons name={name} size={size} color={color} />
    </View>
  );
}

export function Collapsible({
  title,
  icon,
  initiallyOpen = false,
  children,
  badge,
}: {
  title: string;
  icon?: IconName;
  initiallyOpen?: boolean;
  children: React.ReactNode;
  badge?: string;
}) {
  const colors = useColors();
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, padding: 0 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}${badge ? ', ' + badge : ''}`}
        onPress={() => setOpen((o) => !o)}
        style={{ padding: spacing.lg, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
      >
        {icon ? <Ionicons name={icon} size={20} color={colors.primary} /> : null}
        <T variant="heading" style={{ flex: 1 }}>
          {title}
        </T>
        {badge ? (
          <T variant="label" muted>
            {badge}
          </T>
        ) : null}
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
      </Pressable>
      {open ? <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }}>{children}</View> : null}
    </View>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={{ alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.sm }}>
      <Ionicons name={icon} size={40} color={colors.textMuted} />
      <T variant="heading" center>
        {title}
      </T>
      <T muted center>
        {body}
      </T>
      {action}
    </View>
  );
}

export function Loading() {
  const colors = useColors();
  return (
    <View style={{ padding: spacing.xxl, alignItems: 'center' }}>
      <ActivityIndicator color={colors.primary} accessibilityLabel="Loading" />
    </View>
  );
}

export function ErrorNote({ error }: { error: Error }) {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.dangerSoft, borderColor: colors.danger }]}>
      <T variant="bodyStrong" color={colors.danger}>
        Something went wrong
      </T>
      <T color={colors.danger}>{error.message}</T>
    </View>
  );
}

export function Bullet({ children, color }: { children: React.ReactNode; color?: string }) {
  const colors = useColors();
  return (
    <Row style={{ alignItems: 'flex-start' }} gap={spacing.md}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color ?? colors.primary, marginTop: 10 }} />
      <View style={{ flex: 1 }}>{typeof children === 'string' ? <T>{children}</T> : children}</View>
    </Row>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, alignItems: 'center' },
  reading: { width: '100%', maxWidth: READING_WIDTH, paddingTop: spacing.md },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.lg },
  button: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: { borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: 6 },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  iconBadge: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
