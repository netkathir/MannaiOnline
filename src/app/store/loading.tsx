import { Skeleton } from "@/components/ui/skeleton";

/** Route-level skeleton for storefront navigation. */
export default function StoreLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8" role="status" aria-label="Loading">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-64" />
        ))}
      </div>
    </div>
  );
}
