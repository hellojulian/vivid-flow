export const RELEASE_VERSION = '0.1.2';
export const RELEASE_BUILD = '20261207-notarized';
export const DOWNLOAD_URL = `https://github.com/hellojulian/vivid-flow/releases/download/v${RELEASE_VERSION}/vivid-flow-${RELEASE_VERSION}-universal.dmg?build=${RELEASE_BUILD}`;
export function updateDownloadLinks(text) {
  return text.replace(/https:\/\/github\.com\/hellojulian\/vivid-flow\/releases\/download\/[^\s"'`<>\\]+?\.dmg(?:\?[^\s"'`<>\\]*)?/g, DOWNLOAD_URL);
}
// Framer's filenames describe the upstream modules, so copied modules need a
// release query when we patch their links. Refresh the whole import graph.
export function versionRuntimeLinks(text) {
  return text.replace(/(["'`])((?:\/vivid-flow\/assets\/|\.\/)[^\s"'`<>]*?\.mjs(?:\?[^\s"'`<>]*)?)\1/g, (_match, quote, url) => {
    const separator = url.indexOf('?');
    const pathname = separator < 0 ? url : url.slice(0, separator);
    const query = new URLSearchParams(separator < 0 ? '' : url.slice(separator + 1));
    query.set('build', RELEASE_BUILD);
    return quote + pathname + '?' + query.toString() + quote;
  });
}
