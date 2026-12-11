const fs = require('fs');
const path = require('path');
const { uploadToCloudinary } = require('./upload-cloudinary.cjs');

async function main() {
  const batchDir = path.resolve(__dirname, '../Clothing-hembe/batch 1');
  const cachePath = path.resolve(__dirname, '../curated-rack-uploaded.json');

  let cache = {};
  if (fs.existsSync(cachePath)) {
    try {
      cache = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    } catch (e) {
      cache = {};
    }
  }

  const files = fs
    .readdirSync(batchDir)
    .filter((f) => /\.(png|jpe?g|webp)$/i.test(f))
    .sort();
  console.log(`Found ${files.length} batch 1 images to process.`);

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (cache[file] && cache[file].cdn_url) {
      console.log(`[${i + 1}/${files.length}] Already uploaded: ${file} -> ${cache[file].cdn_url}`);
      continue;
    }

    const filePath = path.join(batchDir, file);
    console.log(`[${i + 1}/${files.length}] Uploading ${file}...`);
    try {
      const res = await uploadToCloudinary(filePath, 'zimthreads/curated-rack');
      cache[file] = {
        cdn_url: res.cdn_url,
        public_id: res.public_id,
        filename: file,
      };
      fs.writeFileSync(cachePath, JSON.stringify(cache, null, 2), 'utf8');
      console.log(`Uploaded: ${res.cdn_url}`);
    } catch (err) {
      console.error(`Error uploading ${file}:`, err.message);
    }
  }

  console.log('\nFinished all batch 1 uploads!');
}

main().catch(console.error);
