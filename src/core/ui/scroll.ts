import {createContext, useContext} from 'react';
import {Animated} from 'react-native';

/** How far the page has scrolled, for what floats on top of it. Set by `Screen`. */
export const ScrollContext = createContext(new Animated.Value(0));
export const useScrollY = () => useContext(ScrollContext);
