/* Seeds categories, realistic sample products, coupons, banners, testimonials and settings.
 * Safe to re-run: everything is upserted by slug / code / key.
 * Run: npm run db:seed
 */
// Load .env when present (hosting platforms inject variables directly).
try { (process as unknown as { loadEnvFile?: (p?: string) => void }).loadEnvFile?.(".env"); } catch {}

import { PrismaClient, type VariantUnit } from "@prisma/client";
import { formatQuantity } from "../src/lib/format";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const r = (rupees: number) => Math.round(rupees * 100); // → paise

type V = { name: string; size?: string; quantity?: number; unit?: VariantUnit; color?: string; colorHex?: string; price?: number; salePrice?: number; stock: number };
type P = {
  slug: string; name: string; category: string; price: number; salePrice?: number; stock?: number;
  short: string; description: string; tags: string[]; featured?: boolean; best?: boolean; variants?: V[];
  rating?: [number, number]; sales?: number; daysOld?: number;
};

const NAIL_SIZES = (stock = 25): V[] => [
  { name: "XS", size: "XS", stock },
  { name: "S", size: "S", stock },
  { name: "M", size: "M", stock },
  { name: "L", size: "L", stock: Math.max(5, stock - 10) },
];

const categories = [
  { slug: "henna", name: "Henna Products", description: "Organic, chemical-free henna crafted for rich, natural stains.", image: "/products/cat-henna.svg", sortOrder: 1 },
  { slug: "press-on-nails", name: "Press-On Nails", description: "Salon-quality, reusable press-on nails designed in-house.", image: "/products/cat-nails.svg", sortOrder: 2 },
];
const subcategories = [
  ["henna", "premium-henna-cones", "Premium Henna Cones"],
  ["henna", "organic-henna", "Organic Henna Products"],
  ["henna", "bridal-henna", "Bridal Henna Collections"],
  ["henna", "henna-accessories", "Henna Accessories"],
  ["henna", "henna-kits", "Henna Kits"],
  ["henna", "special-henna", "Special Henna Collections"],
  ["press-on-nails", "luxury-press-on-nails", "Luxury Press-On Nails"],
  ["press-on-nails", "bridal-press-on-nails", "Bridal Press-On Nails"],
  ["press-on-nails", "party-wear-nails", "Party Wear Nails"],
  ["press-on-nails", "everyday-nails", "Everyday Nails"],
  ["press-on-nails", "custom-nails", "Custom Designed Nails"],
  ["press-on-nails", "seasonal-collections", "Seasonal Collections"],
  ["press-on-nails", "nail-application-kits", "Nail Application Kits"],
] as const;

