# Frontend Architecture (T-421)

## 1. Technology Stack
- **Framework**: React 18+ (Functional Components, Hooks).
- **Build Tool**: Vite (Fast, standard).
- **Styling**: Tailwind CSS (Utility-first, matches Design System tokens).
- **State Management**: Zustand (Simple, minimal boilerplate) or React Context (for very simple app). *Decision: Zustand.*
- **API Client**: TanStack Query (React Query) - Essential for server-state sync, polling, and caching.
- **Routing**: React Router v6.

## 2. Project Structure
```
src/
  ├── components/       # Reusable UI (Buttons, Cards - from Design System)
  ├── features/         # Feature-based modules (Dashboard, Wizard)
  ├── hooks/            # Custom hooks
  ├── lib/              # API client, utilities
  ├── stores/           # Global state (Session, UI preferences)
  └── types/            # TypeScript interfaces (matching API)
```

## 3. Key Strategies

### 3.1 Polling vs Sockets
- **Strategy**: Aggressive Polling (Adaptive).
- **Why**: Sockets add complexity (reconnection, auth).
- **Implementation**:
    - Dashboard: Poll every 5s.
    - Launch Status: Poll every 1s.
    - Details: Poll every 5s.

### 3.2 Error Handling
- **Global Boundary**: Catch unexpected crashes.
- **API Errors**: Interceptor to translate HTTP 500/400 into "Human Readable" toasts (using the Status Language map).

### 3.3 Internationalization (i18n)
- **Library**: `i18next`.
- **Strategy**: Text literals are BANNED in components. All copy must be keys `t('dashboard.welcome')`.
- **Reason**: Allows future localization without refactor.

## 4. Design System Implementation
- **Tokens**: `tailwind.config.js` will export the specific colors (`#2563EB`, `#059669`) defined in the Design System.
- **Components**: We will build `base/Card`, `base/Button`, `base/Badge` first, strictly following the Figma/Wireframe specs.
