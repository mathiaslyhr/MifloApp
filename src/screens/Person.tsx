import React from 'react';
import {StyleSheet} from 'react-native';
import {Arrive, Face, Tag, Text} from '../core/ui';
import type {RoomPlayer} from '../core/rooms/types';
import {avatarUrlFor} from '../core/social/socialService';
import {spacing} from '../theme';

/** Someone in the match, on a line of their own. They arrive when they join. */
export function Person({player, tag}: {player: RoomPlayer; tag?: string}) {
  return (
    <Arrive style={styles.person}>
      <Face name={player.name} photo={avatarUrlFor(player.avatarPath)} size={36} />
      <Text variant="label" numberOfLines={1} style={styles.name}>
        {player.name}
      </Text>
      {tag ? <Tag>{tag}</Tag> : null}
    </Arrive>
  );
}

const styles = StyleSheet.create({
  person: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  name: {flex: 1},
});
