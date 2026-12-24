export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
      <div className="mb-6 h-8 w-40 animate-pulse rounded-md bg-slate-800" />
      <div className="card divide-y divide-slate-800">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse bg-slate-800/20" />
        ))}
      </div>
    </main>
  );
}
