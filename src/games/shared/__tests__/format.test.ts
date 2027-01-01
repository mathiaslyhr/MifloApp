import {clockLabel, nameList} from '../format';

test('names read as a sentence', () => {
  expect(nameList([], 'and')).toBe('');
  expect(nameList(['Anna'], 'and')).toBe('Anna');
  expect(nameList(['Anna', 'Bo'], 'and')).toBe('Anna and Bo');
  expect(nameList(['Anna', 'Bo', 'Carla'], 'and')).toBe('Anna, Bo and Carla');
});

test('the clock only reads zero when time is out', () => {
  expect(clockLabel(61_000)).toBe('1:01');
  expect(clockLabel(200)).toBe('0:01');
  expect(clockLabel(0)).toBe('0:00');
  expect(clockLabel(-5)).toBe('0:00');
});
