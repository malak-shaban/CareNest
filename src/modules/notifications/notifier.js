export async function notify(userId, { type, title, body, relatedType, relatedId }) {
  console.log("[NOTIFY]", { userId, type, title, body, relatedType, relatedId });
}