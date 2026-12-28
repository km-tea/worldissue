import { getSql, json, isAdmin } from "./_db.js";

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") return json(200, {});
  if (!isAdmin(event)) return json(403, { error: "관리자 비밀번호를 확인해 주세요." });
  try {
    const sql = getSql();
    const rows = await sql`
      select id, country_code, country_name_ko, author_name, climate_type,
             problem, impact, solution, action, source_url, status, created_at, climate_type_detail
      from climate_reports order by created_at desc
    `;
    return json(200, rows);
  } catch (e) {
    return json(500, { error: e.message || "서버 오류가 발생했습니다." });
  }
}