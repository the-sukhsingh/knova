import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "./supabase/server";
import { getContentFlags } from "./flagsmith.server";
import { getContentCatalog } from "./content-catalog.server";
import {
  readerBucket,
  rolloutPercent,
  replaceQuote,
  safeIllustrationUrl,
  type ServedEdit,
} from "./content-rollout";

function adminClient() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  return url && key
    ? createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;
}
const validSlug = (slug: string) => {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(slug))
    throw new Error("Invalid lesson");
  return slug;
};
const validId = (id: string) => {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id))
    throw new Error("Invalid edit");
  return id;
};
async function reader() {
  setResponseHeader("Cache-Control", "private, no-store");
  const client = createSupabaseServerClient();
  const result = client && (await client.auth.getClaims());
  return {
    client,
    userId: result && !result.error ? result.data?.claims?.sub : undefined,
  };
}

export const getReaderContentEdits = createServerFn({ method: "GET" })
  .validator(validSlug)
  .handler(async ({ data: slug }) => {
    const fallback = {
      edits: [] as ServedEdit[],
      submissions: false,
      version: "",
    };
    const { userId } = await reader();
    const admin = adminClient();
    if (!userId || !admin) return fallback;
    const [flags, catalog] = await Promise.all([
      getContentFlags(userId),
      getContentCatalog(slug),
    ]);
    if (!catalog) return fallback;
    const result = {
      ...fallback,
      submissions: flags.submissions,
      version: catalog.version,
    };
    if (!flags.rollout) return result;
    const { data, error } = await admin
      .from("content_edits")
      .select(
        "id,block_key,original,replacement,kind,status,author_id,reviewed_by",
      )
      .eq("lesson_slug", slug)
      .eq("base_version", catalog.version)
      .in("status", ["trial", "published"])
      .limit(100);
    if (error || !data?.length) return result;
    const { data: counts, error: countError } = await admin.rpc(
      "content_edit_counts",
      { p_ids: data.map((edit) => edit.id) },
    );
    if (countError) return result;
    for (const edit of data) {
      const block = catalog.blocks.find(
        (block) =>
          block.key === edit.block_key &&
          block.original === edit.original &&
          block.kind === edit.kind,
      );
      if (
        !block ||
        (edit.kind === "illustration" && !safeIllustrationUrl(edit.replacement))
      )
        continue;
      const votes = counts?.find(
        (row: { edit_id: string }) => row.edit_id === edit.id,
      );
      const percent = rolloutPercent(
        Number(votes?.positive ?? 0),
        Number(votes?.negative ?? 0),
        flags.policy,
      );
      if (readerBucket(userId, edit.id) >= percent) continue;
      const { error: exposureError } = await admin
        .from("content_edit_exposures")
        .upsert(
          { edit_id: edit.id, user_id: userId },
          { onConflict: "edit_id,user_id", ignoreDuplicates: true },
        );
      if (!exposureError)
        result.edits.push({
          id: edit.id,
          blockKey: edit.block_key,
          original: edit.original,
          replacement: edit.replacement,
          kind: edit.kind,
        });
    }
    return result;
  });

type Suggestion = {
  lessonSlug: string;
  version: string;
  blockKey: string;
  quote: string;
  replacement: string;
};
export const submitContentEdit = createServerFn({ method: "POST" })
  .validator((input: Suggestion) => {
    validSlug(input.lessonSlug);
    if (
      typeof input.version !== "string" ||
      input.version.length > 100 ||
      typeof input.blockKey !== "string" ||
      input.blockKey.length > 100 ||
      typeof input.quote !== "string" ||
      input.quote.length > 20000 ||
      typeof input.replacement !== "string" ||
      input.replacement.trim().length < 1 ||
      input.replacement.length > 5000
    )
      throw new Error("Invalid suggestion");
    return input;
  })
  .handler(async ({ data }) => {
    const { userId } = await reader();
    const admin = adminClient();
    if (!admin) return { status: "not-configured" as const };
    if (!userId) return { status: "sign-in" as const };
    const flags = await getContentFlags(userId);
    if (!flags.submissions) return { status: "disabled" as const };
    const catalog = await getContentCatalog(data.lessonSlug);
    const block = catalog?.blocks.find((block) => block.key === data.blockKey);
    if (!catalog || catalog.version !== data.version || !block)
      return { status: "stale" as const };
    let replacement: string;
    try {
      replacement =
        block.kind === "illustration"
          ? (safeIllustrationUrl(data.replacement) ?? "")
          : replaceQuote(block.original, data.quote, data.replacement);
    } catch {
      return { status: "invalid" as const };
    }
    if (!replacement || replacement.length > 20000)
      return { status: "invalid" as const };
    const { error } = await admin
      .from("content_edits")
      .insert({
        lesson_slug: data.lessonSlug,
        base_version: data.version,
        block_key: block.key,
        kind: block.kind,
        original: block.original,
        replacement,
        author_id: userId,
      });
    return { status: error ? ("error" as const) : ("submitted" as const) };
  });

