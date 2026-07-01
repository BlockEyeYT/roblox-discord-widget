let wpRequire = webpackChunkdiscord_developers.push([[Symbol()], {}, r => r]);
webpackChunkdiscord_developers.pop();

let UserStore = Object.values(wpRequire.c).find(x => x?.exports?.A?.__proto__?.getCurrentUser).exports.A;
let FluxDispatcher = Object.values(wpRequire.c).find(x => x?.exports?.A?.__proto__?.flushWaitQueue).exports.A;
let api = Object.values(wpRequire.c).find(x => x?.exports?.Bo?.get).exports.Bo;
let globalCopy = navigator.userAgent.includes("Firefox") ? navigator.clipboard.writeText.bind(navigator.clipboard) : copy;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let _mods = wpRequire.c;
let findByProps = (...props) => {
  for (let mod of Object.values(_mods)) {
    try {
      if (!mod.exports || mod.exports === window) continue;
      if (props.every(prop => mod.exports?.[prop])) return mod.exports;
      for (let key in mod.exports) {
        if (props.every(prop => mod.exports?.[key]?.[prop]) && mod.exports[key][Symbol.toStringTag] !== "IntlMessagesProxy") {
          return mod.exports[key];
        }
      }
    } catch { }
  }
};

function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

const appName = "Brot's Roblox Stats";
const widgetName = "Brot's Roblox Stats";
const userId = UserStore.getCurrentUser().id;

console.log("[Roblox Widget Creator] Creating a new app... Please solve the captcha if prompted.");
const appRes = await api.post({ url: "/applications", body: { name: appName, description: "", team_id: null } });
FluxDispatcher.dispatch({ type: "APPLICATION_CREATE_SUCCESS", application: appRes.body });
const appId = appRes.body.id;

console.log("[Roblox Widget Creator] Attempting to set an app icon (optional, will skip on failure)...");
let iconSet = false;
try {
  const iconResponse = await fetch("https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Roblox_logo.svg/512px-Roblox_logo.svg.png");
  if (iconResponse.ok) {
    const iconBlob = await iconResponse.blob();
    const iconBuffer = await iconBlob.arrayBuffer();
    const iconBase64 = bufferToBase64(iconBuffer);
    const iconDataUri = `data:${iconBlob.type || "image/png"};base64,${iconBase64}`;
    await api.patch({ url: `/applications/${appId}`, body: { name: appName, icon: iconDataUri } });
    iconSet = true;
  }
} catch (error) {
  console.warn("[Roblox Widget Creator] Icon fetch/upload failed, skipping. You can set one manually later.", error);
}

console.log("[Roblox Widget Creator] Enabling Social SDK...");
await api.post({
  url: `/applications/${appId}/social-sdk/enable`,
  body: {
    name: appName,
    business_email: "example@example.com",
    game_or_studio_name: appName,
    game_or_studio_url: "",
    email_updates_consent: false,
    country_or_region: "United States",
    title_role: "Founder",
    target_platforms: [],
    form_type: "Dev Solutions",
    sfdc_leadsource: "Dev Portal",
    utm_campaign: "SDK Enable Form"
  }
});

console.log("[Roblox Widget Creator] Creating a new widget...");
const configRes = await api.post({ url: `/applications/${appId}/widget-configs`, body: { display_name: widgetName } });
const configId = configRes.body.config_id;

