# BAC Study Midnight Space redesign

## Implementation
Keep the existing React/Vite app and its current navigation, study tools, authentication, PDF viewer, and admin flows. Add a final theme layer in `client/src/astra-study.css` so the redesign is isolated, reversible, and does not disturb feature logic. Make the new theme dark-first for new sessions while respecting an explicit user choice to switch back to light mode.

## Design
- **Design movement:** Grok-inspired midnight space UI with quiet constellation motion.
- **Core principles:** pure-black canvas, layered dark surfaces, high-contrast white type, restrained motion.
- **Color philosophy:** `#000000` is the infinite backdrop; `#0F0F0F` creates calm working surfaces; `#222222` marks interaction and elevation; white is reserved for readable content and focus.
- **Layout paradigm:** preserve the current study workspace hierarchy and use surface contrast rather than decoration to separate sections.
- **Signature elements:** drifting/twinkling stars behind content, white-on-black active states, and soft glassy navigation chrome.
- **Interaction philosophy:** hover and focus states brighten toward white rather than introducing a competing accent color.
- **Animation:** slow star drift and twinkle; all motion stops under reduced-motion preferences.
- **Typography system:** retain the existing Inter/Manrope system for legibility and familiarity.
- **Brand essence:** a focused BAC study cockpit that feels calm, spacious, and always ready.
