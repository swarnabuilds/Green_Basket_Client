"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastVariant = "success" | "error" | "info";

type ToastInput = {
  title: string;
  description?: string;
  variant?: ToastVariant;
};

type ToastItem = ToastInput & {
  id: number;
};

type ToastContextValue = {
  toast: (input: ToastInput) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

const variantStyles: Record<ToastVariant, { wrap: string; icon: string; Icon: typeof Info }> = {
  success: {
    wrap: "border-primary/25 bg-card",
    icon: "bg-primary/10 text-primary",
    Icon: CheckCircle2,
  },
  error: {
    wrap: "border-destructive/25 bg-card",
    icon: "bg-destructive/10 text-destructive",
    Icon: CircleAlert,
  },
  info: {
    wrap: "border-border bg-card",
    icon: "bg-sky-500/10 text-sky-600",
    Icon: Info,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      counter.current += 1;
      const id = counter.current;
      setToasts((current) => [...current.slice(-2), { ...input, id }]);
      window.setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2.5 p-4 sm:inset-x-auto sm:right-0 sm:items-end"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item, index) => {
            const variant = item.variant ?? "info";
            const styles = variantStyles[variant];
            return (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 26, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 36, scale: 0.9 }}
                transition={{
                  type: "spring",
                  stiffness: 360,
                  damping: 26,
                  delay: index === 0 ? 0 : 0.02,
                }}
                role={variant === "error" ? "alert" : "status"}
                className={cn(
                  "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border p-4 shadow-2xl shadow-emerald-950/10 backdrop-blur",
                  styles.wrap,
                )}
              >
                <motion.span
                  initial={{ scale: 0.5, rotate: -14 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{
                    type: "spring",
                    stiffness: 440,
                    damping: 15,
                    delay: 0.06,
                  }}
                  className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-xl",
                    styles.icon,
                  )}
                >
                  <styles.Icon className="size-[18px]" />
                </motion.span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-brand-deep">{item.title}</p>
                  {item.description && (
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  )}
                </div>
                <motion.button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  whileHover={{ scale: 1.12, rotate: 8 }}
                  whileTap={{ scale: 0.88 }}
                  transition={{ type: "spring", stiffness: 480, damping: 20 }}
                  className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <X className="size-3.5" />
                </motion.button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
