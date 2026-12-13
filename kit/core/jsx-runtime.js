// @ts-check
/**
 * jsx-runtime.js: the automatic JSX runtime over h(), for a page that has its own build (D128). The kit keeps no build step. It imports jsx.js.
 * Point the page's compiler at it: esbuild `--jsx=automatic --jsx-import-source=@affine-ui/kit`, or `jsxImportSource: '@affine-ui/kit'`
 * (the compiler imports `@affine-ui/kit/jsx-runtime`, or `jsx-dev-runtime` in a development build; the package's two files re-export this one). Classic mode needs no runtime: `--jsx-factory=h --jsx-fragment=Fragment` with h and
 * Fragment from `@affine-ui/kit/core/jsx.js`. What the compiler makes is a description; mount() builds it (jsx.js's header).
 *
 * Surface: jsx, jsxs, Fragment.
 *
 *   jsx(tag, { children, ...props }, key)   equals   h(tag, props, ...[children].flat())
 *
 * `key` is ignored: a keyed list is <For key={...}>, which takes its own key. `jsxs` (children known to be a list) is the same call.
 */
import { h, Fragment } from './jsx.js';

export { Fragment };

/**
 * @param {string | symbol | Function} tag @param {Record<string, any> | null} [props] @param {unknown} [_key] Ignored.
 * @returns {import('./jsx.js').Description}
 */
export const jsx = (tag, props, _key) => {
  const { children, ...rest } = props ?? {};
  return h(tag, rest, ...(children === undefined ? [] : [children].flat()));
};

export const jsxs = jsx;
