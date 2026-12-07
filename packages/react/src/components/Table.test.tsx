import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Table, TableBody, TableCaption, TableCell, TableColumnHeader, TableHeader, TableRow } from './Table';

describe('Table', () => {
  it('scopes a header cell in the head to its column and leaves one in the body alone', async () => {
    const { container } = render(
      <Table>
        <TableCaption>Members</TableCaption>
        <TableHeader>
          <TableRow>
            <TableColumnHeader>Name</TableColumnHeader>
            <TableColumnHeader>Role</TableColumnHeader>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableColumnHeader scope="row">Ada</TableColumnHeader>
            <TableCell>Admin</TableCell>
          </TableRow>
          <TableRow>
            <TableColumnHeader>Grace</TableColumnHeader>
            <TableCell>Member</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole('columnheader', { name: 'Name' }).getAttribute('scope')).toBe('col');
    expect(screen.getByRole('rowheader', { name: 'Ada' }).getAttribute('scope')).toBe('row');
    expect(screen.getByText('Grace').hasAttribute('scope')).toBe(false);
    await assertNoAxeViolations(container);
  });

  it('keeps a scope the consumer sets in the head', () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableColumnHeader scope="colgroup">Group</TableColumnHeader>
          </TableRow>
        </TableHeader>
      </Table>,
    );
    expect(screen.getByRole('columnheader', { name: 'Group' }).getAttribute('scope')).toBe('colgroup');
  });
});
