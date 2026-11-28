import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "./supabase/server";
import { getContentFlags, getExtendedContentFlags } from "./flagsmith.server";
import { getContentCatalog } from "./content-catalog.server";
import {
  isSimulation,
  simulatedReaderEdits,
  simulatedPatches,
  simulatedAdmins,
  simulatedAutonomous,
  setSimulatedAutonomous,
  decideSimulatedPatch,
  setSimulatedRollout,
  simulatedExperiment,
  SIMULATED_ADMIN_EMAIL,
} from "./simulation.server";
import {
  DEFAULT_ROLLOUT_POLICY,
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
    email:
      result && !result.error
        ? (result.data?.claims?.email as string | undefined)
        : undefined,
  };
}

async function isAutonomousEnabled(
  client: ReturnType<typeof createSupabaseServerClient>,
  flagValue: boolean,
) {
  if (flagValue) return true;
  if (!client) return false;
  const { data } = await client
    .from("rollout_settings")
    .select("value")
    .eq("key", "autonomous_mode")
    .maybeSingle();
  return Boolean((data?.value as { enabled?: boolean } | null)?.enabled);
}

async function recordExposure(
  client: NonNullable<ReturnType<typeof createSupabaseServerClient>>,
  editId: string,
  userId: string,
) {
  const admin = adminClient();
  try {
    if (admin) {
      await admin
        .from("content_edit_exposures")
        .upsert(
          { edit_id: editId, user_id: userId },
          { onConflict: "edit_id,user_id", ignoreDuplicates: true },
        );
    } else {
      await client.rpc("record_content_edit_exposure", { p_edit_id: editId });
    }
  } catch {}
}

async function getRolloutOverrides(ids: string[]) {
  const admin = adminClient();
  const map = new Map<string, number>();
  if (!admin || !ids.length) return map;
  const { data, error } = await admin
    .from("content_edit_rollout_overrides")
    .select("edit_id, percent")
    .in("edit_id", ids);
  if (!error)
    for (const row of data ?? []) map.set(row.edit_id as string, Number(row.percent));
  return map;
}

export const getReaderContentEdits = createServerFn({ method: "GET" })
  .validator(validSlug)
  .handler(async ({ data: slug }) => {
    const fallback = {
      edits: [] as ServedEdit[],
      submissions: false,
      version: "",
    };
    if (isSimulation()) {
      const catalog = await getContentCatalog(slug);
      if (!catalog) return fallback;
      return {
        edits: simulatedReaderEdits(slug, catalog.version),
        submissions: true,
        version: catalog.version,
      };
    }
    const { client, userId } = await reader();
    if (!client) return fallback;

    const identity = userId ?? "anonymous-reader";
    const [flags, catalog] = await Promise.all([
      getExtendedContentFlags(identity),
      getContentCatalog(slug),
    ]);
    if (!catalog) return fallback;

    const result = {
      ...fallback,
      submissions: flags.submissions,
      version: catalog.version,
    };
    if (!flags.rollout) return result;

    const { data, error } = await client.rpc("get_live_content_edits", {
      p_lesson_slug: slug,
      p_base_version: catalog.version,
    });
    if (error || !Array.isArray(data) || !data.length) return result;

    const overrides = await getRolloutOverrides(
      data.filter((edit) => edit.status === "trial").map((edit) => edit.id as string),
    );
    const exposures: Promise<unknown>[] = [];
    for (const edit of data) {
      const block = catalog.blocks.find(
        (b) =>
          b.key === edit.block_key &&
          b.original === edit.original &&
          b.kind === edit.kind,
      );
      if (
        !block ||
        (edit.kind === "illustration" && !safeIllustrationUrl(edit.replacement))
      ) {
        continue;
      }

      if (edit.status === "trial") {
        if (!userId) continue;
        const percent =
          overrides.get(edit.id) ??
          rolloutPercent(
            Number(edit.positive ?? 0),
            Number(edit.negative ?? 0),
            flags.policy,
          );
        if (readerBucket(userId, edit.id) >= percent) continue;
      }

      if (userId) exposures.push(recordExposure(client, edit.id, userId));

      result.edits.push({
        id: edit.id,
        blockKey: edit.block_key,
        original: edit.original,
        replacement: edit.replacement,
        kind: edit.kind,
      });
    }
    await Promise.all(exposures);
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
    if (isSimulation()) {
      const catalog = await getContentCatalog(data.lessonSlug);
      const block = catalog?.blocks.find((b) => b.key === data.blockKey);
      if (!catalog || catalog.version !== data.version || !block)
        return { status: "stale" as const };
      return { status: "submitted" as const };
    }
    const { client, userId } = await reader();
    if (!client) return { status: "not-configured" as const };
    if (!userId) return { status: "sign-in" as const };

    const flags = await getExtendedContentFlags(userId);
    if (!flags.submissions) return { status: "disabled" as const };

    const catalog = await getContentCatalog(data.lessonSlug);
    const block = catalog?.blocks.find((b) => b.key === data.blockKey);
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

    const autonomous = await isAutonomousEnabled(client, flags.autonomous);

    const { error } = await client.rpc("submit_content_edit", {
      p_lesson_slug: data.lessonSlug,
      p_base_version: data.version,
      p_block_key: block.key,
      p_kind: block.kind,
      p_original: block.original,
      p_replacement: replacement,
      p_auto_trial: autonomous,
    });

    if (error) return { status: "error" as const };
    return {
      status: autonomous
        ? ("auto-trial" as const)
        : ("submitted" as const),
    };
  });

