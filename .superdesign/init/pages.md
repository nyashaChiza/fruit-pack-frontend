# Page dependency trees

Candidate `--context-file` sets per page (local imports traced recursively). Apply the payload budget before passing.

## customer: order detail + live tracking
Entry: `app/screens/orders/[id].tsx`
Dependencies:
- app/screens/orders/[id].tsx
  - lib/api.ts
  - lib/auth.tsx
    - lib/locationTask.ts
      - lib/maps.ts
  - lib/BottomNav.tsx
    - lib/theme.ts
  - lib/EmptyState.tsx
  - lib/Toast.tsx
  - lib/errors.ts
  - lib/LiveTracking.tsx
    - lib/ProgressBar.tsx
    - lib/eta.ts

## driver: order detail + route
Entry: `app/driver/orders/[id].tsx`
Dependencies:
- app/driver/orders/[id].tsx
  - lib/api.ts
  - lib/auth.tsx
    - lib/locationTask.ts
      - lib/maps.ts
  - lib/BottomNav.tsx
    - lib/theme.ts
  - lib/EmptyState.tsx
  - lib/Toast.tsx
  - lib/DeliveryRoute.tsx
    - lib/ProgressBar.tsx
    - lib/eta.ts

## driver: home
Entry: `app/driver/home.tsx`
Dependencies:
- app/driver/home.tsx
  - lib/auth.tsx
    - lib/api.ts
    - lib/locationTask.ts
      - lib/maps.ts
  - lib/BottomNav.tsx
    - lib/theme.ts
  - lib/Toast.tsx

## customer: home
Entry: `app/screens/home.tsx`
Dependencies:
- app/screens/home.tsx
  - lib/api.ts
  - lib/auth.tsx
    - lib/locationTask.ts
      - lib/maps.ts
  - lib/BottomNav.tsx
    - lib/theme.ts

## customer: orders list
Entry: `app/screens/orders.tsx`
Dependencies:
- app/screens/orders.tsx
  - lib/api.ts
  - lib/auth.tsx
    - lib/locationTask.ts
      - lib/maps.ts
  - lib/BottomNav.tsx
    - lib/theme.ts
  - lib/Toast.tsx
  - lib/errors.ts

## driver: assigned orders
Entry: `app/driver/assignedOrders.tsx`
Dependencies:
- app/driver/assignedOrders.tsx
  - lib/api.ts
  - lib/auth.tsx
    - lib/locationTask.ts
      - lib/maps.ts
  - lib/BottomNav.tsx
    - lib/theme.ts
  - lib/EmptyState.tsx
  - lib/Toast.tsx
