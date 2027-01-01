import React from 'react';
import {StyleSheet, View} from 'react-native';
import type {LucideIcon} from 'lucide-react-native';
import {radii, spacing, useColors} from '../../theme';
import {Text} from './Text';

type Props = {
  label: string;
  /** In front of the label. Leave it out on a row that belongs to the one above. */
  icon?: LucideIcon;
  /** The label is a fact about the value: grey, and lined up with the rows that have an icon. */
  fact?: boolean;
  /** What stands at the other end. */
  children?: React.ReactNode;
};

/** One line in a card: what it is to the left, the answer to the right. */
export function Row({label, icon: Icon, fact, children}: Props) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {fact ? (
        <View style={styles.icon}>{Icon ? <Icon size={18} strokeWidth={1.75} color={colors.soft} /> : null}</View>
      ) : null}
      <Text color={fact ? 'soft' : 'text'} numberOfLines={1} style={styles.label}>
        {label}
      </Text>
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text variant="label">{children}</Text>
      ) : (
        children
      )}
    </View>
  );
}

/** The hairline between two parts of a card. */
export function Rule() {
  const colors = useColors();
  return <View style={[styles.rule, {backgroundColor: colors.line}]} />;
}

/** Says who or what in a small pill. Not something you press. */
export function Tag({children}: {children: string}) {
  const colors = useColors();
  return (
    <View style={[styles.tag, {backgroundColor: colors.well, borderColor: colors.edge}]}>
      <Text variant="small">{children}</Text>
    </View>
  );
}

/** How far the text of a `fact` row is from the edge, for things that should line up with it. */
export const ROW_INDENT = 18 + spacing.md;

const styles = StyleSheet.create({
  row: {minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  icon: {width: 18},
  label: {flex: 1},
  rule: {height: 1},
  tag: {height: 28, justifyContent: 'center', paddingHorizontal: spacing.md + 2, borderRadius: radii.pill, borderWidth: 1},
});
