"use client";

import { useTranslations } from "next-intl";
import {
  createContext,
  useActionState,
  useContext,
  useEffect,
  useId,
  useRef,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import { FieldLabel, Input, Select } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";
import { idleState, type ActionState, type FormCode } from "@/lib/form-state";

type FormContextValue = { state: ActionState; pending: boolean; formId: string };

const FormContext = createContext<FormContextValue>({
  state: idleState,
  pending: false,
  formId: "form",
});

type ActionFormProps = {
  action: (previous: ActionState, formData: FormData) => Promise<ActionState>;
  hidden?: Record<string, string>;
  children: ReactNode;
  className?: string;
};

export function ActionForm({ action, hidden = {}, children, className }: ActionFormProps) {
  const [state, formAction] = useActionState(action, idleState);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const formId = useId();

  useEffect(() => {
    if (state.status === "success") {
      formRef.current?.reset();
    }
  }, [state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <FormContext value={{ state, pending, formId }}>
      <form ref={formRef} onSubmit={handleSubmit} className={cn("space-y-4", className)}>
        {Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        {children}
        <FormFeedback />
      </form>
    </FormContext>
  );
}

export function FormFeedback() {
  const { state } = useContext(FormContext);
  const t = useTranslations("Forms.codes");
  if (state.status === "idle") {
    return null;
  }
  const count = state.status === "success" ? (state.count ?? 0) : 0;
  const isError = state.status === "error";

  return (
    <p
      role={isError ? "alert" : "status"}
      className={cn(
        "rounded-control p-3 text-sm font-semibold",
        isError ? "bg-danger-bg text-danger-text" : "bg-mint text-success",
      )}
    >
      {t(state.code, { count })}
    </p>
  );
}

function useFieldError(name: string, controlId: string) {
  const { state } = useContext(FormContext);
  const t = useTranslations("Forms.codes");
  const code: FormCode | undefined = state.status === "error" ? state.fields[name] : undefined;
  return {
    message: code ? t(code, { count: 0 }) : undefined,
    errorId: `${controlId}-error`,
  };
}

type FieldProps = { name: string; label: string; hint?: string };

function FieldFrame({
  controlId,
  label,
  hint,
  errorId,
  message,
  children,
}: {
  controlId: string;
  label: string;
  hint?: string | undefined;
  errorId: string;
  message: string | undefined;
  children: ReactNode;
}) {
  return (
    <div>
      <FieldLabel htmlFor={controlId}>{label}</FieldLabel>
      {children}
      {hint ? <p className="mt-1 text-sm text-ink-muted">{hint}</p> : null}
      <p
        id={errorId}
        role={message ? "alert" : undefined}
        className="mt-1 text-sm font-semibold text-danger-text"
      >
        {message}
      </p>
    </div>
  );
}

type FormInputProps = FieldProps & {
  type?: "text" | "number" | "time" | "datetime-local" | "email" | "tel";
  defaultValue?: string | number;
  required?: boolean;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  inputMode?: "numeric" | "decimal" | "text";
};

export function FormInput({
  name,
  label,
  hint,
  type = "text",
  defaultValue,
  required,
  min,
  max,
  step,
  inputMode,
}: FormInputProps) {
  const { formId } = useContext(FormContext);
  const controlId = `${formId}-${name}`;
  const { message, errorId } = useFieldError(name, controlId);

  return (
    <FieldFrame controlId={controlId} label={label} hint={hint} errorId={errorId} message={message}>
      <Input
        id={controlId}
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        min={min}
        max={max}
        step={step}
        inputMode={inputMode}
        aria-invalid={message ? true : undefined}
        aria-describedby={errorId}
        className={cn(message && "border-danger")}
      />
    </FieldFrame>
  );
}

export function FormTextarea({
  name,
  label,
  hint,
  defaultValue,
}: FieldProps & { defaultValue?: string }) {
  const { formId } = useContext(FormContext);
  const controlId = `${formId}-${name}`;
  const { message, errorId } = useFieldError(name, controlId);

  return (
    <FieldFrame controlId={controlId} label={label} hint={hint} errorId={errorId} message={message}>
      <textarea
        id={controlId}
        name={name}
        rows={4}
        defaultValue={defaultValue}
        aria-invalid={message ? true : undefined}
        aria-describedby={errorId}
        className="min-h-24 w-full rounded-control border border-line bg-surface px-3 py-2 text-base text-ink"
      />
    </FieldFrame>
  );
}

export type Option = { value: string; label: string };

export function FormSelect({
  name,
  label,
  hint,
  options,
  defaultValue,
}: FieldProps & { options: Option[]; defaultValue?: string }) {
  const { formId } = useContext(FormContext);
  const controlId = `${formId}-${name}`;
  const { message, errorId } = useFieldError(name, controlId);

  return (
    <FieldFrame controlId={controlId} label={label} hint={hint} errorId={errorId} message={message}>
      <Select
        id={controlId}
        name={name}
        defaultValue={defaultValue}
        aria-invalid={message ? true : undefined}
        aria-describedby={errorId}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </FieldFrame>
  );
}

export function FormCheckboxGroup({
  name,
  legend,
  options,
}: {
  name: string;
  legend: string;
  options: (Option & { checked: boolean })[];
}) {
  const { formId } = useContext(FormContext);
  const controlId = `${formId}-${name}`;
  const { message, errorId } = useFieldError(name, controlId);

  return (
    <fieldset aria-describedby={errorId}>
      <legend className="mb-1 text-sm font-semibold text-ink">{legend}</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-1">
        {options.map((option) => (
          <label key={option.value} className="flex min-h-11 items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              name={name}
              value={option.value}
              defaultChecked={option.checked}
              className="size-5 accent-navy"
            />
            {option.label}
          </label>
        ))}
      </div>
      <p
        id={errorId}
        role={message ? "alert" : undefined}
        className="mt-1 text-sm font-semibold text-danger-text"
      >
        {message}
      </p>
    </fieldset>
  );
}

export function FormCheckbox({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="size-5 accent-navy"
      />
      {label}
    </label>
  );
}

export function SubmitButton({
  children,
  variant = "primary",
  className,
}: {
  children: ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  const { pending } = useContext(FormContext);
  return (
    <Button type="submit" variant={variant} className={className} disabled={pending}>
      {children}
    </Button>
  );
}