const products: P[] = [
  // ── Henna ──
  { slug: "signature-organic-henna-cone", name: "Signature Organic Henna Cone", category: "premium-henna-cones", price: 79, salePrice: 65, short: "Hand-rolled cone with triple-sifted Rajasthani henna.", description: "Our signature cone is hand-rolled in small batches using triple-sifted Sojat henna, pure eucalyptus oil and organic sugar. No PPD, no chemicals — just a deep, natural maroon stain that develops over 48 hours.\n\n• 25g cone, fine tip for detailed work\n• Stain: deep maroon to burgundy\n• Shelf life: 7 days at room temperature, 3 months frozen", tags: ["organic", "cone", "natural"], featured: true, best: true, rating: [4.8, 212], sales: 1480, daysOld: 120,
    variants: [{ name: "Single cone", stock: 180 }, { name: "Pack of 3", price: 219, salePrice: 189, stock: 90 }] },
  { slug: "premium-henna-cone-pack-of-6", name: "Premium Henna Cone – Pack of 6", category: "premium-henna-cones", price: 449, salePrice: 379, stock: 75, short: "Six fresh cones for festivals and family gatherings.", description: "Six freshly rolled organic henna cones, sealed and dispatched within 24 hours of making. Ideal for festivals, sangeet nights and family get-togethers.\n\n• 6 × 25g cones\n• Ships with ice pack in summer months", tags: ["organic", "value pack"], best: true, rating: [4.7, 138], sales: 820, daysOld: 90 },
  { slug: "jumbo-artist-henna-cones-12", name: "Jumbo Artist Henna Cones – Set of 12", category: "premium-henna-cones", price: 999, salePrice: 849, stock: 40, short: "Professional jumbo cones for artists and bulk orders.", description: "Twelve 40g jumbo cones made to the consistency professional mehndi artists ask for — smooth flow, no breakage, consistent dark stain.", tags: ["artist", "bulk"], rating: [4.9, 64], sales: 310, daysOld: 60 },
  { slug: "rajasthani-organic-henna-powder", name: "Rajasthani Organic Henna Powder", category: "organic-henna", price: 299, salePrice: 249, short: "100% pure, lab-tested Sojat henna powder.", description: "Fresh-harvest henna leaves from Sojat, Rajasthan — dried in shade and triple-sifted through silk cloth for a velvety paste. Lab-tested for high lawsone content.", tags: ["powder", "organic", "hair"], featured: true, rating: [4.6, 97], sales: 540, daysOld: 150,
    variants: [{ name: "100 g", quantity: 100, unit: "G", stock: 120 }, { name: "250 g", quantity: 250, unit: "G", price: 649, salePrice: 549, stock: 60 }, { name: "500 g", quantity: 500, unit: "G", price: 1199, salePrice: 999, stock: 25 }, { name: "1 kg", quantity: 1, unit: "KG", price: 2199, salePrice: 1849, stock: 15 }] },
  { slug: "triple-sifted-bridal-henna-powder", name: "Triple-Sifted Bridal Henna Powder", category: "organic-henna", price: 449, stock: 55, short: "Ultra-fine powder for bridal-grade paste.", description: "Our finest grade henna — sifted three times for a silky paste that flows effortlessly through the finest cone tips. The choice of bridal artists.", tags: ["bridal", "powder"], rating: [4.8, 41], sales: 190, daysOld: 20 },
  { slug: "eucalyptus-mehndi-oil", name: "Eucalyptus Mehndi Oil", category: "organic-henna", price: 349, salePrice: 299, short: "Therapeutic-grade essential oil blend for darker stains.", description: "A blend of eucalyptus, cajeput and tea tree oils that releases dye faster and deepens your stain. Amber glass bottle with dropper, in 10 ml, 30 ml and 100 ml.", tags: ["oil", "stain booster"], rating: [4.5, 58], sales: 260, daysOld: 100 ,
    variants: [{ name: "10 ml", quantity: 10, unit: "ML", price: 149, stock: 60 }, { name: "30 ml", quantity: 30, unit: "ML", stock: 90 }, { name: "100 ml", quantity: 100, unit: "ML", price: 899, salePrice: 749, stock: 30 }] },
  { slug: "bridal-dark-stain-cone-set", name: "Bridal Dark Stain Cone Set", category: "bridal-henna", price: 1499, salePrice: 1299, stock: 30, short: "12 bridal cones + aftercare for your big day.", description: "Everything for a deep, long-lasting bridal stain: twelve bridal-grade cones, eucalyptus oil, lemon-sugar sealant and aftercare balm — presented in a keepsake box.", tags: ["bridal", "set", "gift"], featured: true, best: true, rating: [4.9, 87], sales: 410, daysOld: 45 },
  { slug: "bridal-mehndi-ceremony-box", name: "Bridal Mehndi Ceremony Box", category: "bridal-henna", price: 2999, salePrice: 2499, stock: 15, short: "A luxurious gifting box for the mehndi ceremony.", description: "A curated ceremony box: 24 cones, applicator bottles, aftercare balm, sealant and gold-foil favour cards for your guests.", tags: ["bridal", "gift", "luxury"], rating: [5, 23], sales: 75, daysOld: 10 },
  { slug: "henna-aftercare-balm", name: "Henna Aftercare Balm", category: "henna-accessories", price: 399, salePrice: 349, stock: 70, short: "Shea & clove balm that locks in colour.", description: "A rich shea-butter balm infused with clove oil that protects your design from water and helps the stain darken and last longer.", tags: ["aftercare"], rating: [4.6, 44], sales: 220, daysOld: 80 },
  { slug: "lemon-sugar-sealant-spray", name: "Lemon-Sugar Sealant Spray", category: "henna-accessories", price: 249, short: "Keeps paste on skin longer for a richer stain.", description: "A fine mist of lemon and organic sugar that keeps your paste moist and adhered to skin for longer.", tags: ["sealant"], rating: [4.4, 31], sales: 150, daysOld: 70 ,
    variants: [{ name: "50 ml", quantity: 50, unit: "ML", stock: 85 }, { name: "100 ml", quantity: 100, unit: "ML", price: 399, salePrice: 349, stock: 40 }] },
  { slug: "henna-applicator-bottle-set", name: "Henna Applicator Bottle Set", category: "henna-accessories", price: 299, stock: 60, short: "Jacquard bottles with 4 metal tips.", description: "Two refillable applicator bottles with 4 stainless steel tips (0.5mm – 1mm) for crisp, professional lines.", tags: ["tools"], rating: [4.3, 19], sales: 95, daysOld: 5 },
  { slug: "beginner-henna-kit", name: "Beginner Henna Kit", category: "henna-kits", price: 899, salePrice: 749, stock: 45, short: "Everything you need for your first design.", description: "Three cones, oil, sealant, practice sheets and our step-by-step design booklet — the perfect start.", tags: ["kit", "beginner", "gift"], featured: true, rating: [4.7, 76], sales: 380, daysOld: 30 },
  { slug: "pro-artist-henna-kit", name: "Pro Artist Henna Kit", category: "henna-kits", price: 2499, salePrice: 2199, stock: 20, short: "The complete studio kit for professional artists.", description: "Bridal powder, jumbo cones, applicator bottles, eucalyptus oil, cone-rolling film and an artist's portfolio book.", tags: ["kit", "artist"], rating: [4.9, 28], sales: 90, daysOld: 3 },
  { slug: "jagua-blue-black-gel-cone", name: "Jagua Blue-Black Gel Cone", category: "special-henna", price: 549, stock: 35, short: "Natural fruit gel for a blue-black tattoo look.", description: "Made from the jagua fruit, this gel develops into a striking blue-black stain that lasts up to two weeks.", tags: ["jagua", "special"], rating: [4.4, 22], sales: 80, daysOld: 12 },
  { slug: "festive-glitter-gold-cone", name: "Festive Glitter Gold Cone", category: "special-henna", price: 199, salePrice: 169, stock: 100, short: "Cosmetic-grade gold glitter for festive sparkle.", description: "Skin-safe cosmetic glitter gel in rich 24K-inspired gold. Layer it over dried henna for a festive finish.", tags: ["glitter", "festive"], rating: [4.5, 54], sales: 300, daysOld: 8 },
  { slug: "karwa-chauth-limited-henna-box", name: "Karwa Chauth Limited Edition Box", category: "special-henna", price: 1299, salePrice: 999, stock: 4, short: "Limited festive box — once it's gone, it's gone.", description: "A festive box with 6 cones, glitter cone, aftercare balm and a hand-painted keepsake tin.", tags: ["limited", "festive", "gift"], rating: [4.8, 17], sales: 60, daysOld: 2 },
  // ── Press-on nails ──
  { slug: "gilded-rose-almond-set", name: "Gilded Rose Almond Set", category: "luxury-press-on-nails", price: 1299, salePrice: 999, short: "Blush-rose almonds with hand-applied gold tips.", description: "24 hand-painted almond nails in a soft rose gel with real gold-foil tips. Salon finish, reusable up to 5 times with care.\n\n• 24 nails in 12 sizes\n• Includes glue, adhesive tabs, file and cuticle stick\n• Wear time: up to 2 weeks with glue", tags: ["almond", "gold", "luxury"], featured: true, best: true, rating: [4.8, 164], sales: 960, daysOld: 40, variants: NAIL_SIZES(30) },
  { slug: "champagne-chrome-coffin-set", name: "Champagne Chrome Coffin Set", category: "luxury-press-on-nails", price: 1499, salePrice: 1199, short: "Mirror-chrome champagne finish in a long coffin shape.", description: "A high-shine champagne chrome that catches the light from every angle. Long coffin shape, gel-finished and reusable.", tags: ["coffin", "chrome"], featured: true, rating: [4.7, 88], sales: 520, daysOld: 25, variants: NAIL_SIZES(20) },
  { slug: "emerald-marble-stiletto-set", name: "Emerald Marble Stiletto Set", category: "luxury-press-on-nails", price: 1599, short: "Deep emerald marble veined with gold.", description: "Our signature emerald marble — hand-swirled with gold veins on a sculpted stiletto. A statement for every occasion.", tags: ["stiletto", "marble", "emerald"], rating: [4.9, 51], sales: 230, daysOld: 6, variants: NAIL_SIZES(15) },
  { slug: "bridal-pearl-french-set", name: "Bridal Pearl French Set", category: "bridal-press-on-nails", price: 1799, salePrice: 1499, short: "Timeless French tips with hand-set pearls.", description: "A soft pink base with crisp ivory French tips and hand-set freshwater-style pearls. Designed to complement bridal mehndi.", tags: ["bridal", "french", "pearl"], featured: true, best: true, rating: [4.9, 102], sales: 610, daysOld: 35, variants: NAIL_SIZES(20) },
  { slug: "mehndi-motif-bridal-set", name: "Mehndi Motif Bridal Set", category: "bridal-press-on-nails", price: 1999, short: "Hand-painted mehndi mandalas on nude almond nails.", description: "Each nail is hand-painted with miniature mehndi mandalas in henna-brown — the perfect match for your bridal henna.", tags: ["bridal", "mehndi", "hand-painted"], rating: [5, 39], sales: 180, daysOld: 4, variants: NAIL_SIZES(12) },
  { slug: "midnight-glitter-coffin-set", name: "Midnight Glitter Coffin Set", category: "party-wear-nails", price: 1199, salePrice: 899, short: "Inky navy with suspended gold glitter.", description: "Deep midnight navy with suspended gold glitter that sparkles under party lights.", tags: ["party", "glitter", "coffin"], best: true, rating: [4.6, 120], sales: 700, daysOld: 70, variants: NAIL_SIZES(25) },
  { slug: "ruby-velvet-cat-eye-set", name: "Ruby Velvet Cat-Eye Set", category: "party-wear-nails", price: 1299, short: "Magnetic cat-eye shimmer in deep ruby.", description: "A magnetic cat-eye gel that creates a velvety, shifting band of light across deep ruby red.", tags: ["party", "cat-eye", "red"], rating: [4.7, 64], sales: 340, daysOld: 18, variants: NAIL_SIZES(18) },
  { slug: "nude-blush-short-square-set", name: "Nude Blush Short Square Set", category: "everyday-nails", price: 699, salePrice: 599, short: "Office-ready nude in a short square shape.", description: "A sheer, glossy nude-blush in a practical short square — perfect for work and everyday wear.", tags: ["everyday", "nude", "short"], best: true, rating: [4.6, 190], sales: 1100, daysOld: 110, variants: NAIL_SIZES(40) },
  { slug: "milky-ivory-oval-set", name: "Milky Ivory Oval Set", category: "everyday-nails", price: 699, short: "Soft milky ivory in a classic oval.", description: "The 'clean girl' favourite: a soft, milky ivory jelly finish in a classic oval shape.", tags: ["everyday", "milky"], rating: [4.5, 73], sales: 410, daysOld: 50, variants: NAIL_SIZES(35) },
  { slug: "custom-designed-nail-set", name: "Custom Designed Nail Set", category: "custom-nails", price: 2499, stock: 50, short: "Your design, hand-painted to your exact sizes.", description: "Send us your inspiration and measurements after ordering — our artists will hand-paint a one-of-a-kind set for you. Dispatched in 7–10 days.", tags: ["custom", "made to order"], featured: true, rating: [4.9, 46], sales: 160, daysOld: 90,
    variants: [{ name: "Short length", size: "Short", stock: 50 }, { name: "Medium length", size: "Medium", price: 2799, stock: 50 }, { name: "Long length", size: "Long", price: 2999, stock: 50 }] },
  { slug: "winter-frost-set", name: "Winter Frost Set", category: "seasonal-collections", price: 1099, salePrice: 899, short: "Icy blue with silver snowflake sparkle.", description: "Limited winter edition: icy blue jelly with silver frost glitter.", tags: ["seasonal", "winter"], rating: [4.6, 21], sales: 95, daysOld: 1, variants: NAIL_SIZES(15) },
  { slug: "diwali-gold-rush-set", name: "Diwali Gold Rush Set", category: "seasonal-collections", price: 1399, salePrice: 1099, short: "Molten gold chrome for the festival of lights.", description: "A molten gold chrome finish made for Diwali nights and festive photographs.", tags: ["seasonal", "festive", "gold"], rating: [4.8, 58], sales: 290, daysOld: 30, variants: NAIL_SIZES(20) },
  { slug: "press-on-application-kit", name: "Press-On Application Kit", category: "nail-application-kits", price: 499, salePrice: 399, stock: 120, short: "All the tools for a flawless application.", description: "Brush-on glue, 48 adhesive tabs, buffer, file, cuticle pusher, alcohol pads and a removal guide in a cream travel pouch.", tags: ["tools", "kit"], best: true, rating: [4.7, 140], sales: 880, daysOld: 100 },
  { slug: "nail-glue-and-tabs-refill", name: "Nail Glue & Tabs Refill", category: "nail-application-kits", price: 249, stock: 200, short: "Strong-hold glue and 72 adhesive tabs.", description: "A refill of our salon-grade brush-on glue and 72 double-sided adhesive tabs.", tags: ["refill", "tools"], rating: [4.5, 85], sales: 600, daysOld: 100 },
];

