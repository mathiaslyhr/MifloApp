import {buildPromptPayloads} from '../../games/cult-hero/famePrior';
import {takeSessionPrompts} from '../../games/cult-hero/prompts';
import {DEFAULT_ROUNDS as CULT_HERO_ROUNDS} from '../../games/cult-hero/types';
import {createIndividualState} from '../../games/hattrick/engine';
import {generateGrid} from '../../games/hattrick/grid';
import {buildRounds} from '../../games/offside/questions';
import {DEFAULT_ROUNDS as OFFSIDE_ROUNDS} from '../../games/offside/types';
import {buildFootballerDeal} from '../../games/red-card/engine';
import {takeSessionQuestions} from '../../games/red-card/questions';
import {DEFAULT_ROUNDS as RED_CARD_ROUNDS} from '../../games/red-card/types';
import type {Criterion} from '../../data/football';
import {startBoardGame, startCultHeroGame, startOffsideGame, startRedCardGame} from './roomService';
import type {RoomPlayer} from './types';

/** So the next Hattrick gets a new board and someone else begins. */
let lastSix: Criterion[] = [];
let lastStarter: string | undefined;

/** The host's phone deals the game. The room then takes every phone into it. */
export async function startGame(gameType: string, roomId: string, players: readonly RoomPlayer[]) {
  switch (gameType) {
    case 'hattrick': {
      const grid = generateGrid(Math.random, {avoid: lastSix});
      const roster = players.map(p => ({userId: p.userId, name: p.name}));
      const state = createIndividualState(grid, roster, {avoidStarter: lastStarter});
      await startBoardGame(roomId, gameType, state);
      lastStarter = state.turnUserId;
      lastSix = [...grid.rows, ...grid.cols];
      return;
    }
    case 'red-card': {
      const {pool, hints} = buildFootballerDeal();
      const questions = takeSessionQuestions(roomId, RED_CARD_ROUNDS);
      return startRedCardGame(roomId, pool, RED_CARD_ROUNDS, questions, hints);
    }
    case 'offside': {
      // No player is used twice, so a small pool gives a shorter game.
      const deck = buildRounds(OFFSIDE_ROUNDS);
      if (deck.length === 0) {
        throw new Error('Offside has no rounds');
      }
      return startOffsideGame(roomId, deck, deck.length);
    }
    case 'cult-hero':
      return startCultHeroGame(
        roomId,
        CULT_HERO_ROUNDS,
        buildPromptPayloads(takeSessionPrompts(roomId, CULT_HERO_ROUNDS)),
      );
    default:
      throw new Error(`Cannot start ${gameType}`);
  }
}
