import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { accountOptions } from "@/lib/quest-queries";
import { Onboarding, PendingApproval } from "@/components/quest/onboarding";
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw redirect({ to: "/auth" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(accountOptions()),
  pendingComponent: () => (
    <div className="loading-page">
      <div className="loading-spinner" />
      Getting your learning space ready…
    </div>
  ),
  errorComponent: ({ error, reset }) => (
    <div className="onboarding">
      <h1>Your learning space didn’t load</h1>
      <p>{error instanceof Error ? error.message : "Please try again."}</p>
      <button className="secondary-button" onClick={reset}>
        Try again
      </button>
    </div>
  ),
  component: AccountLayout,
});
function AccountLayout() {
  const { data: account } = useSuspenseQuery(accountOptions());
  if (!account.profile.onboarded) return <Onboarding />;
  if (account.profile.consent_status !== "approved") return <PendingApproval />;
  return <Outlet />;
}
