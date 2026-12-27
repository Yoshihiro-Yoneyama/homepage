import { valibotResolver } from "@hookform/resolvers/valibot";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { $api, fieldErrorOf, hasProblemCode, type SaveFailure, saveFailureOf, saveHeaderOf } from "@/shared/api";
import { Button, Notice, TextAreaField, TextField } from "@/shared/ui";
import { type AdminPublisher, useAdminPublisher } from "../api/adminPublisher";
import {
  EMPTY_PUBLISHER,
  PUBLISHER_FIELDS,
  type PublisherField,
  type PublisherFormValues,
  publisherFormSchema,
  toPublisherFormValues,
  toSavePublisherRequest,
} from "../model/publisherForm";
import * as styles from "./AdminPublisherPage.css";

export function AdminPublisherPage() {
  const publisher = useAdminPublisher();
  const [generation, setGeneration] = useState(0);

  if (publisher.isPending) {
    return <p className={styles.status}>読み込んでいます</p>;
  }
  const notRegistered = publisher.isError && hasProblemCode(publisher.error, "PUBLISHER_NOT_FOUND");
  if (publisher.isError && !notRegistered) {
    return <Notice tone="error">運営者情報を読み込めませんでした。時間をおいて、もう一度開いてください。</Notice>;
  }
  const reload = async () => {
    await publisher.refetch();
    setGeneration((current) => current + 1);
  };
  return <PublisherEditor key={generation} saved={publisher.data} onReload={reload} />;
}

function PublisherEditor({
  saved,
  onReload,
}: {
  readonly saved: AdminPublisher | undefined;
  readonly onReload: () => Promise<void>;
}) {
  const [version, setVersion] = useState(saved?.version);
  const [failure, setFailure] = useState<SaveFailure<PublisherField> | undefined>();
  const [savedOnce, setSavedOnce] = useState(false);
  const form = useForm<PublisherFormValues>({
    resolver: valibotResolver(publisherFormSchema),
    defaultValues: saved === undefined ? EMPTY_PUBLISHER : toPublisherFormValues(saved.publisher),
  });
  const save = $api.useMutation("put", "/api/admin/publisher");
  const { errors, isDirty, isSubmitting } = form.formState;
  const errorOf = (field: PublisherField) => errors[field]?.message ?? fieldErrorOf(failure, field);

  const submit = form.handleSubmit(async (values) => {
    setFailure(undefined);
    try {
      const result = await save.mutateAsync({
        params: { header: saveHeaderOf(version) },
        body: toSavePublisherRequest(values),
      });
      setVersion(result.version);
      setSavedOnce(true);
      form.reset(values);
    } catch (error) {
      setFailure(saveFailureOf(error, PUBLISHER_FIELDS));
    }
  });

  return (
    <form className={styles.page} noValidate onSubmit={submit}>
      <h1>運営者情報</h1>
      <p>ここに入れた内容は、すべて公開されます。</p>
      {version === undefined && <Notice tone="info">運営者情報はまだありません。</Notice>}
      {savedOnce && !isDirty && <Notice tone="info">保存しました。</Notice>}
      {failure !== undefined && <Notice tone="error">{failure.message}</Notice>}
      {failure?.conflict && (
        <Notice tone="info">
          保存していない変更は、読み込み直すと消えます。{" "}
          <Button variant="secondary" onClick={() => onReload()}>
            最新の内容を読み込み直す
          </Button>
        </Notice>
      )}
      <TextField
        label="氏名"
        hint="事業の登録と同じ氏名。公開ページでは、後ろに EI（個人事業主）を付けます"
        autoComplete="off"
        error={errorOf("name")}
        {...form.register("name")}
      />
      <TextAreaField
        label="住所"
        hint="事業の所在地として届け出ている住所。空でも保存でき、その場合は公開ページに出しません"
        rows={3}
        autoComplete="off"
        error={errorOf("address")}
        {...form.register("address")}
      />
      <TextField
        label="電話番号"
        hint="+33 のように、国番号から書きます"
        type="tel"
        autoComplete="off"
        error={errorOf("phone")}
        {...form.register("phone")}
      />
      <TextField
        label="メールアドレス"
        hint="お仕事のご相談と、個人情報についての求めを受け取るアドレス。Contact のページにも出ます"
        type="email"
        autoComplete="off"
        error={errorOf("email")}
        {...form.register("email")}
      />
      <TextField
        label="SIREN"
        hint="9 桁の事業者番号"
        inputMode="numeric"
        autoComplete="off"
        error={errorOf("siren")}
        {...form.register("siren")}
      />
      <TextField
        label="TVA 番号"
        hint="持っていなければ空にします"
        autoComplete="off"
        error={errorOf("vatNumber")}
        {...form.register("vatNumber")}
      />
      <div className={styles.actions}>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "保存しています" : "保存する"}
        </Button>
        {isDirty && <span className={styles.unsaved}>保存していない変更があります</span>}
      </div>
    </form>
  );
}
