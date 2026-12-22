"use client";

import Link from "next/link";
import { motion } from "motion/react";

export function AnimatedLink({
  href,
  className,
  children,
  ...rest
}: React.ComponentProps<typeof Link>) {
  return (
    <motion.div
      className="inline-flex"
      whileHover={{ scale: 1.025 }}
      whileTap={{ scale: 0.975 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
    >
      <Link href={href} className={className} {...rest}>
        {children}
      </Link>
    </motion.div>
  );
}
