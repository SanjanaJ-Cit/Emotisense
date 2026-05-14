import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { tokenize } from "./dataset.server";

const ExampleSchema = z.object({
  dataset_name: z.string().max(80).optional(),
  modality: z.enum(["text", "audio", "image", "multimodal"]),
  text_content: z.string().max(4000).optional(),
  image_base64: z.string().max(8_000_000).optional(),
  image_mime: z.string().max(80).optional(),
  label_emotion: z.string().min(1).max(40),
  label_intent: z.string().max(300).optional(),
  label_recommendation: z.string().max(600).optional(),
});

export const addDatasetExample = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ExampleSchema.parse(input))
  .handler(async ({ data }) => {
    let imageUrl: string | null = null;

    if (data.image_base64 && data.image_mime) {
      const ext = (data.image_mime.split("/")[1] || "png").replace(/[^a-z0-9]/gi, "");
      const path = `${crypto.randomUUID()}.${ext}`;
      const buf = Uint8Array.from(atob(data.image_base64), (c) => c.charCodeAt(0));
      const { error: upErr } = await supabaseAdmin.storage
        .from("datasets")
        .upload(path, buf, { contentType: data.image_mime, upsert: false });
      if (upErr) throw new Error(`Upload failed: ${upErr.message}`);
      const { data: pub } = supabaseAdmin.storage.from("datasets").getPublicUrl(path);
      imageUrl = pub.publicUrl;
    }

    const tokens = tokenize(`${data.text_content ?? ""} ${data.label_intent ?? ""}`);

    const { data: row, error } = await supabaseAdmin
      .from("dataset_examples")
      .insert({
        dataset_name: data.dataset_name?.trim() || "default",
        modality: data.modality,
        text_content: data.text_content || null,
        image_url: imageUrl,
        label_emotion: data.label_emotion.toLowerCase().trim(),
        label_intent: data.label_intent || null,
        label_recommendation: data.label_recommendation || null,
        tokens,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { example: row };
  });

const BulkSchema = z.object({
  dataset_name: z.string().max(80).optional(),
  examples: z.array(z.object({
    text: z.string().max(4000),
    emotion: z.string().min(1).max(40),
    intent: z.string().max(300).optional(),
    recommendation: z.string().max(600).optional(),
  })).min(1).max(500),
});

export const bulkAddExamples = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => BulkSchema.parse(input))
  .handler(async ({ data }) => {
    const rows = data.examples.map((e) => ({
      dataset_name: data.dataset_name?.trim() || "default",
      modality: "text" as const,
      text_content: e.text,
      label_emotion: e.emotion.toLowerCase().trim(),
      label_intent: e.intent || null,
      label_recommendation: e.recommendation || null,
      tokens: tokenize(`${e.text} ${e.intent ?? ""}`),
    }));
    const { error, count } = await supabaseAdmin
      .from("dataset_examples")
      .insert(rows, { count: "exact" });
    if (error) throw new Error(error.message);
    return { inserted: count ?? rows.length };
  });

export const listDatasetExamples = createServerFn({ method: "GET" })
  .handler(async () => {
    const { data, error } = await supabaseAdmin
      .from("dataset_examples")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) return { examples: [] };
    return { examples: data ?? [] };
  });

export const deleteDatasetExample = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { data: row } = await supabaseAdmin
      .from("dataset_examples")
      .select("image_url")
      .eq("id", data.id)
      .single();
    if (row?.image_url) {
      const path = row.image_url.split("/datasets/")[1];
      if (path) await supabaseAdmin.storage.from("datasets").remove([path]);
    }
    const { error } = await supabaseAdmin.from("dataset_examples").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
