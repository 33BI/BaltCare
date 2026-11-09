"use client";

import { useEffect, useRef, useTransition, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { usePathname, useRouter } from "@/i18n/navigation";

const debounceMilliseconds = 350;

type FilterFormProps = {
  children: ReactNode;
  applyLabel: string;
  clearLabel: string;
  pendingLabel: string;
  label: string;
};

function buildQuery(form: HTMLFormElement): string {
  const params = new URLSearchParams();
  for (const [name, value] of new FormData(form).entries()) {
    const text = typeof value === "string" ? value.trim() : "";
    if (text !== "" && !(name === "sort" && text === "relevance")) {
      params.set(name, text);
    }
  }
  return params.toString();
}

function resetFields(form: HTMLFormElement): void {
  for (const element of Array.from(form.elements)) {
    if (element instanceof HTMLInputElement) {
      if (element.type === "checkbox") {
        element.checked = false;
      } else {
        element.value = "";
      }
    } else if (element instanceof HTMLSelectElement) {
      element.value = element.name === "sort" ? "relevance" : "";
    }
  }
}

export function FilterForm({
  children,
  applyLabel,
  clearLabel,
  pendingLabel,
  label,
}: FilterFormProps) {
  const router = useRouter();
  const pathname = usePathname();
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [isPending, startTransition] = useTransition();

  useEffect(() => () => clearTimeout(timer.current), []);

  function navigate(form: HTMLFormElement): void {
    const query = buildQuery(form);
    startTransition(() => {
      router.push(query === "" ? pathname : `${pathname}?${query}`);
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    clearTimeout(timer.current);
    navigate(event.currentTarget);
  }

  function handleChange(): void {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (formRef.current) {
        navigate(formRef.current);
      }
    }, debounceMilliseconds);
  }

  function handleClear(): void {
    clearTimeout(timer.current);
    if (formRef.current) {
      resetFields(formRef.current);
      navigate(formRef.current);
    }
  }

  return (
    <form
      ref={formRef}
      method="get"
      aria-label={label}
      onSubmit={handleSubmit}
      onChange={handleChange}
      className="space-y-4"
    >
      {children}
      <div className="flex flex-wrap gap-2">
        <Button type="submit">{applyLabel}</Button>
        <Button type="button" variant="secondary" onClick={handleClear}>
          {clearLabel}
        </Button>
      </div>
      <p role="status" className="sr-only">
        {isPending ? pendingLabel : ""}
      </p>
    </form>
  );
}
