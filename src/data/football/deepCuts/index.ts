/**
 * Squad-depth players: everyone in the covered leagues' squads plus thousands
 * of retired pros, all tagged 'deep-cut' (always a valid guess or answer, never
 * the subject of a question — see `featured()` in repository.ts). Split by the
 * first letter of the id because one array this size is more than TypeScript
 * can type-check. Built from Wikipedia squads and player pages, 2026-12.
 *
 * Someone here deserves to be a question? Move the entry to moreFootballers.ts and
 * drop the 'deep-cut' tag; the id must stay the same.
 */
import type {Footballer} from '../types';
import {DEEP_CUTS_A} from './a';
import {DEEP_CUTS_B} from './b';
import {DEEP_CUTS_C} from './c';
import {DEEP_CUTS_D} from './d';
import {DEEP_CUTS_E} from './e';
import {DEEP_CUTS_F} from './f';
import {DEEP_CUTS_G} from './g';
import {DEEP_CUTS_H} from './h';
import {DEEP_CUTS_I} from './i';
import {DEEP_CUTS_J} from './j';
import {DEEP_CUTS_K} from './k';
import {DEEP_CUTS_L} from './l';
import {DEEP_CUTS_M} from './m';
import {DEEP_CUTS_N} from './n';
import {DEEP_CUTS_O} from './o';
import {DEEP_CUTS_P} from './p';
import {DEEP_CUTS_Q} from './q';
import {DEEP_CUTS_R} from './r';
import {DEEP_CUTS_S} from './s';
import {DEEP_CUTS_T} from './t';
import {DEEP_CUTS_U} from './u';
import {DEEP_CUTS_V} from './v';
import {DEEP_CUTS_W} from './w';
import {DEEP_CUTS_X} from './x';
import {DEEP_CUTS_Y} from './y';
import {DEEP_CUTS_Z} from './z';

export const DEEP_CUTS: readonly Footballer[] = [
  ...DEEP_CUTS_A,
  ...DEEP_CUTS_B,
  ...DEEP_CUTS_C,
  ...DEEP_CUTS_D,
  ...DEEP_CUTS_E,
  ...DEEP_CUTS_F,
  ...DEEP_CUTS_G,
  ...DEEP_CUTS_H,
  ...DEEP_CUTS_I,
  ...DEEP_CUTS_J,
  ...DEEP_CUTS_K,
  ...DEEP_CUTS_L,
  ...DEEP_CUTS_M,
  ...DEEP_CUTS_N,
  ...DEEP_CUTS_O,
  ...DEEP_CUTS_P,
  ...DEEP_CUTS_Q,
  ...DEEP_CUTS_R,
  ...DEEP_CUTS_S,
  ...DEEP_CUTS_T,
  ...DEEP_CUTS_U,
  ...DEEP_CUTS_V,
  ...DEEP_CUTS_W,
  ...DEEP_CUTS_X,
  ...DEEP_CUTS_Y,
  ...DEEP_CUTS_Z,
];
