---
name: ui-ux-design
description: Modern clean UI/UX standards, design tokens, compact typography hierarchy, micro-interactions, and bilingual RTL/LTR guidelines for school.
---

# UI/UX Design System & Standards for `school`

Use this skill whenever designing or refining UI components, views, or micro-interactions in `school`.

---

## 1. Core Visual Principles

1. **Modern Clean Minimalism**: Subtle depth over harsh borders; frosted glass for headers and the dock (`GlassBackdrop`, `expo-blur`).
2. **Compact & Readable Density**: Compact cards, bold titles, muted secondary text, distinct subject icons; key information visible without extra scrolling.
3. **Bilingual & RTL Discipline**: No hardcoded strings; `useDirection()` for direction.
4. **Smooth Micro-Interactions**: `react-native-reanimated` for press and transition animation (`SlidingPill`, `PILL_SPRING`).

## 2. Design Tokens

* **Colors**: `useTheme()` and `app/src/lib/colors.ts` (`LIGHT_PALETTE`, `DARK_PALETTE`). Never hardcode a color that has a palette entry.
* **Typography**: `app/src/theme/typography.ts`.
* **Subjects and children**: `shared/lib/subject-palette.ts`, `shared/lib/child-colors.ts`.

## 3. Components & Storybook

Follow `.agents/rules/ui-and-i18n.md` for the shared component map, zero-duplication mandate and story locations. Reuse `SectionCard`, `Modal` / `ConfirmModal` and the shared fields rather than restyling them per screen. Check iOS, Android and web, light and dark, Hebrew and English.