export const voteOnContentEdit = createServerFn({ method: "POST" })
  .validator((input: { id: string; rating: number }) => {
    validId(input.id);
    if (input.rating !== 1 && input.rating !== -1)
      throw new Error("Invalid rating");
    return input;
  })
  .handler(async ({ data }) => {
    if (isSimulation()) return { status: "saved" as const };
    const { client, userId } = await reader();
    if (!client || !userId) return { status: "sign-in" as const };
    const [flags, autonomousSetting] = await Promise.all([
      getExtendedContentFlags(userId),
      isAutonomousEnabled(client, false),
      // The reader was served this edit, so make sure the exposure exists.
      recordExposure(client, data.id, userId),
    ]);
    if (!flags.rollout) return { status: "disabled" as const };

    const { error } = await client.rpc("vote_content_edit", {
      p_id: data.id,
      p_rating: data.rating,
    });
    if (error) {
      const message = error.message ?? "";
      if (/no longer live/i.test(message))
        return { status: "not-live" as const };
      if (/own contribution/i.test(message))
        return { status: "own-edit" as const };
      return { status: "error" as const };
    }

    if (flags.autonomous || autonomousSetting) {
      await client.rpc("run_autonomous_rollout_cycle", {
        p_min_votes: flags.policy.minimumVotes,
        p_min_helpful: flags.policy.minimumHelpful,
      });
    }
    return { status: "saved" as const };
  });

