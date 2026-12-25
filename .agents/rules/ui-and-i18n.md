# UI & Internationalization (RTL / Bi-directional) Rules

The UI is **React Native** (`StyleSheet`), rendered on iOS, Android and Web. There is no Tailwind, Radix or DOM markup.

## 1. Bi-directional (RTL / LTR) Layouts

The app defaults to Hebrew (RTL) and supports English (LTR).

* **`useDirection()`** (`app/src/i18n`) is the single source of truth: apply its `flexRow`, `textAlign`, `writingDirection` and `isRTL` to rows and text.
* **Native mirroring is disabled** (`I18nManager.forceRTL(false)`), so do not rely on React Native to flip layouts, and do not re-enable it.
* For one-sided spacing or positioning, choose the side from `isRTL`. Do not hard-code `left`/`right`, `marginLeft`, `textAlign: 'right'`, etc.
* Check both languages for any layout change.

## 2. Bilingual Text & Translation Management

1. **Zero Hardcoded Text**: No user-facing strings directly in JSX; use `t('...')`.
2. **Synchronized Updates**: Add or change every key in **both** [`shared/locales/he.json`](../../shared/locales/he.json) and [`shared/locales/en.json`](../../shared/locales/en.json).
3. **Namespacing**: Use the existing groups: `common`, `auth`, `account`, `admin`, `settings`, `incidents`, `homework`, `exams`, `schedule`.

## 3. Shared Components & Storybook (Zero Code Duplication)

1. Never duplicate markup for cards, modals, form fields, buttons, badges, headers or list rows across screens. Use [`app/src/components/ui/`](../../app/src/components/ui); if something is missing, create or extend it there first.
2. Component map:

| File | Components |
| :--- | :--- |
| `FormFields.tsx` | `FieldLabel`, `FilledInput`, `FilledTextarea`, `IconInput`, `CounterField`, `ReadOnlyPillField`, `TimePresetInput`, `SearchInput`, `SelectField`, `ToggleSwitch`, `SwitchField`, `ColorSwatchPicker`, `StickyFilterBar`, `LiquidTabs` |
| `LiquidDatePicker.tsx` | `LiquidDatePicker`, `DatePickerField` |
| `Buttons.tsx` | `Button`, `ActionButton`, `EditButton`, `DestructiveButton`, `LiquidButton`, `HeaderActionButton`, `SyncButton`, `MenuButton`, `ModeToggleButton`, `LanguageToggleButton` |
| `Badges.tsx` | `ChildBadge`, `StatusBadge`, `SubjectIconBadge`, `UserAvatar` |
| `Surfaces.tsx` | `CardSurface`, `SectionCard`, `InfoBox`, `InfoItem`, `EmptyStateCard`, `NoticeBanner`, `SectionDateHeader` |
| `Cards.tsx` | `HomeworkCard`, `IncidentCard`, `ExamCard`, `AdminUserRow`, `PasskeyAccountRow`, `RegisteredPasskeyRow` |
| `Modal.tsx` | `Modal` (alias `FullScreenModal`), `ConfirmModal` |
| Navigation & layout | `AppSidebar`, `LiquidDock`, `MobileHeader`, `PageHeader`, `ScreenScrollView`, `ScrollHeaderContext`, `SlidingPill`, `GlassBackdrop`, `ScheduleTable` |

3. Every new or changed shared component or variant **must** be added to its story in [`app/src/stories/`](../../app/src/stories): `1-fields-and-inputs/`, `2-buttons-and-nav/`, `3-badges-and-pickers/` or `4-surfaces-and-cards/`.
4. Colors come from `useTheme()` and `app/src/lib/colors.ts`; type styles from `app/src/theme/typography.ts`. Support light and dark.
