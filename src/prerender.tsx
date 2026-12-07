import { renderToString } from 'react-dom/server';
import { App } from './App';
export { seoHead } from './seo';
export { siteOrigin } from './site-metadata';
export function renderPage(path: string) { return renderToString(<App initialPath={path} />); }
