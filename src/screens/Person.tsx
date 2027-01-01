import React from 'react';
import {StyleSheet} from 'react-native';
import {Arrive, Face, Tag, Text} from '../core/ui';
import {spacing} from '../theme';

/** Someone in the game, on a line of their own, with the number they joined as. */
export function Person({name, number, tag}: {name: string; number: number; tag?: string}) {
  return (
    <Arrive style={styles.person}>
      <Face name={name} number={number} size={40} />
      <Text variant="label" numberOfLines={1} style={styles.name}>
        {name}
      </Text>
      {tag ? <Tag>{tag}</Tag> : null}
    </Arrive>
  );
}

const styles = StyleSheet.create({
  person: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  name: {flex: 1},
});
