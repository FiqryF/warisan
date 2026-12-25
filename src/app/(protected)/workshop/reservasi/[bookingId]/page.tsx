import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackButton } from "@/components/ui/back-button";
import { createRequestSupabaseClient } from "@/lib/supabase/server";
import { requirePageAccount } from "@/features/auth/server/account";
import { BookingCheckoutPanel } from "@/features/experiences/components/booking-checkout-panel";
import { uuidSchema } from "@/features/experiences/schemas";
import { readUserWorkshopBookingById } from "@/features/experiences/server/catalogue";
import { getPublicMidtransClientConfig } from "@/features/experiences/server/midtrans";

export const metadata: Metadata = {
  title: "Reservasi & Checkout Workshop | WARISAN",
};

interface BookingPageProps {
  readonly params: Promise<{ bookingId: string }>;
}

export default async function WorkshopBookingPage({
  params,
}: BookingPageProps) {
  const { profile } = await requirePageAccount("user");
  const { bookingId } = await params;
  if (!uuidSchema.safeParse(bookingId).success) notFound();

  const client = await createRequestSupabaseClient();
  const booking = await readUserWorkshopBookingById(
    client,
    profile.id,
    bookingId,
  );
  if (!booking) notFound();

  const midtransPublic = getPublicMidtransClientConfig();

  return (
    <main id="main-content" tabIndex={-1} className="user-content grid gap-6">
      <div>
        <BackButton fallbackHref="/workshop" label="Kembali" />
      </div>
      <header className="grid gap-1 border-b border-border pb-4">
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
          Checkout &amp; Status Reservasi
        </h1>
        <p className="text-sm text-muted-foreground">
          Tinjau ringkasan reservasi, selesaikan pembayaran simulasi Midtrans
          Sandbox jika berbayar, atau buka e-tiket QR setelah terkonfirmasi.
        </p>
      </header>

      <BookingCheckoutPanel
        initialBooking={booking}
        midtransClientKey={midtransPublic.client_key}
        snapScriptUrl={midtransPublic.snap_script_url}
        sandboxOnly={midtransPublic.sandbox_only}
        webhookOverrideConfigured={midtransPublic.webhook_override_configured}
      />
    </main>
  );
}
