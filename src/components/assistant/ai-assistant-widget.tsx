"use client";

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bot,
  CalendarDays,
  Check,
  ChefHat,
  Eye,
  Loader2,
  RefreshCw,
  Scale,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/format";
import { addToCart } from "@/lib/cart-store";
import type { ApiProduct } from "@/lib/product-api";
import {
  AiAssistantError,
  askGroceryAssistant,
  type AiHistoryTurn,
} from "@/lib/ai-api";
import { ProductThumb } from "@/components/dashboard/shared";
import { useToast } from "@/components/toast-provider";

const MAX_INPUT_LENGTH = 2000;
const HISTORY_FOR_REQUEST = 16;

const QUICK_PROMPTS: {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  prompt: string;
}[] = [
  {
    id: "weekly",
    label: "Weekly list",
    title: "Weekly shopping list",
    subtitle: "7 days planned for your household",
    icon: CalendarDays,
    prompt:
      "Build me a balanced weekly grocery list for 2 people for 7 days using what GreenBasket has in stock, with pack quantities.",
  },
  {
    id: "meal",
    label: "Meal groceries",
    title: "Meal-based groceries",
    subtitle: "Ingredients for a dish or dinner",
    icon: ChefHat,
    prompt:
      "I want to cook a cozy vegetarian dinner for 4 people. Plan the meal and list the groceries I need from GreenBasket's live catalogue with pack quantities.",
  },
  {
    id: "units",
    label: "Unit & quantity help",
    title: "Unit & quantity help",
    subtitle: "Pack sizes, kg, liters & counts",
    icon: Scale,
    prompt:
      "Can you explain how pack units and stock quantities work on GreenBasket and help me figure out how many packs to buy for a recipe?",
  },
  {
    id: "alternative",
    label: "Out-of-stock alternative",
    title: "Out-of-stock swaps",
    subtitle: "In-stock substitutes you can buy",
    icon: RefreshCw,
    prompt:
      "What should I buy if the item I want is out of stock? Recommend in-stock alternatives from GreenBasket and show me what's currently unavailable.",
  },
];

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  products?: ApiProduct[];
};

type ErrorBannerState = {
  message: string;
  title: string;
  retryMessage: string;
  retryHistory: AiHistoryTurn[];
};

let idSequence = 0;
function nextMessageId() {
  idSequence += 1;
  return `msg-${Date.now()}-${idSequence}`;
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException && error.name === "AbortError"
  ) || (error instanceof Error && error.name === "AbortError");
}

function formatCooldown(seconds: number): string {
  if (seconds >= 60) return `${Math.ceil(seconds / 60)} min`;
  return `${seconds}s`;
}

function errorToastTitle(status: number, code: string): string {
  if (status === 429 || code.includes("RATE") || code.includes("QUOTA")) {
    return "AI assistant is busy right now";
  }
  if (code === "AI_TIMEOUT" || status === 504) return "AI assistant timed out";
  if (status === 0 || code === "NETWORK_ERROR") return "Connection problem";
  if (status === 503) return "AI assistant unavailable";
  return "AI assistant couldn't respond";
}

/* -------------------------------------------------------------------------- */
/*  Lightweight safe Markdown renderer (React elements only, no raw HTML)       */
/* -------------------------------------------------------------------------- */

type MarkdownBlock = {
  kind: "p" | "ul" | "ol" | "heading";
  items: string[];
};

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
  return parts
    .filter((part) => part.length > 0)
    .map((part, index) => {
      const key = `${keyPrefix}-${index}`;
      if (
        part.startsWith("**") &&
        part.endsWith("**") &&
        part.length > 4
      ) {
        return (
          <strong key={key} className="font-semibold text-brand-deep">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        return (
          <code
            key={key}
            className="rounded bg-background/80 px-1 py-0.5 font-mono text-[0.85em]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <Fragment key={key}>{part}</Fragment>;
    });
}

function parseMarkdownBlocks(text: string): MarkdownBlock[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      blocks.push({ kind: "heading", items: [headingMatch[1]] });
      continue;
    }

    const unorderedMatch = line.match(/^[-*•]\s+(.+)$/);
    if (unorderedMatch) {
      const last = blocks[blocks.length - 1];
      if (last && last.kind === "ul") last.items.push(unorderedMatch[1]);
      else blocks.push({ kind: "ul", items: [unorderedMatch[1]] });
      continue;
    }

    const orderedMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (orderedMatch) {
      const last = blocks[blocks.length - 1];
      if (last && last.kind === "ol") last.items.push(orderedMatch[1]);
      else blocks.push({ kind: "ol", items: [orderedMatch[1]] });
      continue;
    }

    const last = blocks[blocks.length - 1];
    if (last && last.kind === "p") last.items.push(line);
    else blocks.push({ kind: "p", items: [line] });
  }

  return blocks;
}

