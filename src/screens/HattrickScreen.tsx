import React, {useEffect, useMemo, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useTranslation} from 'react-i18next';
import {Button, Header, Screen, Seat, Text, toast} from '../core/ui';
import {haptics} from '../core/haptics';
import type {RootStackParamList} from '../core/navigation';
import {
  playMove,
  proposeTie,
  recordGameResults,
  respondTie,
  restartBoardGame,
} from '../core/rooms/roomService';
import {useLeaveMatch} from '../core/rooms/useLeaveMatch';
import {useOptimisticRoomState} from '../core/rooms/useOptimisticRoomState';
import {useRoom} from '../core/rooms/useRoom';
import {entriesFromStandings, matchIdFrom} from '../core/stats/recordEntries';
import {Board} from '../games/hattrick/Board';
import {
  advanceBoard,
  applyMove,
  cellCriteria,
  matchScores,
  passTurn,
  sideOfUser,
  validatePick,
} from '../games/hattrick/engine';
import {criterionLabel} from '../games/hattrick/grid';
import {PlayerPicker} from '../games/hattrick/PlayerPicker';
import {tieExampleAnswers} from '../games/hattrick/tieExamples';
import type {GridState} from '../games/hattrick/types';
import {clockLabel} from '../games/shared/format';
import {spacing} from '../theme';

/** How long the host waits for a phone that has gone quiet before passing its turn. */
const QUIET_MS = 5000;

