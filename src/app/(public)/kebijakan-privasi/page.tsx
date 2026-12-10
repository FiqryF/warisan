import type { Metadata } from "next";
import { PolicyPage } from "@/components/shared/policy-page";

export const metadata: Metadata = {
  title: "Kebijakan Privasi | WARISAN",
  description:
    "Informasi pengelolaan data akun pada lingkungan pengembangan WARISAN.",
};

export default function PrivacyPage() {
  return (
    <PolicyPage
      title="Kebijakan Privasi WARISAN"
      related={{ href: "/syarat-dan-ketentuan", label: "Syarat & Ketentuan" }}
    >
      <section>
        <h2>Data akun yang digunakan</h2>
        <ul>
          <li>
            WARISAN menggunakan nama dan email untuk membuat dan mengelola akun,
            serta mengirim konfirmasi dan pemulihan akses.
          </li>
          <li>
            WARISAN mencatat persetujuan pendaftaran dan memakai cookie sesi
            untuk menjaga status masuk serta melindungi alur autentikasi.
          </li>
          <li>
            Informasi keamanan yang diperlukan digunakan untuk pembatasan
            percobaan autentikasi dan pemeriksaan aktivitas terkait akun.
          </li>
        </ul>
      </section>
      <section>
        <h2>Penyedia autentikasi dan email</h2>
        <p>
          Supabase Auth mengelola akun dan sesi. Jika Anda memilih masuk dengan
          Google, WARISAN meminta informasi identitas dasar dari Google untuk
          memverifikasi dan menghubungkan akun. Gmail SMTP digunakan untuk
          mengirim pesan autentikasi dari lingkungan pengembangan.
        </p>
      </section>
      <section>
        <h2>Peta budaya</h2>
        <p>
          Peta dasar dimuat dari WARISAN. Jika Anda memilih detail jalan,
          browser meminta gambar peta dari OpenStreetMap. Permintaan tersebut
          menyertakan data koneksi seperti alamat IP dan alamat asal situs.
          WARISAN tidak meminta lokasi perangkat untuk menampilkan peta.
        </p>
      </section>
      <section>
        <h2>Akses dan penyimpanan data</h2>
        <p>
          Akses ke data yang dilindungi dibatasi berdasarkan sesi, peran, dan
          kepemilikan. Data dan catatan keamanan disimpan sesuai kebutuhan
          pengujian, operasional, dan ketentuan retensi yang berlaku. Hindari
          mengirimkan informasi pribadi sensitif saat menggunakan versi ini.
        </p>
      </section>
      <section>
        <h2>Permintaan terkait data Anda</h2>
        <p>
          Untuk meminta akses, koreksi, atau penghapusan data yang berlaku bagi
          Anda, hubungi pengelola WARISAN melalui kanal yang digunakan untuk
          memberikan akses pengembangan. Pengelola dapat meminta verifikasi
          identitas sebelum memproses permintaan.
        </p>
      </section>
    </PolicyPage>
  );
}
