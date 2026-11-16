import React from 'react';
import { render, cleanup, screen, waitFor } from '@testing-library/react';

import BasicForm, {
  BasicFormFieldArrayStyle,
  type BasicFormFieldDefinition,
} from '../lib/BasicForm';
import { FormIntent } from '../lib/Types';

type Voice = { id: string; name: string };
type Character = { id: string; name: string; role: string; voice?: Voice };

const voices: Voice[] = [
  { id: 'v1', name: 'Sonia' },
  { id: 'v2', name: 'Ryan' },
];

const fields: BasicFormFieldDefinition<Character>[] = [
  { key: 'name', label: 'Name' },
  { key: 'role', label: 'Role', enumType: { agent: 'Agent', human: 'Human' } },
  {
    key: 'voice',
    label: 'Voice',
    arrayItems: voices,
    arrayStyle: BasicFormFieldArrayStyle.single,
    getItemName: (v) => (v as Voice).name,
  },
];

const martha: Character = {
  id: '1',
  name: 'Martha',
  role: 'Agent',
  voice: voices[0],
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

test('enum and single selector fields render without key warnings', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  render(<BasicForm intent={FormIntent.View} item={martha} fields={fields} />);
  // (The selector's items are set after mounting)
  await waitFor(() =>
    expect(document.getElementById('Voice-select-label')).not.toBeNull(),
  );

  const keyWarnings = error.mock.calls.filter((args) =>
    String(args[0]).includes('unique "key"'),
  );
  expect(keyWarnings).toEqual([]);
});

test('enum and single selector labels carry the ids their selects name', async () => {
  render(<BasicForm intent={FormIntent.View} item={martha} fields={fields} />);
  await waitFor(() =>
    expect(document.getElementById('Voice-select-label')).toHaveTextContent(
      'Voice',
    ),
  );
  expect(document.getElementById('Role-select-label')).toHaveTextContent(
    'Role',
  );
  expect(screen.getByText('Sonia')).toBeInTheDocument();
});
