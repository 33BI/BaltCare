import { PageContainer } from "@/components/shared/page-container";

export default function DoctorsLoading() {
  return (
    <PageContainer className="py-8 lg:py-12">
      <div aria-hidden="true">
        <div className="h-9 w-56 animate-pulse rounded-control bg-line" />
        <div className="mt-6 grid gap-8 lg:grid-cols-[20rem_1fr]">
          <div className="h-96 animate-pulse rounded-card bg-line" />
          <div className="space-y-4">
            {[0, 1, 2].map((index) => (
              <div key={index} className="h-36 animate-pulse rounded-card bg-line" />
            ))}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
