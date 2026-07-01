import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.resolve(SCRIPT_DIR, "config.json");
const config = JSON.parse(await readFile(CONFIG_PATH, "utf8"));

const APPLICATION_ID = String(config.applicationId || "");
const USER_ID = String(config.userId || "");
const WIDGET_BOT_TOKEN = String(config.widgetBotToken || "");
const ROBLOX_USER_ID = String(config.robloxUserId || "");
const POLLING_ENABLED = config.pollingEnabled !== false;
const POLL_INTERVAL_MS = Number(config.pollIntervalMs || 90000);
const USERNAME_TEMPLATE = String(config.usernameTemplate || "{{displayName}}");
const DYNAMIC_FIELDS = Array.isArray(config.dynamicFields) ? config.dynamicFields : [];

if (!APPLICATION_ID || !USER_ID || !WIDGET_BOT_TOKEN || !ROBLOX_USER_ID) {
  console.error(`Missing required values in ${CONFIG_PATH}`);
  process.exit(1);
}

let lastSignature = "";

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      "User-Agent": "roblox-widget-updater/1.0",
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Request failed (${response.status}) for ${url}: ${text}`);
  }

  const text = await response.text();
  if (!text.trim()) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

// roproxy.com mirrors Roblox's official subdomains (users.roblox.com -> users.roproxy.com, etc.)
// It exists because Roblox blocks requests from most datacenter/cloud IP ranges; roproxy relays
// them through residential-style exit points. It's an unofficial third-party service with no
// uptime guarantee, so expect occasional 5xx/timeouts unrelated to your own code.
function roproxyUrl(subdomain, pathSegment, params = {}) {
  const url = new URL(`https://${subdomain}.roproxy.com${pathSegment}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function fetchRobloxSnapshot() {
  const userUrl = roproxyUrl("users", `/v1/users/${ROBLOX_USER_ID}`);
  const friendsCountUrl = roproxyUrl("friends", `/v1/users/${ROBLOX_USER_ID}/friends/count`);
  const followersCountUrl = roproxyUrl("friends", `/v1/users/${ROBLOX_USER_ID}/followers/count`);
  const followingCountUrl = roproxyUrl("friends", `/v1/users/${ROBLOX_USER_ID}/followings/count`);
  const avatarUrl = roproxyUrl("thumbnails", "/v1/users/avatar-headshot", {
    userIds: ROBLOX_USER_ID,
    size: "420x420",
    format: "Png",
    isCircular: false,
  });
  const presenceUrl = roproxyUrl("presence", "/v1/presence/users");

  const [user, friendsCount, followersCount, followingCount, avatar] = await Promise.all([
    fetchJson(userUrl),
    fetchJson(friendsCountUrl),
    fetchJson(followersCountUrl),
    fetchJson(followingCountUrl),
    fetchJson(avatarUrl),
  ]);

  // Presence requires an authenticated cookie on official Roblox endpoints; roproxy does not
  // provide that for you, so this will typically fail. We swallow the error and fall back to
  // "Unknown" rather than crashing the whole update.
  let presence = {};
  try {
    presence = await fetchJson(presenceUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userIds: [Number(ROBLOX_USER_ID)] }),
    });
  } catch {
    presence = {};
  }

  return { user, friendsCount, followersCount, followingCount, avatar, presence };
}

function formatJoinYear(isoDate) {
  if (!isoDate) return "Unknown";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "Unknown";
  return String(d.getUTCFullYear());
}

function formatJoinAgo(isoDate) {
  if (!isoDate) return "Unknown";
  const created = new Date(isoDate);
  if (Number.isNaN(created.getTime())) return "Unknown";
  const now = new Date();
  let years = now.getUTCFullYear() - created.getUTCFullYear();
  const monthDelta = now.getUTCMonth() - created.getUTCMonth();
  const dayDelta = now.getUTCDate() - created.getUTCDate();
  if (monthDelta < 0 || (monthDelta === 0 && dayDelta < 0)) years -= 1;
  if (years <= 0) return "Less than 1 year ago";
  if (years === 1) return "1 year ago";
  return `${years} years ago`;
}

