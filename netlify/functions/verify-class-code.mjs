import { json, validClassCode } from "./_db.js";

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") return json(200, {});
  if (event.httpMethod !== "POST") return json(405, { error: "지원하지 않는 요청입니다." });
  if (!validClassCode(event)) return json(401, { error: "학급 참여 코드가 올바르지 않습니다. 다시 확인해 주세요." });
  return json(200, { valid: true });
}
