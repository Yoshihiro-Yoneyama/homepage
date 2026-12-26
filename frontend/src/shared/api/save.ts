import { commandErrorMessage } from "./commandError";
import { entityTag } from "./entityTag";
import { hasProblemCode, problemOf } from "./problem";

type SaveHeader = { readonly "If-None-Match": "*" } | { readonly "If-Match": string };

export function saveHeaderOf(version: number | undefined): SaveHeader {
  return version === undefined ? { "If-None-Match": "*" } : { "If-Match": entityTag(version) };
}

export type SaveFailure<Field extends string> = {
  readonly message: string;
  readonly conflict: boolean;
  readonly invalidFields: readonly Field[];
};

export function saveFailureOf<Field extends string>(error: unknown, fields: readonly Field[]): SaveFailure<Field> {
  return {
    message: commandErrorMessage(error),
    conflict: hasProblemCode(error, "VERSION_CONFLICT"),
    invalidFields: invalidFieldsOf(error, fields),
  };
}

export function fieldErrorOf<Field extends string>(
  failure: SaveFailure<Field> | undefined,
  field: Field,
): string | undefined {
  return failure?.invalidFields.includes(field) ? "この項目を確かめてください" : undefined;
}

function invalidFieldsOf<Field extends string>(error: unknown, fields: readonly Field[]): readonly Field[] {
  const problem = problemOf(error);
  if (problem?.code !== "VALIDATION_FAILED") {
    return [];
  }
  const invalid = new Set((problem.errors ?? []).map((entry) => entry.field.split(/[.[]/)[0]));
  return fields.filter((field) => invalid.has(field));
}
