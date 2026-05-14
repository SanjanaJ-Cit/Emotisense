import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { retrieveExamples } from "./dataset.server";

const InputSchema = z.object({
  clientName: z.string().max(120).optional(),
  text: z.string().max(8000).optional(),
  audioTranscript: z.string().max(4000).optional(),
  audioBase64: z.string().max(20_000_000).optional(), // up to ~15MB audio
  audioMimeType: z.string().max(80).optional(),
  imageBase64: z.string().max(8_000_000).optional(), // up to ~6MB image
  imageMimeType: z.string().max(80).optional(),
});

const EmotionSchema = z.object({
  primary_emotion: z.enum([
    "joy", "trust", "anger", "fear", "sadness", "surprise", "disgust", "neutral",
  ]),
  emotion_scores: z.object({
    joy: z.number(), trust: z.number(), anger: z.number(),
    fear: z.number(), sadness: z.number(), surprise: z.number(),
    disgust: z.number(), neutral: z.number(),
  }),
  fusion_confidence: z.number().min(0).max(1),
  intent: z.string(),
  risk_level: z.enum(["low", "medium", "high", "critical"]),
  summary: z.string(),
  modality_breakdown: z.object({
    text: z.string().optional(),
    audio: z.string().optional(),
    image: z.string().optional(),
  }),
  recommendations: z.array(z.object({
    title: z.string(),
    action: z.string(),
    priority: z.enum(["low", "medium", "high"]),
  })).min(2).max(6),
});

const SYSTEM_PROMPT = `You are FlowZint Multimodal Sentiment Fusion AI — an emotionally intelligent system that analyzes a client's state from text, audio (raw recordings or transcripts), and images, then proactively recommends actions to satisfy them BEFORE they act.

You will receive any combination of: text message, raw audio of the client speaking (listen for tone, pace, pauses, sighs, vocal stress), an audio transcript, and an image of the client (face, environment, or context).

Your job:
1. Detect the primary emotion and per-modality nuances.
2. Estimate fusion confidence (0-1) — higher when modalities agree.
3. Infer the client's underlying intent (what they really want).
4. Assign a risk_level: low (happy/neutral), medium (frustration brewing), high (anger/sadness, likely to churn), critical (urgent intervention needed).
5. Recommend 3-5 concrete, prioritized actions a customer success rep should take RIGHT NOW.
6. Briefly explain what each modality contributed.

Be sharp, business-actionable, and empathetic. Never invent details that aren't in the inputs.`;

