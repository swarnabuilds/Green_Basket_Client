export type UserRole = "customer" | "seller" | "admin";

export const roleLabels: Record<UserRole, string> = {
  customer: "Normal User",
  seller: "Store Manager",
  admin: "Admin",
};

export function resolveRole(user: unknown): UserRole {
  const raw =
    user && typeof user === "object"
      ? (user as { role?: unknown }).role
      : undefined;

  if (raw === "admin" || raw === "seller" || raw === "customer") return raw;
  if (raw === "farmer" || raw === "vendor") return "seller";
  return "customer";
}
