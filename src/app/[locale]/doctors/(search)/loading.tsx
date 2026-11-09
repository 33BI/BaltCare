export default function SearchLoading() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="skeleton h-10 w-56 rounded-xl" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[20rem_1fr]">
        <div className="skeleton hidden h-[32rem] rounded-card lg:block" />
        <div className="space-y-4">
          <div className="skeleton h-6 w-40 rounded-lg" />
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="skeleton h-44 rounded-card" />
          ))}
        </div>
      </div>
    </div>
  );
}
