import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { List, ListItem } from './List';

describe('List', () => {
  it('gives a list without markers an explicit list role', () => {
    render(
      <List marker="none" aria-label="Links">
        <ListItem>One</ListItem>
      </List>,
    );
    expect(screen.getByRole('list', { name: 'Links' }).getAttribute('role')).toBe('list');
  });

  it('adds no explicit role with the default marker, and lets a consumer role win', () => {
    render(
      <>
        <List aria-label="Plain">
          <ListItem>One</ListItem>
        </List>
        <List marker="none" role="menu" aria-label="Menu">
          <ListItem>Two</ListItem>
        </List>
      </>,
    );
    expect(screen.getByRole('list', { name: 'Plain' }).hasAttribute('role')).toBe(false);
    expect(screen.getByRole('menu', { name: 'Menu' })).toBeTruthy();
  });
});
