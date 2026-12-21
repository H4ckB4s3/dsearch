export function ResultSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading search results">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="py-5 border-b border-[#E8EAED] dark:border-[#292D35] last:border-b-0 animate-pulse"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-5 h-5 rounded-md bg-[#F7F8FA] dark:bg-[#1E222A]" />
            <div className="h-3 w-48 rounded bg-[#F7F8FA] dark:bg-[#1E222A]" />
          </div>
          <div className="mt-2.5 h-5 w-3/4 max-w-[440px] rounded bg-[#F7F8FA] dark:bg-[#1E222A]" />
          <div className="mt-2.5 space-y-1.5">
            <div className="h-3.5 w-full max-w-[640px] rounded bg-[#F7F8FA] dark:bg-[#1E222A]" />
            <div className="h-3.5 w-5/6 max-w-[520px] rounded bg-[#F7F8FA] dark:bg-[#1E222A]" />
          </div>
          <div className="mt-3 h-3 w-36 rounded bg-[#F7F8FA] dark:bg-[#1E222A]" />
          <div className="mt-2 h-3 w-64 rounded bg-[#F7F8FA] dark:bg-[#1E222A]" />
          <div className="mt-2 h-3 w-72 rounded bg-[#F7F8FA] dark:bg-[#1E222A]" />
        </div>
      ))}
    </div>
  );
}
