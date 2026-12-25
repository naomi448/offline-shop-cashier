// VisionPsy2-850M via QVAC SDK 0.27.0 (pinned exactly in package.json).
// Loaded lazily so demo mode and tests run without the SDK installed.
export const PROMPT = `Read this small shop order note. It may be written in English with prices in US dollars, or in Indonesian with prices in rupiah.
Extract every item with its quantity, unit price and subtotal, plus the total, cash paid and change.
Rules:
- Item names EXACTLY as written, complete and never shortened: write "Instant Noodles Soto", never just "Noodles". Names WITHOUT the quantity: write "Iced Tea", never "2x Iced Tea".
- Money as plain numbers. Dollars: $0.35 is 0.35, 35c is 0.35, 85c is 0.85, $2.05 is 2.05, 95c is 0.95. Never output 35 for 35c.
- Rupiah in full: 5rb or 5k is 5000, 12rb is 12000, 1rb is 1000, 28rb is 28000, 30rb is 30000, 2rb is 2000. Never output 5 for 5rb.
- If a quantity or price is crossed out and corrected, use the corrected value and set uncertain true for that item.
- If cash or change is not written, use null. Set uncertain true if any value is hard to read.
Reply with JSON only, matching the schema.`;

export const SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          qty: { type: "integer" },
          unit_price: { type: "number" },
          subtotal: { type: "number" },
          uncertain: { type: "boolean" },
        },
        required: ["name", "qty", "unit_price", "subtotal", "uncertain"],
        additionalProperties: false,
      },
    },
    total: { type: "number" },
    cash: { type: ["number", "null"] },
    change: { type: ["number", "null"] },
    uncertain: { type: "boolean" },
  },
  required: ["items", "total", "cash", "change", "uncertain"],
  additionalProperties: false,
};

let modelPromise = null;
async function loadModel(onProgress) {
  if (!modelPromise) {
    modelPromise = (async () => {
      const sdk = await import("@qvac/sdk");
      const modelId = await sdk.loadModel({
        modelSrc: sdk.VISIONPSY2_850M_MULTIMODAL_Q4_K_M,
        modelConfig: {
          ctxSize: 4096,
          projectionModelSrc: sdk.MMPROJ_VISIONPSY2_850M_MULTIMODAL_Q8_0,
        },
        onProgress,
      });
      return { sdk, modelId };
    })();
  }
  return modelPromise;
}

/** Extract one note image file (path on disk) with VisionPsy2 on-device. */
export async function extractNote(image, onProgress) {
  const { sdk, modelId } = await loadModel(onProgress);
  const run = sdk.completion({
    modelId,
    history: [{
      role: "user",
      content: [
        { type: "media", path: image },
        { type: "text", text: PROMPT },
      ],
    }],
    stream: true,
    generationParams: { temperature: 0, repeatPenalty: 1, reasoningBudget: 0, predict: 512 },
    responseFormat: { type: "json_schema", jsonSchema: { name: "note", schema: SCHEMA } },
  });
  let text = "";
  if (run.events) {
    for await (const ev of run.events) if (ev.type === "contentDelta") text += ev.text;
  } else if (run.tokenStream) {
    for await (const tok of run.tokenStream) text += tok;
  }
  const final = run.final ? await run.final.catch(() => null) : null;
  if (!text && final?.contentText) text = final.contentText;
  return text;
}
