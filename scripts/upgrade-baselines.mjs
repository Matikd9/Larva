const repository = 'ghcr.io/peterthepeter/groly';

// This fork split from upstream at 1.0.0. Upstream's later releases add migrations with newer
// timestamps and tables this fork does not have, so they are not an upgrade path into it.
const FORK_BASE = `${repository}@sha256:1e5b98af5e66e3940775da80d763528fa2af2ef48003e31e46f0af9177ba1d43`; // upstream 1.0.0

/** The newest published version this fork upgrades from (override with GROLY_LATEST_IMAGE). */
export function resolveLatestImage() {
	return FORK_BASE;
}

/** @param {string} baseline */
export function baselineImage(baseline) {
	return baseline.startsWith(`${repository}@sha256:`) ? baseline : `${repository}:${baseline}`;
}
