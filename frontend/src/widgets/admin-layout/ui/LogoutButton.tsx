import { useQueryClient } from "@tanstack/react-query";
import { $api, forgetCsrfToken } from "@/shared/api";
import { Button } from "@/shared/ui";

export function LogoutButton({ onLoggedOut }: { readonly onLoggedOut: () => void }) {
  const queryClient = useQueryClient();
  const logout = $api.useMutation("post", "/api/logout", {
    onSettled: () => {
      forgetCsrfToken();
      queryClient.clear();
      onLoggedOut();
    },
  });
  return (
    <Button variant="secondary" disabled={logout.isPending} onClick={() => logout.mutate({})}>
      ログアウト
    </Button>
  );
}
