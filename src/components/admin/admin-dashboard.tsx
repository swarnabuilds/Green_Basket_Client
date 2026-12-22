"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  ChartColumn,
  Check,
  CircleAlert,
  CircleCheckBig,
  CircleDollarSign,
  Clock,
  Copy,
  CreditCard,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Loader2,
  Mail,
  Package,
  Power,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  UserCog,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useToast } from "@/components/toast-provider";
import {
  ApiError,
  getAdminManagers,
  getAdminOverview,
  getAdminProfile,
  getAdminTransactions,
  setManagerActive,
  updateAdminProfile,
  type AdminManager,
  type AdminManagersData,
  type AdminOverviewData,
  type AdminProfile,
  type AdminTransactionsData,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/admin-api";
import { formatPrice, getInitials } from "@/lib/format";
import { cn } from "@/lib/utils";

type TabId = "overview" | "managers" | "transactions" | "profile";

type AdminUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "managers", label: "Store Managers", icon: UserCog },
  { id: "transactions", label: "Transactions", icon: ReceiptText },
  { id: "profile", label: "Profile", icon: UserRound },
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  "paid",
  "pending",
  "failed",
  "refunded",
];

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
  "out_for_delivery",
  "shipped",
  "delivered",
  "cancelled",
];

const paymentMeta: Record<
  PaymentStatus,
  { label: string; badge: string; dot: string; bar: string }
> = {
  paid: {
    label: "Paid",
    badge: "bg-emerald-500/15 text-emerald-700 ring-1 ring-inset ring-emerald-500/20",
    dot: "bg-emerald-500",
    bar: "bg-gradient-to-r from-emerald-500 to-lime-400",
  },
  pending: {
    label: "Unpaid",
    badge: "bg-amber-500/15 text-amber-700 ring-1 ring-inset ring-amber-500/20",
    dot: "bg-amber-500",
    bar: "bg-gradient-to-r from-amber-400 to-yellow-400",
  },
  failed: {
    label: "Failed",
    badge: "bg-rose-500/15 text-rose-700 ring-1 ring-inset ring-rose-500/20",
    dot: "bg-rose-500",
    bar: "bg-gradient-to-r from-rose-500 to-orange-400",
  },
  refunded: {
    label: "Refunded",
    badge: "bg-slate-500/15 text-slate-600 ring-1 ring-inset ring-slate-500/20",
    dot: "bg-slate-400",
    bar: "bg-gradient-to-r from-slate-400 to-slate-300",
  },
};

const orderMeta: Record<
  OrderStatus,
  { label: string; badge: string; dot: string; bar: string }
> = {
  pending: {
    label: "Pending",
    badge: "bg-amber-500/15 text-amber-700",
    dot: "bg-amber-500",
    bar: "from-amber-400 to-yellow-400",
  },
  confirmed: {
    label: "Confirmed",
    badge: "bg-teal-500/15 text-teal-700",
    dot: "bg-teal-500",
    bar: "from-teal-400 to-emerald-400",
  },
  processing: {
    label: "Processing",
    badge: "bg-sky-500/15 text-sky-700",
    dot: "bg-sky-500",
    bar: "from-sky-400 to-cyan-400",
  },
  ready_for_delivery: {
    label: "Ready for Delivery",
    badge: "bg-violet-500/15 text-violet-700",
    dot: "bg-violet-500",
    bar: "from-violet-400 to-purple-400",
  },
  out_for_delivery: {
    label: "Out for Delivery",
    badge: "bg-indigo-500/15 text-indigo-700",
    dot: "bg-indigo-500",
    bar: "from-indigo-400 to-blue-400",
  },
  shipped: {
    label: "Shipped",
    badge: "bg-violet-500/15 text-violet-700",
    dot: "bg-violet-500",
    bar: "from-violet-400 to-purple-400",
  },
  delivered: {
    label: "Delivered",
    badge: "bg-emerald-500/15 text-emerald-700",
    dot: "bg-emerald-500",
    bar: "from-emerald-500 to-lime-400",
  },
  cancelled: {
    label: "Cancelled",
    badge: "bg-rose-500/15 text-rose-700",
    dot: "bg-rose-500",
    bar: "from-rose-400 to-orange-400",
  },
};

const numberFormatter = new Intl.NumberFormat("en-US");

function formatNumber(value: number) {
  return numberFormatter.format(value);
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatMethod(method: string) {
  const labels: Record<string, string> = {
    card: "Card",
    mobile_banking: "Mobile banking",
    cash_on_delivery: "Cash on delivery",
  };
  return labels[method] ?? method.replace(/_/g, " ");
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return fallback;
}

function Avatar({
  name,
  image,
  className,
  textClassName,
}: {
  name: string;
  image?: string | null;
  className?: string;
  textClassName?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(image) && !failed;

  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 via-green-500 to-lime-400 font-extrabold text-white shadow-sm",
        className,
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={image ?? "avatar"}
          src={image ?? undefined}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : (
        <span className={textClassName}>{getInitials(name)}</span>
      )}
    </span>
  );
}

