// node img.mjs /sdcard/project/anime/kurumi.json
// node img.mjs /path/to/kurumi.json

import fs from 'fs';
import path from 'path';
import https from 'https';

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log('❌ Harap masukkan path file JSON.\nContoh: node download.js /sdcard/project/anime/kurumi.json');
  process.exit(1);
}

const jsonPath = args[0];
if (!fs.existsSync(jsonPath)) {
  console.log('❌ File tidak ditemukan:', jsonPath);
  process.exit(1);
}

const folderName = path.basename(jsonPath, '.json');
const folderPath = path.join(path.dirname(jsonPath), folderName);
const logPath = path.join(folderPath, 'download_log.txt');

if (!fs.existsSync(folderPath)) fs.mkdirSync(folderPath);

console.log(`📥 Membaca file: ${jsonPath}`);

const rawData = fs.readFileSync(jsonPath, 'utf8');

const urls = rawData
  .split(/\r?\n/)
  .map(line => line.trim().replace(/["',{}[\]]/g, ''))
  .filter(line => line.startsWith('https'));

if (urls.length === 0) {
  console.log('❌ Tidak ada URL valid ditemukan.');
  process.exit(1);
}

console.log(`📸 Ditemukan ${urls.length} URL.`);
console.log(`📂 Folder tujuan: ${folderPath}\n`);

let counter = 1;
const logStream = fs.createWriteStream(logPath, { flags: 'a' });

for (const url of urls) {
  const ext = path.extname(url).split('?')[0] || '.jpg';
  const filename = `${folderName}_${counter}${ext}`;
  const filePath = path.join(folderPath, filename);

  if (fs.existsSync(filePath)) {
    console.log(`⏩ Lewati (sudah ada): ${filename}`);
    counter++;
    continue;
  }

  const file = fs.createWriteStream(filePath);
  https.get(url, res => {
    if (res.statusCode !== 200) {
      console.log(`❌ Gagal download (${res.statusCode}): ${url}`);
      file.close();
      fs.unlinkSync(filePath);
      return;
    }
    res.pipe(file);
    file.on('finish', () => {
      file.close();
      console.log(`✅ ${filename}`);
      logStream.write(`✅ ${filename} | ${url}\n`);
    });
  }).on('error', err => {
    console.log(`❌ Error: ${url} (${err.message})`);
  });

  counter++;
}

logStream.on('finish', () => console.log(`📝 Log disimpan di: ${logPath}`));
// process.on('exit', () => logStream.end());
