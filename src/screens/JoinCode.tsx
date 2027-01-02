import React, {useEffect, useRef, useState} from 'react';
import {Animated, StyleSheet, TextInput, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Button, Code, getReduceMotion, Text} from '../core/ui';
import {haptics} from '../core/haptics';
import {useAppNavigation} from '../core/navigation/types';
import {CODE_LENGTH, readCode} from '../core/rooms/readCode';
import {BackendUnavailableError, isNetworkError, joinRoom} from '../core/rooms/roomService';
import {myPlayerName, NoProfileError} from '../core/social/socialService';
import {motion, spacing} from '../theme';

type Props = {
  /** The code from a link. */
  linked?: string;
  /** Join with it at once. */
  now?: boolean;
};

/** Four boxes and a button. Wrong code? It stays, and you tap the letter you want to change. */
export function JoinCode({linked = '', now}: Props) {
  const {t} = useTranslation();
  const navigation = useAppNavigation();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  /** The letter you tapped to change. Otherwise you type at the end. */
  const [fix, setFix] = useState<number | null>(null);
  const input = useRef<TextInput>(null);
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (linked.length === CODE_LENGTH) {
      setCode(linked);
      if (now) {
        join(linked);
      }
    }
    // Once per link; `join` is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linked, now]);

  async function join(wanted: string) {
    setBusy(true);
    setWrong(null);
    try {
      const room = await joinRoom(wanted, await myPlayerName());
      haptics.success();
      const lobby = {roomId: room.id};
      const {routes} = navigation.getState();
      const open = routes.find(r => r.name === 'Lobby');
      if (!open) {
        // From a link the Join page goes away; from Home there is nothing to replace.
        const go = routes[routes.length - 1].name === 'Join' ? navigation.replace : navigation.navigate;
        go('Lobby', lobby);
      } else if ((open.params as typeof lobby).roomId === room.id) {
        // Your own link, or a second tap: you are already in there.
        navigation.popTo('Lobby', lobby);
      } else {
        // Leaves the match you were waiting in.
        navigation.reset({index: 1, routes: [{name: 'Tabs'}, {name: 'Lobby', params: lobby}]});
      }
      setCode('');
      setBusy(false);
    } catch (err) {
      if (err instanceof NoProfileError) {
        setCode('');
        setBusy(false);
        navigation.navigate('Name', {code: wanted});
        return;
      }
      haptics.error();
      setWrong(
        err instanceof BackendUnavailableError
          ? t('join.errorUnavailable')
          : isNetworkError(err)
            ? t('join.errorNetwork')
            : t('join.errorBadCode'),
      );
      if (!getReduceMotion()) {
        shake.setValue(1);
        Animated.timing(shake, {toValue: 0, duration: motion.duration.slow, useNativeDriver: true}).start();
      }
      setBusy(false);
      input.current?.focus();
    }
  }

  const full = code.length === CODE_LENGTH;

  function type(text: string) {
    if (!busy) {
      setCode(readCode(text));
      setFix(null);
      setWrong(null);
    }
  }

  function choose(box: number) {
    setFix(box < code.length ? box : null);
    input.current?.focus();
  }

  return (
    <View style={styles.join}>
      <Animated.View
        style={{
          transform: [
            {
              translateX: shake.interpolate({
                inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
                outputRange: [0, 4, -7, 9, -9, 0],
              }),
            },
          ],
        }}>
        {/* The real field is unseen; the boxes show what is in it. */}
        <TextInput
          ref={input}
          value={code}
          onChangeText={type}
          selection={fix === null ? undefined : {start: fix, end: fix + 1}}
          onSubmitEditing={() => full && !busy && join(code)}
          submitBehavior="submit"
          returnKeyType="go"
          autoFocus={linked.length !== CODE_LENGTH}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect={false}
          spellCheck={false}
          caretHidden
          accessibilityLabel={t('join.codeLabel')}
          style={styles.field}
        />
        <Code value={code} at={busy ? undefined : fix ?? code.length} wrong={!!wrong} busy={busy} onPress={choose} />
      </Animated.View>
      {wrong ? (
        <Text color="minus" align="center" accessibilityLiveRegion="polite">
          {wrong}
        </Text>
      ) : null}
      <Button
        look="main"
        label={busy ? t('join.joining') : t('join.join')}
        disabled={!full || busy}
        onPress={() => join(code)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  join: {gap: spacing.xl},
  field: {...StyleSheet.absoluteFill, opacity: 0},
});
