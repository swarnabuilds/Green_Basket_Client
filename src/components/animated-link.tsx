"use client";

import Link from "next/link";

export function AnimatedLink({
  href,
  className,
  children,
  ...rest
}: React.ComponentProps<typeof Link>) {
  return (
    <span className="inline-flex transition-transform duration-200 ease-out hover:scale-[1.025] active:scale-[0.975]">
      <Link href={href} className={className} {...rest}>
        {children}
      </Link>
    </span>
  );
}
