import Link from "next/link";
import { AuthForm } from "./form";
import { requirePageAccount } from "../server/account";
import type { ApplicationRole } from "../policy";

export async function AccountPage({
  title,
  role,
}: Readonly<{
  title: string;
  role?: ApplicationRole;
}>) {
  const { email, profile } = await requirePageAccount(role);
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto grid w-full max-w-xl gap-5 px-4 py-10 text-slate-900"
    >
      <Link className="w-fit underline" href="/">
        WARISAN
      </Link>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p>Selamat datang, {profile.full_name}.</p>
      <dl className="grid gap-2 break-all">
        <div>
          <dt className="font-semibold">Email</dt>
          <dd>{email}</dd>
        </div>
        <div>
          <dt className="font-semibold">Peran</dt>
          <dd>{profile.role}</dd>
        </div>
        <div>
          <dt className="font-semibold">Status akun</dt>
          <dd>{profile.account_status}</dd>
        </div>
        {role === "partner" && (
          <div>
            <dt className="font-semibold">Status verifikasi</dt>
            <dd>
              {profile.partner_verified
                ? "Terverifikasi"
                : "Belum terverifikasi"}
            </dd>
          </div>
        )}
      </dl>
      {role ? (
        <>
          <p>
            Dasbor {role === "admin" ? "Admin" : "Mitra"} dijadwalkan pada Phase{" "}
            {role === "admin" ? "7.14" : "7.13"}.
          </p>
          {role === "partner" && (
            <div className="flex flex-wrap gap-3">
              <Link
                className="ui-focus inline-flex min-h-11 w-fit items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
                href="/mitra/regenerasi"
              >
                Kelola Program Regenerasi
              </Link>
              <Link
                className="ui-focus inline-flex min-h-11 w-fit items-center rounded-full border border-primary px-5 text-sm font-semibold text-primary hover:bg-primary/5"
                href="/mitra/workshop"
              >
                Check-in Workshop Budaya
              </Link>
            </div>
          )}
          <Link className="underline" href="/profil">
            Profil Saya
          </Link>
        </>
      ) : (
        profile.role === "user" && (
          <p>Pendaftaran Mitra Budaya dijadwalkan pada Phase 7.13.</p>
        )
      )}
      <AuthForm mode="logout" preservePlaceholderStyle />
    </main>
  );
}
