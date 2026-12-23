import Link from "next/link";

const linkStyle =
  "ui-focus rounded-sm font-medium text-primary underline underline-offset-4";

export function AuthPolicyNotice() {
  return (
    <p className="auth-policy-notice text-center text-sm leading-6 text-muted-foreground">
      Dengan menggunakan layanan kami, Anda menyetujui{" "}
      <Link
        className={linkStyle}
        href="/syarat-dan-ketentuan"
        target="_blank"
        rel="noopener noreferrer"
      >
        Syarat &amp; Ketentuan{" "}
        <span className="sr-only">(buka di tab baru)</span>
      </Link>{" "}
      dan{" "}
      <Link
        className={linkStyle}
        href="/kebijakan-privasi"
        target="_blank"
        rel="noopener noreferrer"
      >
        Kebijakan Privasi WARISAN{" "}
        <span className="sr-only">(buka di tab baru)</span>
      </Link>
      .
    </p>
  );
}
