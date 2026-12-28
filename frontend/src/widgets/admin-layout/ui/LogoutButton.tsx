import { useQueryClient } from "@tanstack/react-query";
import { forgetAllUnsavedPosts, hasUnsavedPosts } from "@/entities/admin-post";
import { $api, forgetCsrfToken } from "@/shared/api";
import { Button } from "@/shared/ui";

export function LogoutButton({ onLoggedOut }: { readonly onLoggedOut: () => void }) {
  const queryClient = useQueryClient();
  const logout = $api.useMutation("post", "/api/logout", {
    onSettled: () => {
      forgetCsrfToken();
      queryClient.clear();
      forgetAllUnsavedPosts();
      onLoggedOut();
    },
  });
  const confirmAndLogOut = () => {
    if (
      !hasUnsavedPosts() ||
      window.confirm("保存していない記事の書きかけが、このブラウザに残っています。ログアウトすると消えます。")
    ) {
      logout.mutate({});
    }
  };
  return (
    <Button variant="secondary" disabled={logout.isPending} onClick={confirmAndLogOut}>
      ログアウト
    </Button>
  );
}
