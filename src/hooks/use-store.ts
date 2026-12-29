import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { lovable } from "@/integrations/lovable-client";
import { getAccount } from "@/lib/account.functions";

const rootApi = getRouteApi("__root__");

/** Store name, contact details and UPI ID, loaded once for every page. */
export function useSettings() {
  return rootApi.useLoaderData();
}

/** The signed-in person's orders, owned ebooks and admin flag. Only runs with a session. */
export function useAccount() {
  const { data: session } = lovable.auth.useSession();
  const fetchAccount = useServerFn(getAccount);
  const userId = session?.user.id;
  const query = useQuery({
    queryKey: ["account", userId],
    queryFn: () => fetchAccount(),
    enabled: !!userId,
    staleTime: 15_000,
  });
  return { session: session ?? null, account: query.data, query };
}
