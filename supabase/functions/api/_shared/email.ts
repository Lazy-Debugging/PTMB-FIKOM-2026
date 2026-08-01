import nodemailer from "npm:nodemailer";

const SMTP_USER = Deno.env.get("SMTP_USER");
const SMTP_PASS = Deno.env.get("SMTP_PASS");

// Create reusable transporter object using the default SMTP transport
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
});

export async function sendWelcomeEmail(email: string, name: string, nim: string, accessCode: string) {
  if (!SMTP_USER || !SMTP_PASS) {
    console.warn("SMTP_USER or SMTP_PASS not set. Skipping welcome email.");
    return;
  }

  const webUrl = "https://ptmb-fikom-2026.pages.dev/"; 
  const subject = "Selamat Datang di PTMB FIKOM SCU 2026!";

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
      <h2 style="color: #FF6B5C; text-align: center;">PTMB FIKOM SCU 2026</h2>
      <p>Halo <strong>${name}</strong>,</p>
      <p>Selamat datang! Akun kamu untuk aplikasi PTMB FIKOM SCU 2026 telah berhasil dibuat. Berikut adalah informasi login kamu:</p>
      
      <div style="background-color: #f4f4f4; padding: 15px; border-radius: 6px; margin: 20px 0;">
        <p style="margin: 0;"><strong>NIM:</strong> ${nim}</p>
        <p style="margin: 10px 0 0 0;"><strong>Kode Akses:</strong> <span style="font-family: monospace; font-size: 18px; color: #35C4BE; font-weight: bold;">${accessCode}</span></p>
      </div>
      
      <p>Silakan login melalui tautan berikut:</p>
      <div style="text-align: center; margin: 20px 0;">
        <a href="${webUrl}" style="background-color: #FF6B5C; color: white; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">Buka Aplikasi PTMB</a>
      </div>

      <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
      
      <h3 style="color: #17293A;">Cara Instalasi Aplikasi (PWA)</h3>
      <p>Agar lebih mudah diakses, kamu bisa menginstal aplikasi ini ke layar utama HP kamu (Home Screen).</p>
      
      <h4 style="margin-bottom: 5px;">Bagi Pengguna Android (Google Chrome):</h4>
      <ol style="margin-top: 5px;">
        <li>Buka tautan web di atas menggunakan Google Chrome.</li>
        <li>Tunggu beberapa saat, lalu akan muncul pilihan <strong>"Add to Home Screen"</strong> (Tambahkan ke Layar Utama) di bagian bawah.</li>
        <li>Klik opsi tersebut, atau buka menu Chrome (titik tiga di kanan atas) dan pilih "Add to Home Screen".</li>
      </ol>
      
      <h4 style="margin-bottom: 5px;">Bagi Pengguna iOS/iPhone (Safari):</h4>
      <ol style="margin-top: 5px;">
        <li>Buka tautan web di atas <strong>wajib menggunakan Safari</strong>.</li>
        <li>Ketuk ikon <strong>Share</strong> (kotak dengan panah ke atas) di bagian bawah layar.</li>
        <li>Gulir ke bawah dan pilih <strong>"Add to Home Screen"</strong>.</li>
        <li>Ketuk <strong>"Add"</strong> di pojok kanan atas.</li>
      </ol>

      <p style="color: #888; font-size: 12px; margin-top: 30px; text-align: center;">
        Email ini dikirim secara otomatis oleh Sistem PTMB FIKOM SCU 2026. Harap tidak membalas email ini.
      </p>
    </div>
  `;
  const textFallback = `
Halo ${name},

Selamat datang! Akun kamu untuk aplikasi PTMB FIKOM SCU 2026 telah berhasil dibuat. Berikut adalah informasi login kamu:

NIM: ${nim}
Kode Akses: ${accessCode}

Silakan login melalui tautan berikut: ${webUrl}

--------------------------------------------------
CARA INSTALASI APLIKASI (PWA)
Agar lebih mudah diakses, kamu bisa menginstal aplikasi ini ke layar utama HP kamu (Home Screen).

Bagi Pengguna Android (Google Chrome):
1. Buka tautan web di atas menggunakan Google Chrome.
2. Tunggu beberapa saat, lalu akan muncul pilihan "Add to Home Screen" di bagian bawah.
3. Klik opsi tersebut, atau buka menu Chrome (titik tiga di kanan atas) dan pilih "Add to Home Screen".

Bagi Pengguna iOS/iPhone (Safari):
1. Buka tautan web di atas WAJIB menggunakan Safari.
2. Ketuk ikon Share (kotak dengan panah ke atas) di bagian bawah layar.
3. Gulir ke bawah dan pilih "Add to Home Screen".
4. Ketuk "Add" di pojok kanan atas.
--------------------------------------------------

Email ini dikirim secara otomatis oleh Sistem PTMB FIKOM SCU 2026. Harap tidak membalas email ini.
  `.trim();

  try {
    const info = await transporter.sendMail({
      from: `"PTMB FIKOM SCU" <${SMTP_USER}>`,
      to: email,
      subject,
      text: textFallback,
      html,
    });
    console.log(`Email terkirim ke ${email}: ${info.messageId}`);
  } catch (error) {
    console.error(`Gagal mengirim email ke ${email}:`, error);
  }
}
