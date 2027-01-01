import {nameLines} from '../NameLines';

it('puts the first name on one line and the surname on the next', () => {
  const lines = (id: string, name: string) => nameLines({id, name});
  expect(lines('Schmeichel, Peter', 'Peter Schmeichel')).toEqual(['Peter', 'Schmeichel']);
  expect(lines('Choupo-Moting, Eric Maxim', 'Eric Maxim Choupo-Moting')).toEqual(['Eric Maxim', 'Choupo-Moting']);
  expect(lines('van der Sar, Edwin', 'Edwin van der Sar')).toEqual(['Edwin', 'van der Sar']);
  expect(lines('Ronaldinho', 'Ronaldinho')).toEqual(['Ronaldinho']);
});
