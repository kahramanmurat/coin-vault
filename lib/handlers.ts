import Anthropic from '@anthropic-ai/sdk';
import {
  escalationOrder,
  tierThreshold,
  tierToModel,
  type Tier,
} from './models';

const IDENTIFY_SYSTEM_PROMPT = `You are an expert numismatist (coin specialist).

You will be shown a single photograph of a coin. Identify it as precisely as possible
and return ONLY a JSON object matching this exact schema (no prose, no markdown fences):

{
  "name": string,
  "country": string,
  "countryCode": string,
  "year": number | null,
  "mintMark": string | null,
  "denomination": string,
  "metal": "Gold" | "Silver" | "Copper" | "Bronze" | "Nickel",
  "rarity": "Common" | "Uncommon" | "Scarce" | "Rare" | "Legendary",
  "monogram": string,
  "confidence": number,
  "notes": string
}

Rules:
- If the image clearly is not a coin, set confidence to 0 and put a one-sentence reason in notes.
- Never invent a year, mint mark, or denomination. If unreadable, use null/empty string.

Confidence calibration (be CONSERVATIVE):
- 0.95-1.00: You can clearly read the date AND mint mark AND verify the design.
- 0.80-0.94: You know the exact coin type and year, but date/mint mark is partly obscured.
- 0.60-0.79: You recognize the type and country, but year/variety is uncertain.
- 0.30-0.59: You can guess the broad category but not the specific issue.
- 0.00-0.29: Image is blurry/cropped/poor or you don't recognize the design.

A wrong identification with high confidence is far worse than a correct one with moderate
confidence — the system uses confidence to decide whether to escalate to a stronger model.

Output JSON only. No code fences. No commentary.`;

const PRICE_SYSTEM_PROMPT = `You are a coin pricing specialist. Given a coin's identification
details, return a CURRENT USD market value range for typical retail conditions.

Return ONLY a JSON object:

{
  "valueLow": number,
  "valueHigh": number,
  "currency": "USD",
  "grade": string,
  "marketContext": string,
  "lastKnownDate": string
}

Rules:
- If you genuinely don't know, set both values to 0 and explain in marketContext.
- Be honest about uncertainty.
- Output JSON only.`;

type MediaType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif';

function getEnv() {
  const key = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6';
  if (!key || key.startsWith('sk-ant-replace')) {
    throw new Error('ANTHROPIC_API_KEY is not set');
  }
  return { apiKey: key, defaultModel: model };
}

function stripFences(text: string) {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '');
}

async function identifyOnce(
  client: Anthropic,
  model: string,
  imageBase64: string,
  mediaType: MediaType,
) {
  const response = await client.messages.create({
    model,
    max_tokens: 600,
    system: [
      {
        type: 'text',
        text: IDENTIFY_SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: imageBase64,
            },
          },
          { type: 'text', text: 'Identify this coin. Return JSON only.' },
        ],
      },
    ],
  });
  const textBlock = response.content.find(
    (b): b is Extract<typeof b, { type: 'text' }> => b.type === 'text',
  );
  if (!textBlock) throw new Error('Model returned no text');
  return {
    parsed: JSON.parse(stripFences(textBlock.text)),
    usage: response.usage,
    model: response.model,
  };
}

export type IdentifyInput = {
  imageBase64?: string;
  mediaType?: string;
  tier?: Tier;
  autoEscalate?: boolean;
};

export type HandlerResult =
  | { ok: true; status: number; body: any }
  | { ok: false; status: number; body: { error: string; raw?: string } };

export async function handleIdentify(
  input: IdentifyInput,
): Promise<HandlerResult> {
  let env;
  try {
    env = getEnv();
  } catch (err) {
    return { ok: false, status: 500, body: { error: (err as Error).message } };
  }
  const imageBase64 = input.imageBase64?.replace(/^data:[^;]+;base64,/, '');
  const mediaType = (input.mediaType ?? 'image/jpeg') as MediaType;
  if (!imageBase64) {
    return {
      ok: false,
      status: 400,
      body: { error: 'imageBase64 is required' },
    };
  }
  const startTier: Tier = input.tier ?? 'quick';
  const autoEscalate = input.autoEscalate !== false;
  const tiersToTry = autoEscalate
    ? escalationOrder.slice(escalationOrder.indexOf(startTier))
    : [startTier];

  const client = new Anthropic({ apiKey: env.apiKey });
  const attempts: Array<{ tier: Tier; model: string; confidence: number }> = [];
  let lastResult: any = null;
  let lastErr: any = null;

  for (const tier of tiersToTry) {
    try {
      const out = await identifyOnce(
        client,
        tierToModel[tier],
        imageBase64,
        mediaType,
      );
      const conf = Number(out.parsed?.confidence) || 0;
      attempts.push({ tier, model: out.model, confidence: conf });
      lastResult = out;
      if (conf >= tierThreshold[tier]) break;
    } catch (err) {
      lastErr = err;
    }
  }

  if (!lastResult) {
    const e = lastErr as { status?: number; message?: string };
    return {
      ok: false,
      status: e?.status ?? 500,
      body: { error: e?.message ?? 'Identification failed' },
    };
  }

  return {
    ok: true,
    status: 200,
    body: {
      coin: lastResult.parsed,
      usage: lastResult.usage,
      model: lastResult.model,
      tier: attempts.at(-1)?.tier,
      attempts,
    },
  };
}

export type PriceInput = {
  name?: string;
  country?: string;
  year?: number | null;
  mintMark?: string | null;
  metal?: string;
  denomination?: string;
};

export async function handlePrice(input: PriceInput): Promise<HandlerResult> {
  let env;
  try {
    env = getEnv();
  } catch (err) {
    return { ok: false, status: 500, body: { error: (err as Error).message } };
  }
  if (!input.name) {
    return { ok: false, status: 400, body: { error: 'name is required' } };
  }
  const userPrompt = `Coin to price:
Name: ${input.name}
Country: ${input.country ?? 'Unknown'}
Year: ${input.year ?? 'Unknown'}
Mint mark: ${input.mintMark ?? 'None visible'}
Metal: ${input.metal ?? 'Unknown'}
Denomination: ${input.denomination ?? 'Unknown'}

Return current USD market value JSON.`;

  const client = new Anthropic({ apiKey: env.apiKey });
  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 400,
      system: [
        {
          type: 'text',
          text: PRICE_SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [{ role: 'user', content: userPrompt }],
    });
    const textBlock = response.content.find(
      (b): b is Extract<typeof b, { type: 'text' }> => b.type === 'text',
    );
    if (!textBlock) {
      return {
        ok: false,
        status: 502,
        body: { error: 'Model returned no text' },
      };
    }
    const cleaned = stripFences(textBlock.text);
    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return {
        ok: false,
        status: 502,
        body: { error: 'Model returned non-JSON', raw: cleaned },
      };
    }
    return {
      ok: true,
      status: 200,
      body: { pricing: parsed, usage: response.usage, model: response.model },
    };
  } catch (err) {
    const e = err as { status?: number; message?: string };
    return {
      ok: false,
      status: e?.status ?? 500,
      body: { error: e?.message ?? 'Anthropic request failed' },
    };
  }
}
