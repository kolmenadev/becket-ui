'use client';

import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { tabs as tabsRecipe } from '@becket-ui/tokens/recipes';

// Types the process global, since the component tsconfig does not load @types/node.
declare const process: { env: { NODE_ENV?: string } };

type TabsContextValue = {
  value: string;
  setValue: (value: string) => void;
  baseId: string;
  registered: string[];
  register: (value: string) => () => void;
};

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabs() {
  const ctx = useContext(TabsContext);
  if (!ctx) {
    throw new Error('Tabs parts must be used within Tabs');
  }
  return ctx;
}

function mergeClassName(...classes: (string | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export type TabsProps = ComponentPropsWithoutRef<'div'> & {
  onValueChange?: (value: string) => void;
  children?: ReactNode;
} & ({ value: string; defaultValue?: string } | { value?: undefined; defaultValue: string });

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(
  ({ value, defaultValue, onValueChange, className, children, ...props }, ref) => {
    const isControlled = value !== undefined;
    const [uncontrolled, setUncontrolled] = useState(defaultValue ?? '');
    const selected = isControlled ? value : uncontrolled;
    const baseId = useId();
    const styles = tabsRecipe();
    // Tab values in mount order, so a `value` that matches no tab can still hand the tab stop to the first.
    const [registered, setRegistered] = useState<string[]>([]);
    // style-check keep: must keep its identity across renders; each Tab's layout effect re-registers when it changes, which would loop.
    const register = useCallback((tab: string) => {
      setRegistered((all) => (all.includes(tab) ? all : [...all, tab]));
      return () => setRegistered((all) => all.filter((each) => each !== tab));
    }, []);
    const warnedValueRef = useRef<string | undefined>(undefined);

    // Warns about a stale or mistyped `value`, which no test or axe run would show.
    // style-check keep: syncs with the console, outside React, once the tabs have registered.
    useEffect(() => {
      if (registered.length === 0 || registered.includes(selected) || warnedValueRef.current === selected)
        return;
      // Read inside try rather than behind typeof process: bundlers replace process.env.NODE_ENV
      // but don't define process, and unbundled ESM in a browser has no process at all.
      try {
        if (process.env.NODE_ENV === 'production') return;
      } catch {
        return;
      }
      warnedValueRef.current = selected;
      console.warn(`Becket UI: Tabs value "${selected}" matches no Tab, so none is selected.`);
    }, [registered, selected]);

    const onValueChangeRef = useRef(onValueChange);
    const isControlledRef = useRef(isControlled);
    // Synced at commit, not during render: React can discard a render, and a write from it would
    // leave the refs on props the committed UI never showed. Layout effects run before the next event.
    // style-check keep: syncs refs read by event handlers with the committed props; not derived state.
    useLayoutEffect(() => {
      onValueChangeRef.current = onValueChange;
      isControlledRef.current = isControlled;
    });

    return (
      <TabsContext.Provider
        // Memoized on baseId, selected and registered so unrelated parent renders don't re-render every Tab;
        // setValue stays correct because it reads the latest props through the refs.
        value={useMemo(
          () => ({
            value: selected,
            setValue: (next: string) => {
              if (!isControlledRef.current) setUncontrolled(next);
              onValueChangeRef.current?.(next);
            },
            baseId,
            registered,
            register,
          }),
          [baseId, selected, registered, register],
        )}
      >
        <div ref={ref} {...props} className={mergeClassName(styles.root, className)}>
          {children}
        </div>
      </TabsContext.Provider>
    );
  },
);

Tabs.displayName = 'Tabs';

export const TabList = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<'div'>>(
  ({ className, onKeyDown, ...props }, ref) => {
    const styles = tabsRecipe();

    const onListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      const tabs = [
        ...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])'),
      ];
      if (tabs.length === 0) return;
      const index = tabs.findIndex((tab) => tab === document.activeElement);
      const focusTab = (nextIndex: number) => {
        const next = tabs[(nextIndex + tabs.length) % tabs.length];
        next?.focus();
        next?.click();
      };
      if (event.key === 'Home') {
        event.preventDefault();
        focusTab(0);
        return;
      }
      if (event.key === 'End') {
        event.preventDefault();
        focusTab(tabs.length - 1);
        return;
      }
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      // Direction is read on every key press: an app can flip `dir` while the list is mounted.
      focusTab(
        index < 0
          ? 0
          : index +
              (event.key ===
              (getComputedStyle(event.currentTarget).direction === 'rtl'
                ? 'ArrowLeft'
                : 'ArrowRight')
                ? 1
                : -1),
      );
    };

    return (
      <div
        ref={ref}
        role="tablist"
        {...props}
        aria-orientation="horizontal"
        className={mergeClassName(styles.list, className)}
        onKeyDown={onListKeyDown}
      />
    );
  },
);

TabList.displayName = 'TabList';

type TabProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  value: string;
};

export const Tab = forwardRef<HTMLButtonElement, TabProps>(
  ({ value, className, type = 'button', ...props }, ref) => {
    const { value: selected, setValue, baseId, registered, register } = useTabs();
    const styles = tabsRecipe();
    const selectedNow = selected === value;
    // Registers at commit, in tree order: the first tab is the one a `value` matching no tab falls back to.
    // style-check keep: registers this tab with its parent's list; not derived state.
    useLayoutEffect(() => register(value), [register, value]);
    return (
      <button
        ref={ref}
        type={type}
        role="tab"
        id={`${baseId}-tab-${value}`}
        aria-selected={selectedNow}
        // Only the selected tab's panel is rendered, so an inactive tab would point at nothing.
        aria-controls={selectedNow ? `${baseId}-panel-${value}` : undefined}
        // With no tab selected, the first one stays reachable; no tab looks selected either way.
        tabIndex={selectedNow || (!registered.includes(selected) && value === registered[0]) ? 0 : -1}
        {...props}
        className={mergeClassName(styles.tab, className)}
        onClick={(event) => {
          props.onClick?.(event);
          if (!event.defaultPrevented) setValue(value);
        }}
      />
    );
  },
);

Tab.displayName = 'Tab';

type TabPanelProps = ComponentPropsWithoutRef<'div'> & {
  value: string;
};

export const TabPanel = forwardRef<HTMLDivElement, TabPanelProps>(
  ({ value, className, children, ...props }, ref) => {
    const { value: selected, baseId } = useTabs();
    const styles = tabsRecipe();
    if (selected !== value) return null;
    return (
      <div
        ref={ref}
        role="tabpanel"
        id={`${baseId}-panel-${value}`}
        aria-labelledby={`${baseId}-tab-${value}`}
        tabIndex={0}
        {...props}
        className={mergeClassName(styles.panel, className)}
      >
        {children}
      </div>
    );
  },
);

TabPanel.displayName = 'TabPanel';
