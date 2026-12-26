"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  App-wide motion settings                                                  */
/* -------------------------------------------------------------------------- */

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/* -------------------------------------------------------------------------- */
/*  Scroll progress bar                                                       */
/* -------------------------------------------------------------------------- */

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 170,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[3px] origin-left bg-gradient-to-r from-emerald-500 via-lime-400 to-emerald-500"
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Page enter transition                                                     */
/* -------------------------------------------------------------------------- */

export function RouteTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();

  if (reduce) return <div>{children}</div>;

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Decorative floating element                                               */
/* -------------------------------------------------------------------------- */

export function Floating({
  children,
  className,
  y = 10,
  rotate = 4,
  duration = 5.5,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  y?: number;
  rotate?: number;
  duration?: number;
  delay?: number;
}) {
  const reduce = useReducedMotion();

  if (reduce) {
    return (
      <div aria-hidden className={className}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      aria-hidden
      className={className}
      animate={{ y: [0, -y, 0], rotate: [0, rotate, 0] }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: "easeInOut",
      }}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Pointer-tracking 3D tilt card with a soft spotlight                       */
/* -------------------------------------------------------------------------- */

export function TiltPanel({
  children,
  className,
  maxTilt = 5,
  lift = true,
  spotlight = true,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  lift?: boolean;
  spotlight?: boolean;
}) {
  const reduce = useReducedMotion();
  const rotateX = useSpring(0, { stiffness: 260, damping: 24, mass: 0.6 });
  const rotateY = useSpring(0, { stiffness: 260, damping: 24, mass: 0.6 });
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);
  const spotlightBackground = useMotionTemplate`radial-gradient(340px circle at ${spotX}% ${spotY}%, rgb(190 242 100 / 0.20), transparent 62%)`;

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    rotateY.set((px - 0.5) * maxTilt * 2);
    rotateX.set((0.5 - py) * maxTilt * 2);
    spotX.set(px * 100);
    spotY.set(py * 100);
  };

  const resetTilt = () => {
    rotateX.set(0);
    rotateY.set(0);
    spotX.set(50);
    spotY.set(50);
  };

  return (
    <motion.div
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      style={
        reduce
          ? undefined
          : {
              rotateX,
              rotateY,
              transformPerspective: 1100,
              transformStyle: "preserve-3d",
            }
      }
      whileHover={reduce || !lift ? undefined : { y: -5 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      className={cn("group/tilt relative", className)}
    >
      {children}
      {spotlight && !reduce ? (
        <motion.span
          aria-hidden
          style={{ background: spotlightBackground }}
          className="pointer-events-none absolute inset-0 z-30 rounded-[inherit] opacity-0 mix-blend-soft-light transition-opacity duration-300 group-hover/tilt:opacity-100"
        />
      ) : null}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Add-to-cart particle burst                                                */
/* -------------------------------------------------------------------------- */

const BURST_PARTICLES = Array.from({ length: 10 }, (_, index) => {
  const angle = (Math.PI * 2 * index) / 10 - Math.PI / 2;
  const distance = 34 + (index % 3) * 9;
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance - 8,
    color: ["bg-lime-400", "bg-emerald-400", "bg-amber-300"][index % 3],
  };
});

export function CartBurst({
  burstKey,
  className,
}: {
  burstKey: number;
  className?: string;
}) {
  const reduce = useReducedMotion();

  if (reduce || burstKey === 0) return null;

  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 z-40 flex items-center justify-center",
        className,
      )}
    >
      <AnimatePresence>
        <motion.span
          key={burstKey}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.05 }}
          className="absolute inset-0"
        >
          {BURST_PARTICLES.map((particle, index) => (
            <motion.span
              key={index}
              className={cn(
                "absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-sm",
                particle.color,
              )}
              initial={{ x: 0, y: 0, scale: 0.3, opacity: 1 }}
              animate={{
                x: particle.x,
                y: particle.y,
                scale: [0.3, 1.15, 0.1],
                opacity: [1, 1, 0],
              }}
              transition={{
                duration: 0.68,
                ease: "easeOut",
                delay: index * 0.012,
              }}
            />
          ))}
          <motion.span
            initial={{ y: 6, opacity: 0, scale: 0.6 }}
            animate={{
              y: -46,
              opacity: [0, 1, 1, 0],
              scale: [0.6, 1.08, 1, 0.9],
            }}
            transition={{ duration: 0.85, ease: "easeOut" }}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 text-xs font-extrabold text-emerald-700 drop-shadow-sm"
          >
            +1
          </motion.span>
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
