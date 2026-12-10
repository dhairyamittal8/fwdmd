// Requests the server builds itself (e.g. the WhatsApp webhook calling the checker). A WeakSet of object identities
// cannot be forged by an outside client, unlike a header, so these can skip the per-IP limit that guards the public route.
export const trustedRequests = new WeakSet<Request>();
