import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import '@becket-ui/tokens/index.css';
import { defineBecketTheme } from '@becket-ui/tokens/theme';

import { Button } from './Button';
import { Checkbox } from './Checkbox';
import { Menu, MenuItem } from './Menu';
import { Radio } from './Radio';
import { Select } from './Select';
import { Switch } from './Switch';
import { Tab, TabList, Tabs } from './Tabs';
import { TextField } from './TextField';
import { Textarea } from './Textarea';

afterEach(cleanup);

describe('WCAG 2.5.8 target size under the tightest density', () => {
  it.each([
    [
      'Switch sm',
      () => <Switch size="sm" aria-label="Alerts" />,
      // The label wraps the track and is the target; the input only covers the track.
      () => screen.getByRole('switch').closest('label'),
    ],
    [
      'Checkbox',
      () => <Checkbox label="Updates" size="sm" />,
      // The label row is the target; the native input is visually hidden.
      () => screen.getByRole('checkbox').closest('label'),
    ],
    [
      'Radio',
      () => <Radio label="Weekly" value="weekly" size="sm" />,
      () => screen.getByRole('radio').closest('label'),
    ],
    ['Button sm', () => <Button size="sm">Save</Button>, () => screen.getByRole('button')],
    [
      'Tab',
      () => (
        <Tabs defaultValue="a">
          <TabList aria-label="Sections">
            <Tab value="a">Overview</Tab>
          </TabList>
        </Tabs>
      ),
      () => screen.getByRole('tab'),
    ],
    [
      'Menu trigger',
      () => (
        <Menu label="Actions">
          <MenuItem>Edit</MenuItem>
        </Menu>
      ),
      () => screen.getByText('Actions'),
    ],
    [
      'TextField sm',
      () => <TextField size="sm" aria-label="Name" />,
      () => screen.getByRole('textbox'),
    ],
    [
      'Select sm',
      () => (
        <Select size="sm" aria-label="Plan">
          <option>Free</option>
        </Select>
      ),
      () => screen.getByRole('combobox'),
    ],
    [
      'Textarea sm',
      () => <Textarea size="sm" aria-label="Notes" />,
      () => screen.getByRole('textbox'),
    ],
  ])('%s is at least 24px high', (_name, ui, target) => {
    const style = document.createElement('style');
    style.textContent = defineBecketTheme({
      density: { button: { sm: { py: '0' } }, field: { sm: { py: '0' } } },
    });
    document.head.append(style);
    try {
      render(ui());
      expect(target()?.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    } finally {
      style.remove();
    }
  });
});
