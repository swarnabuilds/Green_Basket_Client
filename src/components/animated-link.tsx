"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";

export function AnimatedLink({
  href,
  className,
  children,
  ...rest
}: React.ComponentProps<typeof Link>) {
  const reduce = useReducedMotion();

  return (
    <motion.span
      className="inline-flex"
      whileHover={reduce ? undefined : { scale: 1.03, y: -1 }}
      whileTap={reduce ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 420, damping: 24 }}
    >
      <Link href={href} className={className} {...rest}>
        {children}
      </Link>
    </motion.span>
  );
}