function PaymentBadge({ status }: { status: PaymentStatus }) {
  const meta = paymentMeta[status] ?? paymentMeta.pending;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold",
        meta.badge,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

function OrderBadge({ status }: { status: OrderStatus }) {
  const meta = orderMeta[status] ?? orderMeta.pending;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold",
        meta.badge,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-rose-200/70 bg-rose-50/60 px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-rose-500/10 text-rose-600">
        <CircleAlert className="size-6" />
      </span>
      <h3 className="mt-4 text-base font-extrabold text-brand-deep">
        Something went wrong
      </h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-brand-deep px-5 text-xs font-bold text-white transition-colors hover:bg-primary"
      >
        <RefreshCw className="size-3.5" />
        Try again
      </button>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border border-dashed border-border bg-card/70 px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary text-primary">
        <Icon className="size-6" />
      </span>
      <h3 className="mt-4 text-base font-extrabold text-brand-deep">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="h-40 animate-pulse rounded-3xl border border-border/70 bg-card"
          />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="h-80 animate-pulse rounded-3xl border border-border/70 bg-card lg:col-span-2" />
        <div className="h-80 animate-pulse rounded-3xl border border-border/70 bg-card" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-3xl border border-border/70 bg-card" />
        <div className="h-72 animate-pulse rounded-3xl border border-border/70 bg-card" />
      </div>
    </div>
  );
}

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-48 animate-pulse rounded-3xl border border-border/70 bg-card"
        />
      ))}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm">
      <div className="h-12 animate-pulse border-b border-border/70 bg-secondary/60" />
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="h-20 animate-pulse border-b border-border/50 last:border-b-0"
        />
      ))}
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tint,
  featured = false,
  index,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tint: string;
  featured?: boolean;
  index: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.45,
        delay: index * 0.045,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -4 }}
      className={cn(
        "group relative overflow-hidden rounded-3xl border p-5 shadow-sm transition-shadow hover:shadow-xl",
        featured
          ? "border-emerald-900/40 bg-gradient-to-br from-slate-950 via-emerald-950 to-green-900 text-white shadow-emerald-950/15 hover:shadow-emerald-950/25"
          : "border-border/70 bg-card hover:border-primary/25 hover:shadow-emerald-950/10",
      )}
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -right-10 -top-10 size-32 rounded-full blur-2xl transition-opacity duration-300 group-hover:opacity-100",
          featured ? "bg-lime-400/25 opacity-70" : "bg-primary/10 opacity-0",
        )}
      />
      <div className="relative flex items-start justify-between gap-3">
        <span
          className={cn(
            "grid size-11 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg",
            tint,
          )}
        >
          <Icon className="size-5" />
        </span>
        <ArrowUpRight
          className={cn(
            "size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5",
            featured ? "text-brand-lime/80" : "text-muted-foreground/50",
          )}
        />
      </div>
      <p
        className={cn(
          "relative mt-4 text-2xl font-extrabold tracking-tight sm:text-[1.7rem]",
          featured ? "text-white" : "text-brand-deep",
        )}
      >
        {value}
      </p>
      <p
        className={cn(
          "relative mt-1 text-sm font-bold",
          featured ? "text-white/90" : "text-foreground/80",
        )}
      >
        {label}
      </p>
      <p
        className={cn(
          "relative mt-1 text-[11px] font-medium",
          featured ? "text-white/55" : "text-muted-foreground",
        )}
      >
        {hint}
      </p>
    </motion.div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
      <div className="h-[26rem] animate-pulse rounded-3xl border border-border/70 bg-card" />
      <div className="h-[26rem] animate-pulse rounded-3xl border border-border/70 bg-card" />
    </div>
  );
}