await api.patch({
  url: `/applications/${appId}/widget-configs/${configId}`,
  body: {
    surfaces: {
      widget_top: {
        layout: "widget_top_hero",
        components: {
          title: {
            fields: {
              text: {
                value_type: "data",
                presentation_type: "text",
                value: "username",
                fallback: { value_type: "custom_string", presentation_type: "text", value: "N/A" }
              }
            }
          },
          subtitle_1: {
            fields: {
              text: {
                value_type: "data",
                presentation_type: "text",
                value: "joinago",
                fallback: { value_type: "custom_string", presentation_type: "text", value: "Unknown" }
              },
              label: { value_type: "custom_string", presentation_type: "text", value: "Joined" }
            }
          },
          subtitle_2: {
            fields: {
              text: {
                value_type: "data",
                presentation_type: "text",
                value: "followers",
                fallback: { value_type: "custom_string", presentation_type: "text", value: "0" }
              },
              label: { value_type: "custom_string", presentation_type: "text", value: "Followers" }
            }
          },
          subtitle_3: {
            fields: {
              text: {
                value_type: "data",
                presentation_type: "text",
                value: "joinyear",
                fallback: { value_type: "custom_string", presentation_type: "text", value: "2026" }
              },
              label: { value_type: "custom_string", presentation_type: "text", value: "Member Since" }
            }
          },
          hero_image: {
            fields: {
              image: { value_type: "data", presentation_type: "image", value: "avatar" }
            }
          }
        }
      },
      widget_bottom: {
        layout: "widget_bottom_stats",
        components: {
          stat_1: {
            fields: {
              value: { value_type: "data", presentation_type: "text", value: "friends", fallback: { value_type: "custom_string", presentation_type: "text", value: "0" } },
              label: { value_type: "custom_string", presentation_type: "text", value: "Friends" }
            }
          },
          stat_2: {
            fields: {
              value: { value_type: "data", presentation_type: "text", value: "followers", fallback: { value_type: "custom_string", presentation_type: "text", value: "0" } },
              label: { value_type: "custom_string", presentation_type: "text", value: "Followers" }
            }
          },
          stat_3: {
            fields: {
              value: { value_type: "data", presentation_type: "text", value: "following", fallback: { value_type: "custom_string", presentation_type: "text", value: "0" } },
              label: { value_type: "custom_string", presentation_type: "text", value: "Following" }
            }
          },
          stat_4: {
            fields: {
              value: { value_type: "data", presentation_type: "text", value: "joinyear", fallback: { value_type: "custom_string", presentation_type: "text", value: "2026" } },
              label: { value_type: "custom_string", presentation_type: "text", value: "Member Since" }
            }
          },
          stat_5: {
            fields: {
              value: { value_type: "data", presentation_type: "text", value: "joinago", fallback: { value_type: "custom_string", presentation_type: "text", value: "Unknown" } },
              label: { value_type: "custom_string", presentation_type: "text", value: "Joined" }
            }
          },
          stat_6: {
            fields: {
              value: { value_type: "data", presentation_type: "text", value: "username", fallback: { value_type: "custom_string", presentation_type: "text", value: "N/A" } },
              label: { value_type: "custom_string", presentation_type: "text", value: "Username" }
            }
          }
        }
      },
      add_widget_preview: {
        layout: "add_widget_preview_hero",
        components: {
          hero_image: {
            fields: { image: { presentation_type: "image", value_type: "data", value: "avatar" } }
          }
        }
      }
    }
  }
});

await api.post({ url: `/applications/${appId}/widget-configs/${configId}/publish`, body: { application_id: appId } });

console.log("[Roblox Widget Creator] Adding the widget to your profile...");
let widgetAddedToProfile = false;

try {
  await api.patch({ url: `/applications/${appId}`, body: { redirect_uris: ["https://discord.com"] } });
  await api.post({ url: `/oauth2/authorize?client_id=${appId}&response_type=token&scope=sdk.social_layer_presence`, body: { authorize: true } });
  const profileRes = await api.get({ url: `/users/${userId}/profile` });
  const existingWidgets = profileRes.body.widgets || [];
  existingWidgets.unshift({ data: { type: "application", application_id: appId } });
  await api.put({ url: `/users/@me/widgets`, body: { widgets: existingWidgets } });
  widgetAddedToProfile = true;
} catch (error) {
  console.warn("[Roblox Widget Creator] Failed to add the widget to your profile automatically. You may need to add it manually.");
  console.warn(error);
}

console.log("[Roblox Widget Creator] Getting the bot token... Please solve 2FA if Discord asks.");
const botTokenRes = await api.post({ url: `/applications/${appId}/bot/reset` });
const botToken = botTokenRes.body.token;

const starterConfig = {
  applicationId: appId,
  userId,
  widgetBotToken: botToken,
  robloxUserId: "YOUR_ROBLOX_USER_ID",
  pollingEnabled: true,
  pollIntervalMs: 300000,
  usernameTemplate: "{{displayName}}",
  dynamicFields: [
    { name: "friends", variable: "{{friendsCount}}" },
    { name: "followers", variable: "{{followersCount}}" },
    { name: "following", variable: "{{followingCount}}" },
    { name: "joinyear", variable: "{{joinYear}}" },
    { name: "joinago", variable: "{{joinAgo}}" },
    { name: "avatar", type: 3, variable: "{{avatarUrl}}" }
  ]
};

await globalCopy(JSON.stringify(starterConfig, null, 2));

console.log("[Roblox Widget Creator] Widget created and published.");
console.log("[Roblox Widget Creator] A starter config.json was copied to your clipboard.");
console.log("[Roblox Widget Creator] Replace YOUR_ROBLOX_USER_ID, then run node index.mjs.");
if (!iconSet) {
  console.log("[Roblox Widget Creator] App icon was not set — you can upload one manually in the app's General Information tab.");
}
if (!widgetAddedToProfile) {
  console.log("[Roblox Widget Creator] If the widget is not on your profile yet, add it manually after the page opens.");
}
console.log(`[Roblox Widget Creator] App ID: ${appId}`);
console.log(`[Roblox Widget Creator] User ID: ${userId}`);
console.log("[Roblox Widget Creator] Opening widget editor...");

findByProps("getAll").getAll().find(entry => entry.getName() === "ApexExperimentStore").createOverride("2026-03-widget-config-editor", 1);
document.querySelector(`a[href="/developers/applications/${appId}"]`)?.click();
await sleep(300);
history.pushState({}, "", `/developers/applications/${appId}/widget`);
window.dispatchEvent(new PopStateEvent("popstate"));