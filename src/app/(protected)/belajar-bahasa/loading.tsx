import { Card } from "@/components/ui/surfaces";
import { Skeleton } from "@/components/ui/feedback";

export default function Loading() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="user-content user-feature-page"
    >
      <div className="grid gap-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-5 w-full max-w-xl" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {[1, 2, 3, 4].map((item) => (
          <Card key={item} className="grid gap-3 p-5">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-10 w-36" />
          </Card>
        ))}
      </div>
    </main>
  );
}
