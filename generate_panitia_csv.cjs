const fs = require('fs');
const crypto = require('crypto');

const generateAccessCode = (length = 6) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(crypto.randomInt(0, chars.length));
  }
  return result;
};

const content = fs.readFileSync('CSV_AKUN_PANIT - Sheet1.csv', 'utf8');
const lines = content.split(/\r?\n/).filter(line => line.trim() && !line.match(/^,+$/));

const output = ['nim,nama,divisi,challenge,password'];

lines.forEach(line => {
  const parts = line.split(',');
  if (parts.length >= 5) {
    const nim = parts[2].trim();
    const nama = parts[3].trim();
    const divisi = parts[4].trim();
    if (nim && nama) {
      const password = generateAccessCode(6);
      const challenge = ''; // Kosongkan agar bisa diisi admin nanti jika perlu
      output.push(`"${nim}","${nama}","${divisi}","${challenge}","${password}"`);
    }
  }
});

fs.writeFileSync('Akun_Panitia_Import_Ready.csv', output.join('\n'));
console.log('Created Akun_Panitia_Import_Ready.csv with ' + (output.length - 1) + ' rows.');
