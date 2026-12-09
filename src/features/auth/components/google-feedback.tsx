const feedback = {
  cancelled: "Masuk dengan Google dibatalkan. Silakan coba lagi.",
  invalid:
    "Permintaan masuk dengan Google tidak sah atau sudah berakhir. Mulai lagi dari halaman ini.",
  unavailable:
    "Layanan masuk dengan Google belum bisa digunakan. Silakan coba lagi.",
  password: "Akun Administrator harus masuk dengan email dan kata sandi.",
} as const;

export function GoogleFeedback({ status }: { status?: string }) {
  if (!status || !Object.hasOwn(feedback, status)) return null;
  return <p role="status">{feedback[status as keyof typeof feedback]}</p>;
}
