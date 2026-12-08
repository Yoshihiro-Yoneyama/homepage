import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { $api, hasProblemCode, rememberCsrfToken } from "@/shared/api";
import { Button, Notice, TextField } from "@/shared/ui";

const loginSchema = z.object({
  loginId: z.string().min(1, "ログイン ID を入力してください"),
  password: z.string().min(1, "パスワードを入力してください"),
});

type LoginInput = z.infer<typeof loginSchema>;

export function LoginForm({ onLoggedIn }: { readonly onLoggedIn: () => void }) {
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { loginId: "", password: "" },
  });
  const login = $api.useMutation("post", "/api/login", {
    onSuccess: (token) => {
      rememberCsrfToken(token);
      onLoggedIn();
    },
  });
  const { errors } = form.formState;

  return (
    <form noValidate onSubmit={form.handleSubmit((body) => login.mutate({ body }))}>
      {login.isError && (
        <Notice tone="error">
          {hasProblemCode(login.error, "LOGIN_FAILED")
            ? "ログイン ID かパスワードが違います。"
            : "ログインできませんでした。時間をおいて、もう一度試してください。"}
        </Notice>
      )}
      <TextField
        label="ログイン ID"
        autoComplete="username"
        error={errors.loginId?.message}
        {...form.register("loginId")}
      />
      <TextField
        label="パスワード"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...form.register("password")}
      />
      <Button type="submit" disabled={login.isPending}>
        {login.isPending ? "ログインしています" : "ログインする"}
      </Button>
    </form>
  );
}
