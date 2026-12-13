import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { accountOptions } from "@/lib/quest-queries";
import { Home } from "@/components/quest/home";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => pageHead("Today’s quest"),
  component: Dashboard,
});
function Dashboard() {
  const { data } = useSuspenseQuery(accountOptions());
  return <Home account={data} />;
}
