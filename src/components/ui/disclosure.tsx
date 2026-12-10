import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export function Disclosure({
  title,
  children,
}: Readonly<{
  title: string;
  children: ReactNode;
}>) {
  return (
    <details className="group text-sm">
      <summary className="ui-focus mx-auto flex min-h-9 w-fit cursor-pointer list-none items-center gap-2 rounded-md text-primary underline-offset-4 hover:underline">
        {title}
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 group-open:rotate-180"
        />
      </summary>
      <div className="pb-3 leading-6 text-muted-foreground">{children}</div>
    </details>
  );
}
