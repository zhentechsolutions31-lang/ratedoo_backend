import { Router, Request, Response } from "express";

const router = Router();

type CrossRateMatrix = Record<string, Record<string, number>>;

/**
 * GET /api/crossrates?codes=USD,EUR,GBP,CAD,CHF,AUD,JPY,INR
 *
 * Fetches cross-rate matrix from Frankfurter.dev.
 * Returns: { rates: { USD: { EUR: 0.92, GBP: 0.79, ... }, ... }, updatedAt: "2024-01-01" }
 */
router.get("/", async (req: Request, res: Response): Promise<void> => {
  const codesParam = (req.query.codes as string) || "USD,EUR,GBP,CAD,CHF,AUD,JPY,INR";
  const codes = codesParam
    .split(",")
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 20); // Safety cap

  const base = process.env.FRANKFURTER_DEV_BASE || "https://api.frankfurter.dev";

  try {
    const matrix: CrossRateMatrix = {};
    let updatedAt = "";

    await Promise.all(
      codes.map(async (fromCode) => {
        const symbols = codes.filter((c) => c !== fromCode).join(",");
        const url = `${base}/v1/latest?base=${encodeURIComponent(fromCode)}&symbols=${encodeURIComponent(symbols)}`;

        try {
          const response = await fetch(url, {
            headers: {
              accept: "application/json",
              "user-agent": "CheapCashGuide-Backend/1.0",
            },
            signal: AbortSignal.timeout(8000),
          });

          if (!response.ok) return;

          const json = (await response.json()) as {
            rates?: Record<string, number>;
            date?: string;
          };

          matrix[fromCode] = json.rates ?? {};
          if (json.date && !updatedAt) updatedAt = json.date;
        } catch {
          matrix[fromCode] = {};
        }
      })
    );

    res.json({ rates: matrix, updatedAt, codes });
  } catch (err) {
    console.error("[crossrates] Error:", err);
    res.status(502).json({ error: "Failed to fetch cross-rates from upstream." });
  }
});

export default router;
