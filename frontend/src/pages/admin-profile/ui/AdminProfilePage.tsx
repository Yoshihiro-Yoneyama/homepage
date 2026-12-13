import { valibotResolver } from "@hookform/resolvers/valibot";
import { useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { type AdminProfile, useAdminProfile } from "@/entities/profile";
import { $api, commandErrorMessage, entityTag, hasProblemCode } from "@/shared/api";
import { Button, Notice, TextAreaField, TextField } from "@/shared/ui";
import {
  EMPTY_PROFILE,
  invalidSectionsOf,
  type ProfileFormValues,
  profileFormSchema,
  toProfileFormValues,
  toSaveProfileRequest,
} from "../model/profileForm";
import * as styles from "./AdminProfilePage.css";

export function AdminProfilePage() {
  const profile = useAdminProfile();
  const [generation, setGeneration] = useState(0);

  if (profile.isPending) {
    return <p className={styles.status}>読み込んでいます</p>;
  }
  const notRegistered = profile.isError && hasProblemCode(profile.error, "PROFILE_NOT_FOUND");
  if (profile.isError && !notRegistered) {
    return <Notice tone="error">自己紹介を読み込めませんでした。時間をおいて、もう一度開いてください。</Notice>;
  }
  const reload = async () => {
    await profile.refetch();
    setGeneration((current) => current + 1);
  };
  return <ProfileEditor key={generation} saved={profile.data} onReload={reload} />;
}

function ProfileEditor({
  saved,
  onReload,
}: {
  readonly saved: AdminProfile | undefined;
  readonly onReload: () => Promise<void>;
}) {
  const [version, setVersion] = useState(saved?.version);
  const [failure, setFailure] = useState<string | undefined>();
  const [conflict, setConflict] = useState(false);
  const [invalidSections, setInvalidSections] = useState<readonly string[]>([]);
  const [savedOnce, setSavedOnce] = useState(false);
  const form = useForm<ProfileFormValues>({
    resolver: valibotResolver(profileFormSchema),
    defaultValues: saved === undefined ? EMPTY_PROFILE : toProfileFormValues(saved.profile),
  });
  const links = useFieldArray({ control: form.control, name: "links" });
  const career = useFieldArray({ control: form.control, name: "career" });
  const save = $api.useMutation("put", "/api/admin/profile");
  const { errors, isDirty, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setFailure(undefined);
    setConflict(false);
    setInvalidSections([]);
    try {
      const header = version === undefined ? { "If-None-Match": "*" } : { "If-Match": entityTag(version) };
      const result = await save.mutateAsync({ params: { header }, body: toSaveProfileRequest(values) });
      setVersion(result.version);
      setSavedOnce(true);
      form.reset(values);
    } catch (error) {
      setConflict(hasProblemCode(error, "VERSION_CONFLICT"));
      setInvalidSections(invalidSectionsOf(error));
      setFailure(commandErrorMessage(error));
    }
  });

  return (
    <form className={styles.page} noValidate onSubmit={submit}>
      <h1>自己紹介</h1>
      {version === undefined && <Notice tone="info">自己紹介はまだありません。保存すると公開されます。</Notice>}
      {savedOnce && !isDirty && <Notice tone="info">保存しました。</Notice>}
      {failure !== undefined && <Notice tone="error">{failure}</Notice>}
      {conflict && (
        <Notice tone="info">
          保存していない変更は、読み込み直すと消えます。{" "}
          <Button variant="secondary" onClick={() => onReload()}>
            最新の内容を読み込み直す
          </Button>
        </Notice>
      )}
      <TextField
        label="名前"
        autoComplete="off"
        error={errors.name?.message ?? sectionError(invalidSections, "name")}
        {...form.register("name")}
      />
      <TextAreaField
        label="自己紹介（Markdown）"
        rows={8}
        error={errors.bio?.message ?? sectionError(invalidSections, "bio")}
        {...form.register("bio")}
      />

      <fieldset className={styles.section}>
        <legend className={styles.legend}>リンク</legend>
        <SectionError
          message={errors.links?.root?.message ?? errors.links?.message ?? sectionError(invalidSections, "links")}
        />
        {links.fields.map((field, index) => (
          <div key={field.id} className={styles.row}>
            <TextField
              label="表示名"
              error={errors.links?.[index]?.label?.message}
              {...form.register(`links.${index}.label`)}
            />
            <TextField
              label="URL"
              type="url"
              inputMode="url"
              spellCheck={false}
              error={errors.links?.[index]?.url?.message}
              {...form.register(`links.${index}.url`)}
            />
            <Button variant="secondary" onClick={() => links.remove(index)}>
              このリンクを消す
            </Button>
          </div>
        ))}
        <Button
          variant="secondary"
          disabled={links.fields.length >= 10}
          onClick={() => links.append({ label: "", url: "https://" })}
        >
          リンクを足す
        </Button>
      </fieldset>

      <fieldset className={styles.section}>
        <legend className={styles.legend}>経歴</legend>
        <SectionError
          message={errors.career?.root?.message ?? errors.career?.message ?? sectionError(invalidSections, "career")}
        />
        {career.fields.map((field, index) => (
          <div key={field.id} className={styles.row}>
            <div className={styles.months}>
              <TextField
                label="始まり"
                type="month"
                error={errors.career?.[index]?.start?.message}
                {...form.register(`career.${index}.start`)}
              />
              <TextField
                label="終わり"
                type="month"
                hint="今も続いていれば空にします"
                error={errors.career?.[index]?.end?.message}
                {...form.register(`career.${index}.end`)}
              />
            </div>
            <TextField
              label="組織"
              error={errors.career?.[index]?.organization?.message}
              {...form.register(`career.${index}.organization`)}
            />
            <TextField
              label="役割"
              error={errors.career?.[index]?.role?.message}
              {...form.register(`career.${index}.role`)}
            />
            <TextAreaField
              label="説明"
              rows={3}
              error={errors.career?.[index]?.description?.message}
              {...form.register(`career.${index}.description`)}
            />
            <Button variant="secondary" onClick={() => career.remove(index)}>
              この経歴を消す
            </Button>
          </div>
        ))}
        <Button
          variant="secondary"
          disabled={career.fields.length >= 30}
          onClick={() => career.append({ start: "", end: "", organization: "", role: "", description: "" })}
        >
          経歴を足す
        </Button>
      </fieldset>

      <div className={styles.actions}>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "保存しています" : "保存する"}
        </Button>
        {isDirty && <span className={styles.unsaved}>保存していない変更があります</span>}
      </div>
    </form>
  );
}

function sectionError(invalidSections: readonly string[], section: string): string | undefined {
  return invalidSections.includes(section) ? "この項目を確かめてください" : undefined;
}

function SectionError({ message }: { readonly message: string | undefined }) {
  return message === undefined ? null : <p className={styles.sectionError}>{message}</p>;
}
