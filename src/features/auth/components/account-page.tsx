import Link from "next/link";
import { AuthForm } from "./form";
import { AuthShell } from "./shell";
import { requirePageAccount } from "../server/account";
import type { ApplicationRole } from "../policy";

export async function AccountPage({
  title,
  role,
}: {
  title: string;
  role?: ApplicationRole;
}) {
  const { email, profile } = await requirePageAccount(role);
  return (
    <AuthShell title={title}>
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
          <Link className="underline" href="/profil">
            Profil Saya
          </Link>
        </>
      ) : (
        profile.role === "user" && (
          <p>Pendaftaran Mitra Budaya dijadwalkan pada Phase 7.13.</p>
        )
      )}
      <AuthForm mode="logout" />
    </AuthShell>
  );
}
