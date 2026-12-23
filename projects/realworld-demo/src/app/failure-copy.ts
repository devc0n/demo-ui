/**
 * The one voice for a failure that never reached the API: the network
 * itself broke, so the API gave no words of its own — and no screen may
 * invent them. Every failure that speaks this fallback reads it from
 * here, so the words stay one across the app instead of seven copies
 * that must be kept in sync.
 */
export const SERVICE_UNREACHABLE_MESSAGE = 'The service could not be reached. Try again.';