async function fuseWithGemini(input: z.infer<typeof InputSchema>) {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("LOVABLE_API_KEY is not configured");

  const userParts: Array<Record<string, unknown>> = [];
  const contextLines: string[] = [];

  if (input.text) contextLines.push(`TEXT MESSAGE FROM CLIENT:\n"""${input.text}"""`);
  if (input.audioTranscript) contextLines.push(`AUDIO TRANSCRIPT (with vocal cues if available):\n"""${input.audioTranscript}"""`);
  if (input.audioBase64) contextLines.push(`AUDIO RECORDING: see attached audio — listen for tone, pace, pauses, sighs, vocal stress, and emotional cues.`);
  if (input.imageBase64) contextLines.push(`IMAGE: see attached image — analyze facial expression, body language, and environment.`);

  if (contextLines.length === 0) {
    contextLines.push("No inputs provided. Return neutral emotion with low confidence.");
  }

  // Retrieve grounding examples from the user's dataset library
  const queryText = `${input.text ?? ""} ${input.audioTranscript ?? ""}`.trim();
  const examples = await retrieveExamples(queryText, Boolean(input.imageBase64), 6);
  const usedExampleIds: string[] = [];

  if (examples.length > 0) {
    const fewShot = examples.map((ex, i) => {
      usedExampleIds.push(`#${i + 1}`);
      const parts = [
        `EXAMPLE ${i + 1} (similarity ${ex.score.toFixed(2)}, modality: ${ex.modality}):`,
        ex.text_content ? `  input: "${ex.text_content}"` : null,
        ex.image_url ? `  image: ${ex.image_url}` : null,
        `  emotion: ${ex.label_emotion}`,
        ex.label_intent ? `  intent: ${ex.label_intent}` : null,
        ex.label_recommendation ? `  recommended action: ${ex.label_recommendation}` : null,
      ].filter(Boolean);
      return parts.join("\n");
    }).join("\n\n");

    contextLines.unshift(
      `GROUNDING DATASET — top ${examples.length} most similar past examples from the client team's labeled corpus. Use these to calibrate emotion labels, intent phrasing, and recommended actions to MATCH this team's style and domain. Prefer their labels when patterns clearly match.\n\n${fewShot}`
    );
  }

  userParts.push({ type: "text", text: contextLines.join("\n\n") });

  if (input.imageBase64 && input.imageMimeType) {
    const dataUrl = `data:${input.imageMimeType};base64,${input.imageBase64}`;
    userParts.push({ type: "image_url", image_url: { url: dataUrl } });
  }

  if (input.audioBase64 && input.audioMimeType) {
    // OpenAI-compatible input_audio part. Format is the codec ("wav", "mp3", "webm", "ogg", "m4a").
    const fmt = input.audioMimeType.split("/")[1]?.split(";")[0] || "wav";
    userParts.push({
      type: "input_audio",
      input_audio: { data: input.audioBase64, format: fmt },
    });
  }

  const body = {
    model: "google/gemini-2.5-flash",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userParts },
    ],
    tools: [{
      type: "function",
      function: {
        name: "report_emotion_fusion",
        description: "Return the fused multimodal sentiment analysis.",
        parameters: {
          type: "object",
          properties: {
            primary_emotion: { type: "string", enum: ["joy","trust","anger","fear","sadness","surprise","disgust","neutral"] },
            emotion_scores: {
              type: "object",
              properties: {
                joy: { type: "number" }, trust: { type: "number" }, anger: { type: "number" },
                fear: { type: "number" }, sadness: { type: "number" }, surprise: { type: "number" },
                disgust: { type: "number" }, neutral: { type: "number" },
              },
              required: ["joy","trust","anger","fear","sadness","surprise","disgust","neutral"],
              additionalProperties: false,
            },
            fusion_confidence: { type: "number" },
            intent: { type: "string" },
            risk_level: { type: "string", enum: ["low","medium","high","critical"] },
            summary: { type: "string" },
            modality_breakdown: {
              type: "object",
              properties: {
                text: { type: "string" },
                audio: { type: "string" },
                image: { type: "string" },
              },
              additionalProperties: false,
            },
            recommendations: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  action: { type: "string" },
                  priority: { type: "string", enum: ["low","medium","high"] },
                },
                required: ["title","action","priority"],
                additionalProperties: false,
              },
            },
          },
          required: ["primary_emotion","emotion_scores","fusion_confidence","intent","risk_level","summary","modality_breakdown","recommendations"],
          additionalProperties: false,
        },
      },
    }],
    tool_choice: { type: "function", function: { name: "report_emotion_fusion" } },
  };

  const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (resp.status === 429) throw new Error("Rate limit reached. Please wait a moment and retry.");
  if (resp.status === 402) throw new Error("AI credits exhausted. Add credits in Workspace Settings.");
  if (!resp.ok) {
    const t = await resp.text();
    console.error("AI gateway error:", resp.status, t);
    throw new Error(`AI gateway error (${resp.status})`);
  }

  const json = await resp.json();
  const toolCall = json.choices?.[0]?.message?.tool_calls?.[0];
  if (!toolCall) throw new Error("AI did not return structured output");
  const args = JSON.parse(toolCall.function.arguments);
  return { result: EmotionSchema.parse(args), examplesUsed: examples.length };
}

export const runAnalysis = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }) => {
    const { result, examplesUsed } = await fuseWithGemini(data);

    const { data: row, error } = await supabaseAdmin
      .from("analyses")
      .insert({
        client_name: data.clientName?.trim() || "Anonymous Client",
        text_input: data.text || null,
        audio_transcript: data.audioTranscript || (data.audioBase64 ? "[raw audio file]" : null),
        has_image: Boolean(data.imageBase64),
        primary_emotion: result.primary_emotion,
        emotion_scores: result.emotion_scores,
        fusion_confidence: result.fusion_confidence,
        intent: result.intent,
        risk_level: result.risk_level,
        recommendations: result.recommendations,
        modality_breakdown: result.modality_breakdown,
        summary: result.summary,
      })
      .select()
      .single();

    if (error) {
      console.error("DB insert error:", error);
      throw new Error("Failed to save analysis");
    }

    return { id: row.id, result, examplesUsed };
  });

export const listAnalyses = createServerFn({ method: "GET" })
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("analyses")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) {
      console.error("DB list error:", error);
      return { analyses: [] };
    }
    return { analyses: data ?? [] };
  });
