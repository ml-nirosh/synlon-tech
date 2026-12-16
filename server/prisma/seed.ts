import bcrypt from "bcryptjs";
import { prisma } from "../src/config/prisma.js";

async function main(): Promise<void> {
    console.log("Seeding Synlon Tech database...");

    const [adminHash, customerHash] = await Promise.all([
        bcrypt.hash("Admin@1234", 12),
        bcrypt.hash("Customer@1234", 12),
    ]);

    await prisma.user.upsert({
        where: { email: "admin@synlontech.lk" },
        update: {},
        create: {
            name: "Synlon Admin",
            email: "admin@synlontech.lk",
            passwordHash: adminHash,
            role: "ADMIN",
        },
    });

    await prisma.user.upsert({
        where: { email: "demo@synlontech.lk" },
        update: {},
        create: {
            name: "Kasun Perera",
            email: "demo@synlontech.lk",
            passwordHash: customerHash,
            role: "CUSTOMER",
        },
    });

    const categoriesData = [
        { name: "Earbuds & Audio", slug: "earbuds-audio" },
        { name: "Fast Chargers & Cables", slug: "chargers-cables" },
        { name: "Bluetooth Speakers", slug: "bluetooth-speakers" },
        { name: "Power Banks", slug: "power-banks" },
    ];

    const categories = new Map<string, string>();
    for (const cat of categoriesData) {
        const record = await prisma.category.upsert({
            where: { slug: cat.slug },
            update: { name: cat.name },
            create: cat,
        });
        categories.set(cat.slug, record.id);
    }

    const products = [
        {
            sku: "SYN-EB-001",
            name: "Synlon AirPulse Pro ANC Earbuds",
            slug: "synlon-airpulse-pro-anc-earbuds",
            description:
                "Hybrid Active Noise Cancelling wireless earbuds with 36-hour battery life, Bluetooth 5.3, and IPX5 sweat resistance.",
            priceCents: 1450000, // LKR 14,500.00
            stock: 25,
            images: ["https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800&q=80"],
            categorySlug: "earbuds-audio",
        },
        {
            sku: "SYN-EB-002",
            name: "Synlon BassPods Lite TWS",
            slug: "synlon-basspods-lite-tws",
            description:
                "Ultra-lightweight everyday wireless earbuds with deep bass drivers, dual-mic ENC call clarity, and USB-C fast charging.",
            priceCents: 690000, // LKR 6,900.00
            stock: 40,
            images: ["https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=800&q=80"],
            categorySlug: "earbuds-audio",
        },
        {
            sku: "SYN-CH-001",
            name: "VoltCore 65W GaN 3-Port Fast Charger",
            slug: "voltcore-65w-gan-3-port-fast-charger",
            description:
                "Compact Gallium Nitride wall charger with 2x USB-C PD + 1x USB-A ports. Safely charges laptops, tablets, and phones simultaneously.",
            priceCents: 890000, // LKR 8,900.00
            stock: 30,
            images: ["https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&q=80"],
            categorySlug: "chargers-cables",
        },
        {
            sku: "SYN-CH-002",
            name: "ArmorWeave 100W USB-C to USB-C Cable (2m)",
            slug: "armorweave-100w-usbc-cable-2m",
            description:
                "Braided nylon E-Marker smart chip cable supporting 100W Power Delivery fast charging and reinforced aluminum connectors.",
            priceCents: 245000, // LKR 2,450.00
            stock: 60,
            images: ["https://images.unsplash.com/photo-1616410011236-7a42121dd981?w=800&q=80"],
            categorySlug: "chargers-cables",
        },
        {
            sku: "SYN-SP-001",
            name: "SonicBoom 20W Waterproof Bluetooth Speaker",
            slug: "sonicboom-20w-waterproof-bluetooth-speaker",
            description:
                "IPX7 waterproof portable speaker with 360-degree stereo sound, passive bass radiators, and 18-hour continuous playback.",
            priceCents: 1680000, // LKR 16,800.00
            stock: 18,
            images: ["https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800&q=80"],
            categorySlug: "bluetooth-speakers",
        },
        {
            sku: "SYN-SP-002",
            name: "PocketBeat Mini Magnetic Speaker",
            slug: "pocketbeat-mini-magnetic-speaker",
            description:
                "Palm-sized Bluetooth 5.3 speaker with magnetic mount, crisp vocal tuning, and built-in lanyard for travel.",
            priceCents: 550000, // LKR 5,500.00
            stock: 32,
            images: ["https://images.unsplash.com/photo-1589003077984-894e133dabab?w=800&q=80"],
            categorySlug: "bluetooth-speakers",
        },
        {
            sku: "SYN-PB-001",
            name: "HyperCell 20,000mAh 65W PD Power Bank",
            slug: "hypercell-20000mah-65w-pd-power-bank",
            description:
                "High-capacity airline-safe power bank with digital LED wattage display capable of fast-charging laptops and smartphones.",
            priceCents: 1590000, // LKR 15,900.00
            stock: 15,
            images: ["https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=800&q=80"],
            categorySlug: "power-banks",
        },
        {
            sku: "SYN-PB-002",
            name: "MagSlim 10,000mAh Magnetic Wireless Power Bank",
            slug: "magslim-10000mah-magnetic-wireless-power-bank",
            description:
                "Snap-on 15W wireless + 20W USB-C wired fast charging power bank with foldable aluminum kickstand.",
            priceCents: 1120000, // LKR 11,200.00
            stock: 22,
            images: ["https://images.unsplash.com/photo-1619489646924-b4fce06b1db4?w=800&q=80"],
            categorySlug: "power-banks",
        },
    ];

    for (const item of products) {
        const categoryId = categories.get(item.categorySlug);
        if (!categoryId) continue;

        await prisma.product.upsert({
            where: { sku: item.sku },
            update: {
                name: item.name,
                priceCents: item.priceCents,
                stock: item.stock,
                images: item.images,
                categoryId,
            },
            create: {
                sku: item.sku,
                name: item.name,
                slug: item.slug,
                description: item.description,
                priceCents: item.priceCents,
                stock: item.stock,
                images: item.images,
                categoryId,
            },
        });
    }

    console.log("Seed completed successfully!");
    console.log("Demo Admin:    admin@synlontech.lk / Admin@1234");
    console.log("Demo Customer: demo@synlontech.lk  / Customer@1234");
}

main()
    .catch((err) => {
        console.error("Seed failed:", err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });