import { Router, Request, Response } from "express";
import { z } from "zod";
import crypto from "crypto";

const router = Router();

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Maps common currencies to country codes for MoneyGram API.
 * MoneyGram requires ISO alpha-3 country codes.
 */
function getCountryCode(currency: string): string {
  const map: Record<string, string> = {
    USD: "USA",
    INR: "IND",
    EUR: "DEU",
    GBP: "GBR",
    CAD: "CAN",
    AUD: "AUS",
    PKR: "PAK",
    PHP: "PHL",
    NGN: "NGA",
    MXN: "MEX",
    BRL: "BRA",
    CNY: "CHN",
    JPY: "JPN",
    TRY: "TUR",
    EGP: "EGY",
    CHF: "CHE",
    SEK: "SWE",
    NOK: "NOR",
    DKK: "DNK",
    PLN: "POL",
    CZK: "CZE",
    RON: "ROU",
    BDT: "BGD",
    LKR: "LKA",
    NPR: "NPL",
    KRW: "KOR",
    IDR: "IDN",
    MYR: "MYS",
    SGD: "SGP",
    THB: "THA",
    VND: "VNM",
    NZD: "NZL",
    AED: "ARE",
    SAR: "SAU",
    QAR: "QAT",
    KWD: "KWT",
    ZAR: "ZAF",
    KES: "KEN",
    GHS: "GHA",
    MAD: "MAR",
    ARS: "ARG",
    CLP: "CHL",
    COP: "COL",
    PEN: "PER",
  };
  return map[currency] || "USA"; // Fallback to USA if unknown
}

// ─── Types ───────────────────────────────────────────────────────────────────

type LiveQuote = {
  id: string;
  name: string;
  source: string;
  rate: number;
  fee: number | null;
  recipientGets: number;
  updatedAt: string;
  payout: Array<"bank" | "cash" | "mobile">;
  availability: "public" | "partner_required";
  highlight?: string;
  details: Record<string, string | number | null>;
};

// ─── Validation ───────────────────────────────────────────────────────────────

const QuoteSchema = z.object({
  fromCurrency: z.string().min(3).max(3).toUpperCase(),
  toCurrency: z.string().min(3).max(3).toUpperCase(),
  amount: z.number().finite().positive().max(10_000_000),
});

// ─── Fetch helper ─────────────────────────────────────────────────────────────

async function fetchJson<T>(url: string, extraHeaders: Record<string, string> = {}): Promise<T | null> {
  try {
    const response = await fetch(url, {
      headers: {
        accept: "application/json",
        "accept-language": "en-US,en;q=0.9",
        "user-agent": "CheapCashGuide-Backend/1.0",
        ...extraHeaders,
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) {
      console.error(`API Error: ${url} returned status ${response.status}`);
      return null;
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error(`Fetch Error: ${url}`, error);
    return null;
  }
}

// ─── Route ────────────────────────────────────────────────────────────────────

/**
 * POST /api/quotes
 * Body: { fromCurrency: string, toCurrency: string, amount: number }
 *
 * Fetches live quotes from all configured external currency APIs
 * and returns them sorted best-to-worst recipientGets.
 */
router.post("/", async (req: Request, res: Response): Promise<void> => {
  // Validate input
  const parsed = QuoteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid request body.",
      details: parsed.error.flatten(),
    });
    return;
  }

  const { fromCurrency, toCurrency, amount } = parsed.data;
  const fromLower = fromCurrency.toLowerCase();
  const toLower = toCurrency.toLowerCase();

  // ─── Read base URLs from env ──────────────────────────────────────────────
  const WISE_BASE = process.env.WISE_API_BASE || "https://wise.com";
  const FRANKFURTER_BASE = process.env.FRANKFURTER_API_BASE || "https://api.frankfurter.app";
  const FRANKFURTER_DEV_BASE = process.env.FRANKFURTER_DEV_BASE || "https://api.frankfurter.dev";
  const EXCHANGE_RATE_BASE = process.env.EXCHANGE_RATE_API_BASE || "https://open.er-api.com";
  const CURRENCY_API_PAGES_BASE = process.env.CURRENCY_API_PAGES_BASE || "https://latest.currency-api.pages.dev";
  const JSDELIVR_BASE = process.env.JSDELIVR_CURRENCY_BASE || "https://cdn.jsdelivr.net";
  const FLOATRATES_BASE = process.env.FLOATRATES_BASE || "https://www.floatrates.com";
  const VATCOMPLY_BASE = process.env.VATCOMPLY_BASE || "https://api.vatcomply.com";
  const FXRATESAPI_BASE = process.env.FXRATESAPI_BASE || "https://api.fxratesapi.com";
  const HEXARATE_BASE = process.env.HEXARATE_BASE || "https://hexarate.paikama.co";

  // ─── Optional paid API keys from env ─────────────────────────────────────
  const WISE_API_KEY = process.env.WISE_API_KEY || "";
  const FXRATESAPI_KEY = process.env.FXRATESAPI_KEY || "";
  const EXCHANGE_RATE_API_KEY = process.env.EXCHANGE_RATE_API_KEY || "";

  // ─── Fire all upstream calls in parallel ─────────────────────────────────
  const [
    wise,
    frankfurter,
    frankfurterDev,
    exchangeRate,
    freeCurrencyApi,
    jsdelivrCurrencyApi,
    githubCurrencyApi,
    floatRates,
    vatComply,
    fxRatesApi,
    hexarate,
    moneygram,
  ] = await Promise.all([
    fetchJson<{ value?: number; time?: number }>(
      `${WISE_BASE}/rates/live?source=${encodeURIComponent(fromCurrency)}&target=${encodeURIComponent(toCurrency)}`,
      WISE_API_KEY ? { Authorization: `Bearer ${WISE_API_KEY}` } : {}
    ),
    fetchJson<{ rates?: Record<string, number>; date?: string }>(
      `${FRANKFURTER_BASE}/latest?from=${encodeURIComponent(fromCurrency)}&to=${encodeURIComponent(toCurrency)}`
    ),
    fetchJson<{ rates?: Record<string, number>; date?: string; base?: string }>(
      `${FRANKFURTER_DEV_BASE}/v1/latest?base=${encodeURIComponent(fromCurrency)}&symbols=${encodeURIComponent(toCurrency)}`
    ),
    fetchJson<{ result?: string; rates?: Record<string, number>; time_last_update_utc?: string }>(
      EXCHANGE_RATE_API_KEY
        ? `${EXCHANGE_RATE_BASE}/v6/${EXCHANGE_RATE_API_KEY}/latest/${encodeURIComponent(fromCurrency)}`
        : `${EXCHANGE_RATE_BASE}/v6/latest/${encodeURIComponent(fromCurrency)}`
    ),
    fetchJson<Record<string, Record<string, number> | string>>(
      `${CURRENCY_API_PAGES_BASE}/v1/currencies/${encodeURIComponent(fromLower)}.json`
    ),
    fetchJson<Record<string, Record<string, number> | string>>(
      `${JSDELIVR_BASE}/npm/@fawazahmed0/currency-api@latest/v1/currencies/${encodeURIComponent(fromLower)}.json`
    ),
    fetchJson<Record<string, Record<string, number> | string>>(
      `${JSDELIVR_BASE}/gh/fawazahmed0/currency-api@1/latest/currencies/${encodeURIComponent(fromLower)}.json`
    ),
    fetchJson<Record<string, { code?: string; name?: string; rate?: number; inverseRate?: number; date?: string }>>(
      `${FLOATRATES_BASE}/daily/${encodeURIComponent(fromLower)}.json`
    ),
    fetchJson<{ date?: string; base?: string; rates?: Record<string, number> }>(
      `${VATCOMPLY_BASE}/rates?base=${encodeURIComponent(fromCurrency)}&symbols=${encodeURIComponent(toCurrency)}`
    ),
    fetchJson<{ success?: boolean; timestamp?: number; date?: string; base?: string; rates?: Record<string, number> }>(
      `${FXRATESAPI_BASE}/latest?base=${encodeURIComponent(fromCurrency)}&currencies=${encodeURIComponent(toCurrency)}`,
      FXRATESAPI_KEY ? { "api-key": FXRATESAPI_KEY } : {}
    ),
    fetchJson<{ data?: { mid?: number; unit?: string; timestamp?: string }; status_code?: number }>(
      `${HEXARATE_BASE}/api/rates/latest/${encodeURIComponent(fromCurrency)}?target=${encodeURIComponent(toCurrency)}`
    ),
    // MoneyGram Sandbox
    (() => {
      const url = `${process.env.MONEYGRAM_API_BASE}/fx-rate/v1/rates?` +
        new URLSearchParams({
          targetAudience: "AGENT_FACING",
          userLanguage: "EN-US",
          agentPartnerId: process.env.MONEYGRAM_AGENT_PARTNER_ID || "30150519",
          originatingCountryCode: getCountryCode(fromCurrency),
          destinationCountryCode: getCountryCode(toCurrency),
          sendCurrencyCode: fromCurrency,
          receiveCurrencyCode: toCurrency,
        }).toString();
      const headers = {
        Authorization: `Bearer ${process.env.MONEYGRAM_AUTH_TOKEN}`,
        "X-MG-ClientRequestId": crypto.randomUUID(),
      };
      console.log("DEBUG: MoneyGram Request URL:", url);
      // console.log("DEBUG: MoneyGram Request Headers:", headers);

      return fetchJson<{
        fxRates?: Array<{
          serviceOptionCode: string;
          serviceOptionName: string;
          fxRate: number;
          fees?: number;
          receiveAmount?: number;
        }>;
      }>(url, headers).then(data => {
        console.log("DEBUG: MoneyGram API Response:", JSON.stringify(data, null, 2));
        return data;
      });
    })(),
  ]);

  // ─── Build quotes array ───────────────────────────────────────────────────
  const quotes: LiveQuote[] = [];

  const pushQuote = (quote: Omit<LiveQuote, "recipientGets">) => {
    if (Number.isFinite(quote.rate) && quote.rate > 0) {
      quotes.push({ ...quote, recipientGets: amount * quote.rate });
    }
  };

  // Wise
  if (wise?.value) {
    pushQuote({
      id: "wise-live",
      name: "Wise live rate",
      source: "wise.com/rates/live",
      rate: wise.value,
      fee: null,
      updatedAt: wise.time ? new Date(wise.time).toISOString() : new Date().toISOString(),
      payout: ["bank"],
      availability: "public",
      highlight: "Original API",
      details: {
        api: "Wise public live rate",
        sourceCurrency: fromCurrency,
        targetCurrency: toCurrency,
        timestamp: wise.time ?? null,
      },
    });
  }

  // Frankfurter ECB
  // const frankfurterRate = frankfurter?.rates?.[toCurrency];
  // if (frankfurterRate) {
  //   pushQuote({
  //     id: "frankfurter-ecb",
  //     name: "ECB reference rate",
  //     source: "frankfurter.app",
  //     rate: frankfurterRate,
  //     fee: null,
  //     updatedAt: frankfurter?.date ? `${frankfurter.date}T00:00:00.000Z` : new Date().toISOString(),
  //     payout: ["bank"],
  //     availability: "public",
  //     details: {
  //       api: "Frankfurter ECB reference data",
  //       date: frankfurter?.date ?? null,
  //       base: fromCurrency,
  //       quote: toCurrency,
  //     },
  //   });
  // }

  // Frankfurter Dev ECB
  // const frankfurterDevRate = frankfurterDev?.rates?.[toCurrency];
  // if (frankfurterDevRate) {
  //   pushQuote({
  //     id: "frankfurter-dev-ecb",
  //     name: "Frankfurter live ECB",
  //     source: "api.frankfurter.dev",
  //     rate: frankfurterDevRate,
  //     fee: null,
  //     updatedAt: frankfurterDev?.date ? `${frankfurterDev.date}T00:00:00.000Z` : new Date().toISOString(),
  //     payout: ["bank"],
  //     availability: "public",
  //     details: {
  //       api: "Frankfurter v1 public ECB data",
  //       date: frankfurterDev?.date ?? null,
  //       base: frankfurterDev?.base ?? fromCurrency,
  //       quote: toCurrency,
  //     },
  //   });
  // }

  // ExchangeRate-API
  // const exchangeRateValue = exchangeRate?.rates?.[toCurrency];
  // if (exchangeRate?.result === "success" && exchangeRateValue) {
  //   pushQuote({
  //     id: "exchange-rate-api",
  //     name: "ExchangeRate-API",
  //     source: "open.er-api.com",
  //     rate: exchangeRateValue,
  //     fee: null,
  //     updatedAt: exchangeRate.time_last_update_utc
  //       ? new Date(exchangeRate.time_last_update_utc).toISOString()
  //       : new Date().toISOString(),
  //     payout: ["bank"],
  //     availability: "public",
  //     details: {
  //       api: "ExchangeRate-API open endpoint",
  //       result: exchangeRate.result ?? null,
  //       lastUpdate: exchangeRate.time_last_update_utc ?? null,
  //       base: fromCurrency,
  //     },
  //   });
  // }

  // Free Currency API (pages.dev mirror)
  // const freeCurrencyBase =
  //   typeof freeCurrencyApi?.[fromLower] === "object" ? (freeCurrencyApi[fromLower] as Record<string, number>) : undefined;
  // const freeCurrencyRate = freeCurrencyBase?.[toLower];
  // if (freeCurrencyRate) {
  //   pushQuote({
  //     id: "currency-api-pages",
  //     name: "Currency API free mirror",
  //     source: "latest.currency-api.pages.dev",
  //     rate: freeCurrencyRate,
  //     fee: null,
  //     updatedAt:
  //       typeof freeCurrencyApi?.date === "string"
  //         ? `${freeCurrencyApi.date}T00:00:00.000Z`
  //         : new Date().toISOString(),
  //     payout: ["bank"],
  //     availability: "public",
  //     details: {
  //       api: "Free currency-api pages endpoint",
  //       date: typeof freeCurrencyApi?.date === "string" ? freeCurrencyApi.date : null,
  //       base: fromLower,
  //       quote: toLower,
  //     },
  //   });
  // }

  // jsDelivr CDN
  // const jsdelivrBase =
  //   typeof jsdelivrCurrencyApi?.[fromLower] === "object"
  //     ? (jsdelivrCurrencyApi[fromLower] as Record<string, number>)
  //     : undefined;
  // const jsdelivrRate = jsdelivrBase?.[toLower];
  // if (jsdelivrRate) {
  //   pushQuote({
  //     id: "currency-api-jsdelivr",
  //     name: "Currency API CDN",
  //     source: "cdn.jsdelivr.net currency-api",
  //     rate: jsdelivrRate,
  //     fee: null,
  //     updatedAt:
  //       typeof jsdelivrCurrencyApi?.date === "string"
  //         ? `${jsdelivrCurrencyApi.date}T00:00:00.000Z`
  //         : new Date().toISOString(),
  //     payout: ["bank"],
  //     availability: "public",
  //     details: {
  //       api: "Free currency-api CDN endpoint",
  //       date: typeof jsdelivrCurrencyApi?.date === "string" ? jsdelivrCurrencyApi.date : null,
  //       base: fromLower,
  //       quote: toLower,
  //     },
  //   });
  // }

  // GitHub CDN
  // const githubCurrencyBase =
  //   typeof githubCurrencyApi?.[fromLower] === "object"
  //     ? (githubCurrencyApi[fromLower] as Record<string, number>)
  //     : undefined;
  // const githubCurrencyRate = githubCurrencyBase?.[toLower];
  // if (githubCurrencyRate) {
  //   pushQuote({
  //     id: "currency-api-github-cdn",
  //     name: "Currency API GitHub CDN",
  //     source: "jsdelivr gh currency-api",
  //     rate: githubCurrencyRate,
  //     fee: null,
  //     updatedAt:
  //       typeof githubCurrencyApi?.date === "string"
  //         ? `${githubCurrencyApi.date}T00:00:00.000Z`
  //         : new Date().toISOString(),
  //     payout: ["bank"],
  //     availability: "public",
  //     details: {
  //       api: "Free currency-api GitHub CDN endpoint",
  //       date: typeof githubCurrencyApi?.date === "string" ? githubCurrencyApi.date : null,
  //       base: fromLower,
  //       quote: toLower,
  //     },
  //   });
  // }

  // FloatRates
  // const floatRate = floatRates?.[toLower]?.rate;
  // if (floatRate) {
  //   pushQuote({
  //     id: "floatrates",
  //     name: "FloatRates public feed",
  //     source: "floatrates.com",
  //     rate: floatRate,
  //     fee: null,
  //     updatedAt: floatRates?.[toLower]?.date
  //       ? new Date(floatRates[toLower].date as string).toISOString()
  //       : new Date().toISOString(),
  //     payout: ["bank"],
  //     availability: "public",
  //     details: {
  //       api: "FloatRates daily public JSON feed",
  //       currencyName: floatRates?.[toLower]?.name ?? null,
  //       code: floatRates?.[toLower]?.code ?? null,
  //       inverseRate: floatRates?.[toLower]?.inverseRate ?? null,
  //       date: floatRates?.[toLower]?.date ?? null,
  //     },
  //   });
  // }

  // VATComply
  // const vatComplyRate = vatComply?.rates?.[toCurrency];
  // if (vatComplyRate) {
  //   pushQuote({
  //     id: "vatcomply-ecb",
  //     name: "VATComply ECB rate",
  //     source: "api.vatcomply.com",
  //     rate: vatComplyRate,
  //     fee: null,
  //     updatedAt: vatComply?.date ? `${vatComply.date}T00:00:00.000Z` : new Date().toISOString(),
  //     payout: ["bank"],
  //     availability: "public",
  //     details: {
  //       api: "VATComply public ECB exchange-rate API",
  //       date: vatComply?.date ?? null,
  //       base: vatComply?.base ?? fromCurrency,
  //       quote: toCurrency,
  //     },
  //   });
  // }

  // // FxRatesAPI
  // const fxRatesValue = fxRatesApi?.rates?.[toCurrency];
  // if (fxRatesApi?.success && fxRatesValue) {
  //   pushQuote({
  //     id: "fxratesapi",
  //     name: "FxRatesAPI live rate",
  //     source: "api.fxratesapi.com",
  //     rate: fxRatesValue,
  //     fee: null,
  //     updatedAt: fxRatesApi?.date ? new Date(fxRatesApi.date).toISOString() : new Date().toISOString(),
  //     payout: ["bank"],
  //     availability: "public",
  //     details: {
  //       api: "FxRatesAPI free latest endpoint",
  //       timestamp: fxRatesApi?.timestamp ?? null,
  //       date: fxRatesApi?.date ?? null,
  //       base: fxRatesApi?.base ?? fromCurrency,
  //     },
  //   });
  // }

  // HexaRate
  // const hexarateValue = hexarate?.data?.mid;
  // if (hexarateValue) {
  //   pushQuote({
  //     id: "hexarate",
  //     name: "HexaRate public rate",
  //     source: "hexarate.paikama.co",
  //     rate: hexarateValue,
  //     fee: null,
  //     updatedAt: hexarate?.data?.timestamp
  //       ? new Date(hexarate.data.timestamp).toISOString()
  //       : new Date().toISOString(),
  //     payout: ["bank"],
  //     availability: "public",
  //     details: {
  //       api: "HexaRate latest public endpoint",
  //       unit: hexarate?.data?.unit ?? null,
  //       timestamp: hexarate?.data?.timestamp ?? null,
  //       statusCode: hexarate?.status_code ?? null,
  //     },
  //   });
  // }

  // MoneyGram
  if (moneygram?.fxRates && Array.isArray(moneygram.fxRates)) {
    console.log(`DEBUG: Processing ${moneygram.fxRates.length} MoneyGram service options`);
    moneygram.fxRates.forEach((option, idx) => {
      const payoutMethods: Array<"bank" | "cash" | "mobile"> = [];
      if (option.serviceOptionCode === "WILL_CALL") payoutMethods.push("cash");
      if (option.serviceOptionCode === "BANK_DEPOSIT") payoutMethods.push("bank");
      if (option.serviceOptionName.toLowerCase().includes("upi") || option.serviceOptionName.toLowerCase().includes("wallet")) {
        payoutMethods.push("mobile");
      }
      if (payoutMethods.length === 0) payoutMethods.push("bank");

      const calculatedRecipientGets = amount * option.fxRate;

      pushQuote({
        id: `moneygram-${option.serviceOptionCode.toLowerCase()}-${idx}`,
        name: `MoneyGram (${option.serviceOptionName})`,
        source: "moneygram.com",
        rate: option.fxRate,
        fee: option.fees ?? 0,
        updatedAt: new Date().toISOString(),
        payout: payoutMethods,
        availability: "public",
        highlight: "Live API",
        details: {
          api: "MoneyGram v1 Retrieve FX Rates",
          serviceOption: option.serviceOptionName,
          calculation: `${amount} × ${option.fxRate} = ${calculatedRecipientGets.toFixed(2)}`,
          fees: option.fees ?? "Check official quote for exact fees",
        },
      });
    });
  } else {
    console.log("DEBUG: MoneyGram API failed or returned no rates. Showing fallback for debugging.");
    // Fallback Mock for debugging (only shows if API fails)
    if (fromCurrency === "USD" && toCurrency === "INR") {
      pushQuote({
        id: "moneygram-fallback",
        name: "MoneyGram (Simulated)",
        source: "moneygram.com",
        rate: 92.2,
        fee: 0,
        updatedAt: new Date().toISOString(),
        payout: ["bank", "cash"],
        availability: "public",
        highlight: "API Unavailable",
        details: {
          note: "This is a fallback because the MoneyGram API call failed or the token expired.",
          calculation: `${amount} × 92.2 = ${(amount * 92.2).toFixed(2)}`,
        },
      });
    }
  }

  // Sort by best recipientGets first
  quotes.sort((a, b) => b.recipientGets - a.recipientGets);

  res.json(quotes);
});

export default router;
