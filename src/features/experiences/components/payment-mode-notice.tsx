import { Info } from "lucide-react";

export function PaymentModeNotice({
  context,
  sandbox = true,
}: {
  context: "checkout" | "receipt" | "summary";
  sandbox?: boolean;
}) {
  const message = {
    checkout: sandbox
      ? "Mode pengujian. Pembayaran ini tidak memindahkan uang."
      : "Pembayaran langsung belum tersedia.",
    receipt: "Transaksi ini tercatat sebagai pembayaran uji.",
    summary: sandbox
      ? "Mode pengujian. Saldo merupakan dana simulasi dan tidak dapat dicairkan."
      : "Laporan ini hanya memuat dana simulasi. Pembayaran langsung belum tersedia.",
  }[context];

  return (
    <p className="flex items-start gap-2 rounded-md border border-border bg-background px-4 py-3 text-sm text-foreground">
      <Info
        size={17}
        className="mt-0.5 shrink-0 text-primary"
        aria-hidden="true"
      />
      <span>{message}</span>
    </p>
  );
}
