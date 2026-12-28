"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintTicketButton() {
  return (
    <Button onClick={() => window.print()}>
      <Printer size={17} aria-hidden="true" />
      Cetak tiket
    </Button>
  );
}
