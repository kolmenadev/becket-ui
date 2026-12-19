import { StrictMode, useEffect, useRef, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { assertNoAxeViolations } from '@becket-ui/a11y';

import { Button } from './Button';
import { ToastProvider, useToast, type ToastOptions } from './Toast';

// style-check keep: each test shows different toasts; the provider needs a child to call the hook.
function Trigger({ toast }: { toast: ToastOptions }) {
  const { show } = useToast();
  return <Button onClick={() => show(toast)}>Show</Button>;
}

function liveList(politeness: 'polite' | 'assertive') {
  const list = screen
    .getByRole('region', { name: 'Notifications' })
    .querySelector(`[aria-live="${politeness}"]`);
  if (!(list instanceof HTMLElement)) throw new Error(`no ${politeness} list`);
  return list;
}

describe('ToastProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders the notifications region and both live lists before any toast', async () => {
    const { container } = render(<ToastProvider>App</ToastProvider>);
    expect(liveList('polite').children).toHaveLength(0);
    expect(liveList('assertive').children).toHaveLength(0);
    await assertNoAxeViolations(container);
  });

  it('adds a toast to the polite list without moving focus', async () => {
    const { container } = render(
      <ToastProvider>
        <Trigger
          toast={{ status: 'success', title: 'Saved', description: 'Your changes are live.' }}
        />
      </ToastProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Show' });
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(trigger);
    expect(within(liveList('polite')).getByText('Saved')).toBeTruthy();
    expect(within(liveList('polite')).getByRole('img', { name: 'Success' })).toBeTruthy();
    expect(liveList('assertive').children).toHaveLength(0);
    expect(document.activeElement).toBe(trigger);
    await assertNoAxeViolations(container);
  });

  it('announces danger toasts assertively and keeps them until dismissed', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ToastProvider duration={1000}>
        <Trigger toast={{ status: 'danger', title: 'Upload failed' }} />
      </ToastProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Show' }));
    expect(within(liveList('assertive')).getByText('Upload failed')).toBeTruthy();
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByText('Upload failed')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText('Upload failed')).toBeNull();
  });

  it('keeps a toast with an action until dismissed, unless it is given a duration', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ToastProvider duration={1000}>
        <Trigger toast={{ title: 'Item archived', action: <Button>Undo</Button> }} />
        <Trigger toast={{ title: 'Link copied', action: <Button>View</Button>, duration: 500 }} />
      </ToastProvider>,
    );
    const [archive, copy] = screen.getAllByRole('button', { name: 'Show' });
    if (!archive || !copy) throw new Error('missing triggers');
    await user.click(archive);
    await user.click(copy);
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByText('Item archived')).toBeTruthy();
    expect(screen.queryByText('Link copied')).toBeNull();
  });

  it('closes itself after the duration', async () => {
    render(
      <ToastProvider duration={1000}>
        <Trigger toast={{ title: 'Export started' }} />
      </ToastProvider>,
    );
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: 'Show' }));
    act(() => vi.advanceTimersByTime(900));
    expect(screen.getByText('Export started')).toBeTruthy();
    act(() => vi.advanceTimersByTime(200));
    expect(screen.queryByText('Export started')).toBeNull();
  });

  it('pauses the countdown while hovered or focused, then resumes with the time left', async () => {
    render(
      <ToastProvider duration={1000}>
        <Trigger toast={{ title: 'Export started' }} />
      </ToastProvider>,
    );
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: 'Show' }));
    const region = screen.getByRole('region', { name: 'Notifications' });

    act(() => vi.advanceTimersByTime(500));
    fireEvent.pointerEnter(region);
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText('Export started')).toBeTruthy();
    fireEvent.pointerLeave(region);

    act(() => screen.getByRole('button', { name: 'Dismiss' }).focus());
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText('Export started')).toBeTruthy();
    act(() => screen.getByRole('button', { name: 'Show' }).focus());

    act(() => vi.advanceTimersByTime(400));
    expect(screen.getByText('Export started')).toBeTruthy();
    act(() => vi.advanceTimersByTime(200));
    expect(screen.queryByText('Export started')).toBeNull();
  });

  it('stacks toasts, replaces one shown again with the same id, and dismisses by keyboard', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ToastProvider>
        <Trigger toast={{ id: 'sync', title: 'Sync paused', duration: null }} />
      </ToastProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Show' }));
    await user.click(screen.getByRole('button', { name: 'Show' }));
    expect(liveList('polite').children).toHaveLength(1);

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Dismiss' }));
    await user.keyboard('{Enter}');
    expect(liveList('polite').children).toHaveLength(0);
  });

  it('gives focus back when the focused toast is dismissed, and the others expire again', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ToastProvider duration={1000}>
        <Trigger toast={{ title: 'Export started' }} />
      </ToastProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Show' });
    await user.click(trigger);
    await user.click(trigger);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(liveList('polite').children).toHaveLength(1);
    expect(document.activeElement).toBe(trigger);
    act(() => vi.advanceTimersByTime(1100));
    expect(liveList('polite').children).toHaveLength(0);
  });

  it('lets the others expire when focus can no longer go back where it came from', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ToastProvider duration={1000}>
        <Trigger toast={{ title: 'Export started' }} />
      </ToastProvider>,
    );
    const trigger = screen.getByRole('button', { name: 'Show' });
    await user.click(trigger);
    await user.click(trigger);
    await user.tab();
    // Still in the page, but disabled meanwhile (say, while a request runs): focus() does nothing.
    trigger.setAttribute('disabled', '');
    await user.keyboard('{Enter}');
    expect(liveList('polite').children).toHaveLength(1);
    expect(document.activeElement).toBe(document.body);
    act(() => vi.advanceTimersByTime(1100));
    expect(liveList('polite').children).toHaveLength(0);
  });

  it('gives focus back when a focused toast moves to the other list, and the others expire', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ToastProvider duration={1000}>
        <Trigger toast={{ id: 'other', title: 'Export started' }} />
        <Trigger toast={{ id: 'saved', title: 'Saved', action: <Button>Undo</Button> }} />
        <Trigger toast={{ id: 'saved', status: 'danger', title: 'Save failed' }} />
      </ToastProvider>,
    );
    const [other, saved, failed] = screen.getAllByRole('button', { name: 'Show' });
    if (!other || !saved || !failed) throw new Error('missing triggers');
    await user.click(other);
    await user.click(saved);
    // fireEvent doesn't move focus, unlike a user click, which would blur Undo first.
    act(() => screen.getByRole('button', { name: 'Undo' }).focus());
    fireEvent.click(failed);
    expect(within(liveList('assertive')).getByText('Save failed')).toBeTruthy();
    expect(document.activeElement).toBe(saved);
    act(() => vi.advanceTimersByTime(1100));
    expect(liveList('polite').children).toHaveLength(0);
  });

  it('keeps focus on the action of a focused toast that is updated in place', async () => {
    render(
      <ToastProvider duration={1000}>
        <Trigger toast={{ id: 'upload', description: '40%', action: <Button>Cancel</Button> }} />
        <Trigger toast={{ id: 'upload', description: '80%', action: <Button>Cancel</Button> }} />
      </ToastProvider>,
    );
    const [first, second] = screen.getAllByRole('button', { name: 'Show' });
    if (!first || !second) throw new Error('missing triggers');
    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(first);
    act(() => screen.getByRole('button', { name: 'Cancel' }).focus());
    // fireEvent doesn't move focus, unlike a user click.
    fireEvent.click(second);
    expect(screen.getByText('80%')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }));
  });

  it('replaces a toast in place, so a focused one that is not the last keeps its place and focus', async () => {
    render(
      <ToastProvider duration={1000}>
        <Trigger toast={{ id: 'first', title: 'First', action: <Button>Undo first</Button> }} />
        <Trigger toast={{ id: 'second', title: 'Second' }} />
        <Trigger toast={{ id: 'third', title: 'Third' }} />
        <Trigger
          toast={{ id: 'first', title: 'First again', action: <Button>Undo first</Button> }}
        />
      </ToastProvider>,
    );
    const [first, second, third, replace] = screen.getAllByRole('button', { name: 'Show' });
    if (!first || !second || !third || !replace) throw new Error('missing triggers');
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(first);
    await user.click(second);
    await user.click(third);
    act(() => screen.getByRole('button', { name: 'Undo first' }).focus());
    // fireEvent doesn't move focus, unlike a user click.
    fireEvent.click(replace);
    const titles = within(liveList('polite'))
      .getAllByRole('listitem')
      .map((item) => item.textContent);
    expect(titles[0]).toContain('First again');
    expect(titles).toHaveLength(3);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Undo first' }));
  });

  it('leaves focus where a consumer moved it when the toast it was on is dismissed', async () => {
    // The action handler dismisses and a consumer effect then focuses a row, as Undo does.
    // style-check keep: useToast and the focus effect need hooks, so they live in a component.
    function Undoable() {
      const { show, dismiss } = useToast();
      const [isRestored, setIsRestored] = useState(false);
      const row = useRef<HTMLButtonElement>(null);
      // style-check keep: focus is DOM state outside React, moved after the restored row renders.
      useEffect(() => {
        if (isRestored) row.current?.focus();
      }, [isRestored]);
      return (
        <>
          <Button
            onClick={() =>
              show({
                id: 'archived',
                title: 'Archived',
                action: (
                  <Button
                    onClick={() => {
                      dismiss('archived');
                      setIsRestored(true);
                    }}
                  >
                    Undo
                  </Button>
                ),
              })
            }
          >
            Archive
          </Button>
          <button ref={row} type="button">
            Restored row
          </button>
        </>
      );
    }
    render(
      <ToastProvider duration={1000}>
        <Undoable />
      </ToastProvider>,
    );
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: 'Archive' }));
    act(() => screen.getByRole('button', { name: 'Undo' }).focus());
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.queryByText('Archived')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Restored row' }));
  });

  it('restarts the countdown of a toast shown again with the same id, with its new duration', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <ToastProvider duration={1000}>
        <Trigger toast={{ id: 'sync', title: 'Syncing' }} />
        <Trigger toast={{ id: 'sync', title: 'Sync paused', duration: null }} />
      </ToastProvider>,
    );
    const [restart, keep] = screen.getAllByRole('button', { name: 'Show' });
    if (!restart || !keep) throw new Error('missing triggers');

    await user.click(restart);
    act(() => vi.advanceTimersByTime(900));
    await user.click(restart);
    act(() => vi.advanceTimersByTime(900));
    expect(screen.getByText('Syncing')).toBeTruthy();
    act(() => vi.advanceTimersByTime(200));
    expect(screen.queryByText('Syncing')).toBeNull();

    await user.click(restart);
    act(() => vi.advanceTimersByTime(900));
    await user.click(keep);
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByText('Sync paused')).toBeTruthy();
  });

  it('throws a clear error outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Trigger toast={{ title: 'x' }} />)).toThrow(
      'useToast must be used within ToastProvider',
    );
  });

  it('names the region and the dismiss button with the strings it is given', async () => {
    render(
      <ToastProvider labels={{ region: 'Avisos', dismiss: 'Cerrar aviso' }}>
        <Trigger toast={{ title: 'Guardado' }} />
      </ToastProvider>,
    );
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: 'Show' }));
    expect(screen.getByRole('region', { name: 'Avisos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cerrar aviso' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
  });

  it('names the region "Notifications" and each dismiss button "Dismiss" by default', async () => {
    const { container } = render(
      <ToastProvider>
        <Trigger toast={{ title: 'Saved' }} />
        <Trigger toast={{ status: 'danger', title: 'Upload failed' }} />
      </ToastProvider>,
    );
    // style-check keep: one user-event session for both clicks; inlined, each click starts a new one.
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    for (const trigger of screen.getAllByRole('button', { name: 'Show' }))
      await user.click(trigger);
    expect(screen.getByRole('region', { name: 'Notifications' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Dismiss' })).toHaveLength(2);
    await assertNoAxeViolations(container);
  });

  it('hydrates the region the server rendered, and keeps it in the app root', async () => {
    const root = document.createElement('div');
    root.innerHTML = renderToString(
      <ToastProvider>
        <p>App</p>
      </ToastProvider>,
    );
    expect(root.querySelector('section')).toBeTruthy();
    document.body.append(root);
    const onRecoverableError = vi.fn();
    // style-check keep: the root is created inside act and unmounted at the end.
    let app: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      app = hydrateRoot(
        root,
        <ToastProvider>
          <p>App</p>
        </ToastProvider>,
        { onRecoverableError },
      );
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(root.contains(screen.getByRole('region', { name: 'Notifications' }))).toBe(true);
    act(() => app?.unmount());
    expect(screen.queryByRole('region', { name: 'Notifications' })).toBeNull();
    root.remove();
  });

  it('keeps one working region in StrictMode, and none after it unmounts', async () => {
    const { container, unmount } = render(
      <StrictMode>
        <ToastProvider>
          <Trigger toast={{ title: 'Saved' }} />
        </ToastProvider>
      </StrictMode>,
    );
    await userEvent
      .setup({ advanceTimers: vi.advanceTimersByTime })
      .click(screen.getByRole('button', { name: 'Show' }));
    expect(
      container.contains(
        within(screen.getByRole('region', { name: 'Notifications' })).getByText('Saved'),
      ),
    ).toBe(true);
    unmount();
    expect(screen.queryByRole('region', { name: 'Notifications' })).toBeNull();
  });
});
