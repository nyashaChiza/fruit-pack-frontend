# Theme - compact token summary (Part 1)

Stack: Expo SDK 57 / React Native 0.86 with expo-router (file-based routes in `app/`), NativeWind installed but screens style with `StyleSheet.create` + tokens from `lib/theme.ts`. NOTE: this is a React Native app, not web - Superdesign drafts are HTML mock-ups of mobile screens (use a phone viewport); the real implementation stays React Native.

- Font: Inter (variable file loaded as `MyFont`), Poppins_400Regular also loaded.
- Brand (current): primary `#16A34A` (green), primaryDark `#15803D`, primarySoft `#DCFCE7`, primaryFaint `#F0FDF4`.
- Surfaces: background `#F6F8F4`, surface `#FFFFFF`, surfaceSoft `#FAFCF8`; page gradient `#F8FBF6 -> #EEF4EA`.
- Text: ink `#17251B`, inkMid `#42544A`, inkSoft `#7C8B81`. Lines: `#E5EBE3`, strong `#D3DDD2`.
- Semantic: danger `#DC2626`/soft `#FEE2E2`, warning `#B45309`/soft `#FEF3C7`, success `#15803D`/soft `#DCFCE7`.
- Hero gradient `#22C55E -> #15803D`.
- Cards: white surface, 1px `colors.line` border, radius `lg`, `shadows.card`. Primary buttons: solid primary, `radius.md`, 15px bold white text.
- Maps: MapLibre with OpenFreeMap "liberty" style (`lib/maps.ts`); markers are Ionicons.
- Icons: `@expo/vector-icons` Ionicons throughout.
- Currency: South African Rand, shown as `R123.45`.


---

# Part 2 - raw sources

### `lib/theme.ts`

```ts
// lib/theme.ts
// Fruit-Pack design system — single source of truth for colors, spacing,
// radii, typography and shadows. Styling only; no runtime behavior.

export const colors = {
  // Brand
  primary: '#16A34A',
  primaryDark: '#15803D',
  primarySoft: '#DCFCE7',
  primaryFaint: '#F0FDF4',

  // Surfaces
  background: '#F6F8F4',
  surface: '#FFFFFF',
  surfaceSoft: '#FAFCF8',

  // Text
  ink: '#17251B',
  inkMid: '#42544A',
  inkSoft: '#7C8B81',

  // Lines / borders
  line: '#E5EBE3',
  lineStrong: '#D3DDD2',

  // Semantic
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  success: '#15803D',
  successSoft: '#DCFCE7',

  // Auth hero gradient
  heroStart: '#22C55E',
  heroEnd: '#15803D',

  // Subtle page gradient
  pageStart: '#F8FBF6',
  pageEnd: '#EEF4EA',
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const shadows = {
  card: {
    shadowColor: '#123018',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  raised: {
    shadowColor: '#123018',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  nav: {
    shadowColor: '#123018',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 10,
  },
} as const;

export const type = {
  title: { fontSize: 26, fontWeight: '800' as const, color: colors.ink, letterSpacing: -0.4 },
  heading: { fontSize: 20, fontWeight: '700' as const, color: colors.ink, letterSpacing: -0.2 },
  subheading: { fontSize: 16, fontWeight: '600' as const, color: colors.ink },
  body: { fontSize: 15, color: colors.inkMid },
  caption: { fontSize: 13, color: colors.inkSoft },
} as const;

export const theme = { colors, radius, spacing, shadows, type };
export default theme;
```

### `tailwind.config.js`

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: ["./App.tsx", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

### `app.json`

```json
{
  "expo": {
    "name": "Fruit-Pack",
    "slug": "Fruit-Pack",
    "icon": "./assets/images/icon.png",
    "userInterfaceStyle": "automatic",
    "web": {
      "bundler": "metro"
    },
    "plugins": [
      "expo-font",
      "@maplibre/maplibre-react-native",
      [
        "expo-location",
        {
          "locationAlwaysAndWhenInUsePermission": "Fruit-Pack shares your location with the customer while you have an order out for delivery, even when the app is in the background.",
          "locationWhenInUsePermission": "Fruit-Pack uses your location to show your route and let the customer follow their delivery.",
          "isAndroidBackgroundLocationEnabled": true,
          "isAndroidForegroundServiceEnabled": true,
          "isIosBackgroundLocationEnabled": true
        }
      ],
      [
        "expo-splash-screen",
        {
          "image": "./assets/images/icon.png",
          "imageWidth": 260,
          "resizeMode": "contain",
          "backgroundColor": "#1B6789"
        }
      ]
    ],
    "scheme": "fruitpack",
    "android": {
      "package": "com.anonymous.FruitPack",
      "adaptiveIcon": {
        "foregroundImage": "./assets/images/adaptive-icon.png",
        "backgroundColor": "#3D7F67"
      }
    },
    "extra": {
      "eas": {
        "projectId": "54687f81-c50c-4757-8db0-5af036c7e444"
      }
    }
  }
}
```