export const voteOnContentEdit = createServerFn({ method: "POST" })
  .validator((input: { id: string; rating: number }) => {
    validId(input.id);
    if (input.rating !== 1 && input.rating !== -1)
      throw new Error("Invalid rating");
    return input;
  })
  .handler(async ({ data }) => {
    const { client, userId } = await reader();
    if (!client || !userId) return { status: "sign-in" as const };
    if (!(await getContentFlags(userId)).rollout)
      return { status: "disabled" as const };
    const { error } = await client.rpc("vote_content_edit", {
      p_id: data.id,
      p_rating: data.rating,
    });
    return { status: error ? ("error" as const) : ("saved" as const) };
  });

export const getContentEditQueue = createServerFn({ method: "GET" }).handler(
  async () => {
    const { client, userId } = await reader();
    if (!client) return { status: "not-configured" as const, edits: [] };
    if (!userId) return { status: "sign-in" as const, edits: [] };
    const { data: reviewer } = await client.rpc("is_reviewer");
    if (!reviewer) return { status: "forbidden" as const, edits: [] };
    const { data, error } = await client
      .from("content_edits")
      .select(
        "id,lesson_slug,base_version,block_key,kind,original,replacement,status,created_at",
      )
      .neq("author_id", userId)
      .in("status", ["submitted", "trial", "published", "paused"])
      .order("created_at")
      .limit(100);
    const admin = adminClient();
    const [flags, counts] = await Promise.all([
      getContentFlags(userId),
      admin && data?.length
        ? admin.rpc("content_edit_counts", {
            p_ids: data.map((item) => item.id),
          })
        : Promise.resolve({ data: [], error: null }),
    ]);
    return {
      status: error ? ("error" as const) : ("ready" as const),
      edits: (data ?? []).map((item) => {
        const votes = counts?.data?.find(
          (row: { edit_id: string }) => row.edit_id === item.id,
        );
        return {
          ...item,
          positive: Number(votes?.positive ?? 0),
          negative: Number(votes?.negative ?? 0),
          audience: rolloutPercent(
            Number(votes?.positive ?? 0),
            Number(votes?.negative ?? 0),
            flags.policy,
          ),
          countsAvailable: Boolean(admin && !counts?.error),
          rolloutEnabled: flags.rollout,
        };
      }),
    };
  },
);

export const reviewContentEdit = createServerFn({ method: "POST" })
  .validator(
    (input: {
      id: string;
      decision: "trial" | "paused" | "rejected";
      replacement: string;
    }) => {
      validId(input.id);
      if (
        !["trial", "paused", "rejected"].includes(input.decision) ||
        typeof input.replacement !== "string" ||
        input.replacement.length > 20000
      )
        throw new Error("Invalid review");
      return input;
    },
  )
  .handler(async ({ data }) => {
    const { client, userId } = await reader();
    if (!client || !userId) return { status: "sign-in" as const };
    const { data: item } = await client
      .from("content_edits")
      .select("lesson_slug,base_version,block_key,kind")
      .eq("id", data.id)
      .maybeSingle();
    if (!item) return { status: "forbidden" as const };
    if (data.decision === "trial") {
      const catalog = await getContentCatalog(item.lesson_slug);
      if (
        !catalog ||
        catalog.version !== item.base_version ||
        !catalog.blocks.some((block) => block.key === item.block_key)
      )
        return { status: "stale" as const };
      if (
        item.kind === "illustration" &&
        !safeIllustrationUrl(data.replacement)
      )
        return { status: "invalid" as const };
    }
    const { error } = await client.rpc("review_content_edit", {
      p_id: data.id,
      p_decision: data.decision,
      p_replacement: data.replacement,
    });
    return { status: error ? ("error" as const) : ("reviewed" as const) };
  });
