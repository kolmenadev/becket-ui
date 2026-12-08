import { createElement } from 'react';
import { addons } from 'storybook/manager-api';

addons.setConfig({
  sidebar: {
    renderLabel: (item, api) => {
      if (item.type !== 'component') return item.name;
      // Storybook doesn't always copy the meta's tags onto the component entry; its stories carry them.
      const label = new Map([
        ['none', 'No JS'],
        ['optional', 'No-JS mode'],
        ['enhanced', 'JS-enhanced'],
        ['required', 'Needs JS'],
      ]).get(
        (item.tags.some((tag) => tag.startsWith('runtime:'))
          ? item.tags
          : (api.getData(item.children[0])?.tags ?? [])
        )
          .find((tag: string) => tag.startsWith('runtime:'))
          ?.slice('runtime:'.length) ?? '',
      );
      if (!label) return item.name;
      // createElement, not JSX: the manager build compiles JSX with the classic runtime, which needs React in scope.
      return createElement(
        'span',
        null,
        `${item.name} `,
        createElement(
          'span',
          // The manager doesn't load Becket's CSS. currentColor follows its light and dark themes, so no color is added.
          {
            style: {
              border: '1px solid currentColor',
              borderRadius: '0.25em',
              padding: '0 0.3em',
              fontSize: '0.8em',
              whiteSpace: 'nowrap',
            },
          },
          label,
        ),
      );
    },
  },
});
