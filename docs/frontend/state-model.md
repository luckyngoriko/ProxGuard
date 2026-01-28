# Frontend State Model (T-421)

Defines the shapes of the data store.

## 1. Global Store (Zustand)
```typescript
interface GlobalState {
  user: UserProfile | null;
  theme: 'light' | 'dark'; // Default light per design
  actions: {
    login: (user: UserProfile) => void;
    logout: () => void;
  }
}
```

## 2. Server State (React Query Keys)

### 2.1 Dashboard
- **Key**: `['services']`
- **Data**: `Service[]`
```typescript
interface Service {
  id: string;
  name: string;
  url: string;
  status: 'RUNNING' | 'STOPPED' | 'DEGRADED';
  health: number; // 0-100
}
```

### 2.2 Service Detail
- **Key**: `['service', id]`
- **Data**: `ServiceDetail`
```typescript
interface ServiceDetail extends Service {
  metrics: {
    cpu: string; // "Low"
    ram: string; // "128MB"
    uptime: string; // "99.9%"
  };
  activity: EventLog[];
}
```

## 3. Wizard State (Local Context)
The Wizard is a complex multi-step form.
```typescript
interface WizardState {
  step: 1 | 2 | 3 | 4;
  intent: 'static' | 'blog' | 'custom';
  config: {
    name?: string;
    sourcePath?: string; // or File object
    blogCreds?: {...};
  };
  validationErrors: Record<string, string>;
}
```