const PRESENCE_LABELS = {
  0: "Offline",
  1: "Online",
  2: "In Game",
  3: "In Studio",
  4: "Invisible",
};

function buildContext(snapshot) {
  const user = snapshot.user || {};
  const avatarData = snapshot.avatar?.data?.[0] || {};
  const presenceEntry = snapshot.presence?.userPresences?.[0] || {};

  return {
    robloxUserId: ROBLOX_USER_ID,
    displayName: String(user.displayName || user.name || ROBLOX_USER_ID),
    username: String(user.name || ROBLOX_USER_ID),
    description: String(user.description || ""),
    profileUrl: `https://www.roblox.com/users/${ROBLOX_USER_ID}/profile`,
    avatarUrl: String(avatarData.imageUrl || ""),
    friendsCount: String(Number(snapshot.friendsCount?.count || 0)),
    followersCount: String(Number(snapshot.followersCount?.count || 0)),
    followingCount: String(Number(snapshot.followingCount?.count || 0)),
    joinYear: formatJoinYear(user.created),
    joinAgo: formatJoinAgo(user.created),
    joinIso: String(user.created || ""),
    isBanned: String(Boolean(user.isBanned)),
    presenceStatus: PRESENCE_LABELS[Number(presenceEntry.userPresenceType ?? -1)] || "Unknown",
    lastLocation: String(presenceEntry.lastLocation || ""),
  };
}

function renderTemplate(template, context) {
  return String(template || "").replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key) => {
    return Object.prototype.hasOwnProperty.call(context, key) ? String(context[key] ?? "") : "";
  });
}

function dynamicText(name, value) {
  return { type: 1, name, value: String(value) };
}

function dynamicImage(name, url) {
  return { type: 3, name, value: { url: String(url) } };
}

function buildDynamicFields(context) {
  if (DYNAMIC_FIELDS.length === 0) {
    return [
      dynamicText("friends", context.friendsCount),
      dynamicText("followers", context.followersCount),
      dynamicText("joinyear", context.joinYear),
      dynamicText("joinago", context.joinAgo),
      dynamicImage("avatar", context.avatarUrl),
    ];
  }

  return DYNAMIC_FIELDS
    .filter((field) => field && field.enabled !== false && field.name)
    .map((field) => {
      const variable = field.variable ?? field.template ?? "";
      const rendered = renderTemplate(variable, context);
      const fieldType = Number(field.type || 1);
      return fieldType === 3 ? dynamicImage(field.name, rendered) : dynamicText(field.name, rendered);
    })
    .filter((field) => (field.type === 3 ? Boolean(field.value?.url) : true));
}

function buildWidgetPayload(context) {
  return {
    data: { dynamic: buildDynamicFields(context) },
    username: renderTemplate(USERNAME_TEMPLATE, context),
  };
}

async function patchWidget(payload) {
  const url = `https://discord.com/api/v9/applications/${APPLICATION_ID}/users/${USER_ID}/identities/0/profile`;
  return fetchJson(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bot ${WIDGET_BOT_TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": "DiscordBot",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
}

async function updateWidget() {
  const snapshot = await fetchRobloxSnapshot();
  const context = buildContext(snapshot);
  const payload = buildWidgetPayload(context);
  const signature = JSON.stringify(payload);

  if (signature === lastSignature) {
    console.log(`[${new Date().toISOString()}] No widget change; skipping patch.`);
    return;
  }

  await patchWidget(payload);
  lastSignature = signature;
  console.log(
    `[${new Date().toISOString()}] Widget updated: ${payload.username} | ${context.friendsCount} friends | joined ${context.joinYear}`,
  );
}

async function runLoop() {
  try {
    await updateWidget();
  } catch (error) {
    console.error(`[${new Date().toISOString()}] Widget update failed:`, error);
  }

  if (!POLLING_ENABLED) {
    console.log(`[${new Date().toISOString()}] One-time mode complete; exiting.`);
    return;
  }

  while (true) {
    await sleep(POLL_INTERVAL_MS);
    try {
      await updateWidget();
    } catch (error) {
      console.error(`[${new Date().toISOString()}] Widget update failed:`, error);
    }
  }
}

await runLoop();
