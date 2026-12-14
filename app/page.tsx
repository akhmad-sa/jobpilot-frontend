import AuthGuard from "@/components/AuthGuard";
import { DashboardShell } from "@/components/DashboardShell";
import { checkBackendHealth } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const initialHealth = await checkBackendHealth();

  return <AuthGuard><DashboardShell initialHealth={initialHealth} /></AuthGuard>;
}
