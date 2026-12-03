import enGb from './en-GB.json'

const REF_PATTERN = /@:([a-zA-Z0-9_.]+)/g
const PARAM_PATTERN = /\{\{(\w+)\}\}/g

/**
 * Resolves a dot-separated key from the locale dictionary.
 *
 * @param {object} obj - Locale object.
 * @param {string} key - Dot-separated path.
 * @returns {string|undefined} Resolved string or undefined.
 */
function lookupKey (obj, key) {
  return key.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj)
}

/**
 * Translates a hierarchical key from `en-GB.json`, resolving reusable `@:path`
 * term references and `{{param}}` interpolations.
 *
 * @param {string} key - Dot-separated locale key (e.g. `'stops.actions.addToCalendar'`).
 * @param {Record<string, string|number>} [params={}] - Interpolation values.
 * @param {number} [depth=0] - Recursion guard for `@:` references.
 * @returns {string} Localized string, or `key` if not found.
 */
export function t (key, params = {}, depth = 0) {
  const raw = lookupKey(enGb, key)
  if (typeof raw !== 'string') return key

  const withRefs = depth < 4
    ? raw.replace(REF_PATTERN, (_, refKey) => t(refKey, params, depth + 1))
    : raw

  return withRefs.replace(PARAM_PATTERN, (match, paramName) =>
    params[paramName] !== undefined ? String(params[paramName]) : match
  )
}

export default enGb
