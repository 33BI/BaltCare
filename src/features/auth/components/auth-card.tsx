import type { ReactNode } from "react";
import { PageContainer } from "@/components/shared/page-container";

type AuthCardProps = {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
};

export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  return (
    <PageContainer className="flex justify-center py-10 lg:py-16">
      <div className="w-full max-w-md space-y-6 rounded-card border border-line bg-surface p-6 shadow-card sm:p-8">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold text-navy">{title}</h1>
          {description ? <p className="text-ink-muted">{description}</p> : null}
        </div>
        {children}
        {footer ? (
          <div className="border-t border-line pt-4 text-sm text-ink-muted">{footer}</div>
        ) : null}
      </div>
    </PageContainer>
  );
}
