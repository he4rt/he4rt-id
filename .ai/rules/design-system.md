# Design system

Read [DESIGN.md](../../DESIGN.md) before any UI change. Apply its tokens and component guidance to both panels, shared components and stories.

## Theme

- Edit [DESIGN.md](../../DESIGN.md) at the root. Keep the Google format, the canonical headings and the YAML blocks. Write product guidance and examples in Brazilian Portuguese.
- Define shared values once. Reference them in component tokens. Keep foregrounds paired with their backgrounds in both modes so the linter can check contrast.
- Regenerate `resources/css/theme.generated.css` with `npm run design:build`. Commit it with the source. Never edit it by hand. Run `npm run design:check` before a build can rewrite stale output.
- Map tokens to HeroUI, Tailwind and shared classes in `resources/css/heroui.css`. Use semantic utilities such as `bg-surface`, `text-muted`, `border-border` and `rounded-lg`. Use surface tokens for depth. Keep raw colors, fonts, radii and motion values out of components.
- Set the panel's default `data-theme` and `data-density` on its root HTML element. Portals need the same theme. Scope panel exceptions with `data-panel` and document the reason in DESIGN.md.

## Components

- Use `Typography.Heading` with an explicit semantic level for titles, `Typography.Paragraph` for prose and `Typography.Code` for code. Never write native heading elements in JSX. Keep specialized accessible slots such as dialog titles, labels and descriptions.
- Use shared UI controls and Inertia navigation or forms wherever applicable. Extend the shared component first when a variant is missing.

- Import from the specific public module under `@/components`. Load the `heroui-react` skill before using HeroUI. Keep direct HeroUI and React Aria imports in `resources/js/components/ui`.
- Keep primitives thin. Expose the native compound API, types and variants where available. Use headless controls only when the styled component cannot express the interaction or layout. Preserve labels, keyboard behavior, focus and disabled states.
- Put reusable compositions in `forms`, `data-display`, `feedback`, `navigation`, `overlays` or `layouts`. Keep domain data, permissions, routes, translations of server errors and navigation decisions in their feature or panel. Follow [panels-js.md](panels-js.md) for application behavior.
- Give states a visible label or icon. Check motion reduction, focus return and error handling. Reserve room for pending feedback.

## Catalog

- Add or update a story in `resources/stories` for each public control. Use realistic Portuguese content and local fixtures. Cover relevant empty, error, pending and disabled states.
- Add a play test for custom interactions. Exercise the keyboard and touch where relevant. Check light and dark, compact and comfortable, and the breakpoints in [panels-js.md](panels-js.md).
- Keep catalog code outside the panel bundles. Update the [component index](../../docs/components.md) with new public entry points.
