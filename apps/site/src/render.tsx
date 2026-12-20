import { renderToStaticMarkup } from 'react-dom/server';

import { NotFound, Page, type NotFoundProps, type PageProps } from './Page';

export function renderPage(props: PageProps) {
  return `<!doctype html>${renderToStaticMarkup(<Page {...props} />)}`;
}

export function renderNotFound(props: NotFoundProps) {
  return `<!doctype html>${renderToStaticMarkup(<NotFound {...props} />)}`;
}
