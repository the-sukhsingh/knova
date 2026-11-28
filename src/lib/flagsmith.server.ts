import { createFlagsmithInstance } from "@flagsmith/flagsmith/isomorphic";
import { parseRolloutPolicy } from "./content-rollout";

export async function getContentFlags(userId: string) {
  const fallback = {
    submissions: false,
    rollout: false,
    policy: parseRolloutPolicy(null),
  };
  const key = process.env.FLAGSMITH_SERVER_ENVIRONMENT_KEY;
  if (!key) return fallback;
  try {
    // Request-local instances prevent flags/identities leaking between signed-in readers.
    const client = createFlagsmithInstance();
    await client.init({
      environmentID: key,
      identity: userId,
      cacheFlags: false,
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        fetch(input, { ...init, signal: AbortSignal.timeout(3000) }),
    });
    return {
      submissions: client.hasFeature("community_edit_submission"),
      rollout: client.hasFeature("community_edit_rollout"),
      policy: parseRolloutPolicy(client.getValue("community_edit_policy")),
    };
  } catch {
    return fallback;
  }
}

export async function getExtendedContentFlags(userId: string) {
  const key = process.env.FLAGSMITH_SERVER_ENVIRONMENT_KEY;
  if (!key) {
    return {
      submissions: true,
      rollout: true,
      policy: parseRolloutPolicy(null),
      autonomous: false,
      starsEnabled: true,
      flagsmithConfigured: false,
    };
  }
  try {
    const client = createFlagsmithInstance();
    await client.init({
      environmentID: key,
      identity: userId,
      cacheFlags: false,
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        fetch(input, { ...init, signal: AbortSignal.timeout(3000) }),
    });
    return {
      submissions: client.hasFeature("community_edit_submission"),
      rollout: client.hasFeature("community_edit_rollout"),
      policy: parseRolloutPolicy(client.getValue("community_edit_policy")),
      autonomous: client.hasFeature("autonomous_patch_rollout"),
      starsEnabled: client.hasFeature("chapter_stars_enabled") || true,
      flagsmithConfigured: true,
    };
  } catch {
    return {
      submissions: false,
      rollout: false,
      policy: parseRolloutPolicy(null),
      autonomous: false,
      starsEnabled: true,
      flagsmithConfigured: true,
    };
  }
}
