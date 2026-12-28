import type { Metadata } from "next";
import { PolicyPage } from "@/components/shared/policy-page";
import { PhotoCredits } from "@/components/shared/cultural-previews";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan | WARISAN",
  description: "Ketentuan penggunaan WARISAN untuk lingkungan pengembangan.",
};

export default function TermsPage() {
  return (
    <PolicyPage
      title="Syarat & Ketentuan"
      related={{
        href: "/kebijakan-privasi",
        label: "Kebijakan Privasi WARISAN",
      }}
    >
      <section>
        <h2>Ruang lingkup layanan</h2>
        <p>
          WARISAN adalah aplikasi proyek Living Cultural Heritage Ecosystem yang
          mendukung eksplorasi dan pembelajaran budaya Nusantara. Versi ini
          digunakan untuk pengembangan dan pengujian. Sebagian fitur masih dalam
          pengembangan.
        </p>
      </section>
      <section>
        <h2>Pendaftaran dan tanggung jawab akun</h2>
        <ul>
          <li>
            Anda harus berusia minimal 18 tahun untuk mendaftar. Materi publik
            yang tersedia dapat dibuka tanpa akun.
          </li>
          <li>
            Gunakan informasi akun yang akurat serta alamat email yang bisa Anda
            akses untuk konfirmasi dan pemulihan.
          </li>
          <li>
            Jaga kerahasiaan kata sandi dan jangan gunakan kata sandi dari
            layanan lain. Hindari memasukkan informasi pribadi sensitif ke
            lingkungan pengembangan.
          </li>
        </ul>
      </section>
      <section>
        <h2>Penggunaan yang bertanggung jawab</h2>
        <p>
          Hormati komunitas, sumber, atribusi, dan lisensi karya budaya. Jangan
          mencoba mengakses akun, konten, atau fitur terbatas tanpa izin, serta
          jangan mengganggu keamanan atau ketersediaan layanan.
        </p>
      </section>
      <section>
        <h2>Ketentuan untuk pengguna baru</h2>
        <p>
          Sebelum menyelesaikan pendaftaran, baca ketentuan ini dan Kebijakan
          Privasi WARISAN. Formulir pendaftaran meminta persetujuan Anda secara
          eksplisit.
        </p>
      </section>
      <PhotoCredits />
    </PolicyPage>
  );
}
