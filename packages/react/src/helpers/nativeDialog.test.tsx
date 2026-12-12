import { expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';

import { Dialog, DialogTitle } from '../components/Dialog';
import { Drawer, DrawerTitle } from '../components/Drawer';

// Its own file: the name warning fires once per module, so the "no warning" renders must come first.
it('takes a title with a consumer id as the name, and still warns when there is none', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  render(
    <Dialog titleFromChild open>
      <DialogTitle id="dialog-title">Rename</DialogTitle>
    </Dialog>,
  );
  render(
    <Drawer titleFromChild open>
      <DrawerTitle id="drawer-title">Filters</DrawerTitle>
    </Drawer>,
  );
  expect(warn).not.toHaveBeenCalled();
  // No name source on purpose: the warning is for consumers without TypeScript.
  // @ts-expect-error
  render(<Dialog open>x</Dialog>);
  expect(warn).toHaveBeenCalledTimes(1);
  warn.mockRestore();
});
