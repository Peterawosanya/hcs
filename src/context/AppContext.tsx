import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export type Portal = 'admin' | 'customer';

interface Toast {
  id: number;
  kind: 'success' | 'error' | 'info';
  title: string;
  body?: string;
}

interface AppState {
  portal: Portal;
  setPortal: (p: Portal) => void;
  simulated: boolean;
  toasts: Toast[];
  toast: (kind: Toast['kind'], title: string, body?: string) => void;
  dismissToast: (id: number) => void;
  simulatedBalance: number;
  applyBalanceDelta: (delta: number) => void;
}

const AppContext = createContext<AppState | null>(null);

let toastSeq = 1;

export function AppProvider({ children }: { children: ReactNode }) {
  const [portal, setPortal] = useState<Portal>('admin');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [simulatedBalance, setSimulatedBalance] = useState(486_250);

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const toast = useCallback(
    (kind: Toast['kind'], title: string, body?: string) => {
      const id = toastSeq++;
      setToasts((t) => [...t.slice(-3), { id, kind, title, body }]);
      window.setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast],
  );

  const applyBalanceDelta = useCallback((delta: number) => {
    setSimulatedBalance((b) => b + delta);
  }, []);

  const value = useMemo(
    () => ({
      portal,
      setPortal,
      simulated: true,
      toasts,
      toast,
      dismissToast,
      simulatedBalance,
      applyBalanceDelta,
    }),
    [portal, toasts, toast, dismissToast, simulatedBalance, applyBalanceDelta],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

const toastStyles: Record<Toast['kind'], { icon: typeof Info; cls: string }> = {
  success: { icon: CheckCircle2, cls: 'text-success-600' },
  error: { icon: AlertTriangle, cls: 'text-danger-600' },
  info: { icon: Info, cls: 'text-info-600' },
};

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2">
      {toasts.map((t) => {
        const { icon: Icon, cls } = toastStyles[t.kind];
        return (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-black/5 bg-white p-4 shadow-pop animate-scale-in"
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cls}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{t.title}</p>
              {t.body && <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{t.body}</p>}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="rounded-md p-0.5 text-ink-faint transition hover:text-ink"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
