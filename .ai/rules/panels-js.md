# Panels, React side

These rules cover `crates/panels/panel-*/resources` and the shared `resources/`. See [panels.md](panels.md) for Rust conventions.

## Structure

```text
resources/
├── css/app.css                      tokens, shared by both panels
└── js/                              alias @, shared by both panels
    ├── components/                  what HeroUI does not have
    ├── hooks/
    └── lib/pages.ts                 finds a page by its name

crates/panels/panel-app/resources/js/
├── app.tsx                          entry of this panel only
├── layouts/
├── components/ hooks/ lib/          shared by the features of this panel
└── features/account/profile/
    ├── pages/edit.tsx               page "profile/edit"
    ├── components/
    ├── hooks/
    ├── types.ts                     mirror of data.rs
    └── urls.ts                      URLs of this feature
```

- Start in the feature. Move code to the panel when a second feature uses it, and to `resources/js` when the second panel uses it.
- A feature never imports from another feature, and a panel never imports from the other panel. Only `@/` crosses panels.
- A page only composes: it takes props, picks the layout and places components. Put a block with its own state in `components/`.
- An error page is `features/error/pages/index.tsx` in each panel, and shows the shared `ErrorPage`.
- File names are `kebab-case`. A component has a named export, and only a page has a default export.

### Types and URLs

There is no Wayfinder and no type generator in this stack, so two files in each feature hold what the compiler cannot check:

- `types.ts` mirrors `data.rs` of the same feature. Change both in one commit. Do not declare a prop's shape anywhere else.
- `urls.ts` has one function for each URL the feature calls. Never write a URL string in a component. When you change a route, search `urls.ts` for it.

- Server-side rendering covers `panel-app` only. The plugin takes one entry, and only this panel has public pages.
- A prop that can be missing (deferred, optional) is `prop?: T`. A value that can be empty is `T | null`.

## Visual system

- Use the application name shared by the server. Keep theme tokens in `resources/css/app.css`.
- Components come from HeroUI v3 (`@heroui/react`). Load the `heroui-react` skill before you use one. Do not add a second component library, and do not rebuild what HeroUI has.
- Use tokens through Tailwind (`bg-surface`, `text-muted`, `border-border`, `rounded-lg`). Never write a raw colour, font family or radius in a component. A brand colour is a new value for a HeroUI token in `app.css`.
- Depth comes from the surface tokens (`background`, `surface`, `overlay`), not from a new shadow.
- Colour is never the only sign of a state. Add a label or an icon.

## Loading

- A skeleton has the size of the loaded content at every breakpoint: the same height, line count and wrapping.
- Show a skeleton only while data is missing, never while you reload data that you have. Delay it by about 300 ms, so a fast response shows nothing.

## Navigation and requests

- An internal link is an Inertia `<Link>` with `prefetch`. A GET page never writes.
- Never prefetch a non-GET link, an external URL, the other panel, or a URL that is not an Inertia page (a file, a download, JSON).
- A link to the other panel is a plain `<a>`, because the other bundle must load.
- After an action that changes a prefetched page, call `router.flush(url)` or `router.flushAll()`.
- One user intent is one request. The data of the first paint comes as a prop or a deferred prop, never from a fetch in a mount effect.
- A filter or a refresh reloads only its props (`only: [...]`), and the old data stays on screen until the new data arrives.
- When the server would only echo the URL back, change it on the client with `router.replace({ url, props })`.
- After a write that did not go through Inertia, refresh with `router.visit(url, { only: [...], preserveScroll: true, preserveState: true })`, never `router.reload()`. Inertia drops an async response when the assets changed in a deploy.

## Forms and actions

- Use `<Form>`. Use `useForm` only when the code must control the form.
- A field shows its error below it. The form keeps what the user typed.
- A control that sends a request is disabled while the request runs (`processing`, or `onStart` and `onFinish`), so a double click never sends twice.
- Update the UI at once with `router.optimistic(..)` when the server returns nothing that the UI needs. Wait for the server when the UI needs its value, or when the form must show a validation error.
- A toast comes from `usePage().flash`, and only the layout reads it. Check its type before you render it.

## Rendering

- The React Compiler is off. Do not add `useMemo`, `useCallback` or `memo` by default. Add one only for a measured cost, or for an identity that an effect or a child depends on.
- Derive values from props during render, or reset a subtree with a `key`. Never copy props into state with an effect.
- Read `window`, `matchMedia`, `localStorage` or the time through `useSyncExternalStore` or a hook built on it, never during render.
- Never declare a component inside another component.
- Key a list by a stable id, never by the index. When new rows of a form have no id, give each one a client-only `rowId` and strip it before you send:

```tsx
const form = useForm({ words: topic.words.map((word) => ({ rowId: crypto.randomUUID(), word })) });

form.transform((data) => ({ ...data, words: data.words.map(({ word }) => word) }));
```

## Changing content

- A control has the same size when it is disabled, loading or enabled. Put a spinner beside a stable label instead of changing the label.
- Conditional UI (a banner, an inline confirm, an error) reserves its space or overlays.
- Right after an action, the control under the pointer does not turn into a destructive one.

## Overflow

- A dialog or popover is capped to the viewport (`dvh`) and scrolls inside. Its header and footer are sticky when the actions would scroll away.
- Long text (a name, a message, a URL) uses `min-w-0` with `truncate` or `line-clamp`, and the full text in `title`. A message body keeps its line breaks.
- A table scrolls in its own box. The page never scrolls sideways.
- An input has at least 16px text below `md`, so iOS does not zoom.

## Breakpoints

Every screen works on a phone (390px), a tablet (768px upright and 1024px on its side) and a desktop (1440px).

- A tablet is its own layout, not a small desktop. Size each row of columns for 768px, and add columns step by step. The full desktop row often fits only from `xl`.
- Use fixed column widths only from the breakpoint where they fit. Below it, drop the secondary column.
- A grid of items uses `repeat(auto-fill,minmax(…,1fr))` until a fixed count fits.
- A control that needs hover has a version for touch.

## Check before you call it done

- `npm run types:check`, `npm run check` and `npm run build` pass.
- Look at the change in a browser at 1440×900, 1024×768, 768×1024 and 390×844. Add dark mode to the check if the application supports it.
- Open, use, dismiss and open again every overlay you changed, with the keyboard and with touch.
- Look at the empty state, validation errors, and a very long name.
