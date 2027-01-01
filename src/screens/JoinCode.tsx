import React, {useEffect, useRef, useState} from 'react';
import {Animated, StyleSheet, TextInput} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Code, getReduceMotion, toast} from '../core/ui';
import {haptics} from '../core/haptics';
import {useAppNavigation} from '../core/navigation/types';
import {CODE_LENGTH, readCode} from '../core/rooms/readCode';
import {BackendUnavailableError, isNetworkError, joinRoom} from '../core/rooms/roomService';
import {myPlayerName, NoProfileError} from '../core/social/socialService';
import {motion} from '../theme';

/** Type the code and you are in: the fourth letter joins, there is no button. */
export function JoinCode({linked = ''}: {/** The code from a link, which joins by itself. */ linked?: string}) {
  const {t} = useTranslation();
  const navigation = useAppNavigation();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<TextInput>(null);
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (linked.length === CODE_LENGTH) {
      setCode(linked);
      join(linked);
    }
    // A link joins once; `join` is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linked]);

  async function join(wanted: string) {
    setBusy(true);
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
      const offline = isNetworkError(err);
      toast.error(
        err instanceof BackendUnavailableError
          ? t('join.errorUnavailable')
          : offline
            ? t('join.errorNetwork')
            : t('join.errorBadCode'),
      );
      if (!getReduceMotion()) {
        shake.setValue(1);
        Animated.timing(shake, {toValue: 0, duration: motion.duration.slow, useNativeDriver: true}).start();
      }
      setCode('');
      setBusy(false);
      input.current?.focus();
    }
  }

  function type(text: string) {
    if (busy) {
      return;
    }
    const next = readCode(text);
    setCode(next);
    if (next.length === CODE_LENGTH && next !== code) {
      join(next);
    }
  }

  return (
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
      <Code value={code} typing={!busy} />
      {/* The real field lies on top, unseen, so a tap types and a long press pastes. */}
      <TextInput
        ref={input}
        value={code}
        onChangeText={type}
        autoFocus={linked.length !== CODE_LENGTH}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect={false}
        spellCheck={false}
        caretHidden
        accessibilityLabel={t('join.codeLabel')}
        style={styles.field}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // iOS gives no touches to anything fully see-through.
  field: {...StyleSheet.absoluteFill, opacity: 0.02},
});
