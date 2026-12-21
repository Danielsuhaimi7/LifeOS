# LifeOS design system

## Direction
Use Ice Blue accents and Graphite text with soft blue-grey backgrounds and white surfaces in Light mode. Dark mode uses graphite surfaces and pale blue accents. Keep layouts calm, readable, responsive, and accessible.

## Tokens
Global design tokens live in frontend/src/design-system/tokens.css. Use color, typography, spacing, radius, and shadow variables instead of hardcoded repeated values. Light is the default theme. Dark tokens live under the data-theme="dark" selector. Settings offers Light, Dark and System appearance. System follows the device appearance. Positive and negative financial values use separate semantic colours.

## Components
Reusable UI primitives live in frontend/src/components/ui:
- Button: primary, secondary, ghost, and icon variants
- Card: comfortable or compact padding

Component styles are in frontend/src/design-system/components.css. Layout-specific styles belong in frontend/src/styles.css. Add a shared component only when it has a clear reusable contract.

## Accessibility
Use semantic elements, visible keyboard focus, accessible labels for icon-only controls, and respect reduced-motion preferences. Maintain usable contrast and touch target sizes.