export const reviewContentEdit = createServerFn({ method: "POST" })
  .validator(
    (input: {
      id: string;
      decision: "trial" | "published" | "paused" | "rejected";
      replacement: string;
    }) => {
      validId(input.id);
      if (
        !["trial", "published", "paused", "rejected"].includes(input.decision) ||
        typeof input.replacement !== "string" ||
        input.replacement.length > 20000
      )
        throw new Error("Invalid review");
      return input;
    },
  )
  .handler(async ({ data }) => {
    if (isSimulation())
      return {
        status: decideSimulatedPatch(data.id, data.decision, data.replacement)
          ? ("reviewed" as const)
          : ("forbidden" as const),
      };
    const { client, userId } = await reader();
    if (!client || !userId) return { status: "sign-in" as const };
    const { data: item } = await client
      .from("content_edits")
      .select("lesson_slug,base_version,block_key,kind")
      .eq("id", data.id)
      .maybeSingle();
    if (!item) return { status: "forbidden" as const };
    if (data.decision === "trial" || data.decision === "published") {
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

export type AdminPatchRow = {
  id: string;
  lesson_slug: string;
  base_version: string;
  block_key: string;
  kind: "paragraph" | "illustration";
  original: string;
  replacement: string;
  status: "submitted" | "trial" | "published" | "paused" | "rejected";
  author_id: string;
  author_name: string;
  created_at: string;
  reviewed_at: string | null;
  positive: number;
  negative: number;
  audience: number;
  /** Manual audience set by an admin, or null when computed from feedback. */
  audienceOverride: number | null;
};

export type AdminAccountRow = {
  email: string;
  added_by: string | null;
  is_top_admin: boolean;
  active: boolean;
  created_at: string;
};

const SIMULATED_FLAGS = {
  submissions: true,
  rollout: true,
  policy: DEFAULT_ROLLOUT_POLICY,
  autonomous: false,
  starsEnabled: true,
  flagsmithConfigured: false,
};

export const getAdminDashboardData = createServerFn({ method: "GET" }).handler(
  async () => {
    if (isSimulation())
      return {
        status: "ready" as const,
        email: SIMULATED_ADMIN_EMAIL as string | null,
        patches: simulatedPatches(SIMULATED_FLAGS.policy),
        admins: simulatedAdmins(),
        autonomous: simulatedAutonomous(),
        flags: SIMULATED_FLAGS,
        simulated: true,
      };
    const { client, userId, email } = await reader();
    if (!client)
      return { status: "not-configured" as const, email: null, patches: [], admins: [], autonomous: false, flags: null };
    if (!userId)
      return { status: "sign-in" as const, email: null, patches: [], admins: [], autonomous: false, flags: null };

    const { data: adminCheck } = await client.rpc("is_admin");
    if (!adminCheck)
      return { status: "forbidden" as const, email: email ?? null, patches: [], admins: [], autonomous: false, flags: null };

    const [flags, patchesResult, adminsResult, settingResult] = await Promise.all([
      getExtendedContentFlags(userId),
      client.rpc("get_admin_content_edits"),
      client
        .from("admin_accounts")
        .select("email, added_by, is_top_admin, active, created_at")
        .eq("active", true)
        .order("is_top_admin", { ascending: false })
        .order("created_at", { ascending: true }),
      client
        .from("rollout_settings")
        .select("value")
        .eq("key", "autonomous_mode")
        .maybeSingle(),
    ]);

    const overrides = await getRolloutOverrides(
      ((patchesResult.data as Array<{ id: string }>) ?? []).map((row) => row.id),
    );

    const autonomousDb = Boolean(
      (settingResult.data?.value as { enabled?: boolean } | null)?.enabled,
    );

    const patches: AdminPatchRow[] = (
      (patchesResult.data as Array<Omit<AdminPatchRow, "audience" | "audienceOverride">>) ?? []
    ).map((row) => {
      const pos = Number(row.positive ?? 0);
      const neg = Number(row.negative ?? 0);
      const audienceOverride = overrides.get(row.id) ?? null;
      const audience =
        row.status === "published"
          ? flags.policy.maxPercent
          : row.status === "trial"
            ? (audienceOverride ?? rolloutPercent(pos, neg, flags.policy))
            : 0;
      return {
        ...row,
        positive: pos,
        negative: neg,
        audience,
        audienceOverride,
      };
    });

    return {
      status: "ready" as const,
      email: email ?? null,
      patches,
      admins: (adminsResult.data ?? []) as AdminAccountRow[],
      autonomous: flags.autonomous || autonomousDb,
      flags,
      simulated: false,
    };
  },
);

export const manageAdminAccount = createServerFn({ method: "POST" })
  .validator((input: { email: string; action: "add" | "remove" }) => {
    const email = input.email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
      throw new Error("Enter a valid email address.");
    if (input.action !== "add" && input.action !== "remove")
      throw new Error("Invalid action.");
    return { email, action: input.action };
  })
  .handler(async ({ data }) => {
    if (isSimulation()) return { status: "saved" as const };
    const { client, userId } = await reader();
    if (!client || !userId) return { status: "sign-in" as const };
    const { error } = await client.rpc("manage_admin_account", {
      p_email: data.email,
      p_action: data.action,
    });
    return { status: error ? ("error" as const) : ("saved" as const) };
  });

export const setAutonomousMode = createServerFn({ method: "POST" })
  .validator((input: { enabled: boolean }) => ({ enabled: Boolean(input.enabled) }))
  .handler(async ({ data }) => {
    if (isSimulation()) {
      setSimulatedAutonomous(data.enabled);
      return { status: "saved" as const };
    }
    const { client, userId } = await reader();
    if (!client || !userId) return { status: "sign-in" as const };
    const { error } = await client.rpc("set_autonomous_mode", {
      p_enabled: data.enabled,
    });
    if (error) return { status: "error" as const };
    if (data.enabled) {
      const flags = await getContentFlags(userId);
      await client.rpc("run_autonomous_rollout_cycle", {
        p_min_votes: flags.policy.minimumVotes,
        p_min_helpful: flags.policy.minimumHelpful,
      });
    }
    return { status: "saved" as const };
  });

export const runAutonomousCycle = createServerFn({ method: "POST" }).handler(
  async () => {
    if (isSimulation())
      return {
        status: "done" as const,
        summary: { promoted_count: 0, paused_count: 0, auto_trialed_count: 0 },
      };
    const { client, userId } = await reader();
    if (!client || !userId) return { status: "sign-in" as const, summary: null };
    const { data: isAdmin } = await client.rpc("is_admin");
    if (!isAdmin) return { status: "forbidden" as const, summary: null };
    const flags = await getExtendedContentFlags(userId);
    const { data, error } = await client.rpc("run_autonomous_rollout_cycle", {
      p_min_votes: flags.policy.minimumVotes,
      p_min_helpful: flags.policy.minimumHelpful,
    });
    if (error || !Array.isArray(data) || !data[0])
      return { status: "error" as const, summary: null };
    return {
      status: "done" as const,
      summary: data[0] as {
        promoted_count: number;
        paused_count: number;
        auto_trialed_count: number;
      },
    };
  },
);

export const setPatchRollout = createServerFn({ method: "POST" })
  .validator((input: { id: string; percent: number | null }) => {
    validId(input.id);
    if (
      input.percent !== null &&
      (typeof input.percent !== "number" ||
        !Number.isFinite(input.percent) ||
        input.percent < 0 ||
        input.percent > 100)
    )
      throw new Error("Invalid percentage");
    return {
      id: input.id,
      percent: input.percent === null ? null : Math.round(input.percent * 100) / 100,
    };
  })
  .handler(async ({ data }) => {
    if (isSimulation())
      return { status: setSimulatedRollout(data.id, data.percent) ? ("saved" as const) : ("error" as const) };
    const { client, userId } = await reader();
    if (!client || !userId) return { status: "sign-in" as const };
    const { data: isAdmin } = await client.rpc("is_admin");
    if (!isAdmin) return { status: "forbidden" as const };
    const admin = adminClient();
    if (!admin) return { status: "not-configured" as const };
    const { error } =
      data.percent === null
        ? await admin.from("content_edit_rollout_overrides").delete().eq("edit_id", data.id)
        : await admin.from("content_edit_rollout_overrides").upsert(
            {
              edit_id: data.id,
              percent: data.percent,
              updated_by: userId,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "edit_id" },
          );
    return { status: error ? ("error" as const) : ("saved" as const) };
  });
/** Track 01 experiment: reader rewrite vs original paragraph, with results from simulated traffic. */
export const getExperimentResults = createServerFn({ method: "GET" }).handler(async () => {
  if (isSimulation()) return { status: "ready" as const, experiment: simulatedExperiment() };
  const { client, userId } = await reader();
  if (!client || !userId) return { status: "sign-in" as const, experiment: null };
  const { data: isAdmin } = await client.rpc("is_admin");
  if (!isAdmin) return { status: "forbidden" as const, experiment: null };
  // Live results are read in the Flagsmith dashboard; this view only shows simulated runs.
  return { status: "not-configured" as const, experiment: null };
});
