// Shared by the Node prebuild check and the server-side storage client.
export function b2Settings(endpoint) {
  const region = endpoint?.trim().match(
    /^(?:https:\/\/)?s3\.([a-z0-9-]+)\.backblazeb2\.com\/?$/,
  )?.[1];
  if (!region) return null;
  return { region, endpoint: `https://s3.${region}.backblazeb2.com` };
}

export function siteOrigin(explicit, productionHost) {
  return explicit?.trim() || (productionHost ? `https://${productionHost}` : "");
}
