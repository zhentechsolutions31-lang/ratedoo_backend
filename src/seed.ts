import "dotenv/config";
import mongoose from "mongoose";
import Blog from "./models/Blog";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ratedoo";

const sampleBlogs = [
  {
    title: "How to Find the Cheapest Way to Send Money Abroad in 2025",
    slug: "how-to-find-cheapest-money-transfer",
    excerpt: "Sending money internationally doesn't have to be expensive. In this guide, we break down the 5 key factors that determine how much you pay.",
    category: "Guide",
    author: "Sofia Chen",
    coverImage: "",
    published: true,
    publishedAt: new Date("2025-05-01T00:00:00Z"),
    seoTitle: "How to Find the Cheapest Way to Send Money Abroad in 2025",
    seoDescription: "An independent guide on how to compare money transfer rates, expose hidden exchange rate markups, and pick the cheapest international remittance provider.",
    tags: ["remittance", "exchange rates", "fees", "saving money"],
    content: `## Why People Overpay on International Transfers

Every year, migrants and workers sending money home lose billions of dollars in unnecessary charges. The culprit? A combination of upfront transfer fees and — more significantly — a hidden markup on the exchange rate.

Banks are the biggest offenders. They typically add a 3–5% margin above the mid-market rate without disclosing it clearly. On a $1,000 transfer, that's $30–$50 that silently disappears.

## The 5 Factors That Determine Your Transfer Cost

**1. The exchange rate margin**

The mid-market rate is the "real" exchange rate you see on Google or Reuters. Most providers add a markup on top — this is often larger than the fee. Always check what rate the provider uses vs. the mid-market rate.

**2. Transfer fees**

Some providers charge a flat fee (e.g., $5 per transfer), others charge a percentage, and some charge both. Flat fees favour larger transfers; percentage fees hit smaller amounts harder.

**3. Transfer speed**

Faster delivery often costs more. If you're not in a rush, choosing a 1–3 business day option over same-day delivery can save money.

**4. Payout method**

Bank-to-bank transfers are usually cheapest. Cash pickup and mobile wallet top-ups can carry higher fees.

**5. Transfer amount**

Many providers offer better rates on larger amounts. If you're sending regularly, bundling transfers can reduce your per-unit cost.

## How to Compare Properly

The only number that truly matters is how much your recipient gets. Use RatePilot's comparison tool to see this figure side by side from 30+ providers.

- Always compare at least 3 providers
- Check the recipient amount, not just the headline rate
- Factor in speed — is paying slightly more for faster delivery worth it?
- Check for any hidden destination fees charged at the receiving end

## Recommended Steps

1. Enter your sending amount and corridor on RatePilot
2. Sort results by "Recipient gets" — the highest is the best deal
3. Click through to your chosen provider and complete the transfer
4. Save the provider for next time if you make regular transfers

The savings can be significant. On a $1,000 monthly transfer to India, switching from your bank to a specialist provider typically saves $30–$60 per month — that's $360–$720 per year.`,
  },
  {
    title: "Wise vs Remitly 2025: Which is Cheaper for Your Transfer?",
    slug: "wise-vs-remitly-2025",
    excerpt: "We compared Wise and Remitly head-to-head on 12 popular corridors to find out which provider gives you more money for your transfer.",
    category: "Comparison",
    author: "James Okafor",
    coverImage: "",
    published: true,
    publishedAt: new Date("2025-04-22T00:00:00Z"),
    seoTitle: "Wise vs Remitly 2025: Head-to-Head Comparison",
    seoDescription: "Exposing the true fees and exchange rates of Wise vs Remitly across multiple corridors. Learn which is cheaper, faster, and more reliable.",
    tags: ["Wise", "Remitly", "comparison", "fintech"],
    content: `## Wise vs Remitly: The Definitive 2025 Guide

When sending money abroad, two names dominate the specialist space: **Wise** (formerly TransferWise) and **Remitly**. Both promise cheaper transfers than traditional banks, but their pricing structures, speeds, and payout options are fundamentally different.

In this guide, we compare them side-by-side on fees, exchange rates, speed, and ease of use to help you choose the right one.

## The Core Difference

- **Wise** uses the real mid-market exchange rate (the one you see on Google) and charges a transparent, variable fee that is a percentage of the send amount.
- **Remitly** offers two options: *Express* (instant delivery via debit/credit card) and *Economy* (cheaper, but takes 3-5 days via bank transfer). They mark up the exchange rate and charge smaller flat fees.

## Pricing: Who Wins?

**For small amounts (under $300):**
Remitly often wins, especially on their "Economy" service, because their flat fees are small and they sometimes subsidize the rate for new customers.

**For medium to large amounts (over $500):**
Wise is almost always cheaper. Since Wise does not mark up the exchange rate, the margin savings far outweigh Remitly's small flat fees.

## Speed Comparison

- **Remitly Express:** Delivered in minutes to bank accounts, mobile wallets, or cash pickup locations. Highly reliable for emergencies.
- **Wise:** Around 40-50% of transfers are instant, but some routes can take up to 24 hours depending on the bank processing times.

## Payout Methods

- **Wise:** Supports bank deposits and mobile wallets (in selected countries). No cash pickup.
- **Remitly:** Supports bank deposits, mobile wallets, cash pickup at thousands of physical agents, and even home delivery in some countries.

## Conclusion: Which Should You Choose?

Use **Wise** if you are sending larger sums, want the fairest exchange rate, and are sending to a bank account.

Use **Remitly** if your recipient needs physical cash pickup, if you are sending a very small amount, or if you need an instant transfer via credit/debit card.`,
  },
  {
    title: "The Hidden Cost Nobody Tells You About: Exchange Rate Margins",
    slug: "understanding-exchange-rate-margins",
    excerpt: "Most people focus on transfer fees, but the exchange rate margin is often the bigger cost. Here's how banks and providers make money on the rate.",
    category: "Education",
    author: "Priya Sharma",
    coverImage: "",
    published: true,
    publishedAt: new Date("2025-04-10T00:00:00Z"),
    seoTitle: "Exposing Hidden Exchange Rate Margins",
    seoDescription: "Exposing the secret markups banks and remittance companies hide in exchange rates. Learn how to calculate the real cost of international money transfers.",
    tags: ["exchange rates", "hidden fees", "banks", "education"],
    content: `## The Illusion of 'Zero Fee' Money Transfers

You've probably seen advertisements from banks or money transfer services claiming **"No Fee!"** or **"0% Commission!"**

While this sounds like a great deal, it is almost always a marketing trick. In the remittance industry, "zero fee" usually means the provider is hiding their entire fee inside a marked-up exchange rate.

## What is an Exchange Rate Margin?

The **mid-market rate** (or interbank rate) is the real exchange rate at which banks trade currencies with each other. It is the midpoint between the buy and sell prices in global markets.

An **exchange rate margin** is the markup a provider adds on top of the mid-market rate when selling currency to you.

For example, if the real EUR to USD mid-market rate is **1.10**, a bank might offer you a rate of **1.06**.
- The bank is pocketing the **0.04** difference on every Euro you sell.
- This is a hidden **3.6% fee**!

## How to Calculate the Real Markup

Calculating the exchange rate margin is simple when you know what to look for:

1. Look up the current mid-market rate for your currency pair (e.g. on Google or RatePilot).
2. Look at the rate offered by your provider.
3. Use this formula:
   \`Margin % = ((Mid Market Rate - Offered Rate) / Mid Market Rate) * 100\`

Let's look at a real-world example of sending $1,000 USD to Mexican Pesos (MXN) where the real rate is **17.00**:
- **Provider A (Wise):** Offers a rate of **17.00** + charges a **$6.50** upfront fee.
- **Provider B (Traditional Bank):** Offers a rate of **16.30** + charges a **"zero" fee**.

**Who is cheaper?**
- With **Provider A**, your $1,000 gets exchanged at 17.00 (minus the $6.50 fee = $993.50). Recipient gets **16,889.50 MXN**.
- With **Provider B**, your full $1,000 gets exchanged at 16.30. Recipient gets **16,300.00 MXN**.

Even though the bank claimed "no fees," they cost your recipient **589.50 MXN (about $35 USD) more** than the provider with a clear upfront fee!

## Our Advice

Never trust a provider that claims zero fees without checking their exchange rate. Always compare the ultimate "recipient gets" amount to expose hidden exchange rate margins.`,
  },
];

async function seed() {
  try {
    console.log("Connecting to MongoDB for seeding...");
    await mongoose.connect(MONGODB_URI);
    console.log("Connected successfully!");

    // Clear existing blogs
    console.log("Clearing existing blog posts...");
    await Blog.deleteMany({});

    // Insert sample blogs
    console.log("Seeding sample blog posts...");
    await Blog.insertMany(sampleBlogs);

    console.log("🌱 Database seeded successfully with 3 blog posts!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }
}

seed();
