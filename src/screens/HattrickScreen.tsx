import React, {useEffect, useMemo, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useTranslation} from 'react-i18next';
import {Button, Header, Screen, Text, toast} from '../core/ui';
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
import {Board, HOLD, type Verdict} from '../games/hattrick/Board';
import {
  advanceBoard,
  applyMove,
  boardWinner,
  cellCriteria,
  passTurn,
  sideOfUser,
  validatePick,
} from '../games/hattrick/engine';
import {Clock} from '../games/hattrick/Clock';
import {MatchStats} from '../games/hattrick/MatchStats';
import {PlayerPicker} from '../games/hattrick/PlayerPicker';
import {Standing} from '../games/hattrick/Standing';
import {tieExampleAnswers} from '../games/hattrick/tieExamples';
import {TurnInfo, type Tone} from '../games/hattrick/TurnInfo';
import type {GridState} from '../games/hattrick/types';
import {spacing} from '../theme';

/** How long the host waits for a phone that has gone quiet before passing its turn. */
const QUIET_MS = 5000;

type Notice = {text: string; tone: Tone; sideId?: string; answered?: boolean};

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
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  /** Said at the top for a moment. With a `sideId` it is about what that player just did. */
  const [notice, setNotice] = useState<Notice | null>(null);
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => setNotice(null), HOLD);
      return () => clearTimeout(id);
    }
  }, [notice]);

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

  // Show what just happened on every phone, once, and never what happened before you came.
  const seen = useRef<GridState | null>(null);
  useEffect(() => {
    const was = seen.current;
    seen.current = state;
    if (!state || !was || !myId || was.signature !== state.signature) {
      return;
    }
    const mine = was.turnUserId === myId;
    const sideId = sideOfUser(was, was.turnUserId)?.id;
    const cell = state.board.findIndex((taken, i) => taken && !was.board[i]);
    const beat = state.beat && state.beat.seq !== was.beat?.seq ? state.beat : null;
    if (cell >= 0) {
      const {footballerId} = state.board[cell]!;
      setVerdict({cell, right: true, footballerId, seq: footballerId});
      setNotice({text: t('hattrick.correct'), tone: 'plus', sideId, answered: true});
      (mine ? haptics.success : haptics.tap)();
    } else if (beat?.kind === 'missed' && beat.cell !== undefined && beat.footballerId) {
      setVerdict({cell: beat.cell, right: false, footballerId: beat.footballerId, seq: `${beat.seq}`});
      setNotice({text: t('hattrick.notRight'), tone: 'minus', sideId, answered: true});
      (mine ? haptics.error : haptics.tap)();
    } else if (beat?.kind === 'timeout') {
      setNotice({text: t('hattrick.lateYou'), tone: 'warn', sideId});
      haptics.tap();
    } else if (state.turnUserId === myId && !mine) {
      haptics.tap();
    }
  }, [state, myId, t]);

  // The host writes down who won, once per board.
  const recorded = useRef('');
  useEffect(() => {
    if (!isHost || !state?.winner) {
      return;
    }
    const match = matchIdFrom(roomId, state.signature ?? JSON.stringify([state.rows, state.cols]));
    if (recorded.current !== match) {
      recorded.current = match;
      const board = state.sides.map(s => ({userId: s.id, name: s.name, score: boardWinner(state) === s.id ? 1 : 0}));
      recordGameResults(match, roomId, entriesFromStandings(board), 'hattrick').catch(() => {});
    }
  }, [isHost, state, roomId]);

  const examples = useMemo(() => (state ? tieExampleAnswers(state) : new Map()), [state]);

  /** Plays it at once. The search closes itself when you have seen whether it was right. */
  function answer(playerId: string) {
    if (!state || !myId || !myTurn || cell === null) {
      return false;
    }
    const right = validatePick(state, cell, playerId);
    play(
      right
        ? applyMove(state, cell, playerId, myId)
        : passTurn(state, myId, 'missed', {cell, footballerId: playerId}),
    );
    return right;
  }

  if (!state || !myId) {
    return <Screen top={<Header title={t('hattrick.title')} onBack={leave} />} onRefresh={refresh} />;
  }

  const offer = state.tieOffer;
  const answered = !!offer && !!mySide && offer.accepted.includes(mySide);
  const nameOf = (side?: string) => state.sides.find(s => s.id === side)?.name ?? '';
  const winner = boardWinner(state);
  const byPoints = state.winner === 'tie';
  // The one line that says what is going on.
  const status =
    winner === 'tie'
      ? t('hattrick.draw')
      : winner
        ? winner === mySide
          ? t(byPoints ? 'hattrick.youWonPoints' : 'hattrick.youWon')
          : t(byPoints ? 'hattrick.theyWonPoints' : 'hattrick.theyWon', {name: nameOf(winner)})
        : offer && !answered
          ? t('hattrick.theyOffer', {name: nameOf(offer.by)})
          : myTurn
            ? t('hattrick.yourTurn')
            : t('hattrick.othersTurn', {name: nameOf(state.turnUserId)});
  const tone: Tone = winner === 'tie' || (offer && !answered && !over) ? 'warn' : winner === mySide ? 'plus' : 'text';

  // Stays with whoever answered until everyone has seen how it went.
  const shown = notice?.sideId ?? sideOfUser(state, state.turnUserId)?.id;

  return (
    <Screen
      onRefresh={refresh}
      top={
        <Header
          title={status}
          onBack={leave}
          center={
            shown ? (
              <TurnInfo
                state={state}
                sideId={shown}
                answered={!!notice?.answered || over}
                text={notice?.text ?? status}
                tone={notice?.tone ?? tone}
              />
            ) : undefined
          }
        />
      }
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
      <View style={styles.middle}>
        <Standing state={state} turn={over ? winner ?? undefined : shown} />
        <Board
          state={state}
          verdict={verdict}
          examples={examples}
          onAsk={text => setNotice({text, tone: 'info'})}
          onPick={myTurn ? setCell : undefined}
          corner={over ? null : <Clock ms={state.turnDeadline - now} />}
        />
        <MatchStats state={state} />
      </View>
      <PlayerPicker
        asks={cell === null ? null : cellCriteria(state, cell)}
        used={state.usedFootballerIds}
        onPick={answer}
        onClose={() => setCell(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  middle: {gap: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg},
  foot: {minHeight: 64, flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, paddingVertical: spacing.sm},
  grow: {flex: 1},
  waiting: {flex: 1, height: 48, lineHeight: 48},
});
