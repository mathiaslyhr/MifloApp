import {create} from 'zustand';

type Spot = {x: number; y: number; size: number};

type State = {
  /** Where the logo sits on the start screen: the ball ends its run here. */
  spot: Spot | null;
  /** `play` bounce, `land` glide to the spot while the page arrives, then `done`. */
  phase: 'play' | 'land' | 'done';
};

export const useBootStore = create<State>(() => ({spot: null, phase: 'play'}));
