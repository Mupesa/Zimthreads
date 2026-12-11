import fs from "node:fs";
import path from "node:path";

// Target Neon Project: rapid-hill-42448439 ("Zimthreads Collective")
// Target Account: anesumupesa@gmail.com / Mupesa
const NEON_CONNECTION_STRING =
  process.env.NEON_DATABASE_URL ||
  "postgresql://neondb_owner:npg_DR0tIYcQyeX8@ep-icy-brook-b4bmxdh6-pooler.c-6.us-east-2.aws.neon.tech/neondb?sslmode=require";

const NEON_HOST = "ep-icy-brook-b4bmxdh6-pooler.c-6.us-east-2.aws.neon.tech";

async function executeSql(query, params = []) {
  const response = await fetch(`https://${NEON_HOST}/sql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Neon-Connection-String": NEON_CONNECTION_STRING,
    },
    body: JSON.stringify({ query, params }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Neon SQL error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data.rows || [];
}

async function main() {
  console.log("Target Neon Project ID: rapid-hill-42448439 (Zimthreads Collective)");
  const rows = await executeSql("SELECT data FROM public.zimthreads_store WHERE key = 'products';");
  const currentProducts = rows.length > 0 && Array.isArray(rows[0].data) ? rows[0].data : [];
  console.log(`Current products in Neon: ${currentProducts.length}`);

  const cache = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), "curated-rack-uploaded.json"), "utf8"),
  );
  const url = (name) => cache[name]?.cdn_url;

  const curatedItems = [
    {
      id: "prod-rack-pierre-cardin-tee",
      name: "Pierre Cardin Star Graphic Tee (Black)",
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 750,
      stock: 3,
      img: url("WhatsApp Image 2026-12-11 at 15.32.32 (1).jpeg"),
      images: [
        url("WhatsApp Image 2026-12-11 at 15.32.32 (1).jpeg"),
        url("WhatsApp Image 2026-12-11 at 15.36.03.jpeg"),
      ],
      views: [
        { label: "Front View", url: url("WhatsApp Image 2026-12-11 at 15.32.32 (1).jpeg") },
        { label: "Back View", url: url("WhatsApp Image 2026-12-11 at 15.36.03.jpeg") },
      ],
      alt: "Pierre Cardin Star Graphic Tee in Black",
      badge: "CURATED SELECT",
      tag: "Graphic Tees",
      description:
        "Black crewneck tee featuring a left-chest grey and neon-green star emblem with Pierre Cardin branding, paired with a bold full-back star and gothic typography print.",
      sizes: ["S", "M", "L", "XL"],
    },
    {
      id: "prod-rack-al-ayn-tee",
      name: "AL-AYN Emblem Tee (Washed Slate Blue)",
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 700,
      stock: 3,
      img: url("WhatsApp Image 2026-12-11 at 15.32.34.jpeg"),
      images: [
        url("WhatsApp Image 2026-12-11 at 15.32.34.jpeg"),
        url("WhatsApp Image 2026-12-11 at 15.36.04.jpeg"),
      ],
      views: [
        { label: "Front View", url: url("WhatsApp Image 2026-12-11 at 15.32.34.jpeg") },
        { label: "Back View", url: url("WhatsApp Image 2026-12-11 at 15.36.04.jpeg") },
      ],
      alt: "AL-AYN Washed Slate Blue Crewneck Tee",
      badge: "VINTAGE WASH",
      tag: "Acid-Wash",
      description:
        "Washed slate-blue heavyweight crewneck tee with crisp white AL-AYN sunburst chest emblem and matching sleeve-cuff insignia.",
      sizes: ["S", "M", "L", "XL"],
    },
    {
      id: "prod-rack-orlando-magic-tee",
      name: "Orlando Magic Vintage Basketball Tee (Washed Burgundy)",
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 750,
      stock: 3,
      img: url("WhatsApp Image 2026-12-11 at 15.32.34 (2).jpeg"),
      images: [
        url("WhatsApp Image 2026-12-11 at 15.32.34 (2).jpeg"),
        url("WhatsApp Image 2026-12-11 at 15.36.01 (1).jpeg"),
      ],
      views: [
        { label: "Front View", url: url("WhatsApp Image 2026-12-11 at 15.32.34 (2).jpeg") },
        { label: "Back View", url: url("WhatsApp Image 2026-12-11 at 15.36.01 (1).jpeg") },
      ],
      alt: "Orlando Magic Washed Burgundy Basketball Tee",
      badge: "VINTAGE WASH",
      tag: "Graphic Tees",
      description:
        "Washed burgundy-plum crewneck tee featuring a centered silver Orlando Magic basketball comet crest across the chest.",
      sizes: ["S", "M", "L", "XL"],
    },
    {
      id: "prod-rack-acid-utility-pocket-tee",
      name: "Charcoal Acid-Wash Utility Pocket Tee",
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 750,
      stock: 3,
      img: url("WhatsApp Image 2026-12-11 at 15.32.35.jpeg"),
      images: [
        url("WhatsApp Image 2026-12-11 at 15.32.35.jpeg"),
        url("WhatsApp Image 2026-12-11 at 15.36.02.jpeg"),
      ],
      views: [
        { label: "Front View", url: url("WhatsApp Image 2026-12-11 at 15.32.35.jpeg") },
        { label: "Back View", url: url("WhatsApp Image 2026-12-11 at 15.36.02.jpeg") },
      ],
      alt: "Charcoal Acid-Wash Utility Pocket Tee",
      badge: "ACID WASH",
      tag: "Acid-Wash",
      description:
        "Charcoal black acid-wash tee detailed with a snap-flap chest utility pocket and rectangular woven patch.",
      sizes: ["S", "M", "L", "XL"],
    },
    {
      id: "prod-rack-reup-1917-tee",
      name: 'RE-UP "Established 1917" Distressed Script Tee (Black)',
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 700,
      stock: 3,
      img: url("WhatsApp Image 2026-12-11 at 15.32.31.jpeg"),
      images: [
        url("WhatsApp Image 2026-12-11 at 15.32.31.jpeg"),
        url("WhatsApp Image 2026-12-11 at 15.36.01.jpeg"),
      ],
      views: [
        { label: "Front View", url: url("WhatsApp Image 2026-12-11 at 15.32.31.jpeg") },
        { label: "Back View", url: url("WhatsApp Image 2026-12-11 at 15.36.01.jpeg") },
      ],
      alt: "RE-UP Established 1917 Distressed Script Tee in Black",
      badge: "STREETWEAR",
      tag: "Graphic Tees",
      description:
        "Black graphic crewneck tee with distressed crimson graffiti script, white 'ESTABLISHED 1917' chest hit, and RE-UP inner collar tape.",
      sizes: ["S", "M", "L", "XL"],
    },
    {
      id: "prod-rack-wonka-collage-tee",
      name: "Wonka Multi-Panel Graphic Tee (Black)",
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 750,
      stock: 3,
      img: url("WhatsApp Image 2026-12-11 at 15.32.32.jpeg"),
      images: [
        url("WhatsApp Image 2026-12-11 at 15.32.32.jpeg"),
        url("WhatsApp Image 2026-12-11 at 15.36.03 (1).jpeg"),
      ],
      views: [
        { label: "Front View", url: url("WhatsApp Image 2026-12-11 at 15.32.32.jpeg") },
        { label: "Back View", url: url("WhatsApp Image 2026-12-11 at 15.36.03 (1).jpeg") },
      ],
      alt: "Wonka Multi-Panel Graphic Tee in Black",
      badge: "GRAPHIC DROP",
      tag: "Graphic Tees",
      description:
        "Jet black crewneck tee featuring a full-color multi-panel Wonka collage print across the front.",
      sizes: ["S", "M", "L", "XL"],
    },
    {
      id: "prod-rack-til-death-chucky-tee",
      name: '"Til Death Do Us Part" Chucky & Tiffany Tee (Black)',
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 750,
      stock: 3,
      img: url("WhatsApp Image 2026-12-11 at 15.32.34 (1).jpeg"),
      alt: "Til Death Do Us Part Chucky and Tiffany Graphic Tee",
      badge: "GRAPHIC DROP",
      tag: "Graphic Tees",
      description:
        "Black crewneck graphic tee with dripping crimson spray-paint heart framing Chucky & Tiffany and white horror-drip lettering.",
      sizes: ["S", "M", "L", "XL"],
    },
    {
      id: "prod-rack-getdanme-tan-tee",
      name: 'GETDANME "ESTD 1999" Vintage-Wash Tee (Camel Tan)',
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 700,
      stock: 3,
      img: url("WhatsApp Image 2026-12-11 at 15.32.33 (1).jpeg"),
      alt: "GETDANME ESTD 1999 Vintage-Wash Camel Tan Tee",
      badge: "VINTAGE WASH",
      tag: "Acid-Wash",
      description:
        "Sun-faded camel tan vintage-wash crewneck tee finished with clean white 'GETDANME / ESTD 1999' chest typography.",
      sizes: ["S", "M", "L", "XL"],
    },
    {
      id: "prod-rack-gt2-olive-tee",
      name: "GT2! UTVDSMOTORS Marbled Tee (Olive Sage)",
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 700,
      stock: 3,
      img: url("WhatsApp Image 2026-12-11 at 15.32.33 (2).jpeg"),
      alt: "GT2 UTVDSMOTORS Marbled Olive Sage Tee",
      badge: "ACID WASH",
      tag: "Acid-Wash",
      description:
        "Marbled olive-sage acid-wash tee with crisp white 'GT2! / UTVDSMOTORS' left-chest print.",
      sizes: ["S", "M", "L", "XL"],
    },
    {
      id: "prod-rack-green-plaid-camp-shirt",
      name: "Forest Grid Plaid Short-Sleeve Camp Shirt",
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 850,
      stock: 2,
      img: url("WhatsApp Image 2026-12-11 at 15.32.35 (1).jpeg"),
      alt: "Forest Green and White Grid Plaid Camp Shirt",
      badge: "CAMP SHIRT",
      tag: "Shirts & Polos",
      description:
        "Short-sleeve button-up camp-collar shirt in forest green and crisp white grid plaid with chest pocket detail.",
      sizes: ["S", "M", "L", "XL"],
    },
    {
      id: "prod-rack-jet-black-blank-tee",
      name: "Heavyweight Solid Crewneck Tee (Jet Black)",
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 550,
      stock: 5,
      img: url("WhatsApp Image 2026-12-11 at 15.32.32 (2).jpeg"),
      alt: "Heavyweight Solid Jet Black Crewneck Tee",
      badge: "ESSENTIAL BLANK",
      tag: "Essential Blanks",
      description:
        "Minimalist heavyweight solid jet-black crewneck tee with structured collar ribbing for everyday layering.",
      sizes: ["S", "M", "L", "XL"],
    },
    {
      id: "prod-rack-cream-blank-tee",
      name: "Heavyweight Solid Crewneck Tee (Cream)",
      category: "Apparel",
      collectionId: "curated-rack",
      collectionName: "The Selects Rack",
      price: 550,
      stock: 5,
      img: url("WhatsApp Image 2026-12-11 at 15.32.33.jpeg"),
      alt: "Heavyweight Solid Cream Crewneck Tee",
      badge: "ESSENTIAL BLANK",
      tag: "Essential Blanks",
      description:
        "Clean heavyweight off-white cream crewneck tee with structured neckline and relaxed streetwear drape.",
      sizes: ["S", "M", "L", "XL"],
    },
  ];

  const existingIds = new Set(currentProducts.map((p) => p.id));
  const toAdd = curatedItems.filter((item) => !existingIds.has(item.id));

  if (toAdd.length === 0) {
    console.log("All 12 curated rack items already exist in Neon.");
    return;
  }

  const merged = [...currentProducts, ...toAdd];
  await executeSql(
    `
    INSERT INTO public.zimthreads_store (key, data, updated_at)
    VALUES ('products', $1::jsonb, NOW())
    ON CONFLICT (key) DO UPDATE
    SET data = EXCLUDED.data, updated_at = NOW();
  `,
    [JSON.stringify(merged)],
  );

  console.log(`Synced ${toAdd.length} new curated rack items to Neon. Total products: ${merged.length}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