function AssistantMarkdown({ text }: { text: string }) {
  const blocks = parseMarkdownBlocks(text);

  return (
    <div className="space-y-2 text-sm leading-relaxed text-foreground">
      {blocks.map((block, blockIndex) => {
        const key = `block-${blockIndex}`;
        if (block.kind === "heading") {
          return (
            <p
              key={key}
              className="pt-0.5 text-sm font-bold text-brand-deep first:pt-0"
            >
              {renderInlineMarkdown(block.items[0], `${key}-h`)}
            </p>
          );
        }
        if (block.kind === "ul") {
          return (
            <ul key={key} className="list-disc space-y-1 pl-4 marker:text-primary">
              {block.items.map((item, itemIndex) => (
                <li key={`${key}-${itemIndex}`}>
                  {renderInlineMarkdown(item, `${key}-${itemIndex}`)}
                </li>
              ))}
            </ul>
          );
        }
        if (block.kind === "ol") {
          return (
            <ol
              key={key}
              className="list-decimal space-y-1 pl-4 marker:font-semibold marker:text-primary"
            >
              {block.items.map((item, itemIndex) => (
                <li key={`${key}-${itemIndex}`}>
                  {renderInlineMarkdown(item, `${key}-${itemIndex}`)}
                </li>
              ))}
            </ol>
          );
        }
        return (
          <p key={key}>
            {block.items.map((line, lineIndex) => (
              <Fragment key={`${key}-${lineIndex}`}>
                {lineIndex > 0 && <br />}
                {renderInlineMarkdown(line, `${key}-${lineIndex}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Product suggestion card                                                    */
/* -------------------------------------------------------------------------- */

function AssistantProductCard({
  product,
  added,
  onAdd,
  onViewDetails,
}: {
  product: ApiProduct;
  added: boolean;
  onAdd: (product: ApiProduct) => void;
  onViewDetails: () => void;
}) {
  const outOfStock = product.stock <= 0 || product.active === false;
  const effectivePrice = product.effectivePrice ?? product.price;
  const hasDiscount =
    product.discountedPrice !== null &&
    product.discountedPrice > 0 &&
    product.discountedPrice < product.price;

  return (
    <article className="rounded-2xl border border-border/80 bg-card p-2.5 shadow-sm transition-colors hover:border-primary/35">
      <div className="flex items-start gap-2.5">
        <ProductThumb
          image={product.image}
          emoji={product.emoji}
          tint={product.tint}
          alt={product.name}
          className="size-14 rounded-xl bg-gradient-to-br"
          emojiClassName="text-xl"
        />
        <div className="min-w-0 flex-1">
          <Link
            href={`/product/${product.id}`}
            onClick={onViewDetails}
            className="line-clamp-1 text-xs font-bold text-brand-deep transition-colors hover:text-primary"
          >
            {product.name}
          </Link>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {product.unit} · {product.storeName}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="text-xs font-extrabold text-primary">
              {formatPrice(effectivePrice)}
            </span>
            {hasDiscount && (
              <span className="text-[10px] text-muted-foreground line-through">
                {formatPrice(product.price)}
              </span>
            )}
            <span
              className={cn(
                "ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                outOfStock
                  ? "bg-destructive/10 text-destructive"
                  : product.stock <= 5
                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-400"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
              )}
            >
              {outOfStock
                ? "Out of stock"
                : product.stock <= 5
                  ? `${product.stock} left`
                  : "In stock"}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <Link
          href={`/product/${product.id}`}
          onClick={onViewDetails}
          className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-border bg-background px-2 text-[11px] font-semibold text-foreground transition-colors hover:bg-muted"
        >
          <Eye className="size-3" aria-hidden />
          View Details
        </Link>
        <button
          type="button"
          disabled={outOfStock}
          onClick={() => onAdd(product)}
          className={cn(
            "inline-flex h-7 items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition-colors",
            added
              ? "bg-emerald-600 text-white"
              : "bg-primary text-primary-foreground hover:bg-primary/90",
            "disabled:cursor-not-allowed disabled:opacity-45",
          )}
        >
          {added ? (
            <>
              <Check className="size-3" aria-hidden />
              Added
            </>
          ) : (
            <>
              <ShoppingBag className="size-3" aria-hidden />
              {outOfStock ? "Unavailable" : "Add to Cart"}
            </>
          )}
        </button>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main assistant widget                                                      */
/* -------------------------------------------------------------------------- */

export function AiAssistantWidget() {
  const { toast } = useToast();
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [errorState, setErrorState] = useState<ErrorBannerState | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [addedProductId, setAddedProductId] = useState<string | null>(null);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const launcherRef = useRef<HTMLButtonElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const pendingRef = useRef(false);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Abort any in-flight Gemini request if the layout unmounts.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    };
  }, []);

  // Focus the composer shortly after opening (no synchronous setState).
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 90);
    return () => clearTimeout(timer);
  }, [open]);

  // Escape closes the panel and returns focus to the launcher.
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        requestAnimationFrame(() => launcherRef.current?.focus());
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  // Keep latest messages / typing indicator / errors in view inside the chat log.
  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [messages, pending, errorState, open, reduceMotion]);

  // Countdown timer for rate-limit retry cooldowns.
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setTimeout(() => {
      setCooldownSeconds((value) => Math.max(0, value - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldownSeconds]);

  function closePanel() {
    setOpen(false);
    requestAnimationFrame(() => launcherRef.current?.focus());
  }

  function handleClearChat() {
    abortRef.current?.abort();
    abortRef.current = null;
    pendingRef.current = false;
    setPending(false);
    setMessages([]);
    setErrorState(null);
    setCooldownSeconds(0);
    setInput("");
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
      inputRef.current.focus();
    }
  }

  async function runAssistantRequest(
    message: string,
    history: AiHistoryTurn[],
  ) {
    if (pendingRef.current) return;

    pendingRef.current = true;
    setPending(true);
    setErrorState(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await askGroceryAssistant({
        message,
        history,
        signal: controller.signal,
      });

      if (abortRef.current !== controller) return;

      setMessages((current) => [
        ...current,
        {
          id: nextMessageId(),
          role: "assistant",
          content: result.reply,
          products: result.products,
        },
      ]);
    } catch (error) {
      if (abortRef.current !== controller) return;
      if (isAbortError(error)) return;

      const assistantError =
        error instanceof AiAssistantError
          ? error
          : new AiAssistantError(
              "The AI assistant couldn't complete that request. Please try again.",
              0,
            );
      const isRateLimit =
        assistantError.status === 429 ||
        assistantError.code.includes("RATE") ||
        assistantError.code.includes("QUOTA");
      const retryCooldown = isRateLimit
        ? Math.min(
            300,
            Math.max(1, assistantError.retryAfterSeconds ?? 20),
          )
        : 0;

      setErrorState({
        message: assistantError.message,
        title: errorToastTitle(
          assistantError.status,
          assistantError.code,
        ),
        retryMessage: message,
        retryHistory: history,
      });
      setCooldownSeconds(retryCooldown);

      toast({
        variant: "error",
        title: errorToastTitle(assistantError.status, assistantError.code),
        description: assistantError.message,
      });
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        pendingRef.current = false;
        setPending(false);
      }
    }
  }

  function handleSend(rawText: string) {
    const text = rawText.trim();
    if (!text || pendingRef.current || cooldownSeconds > 0) return;

    const history: AiHistoryTurn[] = messages
      .slice(-HISTORY_FOR_REQUEST)
      .map((item) => ({ role: item.role, content: item.content }));

    setMessages((current) => [
      ...current,
      { id: nextMessageId(), role: "user", content: text },
    ]);
    setInput("");
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }

    void runAssistantRequest(text, history);
  }

  function handleRetry() {
    if (!errorState || pendingRef.current || cooldownSeconds > 0) return;
    void runAssistantRequest(errorState.retryMessage, errorState.retryHistory);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    handleSend(input);
  }

  function handleInputKeyDown(
    event: ReactKeyboardEvent<HTMLTextAreaElement>,
  ) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      handleSend(input);
    }
  }

  function handleAddToCart(product: ApiProduct) {
    if (product.stock <= 0 || product.active === false) return;
    if (!addToCart(product.id, 1)) {
      toast({
        variant: "info",
        title: "Sign in to add items",
        description: "Sign in to keep your cart saved to your account.",
      });
      router.push("/login?next=%2Fshop");
      return;
    }
    toast({
      variant: "success",
      title: "Added to cart",
      description: `${product.name} is now in your basket.`,
    });

    setAddedProductId(product.id);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setAddedProductId(null), 1600);
  }

  const inputDisabled = pending || cooldownSeconds > 0;
  const canSend = input.trim().length > 0 && !inputDisabled;

  return (
    <>
      {/* Floating launcher */}
      <AnimatePresence>
        {!open && (
          <motion.button
            key="ai-assistant-launcher"
            ref={launcherRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open AI grocery assistant"
            aria-expanded={false}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            whileHover={reduceMotion ? undefined : { y: -2 }}
            whileTap={reduceMotion ? undefined : { scale: 0.95 }}
            className="group fixed bottom-4 right-4 z-[70] flex h-14 items-center gap-2.5 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 pr-5 pl-3.5 text-white shadow-xl shadow-emerald-950/25 ring-4 ring-emerald-500/15 transition-shadow hover:shadow-2xl sm:bottom-6 sm:right-6"
          >
            <span className="grid size-8 place-items-center rounded-full bg-white/15">
              <Sparkles className="size-4.5" aria-hidden />
            </span>
            <span className="flex flex-col items-start leading-tight">
              <span className="text-xs font-extrabold tracking-tight sm:text-sm">
                Ask GreenBasket AI
              </span>
              <span className="text-[10px] font-medium text-emerald-50/90">
                Lists · meals · swaps
              </span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Non-modal assistant panel (no backdrop; browsing stays possible) */}
      <AnimatePresence>
        {open && (
          <motion.section
            key="ai-assistant-panel"
            role="dialog"
            aria-modal="false"
            aria-labelledby="ai-assistant-title"
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 24, scale: 0.96 }
            }
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 20, scale: 0.96 }
            }
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-x-2 bottom-2 z-[70] flex h-[min(88dvh,780px)] origin-bottom-right flex-col overflow-hidden rounded-3xl border border-border/80 bg-background shadow-2xl shadow-emerald-950/20 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:h-[min(78dvh,680px)] sm:w-[420px]"
          >
            {/* Header */}
            <header className="relative shrink-0 overflow-hidden bg-brand-deep px-4 py-3.5 text-white">
              <div
                aria-hidden
                className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-lime-400/20 blur-2xl"
              />
              <div className="relative flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/12 ring-1 ring-white/20">
                  <Bot className="size-5 text-brand-lime" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <h2
                    id="ai-assistant-title"
                    className="truncate text-sm font-extrabold tracking-tight text-white"
                  >
                    GreenBasket AI Assistant
                  </h2>
                  <p className="flex items-center gap-1.5 text-[11px] text-emerald-50/85">
                    <span
                      aria-hidden
                      className="size-1.5 rounded-full bg-lime-400 shadow-[0_0_0_3px_rgba(163,230,53,0.2)]"
                    />
                    Grounded in live catalogue &amp; stock
                  </p>
                </div>

                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearChat}
                    title="Clear conversation"
                    aria-label="Clear conversation"
                    className="grid size-8 place-items-center rounded-full text-emerald-50/90 transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                )}
                <button
                  type="button"
                  onClick={closePanel}
                  title="Close assistant (Esc)"
                  aria-label="Close AI assistant"
                  className="grid size-8 place-items-center rounded-full text-emerald-50/90 transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none"
                >
                  <X className="size-4.5" aria-hidden />
                </button>
              </div>
            </header>

            {/* Message log */}
            <div
              ref={scrollRef}
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-label="Conversation with AI grocery assistant"
              className="flex-1 space-y-4 overflow-y-auto bg-gradient-to-b from-secondary/40 to-background px-3.5 py-4 sm:px-4"
            >
              {messages.length === 0 && (
                <div className="space-y-3.5">
                  <div className="rounded-2xl border border-primary/15 bg-card p-3.5 shadow-sm">
                    <div className="flex items-center gap-2 text-xs font-bold text-primary">
                      <Sparkles className="size-3.5" aria-hidden />
                      Hi there! I&apos;m your grocery helper
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      Ask me to plan weekly or meal-based shopping lists from
                      our live shelves, explain pack sizes and quantities,
                      find in-stock alternatives, or answer grocery questions.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
                    {QUICK_PROMPTS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={inputDisabled}
                          onClick={() => handleSend(item.prompt)}
                          className="group flex flex-col items-start rounded-2xl border border-border/80 bg-card p-3 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-secondary/40 hover:shadow-md disabled:pointer-events-none disabled:opacity-50 motion-reduce:hover:translate-y-0"
                        >
                          <span className="mb-2 grid size-8 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                            <Icon className="size-4" aria-hidden />
                          </span>
                          <span className="text-xs font-bold text-brand-deep">
                            {item.title}
                          </span>
                          <span className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                            {item.subtitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {messages.map((message) =>
                message.role === "user" ? (
                  <div
                    key={message.id}
                    className="flex justify-end"
                  >
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-sm whitespace-pre-wrap text-primary-foreground shadow-sm">
                      {message.content}
                    </div>
                  </div>
                ) : (
                  <div
                    key={message.id}
                    className="flex items-start gap-2"
                  >
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary/12 text-primary ring-1 ring-primary/15">
                      <Bot className="size-3.5" aria-hidden />
                    </span>
                    <div className="min-w-0 max-w-[calc(100%-2.25rem)] flex-1 space-y-2.5">
                      <div className="rounded-2xl rounded-tl-md border border-border/60 bg-card px-3.5 py-2.5 shadow-xs">
                        <AssistantMarkdown text={message.content} />
                      </div>

                      {message.products && message.products.length > 0 && (
                        <div className="space-y-2">
                          <p className="px-0.5 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
                            Suggested from our shelves ({message.products.length})
                          </p>
                          {message.products.map((product) => (
                            <AssistantProductCard
                              key={product.id}
                              product={product}
                              added={addedProductId === product.id}
                              onAdd={handleAddToCart}
                              onViewDetails={closePanel}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ),
              )}

              {/* Typing indicator */}
              {pending && (
                <div className="flex items-start gap-2" role="status">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary/12 text-primary ring-1 ring-primary/15">
                    <Bot className="size-3.5" aria-hidden />
                  </span>
                  <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-border/60 bg-card px-3.5 py-3 shadow-xs">
                    <span className="flex items-center gap-1" aria-hidden>
                      <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:0ms] motion-reduce:animate-none" />
                      <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:150ms] motion-reduce:animate-none" />
                      <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:300ms] motion-reduce:animate-none" />
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Checking the shelves…
                    </span>
                  </div>
                  <span className="sr-only">Assistant is thinking</span>
                </div>
              )}

              {/* Inline API / rate-limit error banner with Retry */}
              {errorState && !pending && (
                <div
                  role="alert"
                  className="rounded-2xl border border-destructive/25 bg-destructive/5 p-3 text-destructive"
                >
                  <div className="flex items-start gap-2">
                    <TriangleAlert
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-foreground">
                        {errorState.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {errorState.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setErrorState(null)}
                      aria-label="Dismiss error"
                      className="grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-foreground"
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2 pl-6">
                    <span className="text-[11px] text-muted-foreground">
                      {cooldownSeconds > 0
                        ? `Retry available in ${formatCooldown(cooldownSeconds)}`
                        : "Your message is saved — you can retry anytime."}
                    </span>
                    <button
                      type="button"
                      disabled={pending || cooldownSeconds > 0}
                      onClick={handleRetry}
                      className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <RefreshCw className="size-3" aria-hidden />
                      {cooldownSeconds > 0
                        ? `Retry (${formatCooldown(cooldownSeconds)})`
                        : "Retry"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick prompt chips + composer */}
            <div className="shrink-0 border-t border-border/70 bg-background px-3 pt-2.5 pb-3 sm:px-3.5">
              <div
                aria-label="Quick prompts"
                className="mb-2 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {QUICK_PROMPTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={inputDisabled}
                      onClick={() => handleSend(item.prompt)}
                      title={item.prompt}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-[11px] font-medium text-secondary-foreground transition-colors hover:border-primary/35 hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Icon className="size-3 text-primary" aria-hidden />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex items-end gap-2 rounded-2xl border border-input bg-card p-1.5 shadow-xs transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20"
              >
                <label htmlFor="ai-assistant-input" className="sr-only">
                  Message the AI grocery assistant
                </label>
                <textarea
                  id="ai-assistant-input"
                  ref={inputRef}
                  rows={1}
                  maxLength={MAX_INPUT_LENGTH}
                  value={input}
                  onChange={(event) => {
                    const value = event.target.value;
                    setInput(value);
                    event.target.style.height = "auto";
                    event.target.style.height = `${Math.min(event.target.scrollHeight, 120)}px`;
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder={
                    cooldownSeconds > 0
                      ? `Cooling down — retry in ${formatCooldown(cooldownSeconds)}`
                      : "Ask about groceries, recipes, pack sizes…"
                  }
                  className="max-h-[120px] min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-foreground placeholder:text-muted-foreground/80 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!canSend}
                  aria-label={pending ? "Sending message" : "Send message"}
                  className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {pending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <Send className="size-4" aria-hidden />
                  )}
                </button>
              </form>

              <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-muted-foreground/90">
                <span className="hidden sm:inline">
                  Enter to send · Shift+Enter for new line
                </span>
                <span className="sm:hidden">Live catalogue answers</span>
                {input.length > 1700 ? (
                  <span
                    className={cn(
                      input.length >= MAX_INPUT_LENGTH && "font-semibold text-destructive",
                    )}
                  >
                    {input.length}/{MAX_INPUT_LENGTH}
                  </span>
                ) : (
                  <span>AI can make mistakes</span>
                )}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
