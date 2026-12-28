"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { CustomerDashboard } from "@/components/customer/customer-dashboard";
import { ManagerDashboard } from "@/components/manager/manager-dashboard";
import { DashboardLoadingScreen } from "@/components/system-states";
import { authClient } from "@/lib/auth-client";
import { resolveRole } from "@/lib/auth-role";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending, refetch } = authClient.useSession();

  useEffect(() => {
    if (isPending || session?.user) return;
    router.replace("/login?next=/dashboard");
  }, [isPending, session, router]);

  if (isPending || !session?.user) return <DashboardLoadingScreen />;

  const user = session.user;
  const role = resolveRole(user);
  const profileUser = {
    name: user.name,
    email: user.email,
    image: user.image,
  };
  const handleProfileUpdated = async () => {
    await refetch();
  };

  if (role === "admin") {
    return (
      <AdminDashboard
        user={profileUser}
        onProfileUpdated={handleProfileUpdated}
      />
    );
  }

  if (role === "seller") {
    return (
      <ManagerDashboard
        user={profileUser}
        onProfileUpdated={handleProfileUpdated}
      />
    );
  }

  return (
    <CustomerDashboard
      user={profileUser}
      onProfileUpdated={handleProfileUpdated}
    />
  );
}