async function main() {
  // Categories
  const catIds: Record<string, string> = {};
  for (const c of categories) {
    const row = await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
    catIds[c.slug] = row.id;
  }
  let order = 0;
  for (const [parent, slug, name] of subcategories) {
    const row = await prisma.category.upsert({
      where: { slug },
      update: {},
      create: { slug, name, parentId: catIds[parent], sortOrder: order++ },
    });
    catIds[slug] = row.id;
  }

  // Products
  for (const p of products) {
    const exists = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (exists) continue;
    const createdAt = new Date(Date.now() - (p.daysOld ?? 30) * 86400000);
    await prisma.product.create({
      data: {
        slug: p.slug,
        name: p.name,
        sku: `HT-${p.slug.split("-").map((s) => s[0]).join("").toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
        shortDescription: p.short,
        description: p.description,
        price: r(p.price),
        salePrice: p.salePrice ? r(p.salePrice) : null,
        minPrice: Math.min(
          ...(p.variants?.length
            ? p.variants.map((v) => (v.price ? r(v.salePrice ?? v.price) : r(p.salePrice ?? p.price)))
            : [r(p.salePrice ?? p.price)]),
        ),
        stock: p.variants ? 0 : p.stock ?? 50,
        categoryId: catIds[p.category],
        tags: p.tags,
        isFeatured: !!p.featured,
        isBestSeller: !!p.best,
        ratingAvg: p.rating?.[0] ?? 0,
        ratingCount: p.rating?.[1] ?? 0,
        salesCount: p.sales ?? 0,
        createdAt,
        images: {
          create: [1, 2].map((n, i) => ({ url: `/products/${p.slug}-${n}.svg`, alt: `${p.name} – view ${n}`, sortOrder: i })),
        },
        variants: p.variants
          ? {
              create: p.variants.map((v, i) => ({
                name: v.name,
                size: formatQuantity(v.quantity, v.unit) ?? v.size,
                quantity: v.quantity ?? null,
                unit: v.unit ?? null,
                color: v.color,
                colorHex: v.colorHex,
                price: v.price ? r(v.price) : null,
                salePrice: v.salePrice ? r(v.salePrice) : null,
                stock: v.stock,
                sortOrder: i,
              })),
            }
          : undefined,
      },
    });
  }

  // Coupons
  const coupons = [
    { code: "WELCOME10", description: "10% off your first order (max ₹300)", type: "PERCENT" as const, value: 10, maxDiscount: r(300), minOrderAmount: r(499), perUserLimit: 1, showOnHomepage: true },
    { code: "BRIDE500", description: "₹500 off bridal orders above ₹2,999", type: "FIXED" as const, value: r(500), minOrderAmount: r(2999), perUserLimit: 1, showOnHomepage: true },
    { code: "FREESHIP", description: "Free shipping on any order", type: "FREE_SHIPPING" as const, value: 0, minOrderAmount: 0, perUserLimit: 3 },
  ];
  for (const c of coupons) await prisma.coupon.upsert({ where: { code: c.code }, update: {}, create: c });

  // Banners
  if ((await prisma.banner.count()) === 0) {
    await prisma.banner.createMany({
      data: [
        { title: "The Bridal Edit", subtitle: "Matching henna & press-on nails for your big day — up to 25% off", image: "/products/bridal-pearl-french-set-1.svg", ctaLabel: "Shop Bridal", ctaHref: "/shop?category=bridal-henna", position: "promo", sortOrder: 1 },
        { title: "Festive Gold", subtitle: "Diwali Gold Rush nails & glitter cones are here", image: "/products/diwali-gold-rush-set-1.svg", ctaLabel: "Explore Festive", ctaHref: "/shop?category=seasonal-collections", position: "promo", sortOrder: 2 },
      ],
    });
  }

  if ((await prisma.testimonial.count()) === 0) {
    await prisma.testimonial.createMany({
      data: [
        { name: "Aisha R.", location: "Hyderabad", quote: "The darkest stain I've ever had from a cone — my bridal mehndi was the talk of the wedding!", sortOrder: 1 },
        { name: "Priya M.", location: "London, UK", quote: "The Gilded Rose nails look like a salon set. I've reused them three times already.", sortOrder: 2 },
        { name: "Fathima S.", location: "Dubai, UAE", quote: "Beautiful packaging, fast international shipping and the henna arrived fresh. Highly recommend.", sortOrder: 3 },
        { name: "Kavya N.", location: "Chennai", quote: "Ordered the custom set to match my lehenga — they nailed it, literally.", sortOrder: 4 },
      ],
    });
  }

  // Settings
  const settings: Record<string, unknown> = {
    store: {
      name: "Hennaa Tique",
      email: "hello@hennaatique.com",
      phone: "+91 90000 00000",
      whatsapp: "+91 90000 00000",
      address: "Chennai, Tamil Nadu, India",
      instagram: "https://instagram.com/hennaa_tique",
      facebook: "https://facebook.com/hennaatique",
      pinterest: "https://pinterest.com/hennaatique",
    },
    checkout: {
      codEnabled: true,
      codFee: r(49),
      codMaxOrder: r(5000),
      domesticShippingFee: r(79),
      freeShippingThreshold: r(999),
      internationalShippingFee: r(1499),
      reviewsAutoApprove: true,
    },
    homepage: {
      heroHeadline: "Beauty in Every Detail – Crafted by Hennaa Tique.",
      heroSubheadline: "Organic henna cones and hand-finished press-on nails, made in small batches for modern brides, artists and everyday elegance.",
      introTitle: "Rooted in tradition, finished like couture",
      introText: "Hennaa Tique began with a single hand-rolled cone and a belief that beauty lives in the details. Today we craft organic henna and salon-quality press-on nails for customers around the world — every piece made fresh, packed with care and designed to make you feel celebrated.",
      announcement: "Free shipping across India on orders above ₹999 · Worldwide delivery available",
    },
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({ where: { key }, update: {}, create: { key, value: value as object } });
  }

  // First admin (optional, from env)
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 12) throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters.");
    await prisma.admin.upsert({
      where: { email: email.toLowerCase() },
      update: {},
      create: { email: email.toLowerCase(), username: email.split("@")[0].toLowerCase(), name: "Store Owner", role: "OWNER", passwordHash: await bcrypt.hash(password, 12) },
    });
    console.log(`Admin ready: ${email}`);
  }

  console.log(`Seeded ${products.length} products in ${subcategories.length} categories.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
