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


## Shared mobile system

LOS-039 defines a 44px minimum touch target, responsive page gutters,
card padding, bottom navigation height and sheet radius in the shared tokens.
Mobile navigation uses labelled icons in the local and connected workspaces.
Quick Add opens as a bottom sheet on narrow screens and a centred dialog on
desktop. Sheet animation respects reduced-motion preferences. Navigation and
content account for the device safe area.

Use the shared Button and Card primitives and the mobile tokens when adding
screens. Test at 320px, an iPhone-sized viewport and desktop widths, including
keyboard navigation and both appearance modes.