/** Hattrick in a room. The rules are in engine.ts; this is the page and the traffic. */
export function HattrickScreen({route}: NativeStackScreenProps<RootStackParamList, 'Hattrick'>) {
  const {roomId} = route.params;
  const {t} = useTranslation();
  const {room, players, myId, isHost, refresh} = useRoom(roomId);
  const leave = useLeaveMatch(roomId, isHost);
  // Your own move shows at once. What the server says still decides.
  const {state, applyServer, applyOptimistic} = useOptimisticRoomState<GridState>();
  const [cell, setCell] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (room?.status === 'in_progress' && room.gameState) {
      applyServer(room.gameState as GridState);
    }
  }, [room, applyServer]);

  const offline = () => {
    haptics.error();
    toast.error(t('common.errorNetwork'));
  };
  const play = (next: GridState) => applyOptimistic(next, () => playMove(roomId, next)).catch(offline);
  const deal = (next: GridState) => applyOptimistic(next, () => restartBoardGame(roomId, next)).catch(offline);

  const over = !!state?.winner;
  const myTurn = !!state && !over && state.turnUserId === myId;
  const mySide = state && myId ? sideOfUser(state, myId)?.id : undefined;

  useEffect(() => {
    if (!over) {
      const id = setInterval(() => setNow(Date.now()), 500);
      return () => clearInterval(id);
    }
  }, [over]);

  // Out of time: your own phone passes the turn. The host does it for someone who is gone.
  const passed = useRef(0);
  useEffect(() => {
    if (!state || over || passed.current === state.turnDeadline) {
      return;
    }
    const late = now - state.turnDeadline;
    const gone = players.length > 0 && !players.some(p => p.userId === state.turnUserId);
    if (myTurn ? late >= 0 : isHost && (gone || late >= QUIET_MS)) {
      passed.current = state.turnDeadline;
      setCell(null);
      (myTurn ? play : deal)(passTurn(state, state.turnUserId, 'timeout'));
    }
    // `play` and `deal` are new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, state, players, myTurn, isHost, over]);

  // Say what just happened, once, and never what happened before you came.
  const heard = useRef<{beat: number; turn: string} | null>(null);
  useEffect(() => {
    if (!state || !myId) {
      return;
    }
    const was = heard.current;
    heard.current = {beat: state.beat?.seq ?? 0, turn: state.turnUserId};
    if (!was) {
      return;
    }
    const beat = state.beat;
    if (beat && beat.seq !== was.beat && (beat.kind === 'missed' || beat.kind === 'timeout')) {
      const mine = beat.sideId === mySide;
      const name = state.sides.find(s => s.id === beat.sideId)?.name ?? '';
      if (mine) {
        haptics.error();
        toast.error(t(beat.kind === 'missed' ? 'hattrick.wrongYou' : 'hattrick.lateYou'));
      } else {
        haptics.tap();
        toast.neutral(t(beat.kind === 'missed' ? 'hattrick.wrongThem' : 'hattrick.lateThem', {name}));
      }
    } else if (state.turnUserId === myId && was.turn !== myId) {
      haptics.tap();
    }
  }, [state, myId, mySide, t]);

  // The host writes down who won, once per board.
  const recorded = useRef('');
  useEffect(() => {
    if (!isHost || !state?.winner) {
      return;
    }
    const match = matchIdFrom(roomId, state.signature ?? JSON.stringify([state.rows, state.cols]));
    if (recorded.current !== match) {
      recorded.current = match;
      const board = state.sides.map(s => ({userId: s.id, name: s.name, score: state.winner === s.id ? 1 : 0}));
      recordGameResults(match, roomId, entriesFromStandings(board), 'hattrick').catch(() => {});
    }
  }, [isHost, state, roomId]);

  const examples = useMemo(() => (state ? tieExampleAnswers(state) : new Map()), [state]);

  function answer(playerId: string) {
    const at = cell;
    setCell(null);
    if (!state || !myId || !myTurn || at === null) {
      return;
    }
    if (validatePick(state, at, playerId)) {
      haptics.success();
      play(applyMove(state, at, playerId, myId));
    } else {
      play(passTurn(state, myId, 'missed'));
    }
  }

  if (!state || !myId) {
    return <Screen top={<Header title={t('hattrick.title')} onBack={leave} />} onRefresh={refresh} />;
  }

  const scores = matchScores(state);
  const offer = state.tieOffer;
  const answered = !!offer && !!mySide && offer.accepted.includes(mySide);
  const nameOf = (side?: string) => state.sides.find(s => s.id === side)?.name ?? '';
  const status =
    state.winner === 'tie'
      ? t('hattrick.draw')
      : state.winner
        ? state.winner === mySide
          ? t('hattrick.youWon')
          : t('hattrick.theyWon', {name: nameOf(state.winner)})
        : `${myTurn ? t('hattrick.yourTurn') : t('hattrick.othersTurn', {name: nameOf(state.turnUserId)})} ${clockLabel(
            state.turnDeadline - now,
          )}`;
  const asks = cell === null ? null : cellCriteria(state, cell);

  return (
    <Screen
      style={styles.page}
      onRefresh={refresh}
      top={<Header title={t('hattrick.title')} onBack={leave} />}
      foot={
        <View style={styles.foot}>
          {over ? (
            isHost ? (
              <Button
                look="main"
                label={t('hattrick.nextBoard')}
                onPress={() => deal(advanceBoard(state))}
                style={styles.grow}
              />
            ) : (
              <Text color="soft" align="center" style={styles.waiting}>
                {t('lobby.waiting')}
              </Text>
            )
          ) : offer && !answered && mySide ? (
            <>
              <Button
                label={t('hattrick.playOn')}
                onPress={() => respondTie(roomId, false).catch(offline)}
                style={styles.grow}
              />
              <Button
                look="main"
                label={t('hattrick.acceptDraw')}
                onPress={() => respondTie(roomId, true).catch(offline)}
                style={styles.grow}
              />
            </>
          ) : mySide ? (
            <>
              <Button
                label={offer ? t('hattrick.drawOffered') : t('hattrick.offerDraw')}
                disabled={!!offer}
                onPress={() => proposeTie(roomId).catch(offline)}
                style={styles.grow}
              />
              <Button
                label={t('hattrick.skip')}
                disabled={!myTurn}
                onPress={() => play(passTurn(state, myId))}
                style={styles.grow}
              />
            </>
          ) : null}
        </View>
      }>
      <View style={styles.sides}>
        {state.sides.map((s, i) => (
          <View key={s.id} accessible style={styles.sideOf}>
            <Seat size={32} name={s.name} number={i + 1} mine={s.id === mySide} />
            <Text color={!over && sideOfUser(state, state.turnUserId)?.id === s.id ? 'text' : 'soft'} numberOfLines={1}>
              {s.name}
            </Text>
            <Text variant="heading">{scores[s.id]}</Text>
          </View>
        ))}
      </View>
      <Text variant="heading" align="center">
        {status}
      </Text>
      <Board state={state} mySide={mySide} examples={examples} onPick={myTurn ? setCell : undefined} />
      {offer && !over && !answered ? (
        <Text color="soft" align="center">
          {t('hattrick.theyOffer', {name: nameOf(offer.by)})}
        </Text>
      ) : null}
      <PlayerPicker
        title={asks ? `${criterionLabel(asks.row)} + ${criterionLabel(asks.col)}` : null}
        used={state.usedFootballerIds}
        onPick={answer}
        onClose={() => setCell(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: {paddingVertical: spacing.md, gap: spacing.xl},
  sides: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: spacing.xl, rowGap: spacing.sm},
  sideOf: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  foot: {minHeight: 64, flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, paddingVertical: spacing.sm},
  grow: {flex: 1},
  waiting: {flex: 1, height: 48, lineHeight: 48},
});