export function AdminDashboard({
  user,
  onProfileUpdated,
}: {
  user: AdminUser;
  onProfileUpdated?: () => void | Promise<void>;
}) {
  const { toast } = useToast();

  const [tab, setTab] = useState<TabId>("overview");
  const [displayUser, setDisplayUser] = useState({
    name: user.name ?? "",
    email: user.email ?? "",
    image: user.image ?? "",
  });

  // Overview
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  // Managers
  const [managersData, setManagersData] = useState<AdminManagersData | null>(null);
  const [managersLoading, setManagersLoading] = useState(false);
  const [managersError, setManagersError] = useState<string | null>(null);
  const [managerQuery, setManagerQuery] = useState("");
  const [updatingManagerId, setUpdatingManagerId] = useState<string | null>(null);

  // Transactions
  const [txFilter, setTxFilter] = useState<"all" | PaymentStatus>("all");
  const [txData, setTxData] = useState<AdminTransactionsData | null>(null);
  const [txLoading, setTxLoading] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const txRequestRef = useRef(0);

  // Profile
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: user.name ?? "",
    email: user.email ?? "",
    image: user.image ?? "",
  });
  const [profileErrors, setProfileErrors] = useState<{
    name?: string;
    email?: string;
    image?: string;
  }>({});
  const [profileSaving, setProfileSaving] = useState(false);

  const loadOverview = useCallback(
    async (options: { silent?: boolean } = {}) => {
      if (!options.silent) setOverviewLoading(true);
      setOverviewError(null);
      try {
        const data = await getAdminOverview();
        setOverview(data);
      } catch (error) {
        const message = getErrorMessage(
          error,
          "We could not load the overview statistics.",
        );
        setOverviewError(message);
        if (options.silent) {
          toast({
            variant: "error",
            title: "Could not refresh overview",
            description: message,
          });
        }
      } finally {
        if (!options.silent) setOverviewLoading(false);
      }
    },
    [toast],
  );

  const loadManagers = useCallback(async () => {
    setManagersLoading(true);
    setManagersError(null);
    try {
      const data = await getAdminManagers();
      setManagersData(data);
    } catch (error) {
      setManagersError(
        getErrorMessage(error, "We could not load the store managers."),
      );
    } finally {
      setManagersLoading(false);
    }
  }, []);

  const loadTransactions = useCallback(
    async (status: "all" | PaymentStatus) => {
      const requestId = txRequestRef.current + 1;
      txRequestRef.current = requestId;
      setTxLoading(true);
      setTxError(null);
      try {
        const data = await getAdminTransactions(status);
        if (requestId !== txRequestRef.current) return;
        setTxData(data);
        setTxFilter(data.filter);
      } catch (error) {
        if (requestId !== txRequestRef.current) return;
        setTxError(
          getErrorMessage(error, "We could not load the transactions."),
        );
      } finally {
        if (requestId === txRequestRef.current) setTxLoading(false);
      }
    },
    [],
  );

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError(null);
    try {
      const { user: nextProfile } = await getAdminProfile();
      setProfile(nextProfile);
      setProfileForm({
        name: nextProfile.name,
        email: nextProfile.email,
        image: nextProfile.image ?? "",
      });
      setProfileErrors({});
    } catch (error) {
      setProfileError(
        getErrorMessage(error, "We could not load your admin profile."),
      );
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    getAdminOverview()
      .then((data) => {
        if (cancelled) return;
        setOverview(data);
        setOverviewError(null);
      })
      .catch((error) => {
        if (cancelled) return;
        setOverviewError(
          getErrorMessage(error, "We could not load the overview statistics."),
        );
      })
      .finally(() => {
        if (!cancelled) setOverviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleTabChange = (next: TabId) => {
    setTab(next);
    if (next === "managers" && !managersData && !managersLoading) {
      void loadManagers();
    }
    if (next === "transactions" && !txData && !txLoading) {
      void loadTransactions(txFilter);
    }
    if (next === "profile" && !profile && !profileLoading) {
      void loadProfile();
    }
  };

  const handleRefresh = () => {
    if (tab === "overview") void loadOverview();
    if (tab === "managers") void loadManagers();
    if (tab === "transactions") void loadTransactions(txFilter);
    if (tab === "profile") void loadProfile();
  };

  const isRefreshing =
    overviewLoading || managersLoading || txLoading || profileLoading;

  const handleToggleManager = async (manager: AdminManager) => {
    const nextActive = !manager.active;
    setUpdatingManagerId(manager.id);
    try {
      const response = await setManagerActive(manager.id, nextActive);
      const updated = response.manager;

      setManagersData((current) => {
        if (!current) return current;
        const managers = current.managers.map((item) =>
          item.id === updated.id ? updated : item,
        );
        return {
          managers,
          summary: {
            total: managers.length,
            active: managers.filter((item) => item.active).length,
            inactive: managers.filter((item) => !item.active).length,
          },
        };
      });

      toast({
        variant: "success",
        title: updated.active ? "Manager activated" : "Manager deactivated",
        description: updated.active
          ? `${updated.name} can sign in and manage their store again.`
          : `${updated.name} can no longer sign in, and active sessions were revoked.`,
      });

      void loadOverview({ silent: true });
    } catch (error) {
      toast({
        variant: "error",
        title: "Could not update manager",
        description: getErrorMessage(
          error,
          "Please check the backend connection and try again.",
        ),
      });
    } finally {
      setUpdatingManagerId(null);
    }
  };

  const handleFilterChange = (status: "all" | PaymentStatus) => {
    if (status === txFilter && txData) return;
    setTxFilter(status);
    void loadTransactions(status);
  };

  const handleCopyTransaction = async (transactionId: string) => {
    try {
      await navigator.clipboard.writeText(transactionId);
      setCopiedId(transactionId);
      window.setTimeout(() => {
        setCopiedId((current) => (current === transactionId ? null : current));
      }, 1600);
    } catch {
      toast({
        variant: "error",
        title: "Could not copy",
        description: "Your browser blocked clipboard access.",
      });
    }
  };

  const handleProfileFieldChange = (
    field: "name" | "email" | "image",
    value: string,
  ) => {
    setProfileForm((current) => ({ ...current, [field]: value }));
    setProfileErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleProfileSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: typeof profileErrors = {};
    const name = profileForm.name.trim();
    const email = profileForm.email.trim();
    const image = profileForm.image.trim();

    if (name.length < 2) {
      nextErrors.name = "Please enter at least 2 characters for your name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (image) {
      try {
        const url = new URL(image);
        if (url.protocol !== "http:" && url.protocol !== "https:") {
          throw new Error("Invalid protocol");
        }
      } catch {
        nextErrors.image =
          "Photo URL must start with http:// or https://, or be left blank.";
      }
    }

    setProfileErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast({
        variant: "error",
        title: "Please fix the highlighted fields",
        description: "Your profile was not updated yet.",
      });
      return;
    }

    setProfileSaving(true);
    try {
      const response = await updateAdminProfile({
        name,
        email,
        image: image || null,
      });
      const updated = response.user;
      setProfile(updated);
      setProfileForm({
        name: updated.name,
        email: updated.email,
        image: updated.image ?? "",
      });
      setDisplayUser({
        name: updated.name,
        email: updated.email,
        image: updated.image ?? "",
      });
      toast({
        variant: "success",
        title: "Profile updated",
        description: response.message,
      });
      await onProfileUpdated?.();
    } catch (error) {
      toast({
        variant: "error",
        title: "Could not update profile",
        description: getErrorMessage(
          error,
          "Please check the backend connection and try again.",
        ),
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const filteredManagers = useMemo(() => {
    if (!managersData) return [];
    const query = managerQuery.trim().toLowerCase();
    if (!query) return managersData.managers;
    return managersData.managers.filter((manager) => {
      const haystack = [
        manager.name,
        manager.email,
        manager.store?.name ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [managersData, managerQuery]);

  const overviewStats = overview?.stats;
  const weekRevenue = overview
    ? overview.revenueTrend.reduce((sum, day) => sum + day.revenue, 0)
    : 0;
  const maxTrendValue = overview
    ? Math.max(...overview.revenueTrend.map((day) => day.revenue), 1)
    : 1;
  const totalOrderCount = overview
    ? ORDER_STATUSES.reduce(
        (sum, status) => sum + overview.ordersByStatus[status],
        0,
      )
    : 0;
  const totalPaymentCount = overview
    ? overview.paymentBreakdown.reduce((sum, item) => sum + item.count, 0)
    : 0;

  const firstName = displayUser.name.trim().split(/\s+/)[0] || "Admin";

  const statCards: {
    label: string;
    value: string;
    hint: string;
    icon: LucideIcon;
    tint: string;
    featured?: boolean;
  }[] = overviewStats
    ? [
        {
          label: "Total Customers",
          value: formatNumber(overviewStats.totalCustomers),
          hint: "Registered shoppers",
          icon: Users,
          tint: "from-sky-500 to-blue-600",
        },
        {
          label: "Total Store Managers",
          value: formatNumber(overviewStats.totalStoreManagers),
          hint: "Seller accounts on the platform",
          icon: UserCog,
          tint: "from-violet-500 to-purple-600",
        },
        {
          label: "Total Stores",
          value: formatNumber(overviewStats.totalStores),
          hint: "Storefronts created",
          icon: Building2,
          tint: "from-teal-500 to-emerald-600",
        },
        {
          label: "Total Products",
          value: formatNumber(overviewStats.totalProducts),
          hint: "Items in the catalogue",
          icon: Package,
          tint: "from-amber-500 to-orange-600",
        },
        {
          label: "Total Orders",
          value: formatNumber(overviewStats.totalOrders),
          hint: "Orders placed all-time",
          icon: ShoppingBag,
          tint: "from-emerald-500 to-green-600",
        },
        {
          label: "Pending Orders",
          value: formatNumber(overviewStats.pendingOrders),
          hint: "Waiting for fulfilment",
          icon: Clock,
          tint: "from-yellow-500 to-amber-600",
        },
        {
          label: "Delivered Orders",
          value: formatNumber(overviewStats.deliveredOrders),
          hint: "Successfully completed",
          icon: CircleCheckBig,
          tint: "from-lime-500 to-emerald-600",
        },
        {
          label: "Total Revenue",
          value: formatPrice(overviewStats.totalRevenue),
          hint: "From successful payments",
          icon: CircleDollarSign,
          tint: "from-lime-400 to-emerald-500",
          featured: true,
        },
      ]
    : [];

  return (
    <div className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid-soft absolute inset-0 opacity-50" />
        <div className="absolute -left-24 top-24 size-96 rounded-full bg-lime-300/20 blur-3xl" />
        <div className="absolute -right-24 top-1/2 size-96 rounded-full bg-emerald-300/20 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-slate-950 via-emerald-950 to-green-900 p-6 text-white shadow-2xl shadow-emerald-950/25 sm:p-8 lg:p-10"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-24 size-96 rounded-full bg-lime-400/25 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-28 left-1/4 size-96 rounded-full bg-emerald-500/25 blur-3xl"
          />
          <div
            aria-hidden
            className="bg-dot-pattern pointer-events-none absolute inset-0 opacity-30"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-lime/25 bg-brand-lime/10 px-3.5 py-1.5 text-xs font-bold text-brand-lime backdrop-blur">
              <ShieldCheck className="size-3.5" />
              Admin control center
            </span>

            <div className="flex items-center gap-2">
              <span className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold text-white/75 backdrop-blur sm:inline-flex">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-lime-400 opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-lime-400" />
                </span>
                Live backend data
              </span>
              <motion.button
                type="button"
                onClick={handleRefresh}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 text-[11px] font-bold text-white backdrop-blur transition-colors hover:bg-white/20"
              >
                <RefreshCw
                  className={cn("size-3.5", isRefreshing && "animate-spin")}
                />
                Refresh
              </motion.button>
            </div>
          </div>

          <div className="relative mt-7 flex flex-col gap-8 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]">
                Welcome back,{" "}
                <span className="bg-gradient-to-r from-lime-300 via-emerald-200 to-teal-200 bg-clip-text text-transparent">
                  {firstName}
                </span>
                .
              </h1>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/70 sm:text-base">
                Everything happening across GreenBasket — customers, store
                managers, orders and payments — in one live control room.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-white/10 px-3.5 py-2 text-xs font-semibold text-white/85 backdrop-blur">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-lime-300 text-[10px] font-extrabold text-emerald-950">
                    {getInitials(displayUser.name)}
                  </span>
                  <span className="truncate">{displayUser.email}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-lime/15 px-3.5 py-2 text-xs font-bold text-brand-lime backdrop-blur">
                  <BadgeCheck className="size-3.5" />
                  Administrator
                </span>
              </div>
            </div>

            <div className="grid w-full grid-cols-3 gap-2.5 rounded-3xl border border-white/10 bg-white/[0.06] p-3 backdrop-blur-xl xl:w-[27rem]">
              {[
                {
                  label: "Revenue",
                  value: overviewStats
                    ? formatPrice(overviewStats.totalRevenue)
                    : "—",
                  icon: Wallet,
                },
                {
                  label: "Pending orders",
                  value: overviewStats
                    ? formatNumber(overviewStats.pendingOrders)
                    : "—",
                  icon: Clock,
                },
                {
                  label: "Delivered",
                  value: overviewStats
                    ? formatNumber(overviewStats.deliveredOrders)
                    : "—",
                  icon: CircleCheckBig,
                },
              ].map((tile) => (
                <div
                  key={tile.label}
                  className="rounded-2xl bg-white/[0.07] p-3 ring-1 ring-inset ring-white/10"
                >
                  <tile.icon className="size-4 text-brand-lime" />
                  <p className="mt-2 truncate text-sm font-extrabold sm:text-lg">
                    {tile.value}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-wide text-white/55">
                    {tile.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Tabs */}
        <div className="mt-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-border/70 bg-card/85 p-1.5 shadow-sm backdrop-blur">
          {TABS.map((item) => {
            const active = tab === item.id;
            const count =
              item.id === "managers"
                ? managersData?.summary.total ?? overviewStats?.totalStoreManagers
                : item.id === "transactions"
                  ? txData?.summary.total
                  : undefined;

            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(item.id)}
                className={cn(
                  "relative inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-bold transition-colors",
                  active
                    ? "text-white"
                    : "text-muted-foreground hover:bg-secondary hover:text-brand-deep",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="admin-tab-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-deep to-emerald-800 shadow-lg shadow-emerald-950/20"
                  />
                )}
                <item.icon className="relative z-10 size-4" />
                <span className="relative z-10">{item.label}</span>
                {typeof count === "number" && (
                  <span
                    className={cn(
                      "relative z-10 rounded-full px-2 py-0.5 text-[10px] font-extrabold",
                      active
                        ? "bg-white/15 text-lime-200"
                        : "bg-secondary text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div className="mt-6">
          <AnimatePresence mode="wait" initial={false}>
            {tab === "overview" && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                {overviewLoading && !overview ? (
                  <OverviewSkeleton />
                ) : overviewError && !overview ? (
                  <ErrorState
                    message={overviewError}
                    onRetry={() => void loadOverview()}
                  />
                ) : overview ? (
                  <div className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {statCards.map((stat, index) => (
                        <StatCard key={stat.label} {...stat} index={index} />
                      ))}
                    </div>

                    <div className="grid gap-5 lg:grid-cols-3">
                      {/* Revenue pulse */}
                      <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6 lg:col-span-2">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                              <ChartColumn className="size-3.5" />
                              Revenue pulse
                            </span>
                            <h2 className="mt-1.5 text-lg font-extrabold text-brand-deep">
                              Successful payments · last 7 days
                            </h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Daily revenue from paid transactions.
                            </p>
                          </div>
                          <div className="rounded-2xl bg-secondary/70 px-4 py-2.5 text-right">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                              7-day total
                            </p>
                            <p className="text-lg font-extrabold text-brand-deep">
                              {formatPrice(weekRevenue)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-8 flex h-56 items-stretch gap-2 sm:gap-4">
                          {overview.revenueTrend.map((day, index) => {
                            const heightPercent = Math.max(
                              5,
                              (day.revenue / maxTrendValue) * 100,
                            );
                            return (
                              <div
                                key={day.date}
                                className="flex min-w-0 flex-1 flex-col items-center gap-2"
                              >
                                <div className="flex w-full flex-1 items-end justify-center">
                                  <motion.div
                                    initial={{ height: 0 }}
                                    animate={{
                                      height: `${heightPercent}%`,
                                    }}
                                    transition={{
                                      duration: 0.65,
                                      delay: 0.08 + index * 0.05,
                                      ease: [0.22, 1, 0.36, 1],
                                    }}
                                    title={`${day.label}: ${formatPrice(day.revenue)}`}
                                    className="relative w-full max-w-12 overflow-hidden rounded-t-2xl bg-gradient-to-t from-emerald-700 via-emerald-500 to-lime-400 shadow-md shadow-emerald-900/10"
                                  >
                                    <div className="absolute inset-x-0 top-0 h-1/3 bg-white/20" />
                                  </motion.div>
                                </div>
                                <div className="text-center">
                                  <p className="text-[11px] font-bold text-brand-deep">
                                    {day.label}
                                  </p>
                                  <p className="hidden text-[10px] font-semibold text-muted-foreground sm:block">
                                    {day.revenue > 0
                                      ? formatPrice(day.revenue)
                                      : "—"}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right column: order pipeline + payment mix */}
                      <div className="space-y-5">
                        <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                                <ShoppingBag className="size-3.5" />
                                Order pipeline
                              </span>
                              <h2 className="mt-1.5 text-lg font-extrabold text-brand-deep">
                                Orders by status
                              </h2>
                            </div>
                            <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-muted-foreground">
                              {formatNumber(totalOrderCount)} total
                            </span>
                          </div>

                          <ul className="mt-5 space-y-4">
                            {ORDER_STATUSES.map((status) => {
                              const count = overview.ordersByStatus[status];
                              const percent =
                                totalOrderCount > 0
                                  ? Math.round((count / totalOrderCount) * 100)
                                  : 0;
                              const meta = orderMeta[status];
                              return (
                                <li key={status}>
                                  <div className="flex items-center justify-between text-sm">
                                    <span className="flex items-center gap-2 font-semibold text-foreground/80">
                                      <span
                                        className={cn(
                                          "size-2 rounded-full",
                                          meta.dot,
                                        )}
                                      />
                                      {meta.label}
                                    </span>
                                    <span className="text-xs font-bold text-muted-foreground">
                                      {formatNumber(count)} · {percent}%
                                    </span>
                                  </div>
                                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
                                    <motion.div
                                      initial={{ width: 0 }}
                                      animate={{
                                        width: `${count > 0 ? Math.max(percent, 4) : 0}%`,
                                      }}
                                      transition={{
                                        duration: 0.7,
                                        ease: [0.22, 1, 0.36, 1],
                                      }}
                                      className={cn(
                                        "h-full rounded-full bg-gradient-to-r",
                                        meta.bar,
                                      )}
                                    />
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>

                        <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                                <CreditCard className="size-3.5" />
                                Payment mix
                              </span>
                              <h2 className="mt-1.5 text-lg font-extrabold text-brand-deep">
                                Transactions by status
                              </h2>
                            </div>
                          </div>

                          <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-secondary">
                            {overview.paymentBreakdown.map((item) => {
                              const meta = paymentMeta[item.status];
                              const percent =
                                totalPaymentCount > 0
                                  ? (item.count / totalPaymentCount) * 100
                                  : 0;
                              if (item.count === 0) return null;
                              return (
                                <motion.div
                                  key={item.status}
                                  initial={{ width: 0 }}
                                  animate={{ width: `${percent}%` }}
                                  transition={{
                                    duration: 0.7,
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                  className={meta.bar}
                                  title={`${meta.label}: ${item.count}`}
                                />
                              );
                            })}
                          </div>

                          <ul className="mt-4 space-y-2.5">
                            {overview.paymentBreakdown.map((item) => {
                              const meta = paymentMeta[item.status];
                              return (
                                <li
                                  key={item.status}
                                  className="flex items-center justify-between gap-3 text-sm"
                                >
                                  <span className="flex items-center gap-2 font-semibold text-foreground/80">
                                    <span
                                      className={cn(
                                        "size-2 rounded-full",
                                        meta.dot,
                                      )}
                                    />
                                    {meta.label}
                                    <span className="text-xs font-medium text-muted-foreground">
                                      ({formatNumber(item.count)})
                                    </span>
                                  </span>
                                  <span className="font-extrabold text-brand-deep">
                                    {formatPrice(item.amount)}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-5 lg:grid-cols-2">
                      {/* Recent orders */}
                      <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h2 className="text-lg font-extrabold text-brand-deep">
                              Recent orders
                            </h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                              The latest baskets moving through GreenBasket.
                            </p>
                          </div>
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                            <ShoppingBag className="size-[18px]" />
                          </span>
                        </div>

                        {overview.recentOrders.length === 0 ? (
                          <div className="mt-5 rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                            No orders have been placed yet.
                          </div>
                        ) : (
                          <ul className="mt-5 space-y-2.5">
                            {overview.recentOrders.map((order) => (
                              <li
                                key={order.id}
                                className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/60 bg-background/60 p-3.5 transition-colors hover:border-primary/20 hover:bg-secondary/50"
                              >
                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-secondary to-accent text-primary">
                                  <ShoppingBag className="size-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="font-mono text-xs font-bold text-brand-deep">
                                      {order.orderNumber}
                                    </p>
                                    <OrderBadge status={order.status} />
                                  </div>
                                  <p className="mt-1 truncate text-xs text-muted-foreground">
                                    {order.customerName} · {order.itemsCount}{" "}
                                    items · {formatDateTime(order.createdAt)}
                                  </p>
                                </div>
                                <p className="text-sm font-extrabold text-brand-deep">
                                  {formatPrice(order.total)}
                                </p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {/* Recent transactions */}
                      <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h2 className="text-lg font-extrabold text-brand-deep">
                              Recent transactions
                            </h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                              The newest payment activity across the platform.
                            </p>
                          </div>
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600">
                            <ReceiptText className="size-[18px]" />
                          </span>
                        </div>

                        {overview.recentTransactions.length === 0 ? (
                          <div className="mt-5 rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                            No payment transactions yet.
                          </div>
                        ) : (
                          <ul className="mt-5 space-y-2.5">
                            {overview.recentTransactions.map((transaction) => (
                              <li
                                key={transaction.id}
                                className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/60 bg-background/60 p-3.5 transition-colors hover:border-primary/20 hover:bg-secondary/50"
                              >
                                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600">
                                  <CreditCard className="size-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="truncate font-mono text-[11px] font-bold text-brand-deep">
                                      {transaction.transactionId}
                                    </p>
                                    <PaymentBadge
                                      status={transaction.paymentStatus}
                                    />
                                  </div>
                                  <p className="mt-1 truncate text-xs text-muted-foreground">
                                    {transaction.orderNumber} ·{" "}
                                    {transaction.customerName} ·{" "}
                                    {formatDateTime(transaction.createdAt)}
                                  </p>
                                </div>
                                <p className="text-sm font-extrabold text-brand-deep">
                                  {formatPrice(transaction.amount)}
                                </p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            )}

            {tab === "managers" && (
              <motion.div
                key="managers"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5"
              >
                <div className="flex flex-col justify-between gap-4 rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                      <Store className="size-3.5" />
                      Store Managers
                    </span>
                    <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-brand-deep">
                      Manage manager accounts
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Review every registered Store Manager and switch their
                      account access on or off instantly.
                    </p>
                  </div>

                  {managersData && (
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-2xl bg-secondary px-3.5 py-2 text-xs font-bold text-brand-deep">
                        {managersData.summary.total} total
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-700">
                        <span className="size-1.5 rounded-full bg-emerald-500" />
                        {managersData.summary.active} active
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-700">
                        <span className="size-1.5 rounded-full bg-rose-500" />
                        {managersData.summary.inactive} inactive
                      </span>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="search"
                    value={managerQuery}
                    onChange={(event) => setManagerQuery(event.target.value)}
                    placeholder="Search managers by name, email or store..."
                    aria-label="Search store managers"
                    className="h-12 w-full rounded-2xl border border-border bg-card pl-11 pr-4 text-sm font-medium outline-none shadow-sm transition focus:border-primary focus:ring-4 focus:ring-primary/10"
                  />
                </div>

                {managersLoading && !managersData ? (
                  <ListSkeleton />
                ) : managersError && !managersData ? (
                  <ErrorState
                    message={managersError}
                    onRetry={() => void loadManagers()}
                  />
                ) : managersData && managersData.managers.length === 0 ? (
                  <EmptyState
                    icon={Inbox}
                    title="No Store Managers yet"
                    description="When someone registers with the Store Manager role, their account and store will appear here automatically."
                  />
                ) : filteredManagers.length === 0 ? (
                  <EmptyState
                    icon={Search}
                    title="No managers match your search"
                    description="Try a different name, email address or store name."
                  />
                ) : (
                  <motion.div
                    layout
                    className="grid gap-4 md:grid-cols-2"
                  >
                    <AnimatePresence initial={false}>
                      {filteredManagers.map((manager) => {
                        const updating = updatingManagerId === manager.id;
                        const isActive = manager.active;
                        return (
                          <motion.article
                            key={manager.id}
                            layout
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            transition={{
                              duration: 0.3,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className={cn(
                              "group relative overflow-hidden rounded-3xl border bg-card p-5 shadow-sm transition-all duration-300 hover:shadow-xl hover:shadow-emerald-950/10 sm:p-6",
                              isActive
                                ? "border-border/70 hover:border-primary/30"
                                : "border-rose-200/70 bg-rose-50/20 hover:border-rose-300",
                            )}
                          >
                            <div
                              aria-hidden
                              className={cn(
                                "pointer-events-none absolute -right-12 -top-12 size-36 rounded-full blur-2xl transition-opacity",
                                isActive
                                  ? "bg-lime-300/25 opacity-70"
                                  : "bg-rose-300/20 opacity-60",
                              )}
                            />

                            <div className="relative flex items-start gap-4">
                              <Avatar
                                name={manager.name}
                                image={manager.image}
                                className="size-14 text-lg"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="truncate text-base font-extrabold text-brand-deep">
                                    {manager.name}
                                  </h3>
                                  <span
                                    className={cn(
                                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold",
                                      isActive
                                        ? "bg-emerald-500/15 text-emerald-700"
                                        : "bg-rose-500/15 text-rose-700",
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        "size-1.5 rounded-full",
                                        isActive
                                          ? "bg-emerald-500"
                                          : "bg-rose-500",
                                      )}
                                    />
                                    {isActive ? "Active" : "Inactive"}
                                  </span>
                                </div>
                                <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                                  <Mail className="size-3.5 shrink-0" />
                                  {manager.email}
                                </p>
                              </div>

                              <button
                                type="button"
                                role="switch"
                                aria-checked={isActive}
                                aria-label={
                                  isActive
                                    ? `Deactivate ${manager.name}`
                                    : `Activate ${manager.name}`
                                }
                                disabled={updating}
                                onClick={() => void handleToggleManager(manager)}
                                className={cn(
                                  "relative h-8 w-14 shrink-0 rounded-full p-1 transition-colors duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 disabled:cursor-wait",
                                  isActive
                                    ? "bg-primary"
                                    : "bg-muted-foreground/30",
                                )}
                              >
                                <motion.span
                                  layout
                                  transition={{
                                    type: "spring",
                                    stiffness: 500,
                                    damping: 32,
                                  }}
                                  className={cn(
                                    "grid size-6 place-items-center rounded-full bg-white shadow-md",
                                    isActive ? "ml-auto" : "mr-auto",
                                  )}
                                >
                                  {updating ? (
                                    <Loader2 className="size-3 animate-spin text-primary" />
                                  ) : (
                                    <Power
                                      className={cn(
                                        "size-3",
                                        isActive
                                          ? "text-primary"
                                          : "text-muted-foreground",
                                      )}
                                    />
                                  )}
                                </motion.span>
                              </button>
                            </div>

                            <div className="relative mt-5 grid gap-2.5 sm:grid-cols-2">
                              <div className="flex items-center gap-2.5 rounded-2xl border border-border/60 bg-background/70 px-3.5 py-3">
                                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                  <Store className="size-4" />
                                </span>
                                <div className="min-w-0">
                                  <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                                    Store
                                  </p>
                                  <p className="truncate text-xs font-bold text-brand-deep">
                                    {manager.store?.name ?? "Store pending"}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2.5 rounded-2xl border border-border/60 bg-background/70 px-3.5 py-3">
                                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-600">
                                  <CalendarDays className="size-4" />
                                </span>
                                <div className="min-w-0">
                                  <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                                    Joined
                                  </p>
                                  <p className="truncate text-xs font-bold text-brand-deep">
                                    {formatDate(manager.createdAt)}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="relative mt-4 flex items-center justify-between gap-3">
                              <p className="text-[11px] font-medium text-muted-foreground">
                                {isActive
                                  ? "Can sign in and manage their store."
                                  : "Sign-in blocked and active sessions revoked."}
                              </p>
                              <span
                                className={cn(
                                  "shrink-0 text-[11px] font-extrabold uppercase tracking-wide",
                                  isActive ? "text-emerald-600" : "text-rose-600",
                                )}
                              >
                                {isActive ? "Access on" : "Access off"}
                              </span>
                            </div>
                          </motion.article>
                        );
                      })}
                    </AnimatePresence>
                  </motion.div>
                )}
              </motion.div>
            )}

            {tab === "transactions" && (
              <motion.div
                key="transactions"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-5"
              >
                <div className="flex flex-col justify-between gap-4 rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                      <ReceiptText className="size-3.5" />
                      Payments
                    </span>
                    <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-brand-deep">
                      Payment transactions
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Every payment across GreenBasket, filterable by payment
                      status in real time.
                    </p>
                  </div>

                  {txData && (
                    <div className="flex flex-wrap gap-2.5">
                      <div className="rounded-2xl bg-gradient-to-br from-brand-deep to-emerald-800 px-4 py-2.5 text-white shadow-lg shadow-emerald-950/15">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-white/60">
                          Successful revenue
                        </p>
                        <p className="text-lg font-extrabold">
                          {formatPrice(txData.summary.paidAmount)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-secondary px-4 py-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                          All transactions
                        </p>
                        <p className="text-lg font-extrabold text-brand-deep">
                          {formatNumber(txData.summary.total)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1 hidden items-center gap-1.5 text-xs font-bold text-muted-foreground sm:inline-flex">
                    <Wallet className="size-3.5" />
                    Filter:
                  </span>
                  {(["all", ...PAYMENT_STATUSES] as const).map((status) => {
                    const active = txFilter === status;
                    const label =
                      status === "all" ? "All" : paymentMeta[status].label;
                    const count =
                      status === "all"
                        ? txData?.summary.total
                        : txData?.summary.counts[status];
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => handleFilterChange(status)}
                        aria-pressed={active}
                        className={cn(
                          "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-bold transition-all",
                          active
                            ? "border-transparent bg-brand-deep text-white shadow-lg shadow-emerald-950/15"
                            : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:bg-secondary hover:text-brand-deep",
                        )}
                      >
                        {status !== "all" && (
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              paymentMeta[status].dot,
                            )}
                          />
                        )}
                        {label}
                        {typeof count === "number" && (
                          <span
                            className={cn(
                              "rounded-full px-1.5 py-0.5 text-[10px] font-extrabold",
                              active
                                ? "bg-white/15 text-lime-200"
                                : "bg-secondary text-muted-foreground",
                            )}
                          >
                            {count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {txLoading && !txData ? (
                  <TableSkeleton />
                ) : txError && !txData ? (
                  <ErrorState
                    message={txError}
                    onRetry={() => void loadTransactions(txFilter)}
                  />
                ) : txData && txData.transactions.length === 0 ? (
                  <EmptyState
                    icon={Inbox}
                    title="No transactions found"
                    description={
                      txFilter === "all"
                        ? "Payment transactions will appear here as soon as orders start coming in."
                        : `There are no ${paymentMeta[txFilter].label.toLowerCase()} transactions right now. Try another filter.`
                    }
                  />
                ) : txData ? (
                  <div
                    className={cn(
                      "transition-opacity",
                      txLoading && "pointer-events-none opacity-60",
                    )}
                  >
                    {/* Desktop table */}
                    <div className="hidden overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm md:block">
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[820px] text-left text-sm">
                          <thead>
                            <tr className="border-b border-border/70 bg-secondary/60 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                              <th className="px-5 py-4">Transaction ID</th>
                              <th className="px-5 py-4">Order Number</th>
                              <th className="px-5 py-4">Customer</th>
                              <th className="px-5 py-4">Amount</th>
                              <th className="px-5 py-4">Payment Status</th>
                              <th className="px-5 py-4">Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            <AnimatePresence initial={false}>
                              {txData.transactions.map((transaction, index) => (
                                <motion.tr
                                  key={transaction.id}
                                  initial={{ opacity: 0, y: 8 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{
                                    duration: 0.25,
                                    delay: Math.min(index * 0.025, 0.2),
                                  }}
                                  className="border-b border-border/50 transition-colors last:border-b-0 hover:bg-secondary/40"
                                >
                                  <td className="px-5 py-4">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-xs font-bold text-brand-deep">
                                        {transaction.transactionId}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleCopyTransaction(
                                            transaction.transactionId,
                                          )
                                        }
                                        aria-label={`Copy transaction ID ${transaction.transactionId}`}
                                        className="grid size-7 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-brand-deep"
                                      >
                                        {copiedId === transaction.transactionId ? (
                                          <Check className="size-3.5 text-primary" />
                                        ) : (
                                          <Copy className="size-3.5" />
                                        )}
                                      </button>
                                    </div>
                                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                      <CreditCard className="size-3" />
                                      {formatMethod(transaction.paymentMethod)}
                                    </p>
                                  </td>
                                  <td className="px-5 py-4">
                                    <span className="rounded-lg bg-secondary px-2.5 py-1 font-mono text-xs font-bold text-brand-deep">
                                      {transaction.orderNumber}
                                    </span>
                                  </td>
                                  <td className="px-5 py-4">
                                    <div className="flex items-center gap-3">
                                      <Avatar
                                        name={transaction.customerName}
                                        className="size-9 rounded-xl text-[11px]"
                                      />
                                      <div className="min-w-0">
                                        <p className="truncate text-sm font-bold text-brand-deep">
                                          {transaction.customerName}
                                        </p>
                                        <p className="truncate text-[11px] text-muted-foreground">
                                          {transaction.customerEmail}
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-5 py-4">
                                    <span className="text-sm font-extrabold text-brand-deep">
                                      {formatPrice(transaction.amount)}
                                    </span>
                                  </td>
                                  <td className="px-5 py-4">
                                    <PaymentBadge
                                      status={transaction.paymentStatus}
                                    />
                                  </td>
                                  <td className="whitespace-nowrap px-5 py-4 text-xs font-medium text-muted-foreground">
                                    {formatDateTime(transaction.createdAt)}
                                  </td>
                                </motion.tr>
                              ))}
                            </AnimatePresence>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Mobile cards */}
                    <div className="space-y-3 md:hidden">
                      {txData.transactions.map((transaction) => (
                        <article
                          key={transaction.id}
                          className="rounded-3xl border border-border/70 bg-card p-4 shadow-sm"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-mono text-[11px] font-bold text-brand-deep">
                                {transaction.transactionId}
                              </p>
                              <p className="mt-0.5 text-[10px] text-muted-foreground">
                                {formatMethod(transaction.paymentMethod)}
                              </p>
                            </div>
                            <PaymentBadge status={transaction.paymentStatus} />
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-secondary/50 px-3.5 py-3">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-brand-deep">
                                {transaction.customerName}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {transaction.customerEmail}
                              </p>
                            </div>
                            <p className="shrink-0 text-base font-extrabold text-brand-deep">
                              {formatPrice(transaction.amount)}
                            </p>
                          </div>

                          <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                            <span className="rounded-lg bg-secondary px-2 py-1 font-mono font-bold text-brand-deep">
                              {transaction.orderNumber}
                            </span>
                            <span>{formatDateTime(transaction.createdAt)}</span>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                ) : null}
              </motion.div>
            )}

            {tab === "profile" && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                {profileLoading && !profile ? (
                  <ProfileSkeleton />
                ) : profileError && !profile ? (
                  <ErrorState
                    message={profileError}
                    onRetry={() => void loadProfile()}
                  />
                ) : profile ? (
                  <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
                    {/* Profile preview */}
                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="relative overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm"
                    >
                      <div className="relative h-36 bg-gradient-to-br from-slate-950 via-emerald-900 to-green-800">
                        <div
                          aria-hidden
                          className="bg-dot-pattern absolute inset-0 opacity-30"
                        />
                        <div
                          aria-hidden
                          className="absolute -right-8 -top-10 size-40 rounded-full bg-lime-400/30 blur-2xl"
                        />
                        <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full border border-brand-lime/25 bg-brand-lime/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-lime backdrop-blur">
                          <Sparkles className="size-3" />
                          Admin profile
                        </span>
                      </div>

                      <div className="relative px-6 pb-6">
                        <div className="-mt-12 flex items-end justify-between gap-3">
                          <Avatar
                            key={displayUser.image || profile.image || "profile-avatar"}
                            name={displayUser.name || profile.name}
                            image={displayUser.image || profile.image}
                            className="size-24 rounded-[1.6rem] text-2xl ring-4 ring-card"
                          />
                          <span className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-[11px] font-bold text-primary">
                            <BadgeCheck className="size-3.5" />
                            {profile.role === "admin" ? "Administrator" : profile.role}
                          </span>
                        </div>

                        <h2 className="mt-4 text-xl font-extrabold tracking-tight text-brand-deep">
                          {displayUser.name || profile.name}
                        </h2>
                        <p className="mt-1 break-all text-sm text-muted-foreground">
                          {displayUser.email || profile.email}
                        </p>

                        <dl className="mt-6 grid grid-cols-2 gap-2.5">
                          <div className="rounded-2xl border border-border/60 bg-background/70 px-3.5 py-3">
                            <dt className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                              <CalendarDays className="size-3" />
                              Member since
                            </dt>
                            <dd className="mt-1 text-xs font-bold text-brand-deep">
                              {formatDate(profile.createdAt)}
                            </dd>
                          </div>
                          <div className="rounded-2xl border border-border/60 bg-background/70 px-3.5 py-3">
                            <dt className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                              <ShieldCheck className="size-3" />
                              Account status
                            </dt>
                            <dd className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                              <span className="size-1.5 rounded-full bg-emerald-500" />
                              {profile.active ? "Active" : "Inactive"}
                            </dd>
                          </div>
                        </dl>

                        <div className="mt-5 flex items-start gap-3 rounded-2xl bg-gradient-to-br from-primary/10 via-card to-accent/40 p-4 ring-1 ring-inset ring-primary/15">
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-sm">
                            <ShieldCheck className="size-4" />
                          </span>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            <span className="font-bold text-brand-deep">
                              Full administrator access.
                            </span>{" "}
                            You can manage store managers, review all payment
                            transactions and update platform records.
                          </p>
                        </div>
                      </div>
                    </motion.div>

                    {/* Edit form */}
                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.4,
                        delay: 0.06,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-primary">
                            <TrendingUp className="size-3.5" />
                            Account details
                          </span>
                          <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-brand-deep">
                            Edit profile information
                          </h2>
                          <p className="mt-1 text-sm text-muted-foreground">
                            Changes are validated and saved directly to the
                            GreenBasket backend.
                          </p>
                        </div>
                        <span className="hidden size-11 place-items-center rounded-2xl bg-primary/10 text-primary sm:grid">
                          <UserRound className="size-5" />
                        </span>
                      </div>

                      <form
                        onSubmit={handleProfileSubmit}
                        noValidate
                        className="mt-6 space-y-5"
                      >
                        <div className="space-y-1.5">
                          <label
                            htmlFor="admin-profile-name"
                            className="text-sm font-semibold text-brand-deep"
                          >
                            Full name
                          </label>
                          <div className="relative">
                            <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
                            <input
                              id="admin-profile-name"
                              type="text"
                              value={profileForm.name}
                              onChange={(event) =>
                                handleProfileFieldChange("name", event.target.value)
                              }
                              placeholder="Your full name"
                              autoComplete="name"
                              aria-invalid={Boolean(profileErrors.name)}
                              className={cn(
                                "h-12 w-full rounded-xl border bg-background pl-11 pr-4 text-sm outline-none transition focus:ring-4",
                                profileErrors.name
                                  ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                                  : "border-border focus:border-primary focus:ring-primary/10",
                              )}
                            />
                          </div>
                          {profileErrors.name && (
                            <p className="text-xs font-medium text-destructive">
                              {profileErrors.name}
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="admin-profile-email"
                            className="text-sm font-semibold text-brand-deep"
                          >
                            Email address
                          </label>
                          <div className="relative">
                            <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
                            <input
                              id="admin-profile-email"
                              type="email"
                              value={profileForm.email}
                              onChange={(event) =>
                                handleProfileFieldChange("email", event.target.value)
                              }
                              placeholder="admin@greenbasket.com"
                              autoComplete="email"
                              aria-invalid={Boolean(profileErrors.email)}
                              className={cn(
                                "h-12 w-full rounded-xl border bg-background pl-11 pr-4 text-sm outline-none transition focus:ring-4",
                                profileErrors.email
                                  ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                                  : "border-border focus:border-primary focus:ring-primary/10",
                              )}
                            />
                          </div>
                          {profileErrors.email ? (
                            <p className="text-xs font-medium text-destructive">
                              {profileErrors.email}
                            </p>
                          ) : (
                            <p className="text-[11px] text-muted-foreground">
                              Used to sign in to your GreenBasket admin account.
                            </p>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="admin-profile-image"
                            className="text-sm font-semibold text-brand-deep"
                          >
                            Photo URL{" "}
                            <span className="font-normal text-muted-foreground">
                              (optional)
                            </span>
                          </label>
                          <div className="relative">
                            <ImageIcon className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
                            <input
                              id="admin-profile-image"
                              type="url"
                              value={profileForm.image}
                              onChange={(event) =>
                                handleProfileFieldChange("image", event.target.value)
                              }
                              placeholder="https://example.com/avatar.jpg"
                              autoComplete="photo"
                              aria-invalid={Boolean(profileErrors.image)}
                              className={cn(
                                "h-12 w-full rounded-xl border bg-background pl-11 pr-4 text-sm outline-none transition focus:ring-4",
                                profileErrors.image
                                  ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                                  : "border-border focus:border-primary focus:ring-primary/10",
                              )}
                            />
                          </div>
                          {profileErrors.image ? (
                            <p className="text-xs font-medium text-destructive">
                              {profileErrors.image}
                            </p>
                          ) : (
                            <p className="text-[11px] text-muted-foreground">
                              Leave blank to use your initials as your avatar.
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col gap-2.5 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-end">
                          <button
                            type="button"
                            disabled={profileSaving}
                            onClick={() => {
                              setProfileForm({
                                name: profile.name,
                                email: profile.email,
                                image: profile.image ?? "",
                              });
                              setProfileErrors({});
                            }}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-xs font-bold text-brand-deep transition-colors hover:bg-secondary disabled:opacity-60"
                          >
                            <RotateCcw className="size-3.5" />
                            Reset changes
                          </button>
                          <motion.button
                            type="submit"
                            disabled={profileSaving}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 26,
                            }}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-deep to-emerald-800 px-6 text-xs font-bold text-white shadow-lg shadow-emerald-950/15 transition-colors hover:from-primary hover:to-emerald-600 disabled:cursor-not-allowed disabled:opacity-70"
                          >
                            {profileSaving ? (
                              <>
                                <Loader2 className="size-3.5 animate-spin" />
                                Saving changes...
                              </>
                            ) : (
                              <>
                                <Save className="size-3.5" />
                                Save changes
                              </>
                            )}
                          </motion.button>
                        </div>
                      </form>
                    </motion.div>
                  </div>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
