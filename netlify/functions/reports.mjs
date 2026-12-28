import { getSql, json, isAdmin, validClassCode } from "./_db.js";

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") return json(200, {});
  try {
    const sql = getSql();

    if (event.httpMethod === "GET") {
      const rows = await sql`
        select id, country_code, country_name_ko, author_name, climate_type,
               problem, impact, solution, action, source_url, status, created_at, climate_type_detail
        from climate_reports
        where status = 'approved'
        order by created_at desc
      `;
      return json(200, rows);
    }

    if (event.httpMethod === "POST") {
      if (!validClassCode(event)) return json(401, { error: "학급 참여 코드가 올바르지 않습니다." });
      const d = JSON.parse(event.body || "{}");
      const required = ["country_code","country_name_ko","author_name","climate_type","problem"];
      if (required.some(k => !String(d[k] || "").trim()) || (d.climate_type === "기타" && !String(d.climate_type_detail || "").trim())) {
        return json(400, { error: "필수 항목을 모두 입력해 주세요." });
      }
      const rows = await sql`
        insert into climate_reports
          (country_code, country_name_ko, author_name, climate_type, climate_type_detail, problem, impact, solution, action, source_url, status)
        values
          (${d.country_code}, ${d.country_name_ko}, ${d.author_name}, ${d.climate_type}, ${d.climate_type_detail || ""},
           ${d.problem}, ${d.impact || ""}, ${d.solution || ""}, ${d.action || ""},
           ${d.source_url || ""}, 'pending')
        returning id
      `;
      return json(201, { id: rows[0].id, status: "pending", message: "선생님 검토 후 지도에 공개됩니다." });
    }

    if (event.httpMethod === "PATCH") {
      if (!isAdmin(event)) return json(403, { error: "관리자 권한이 필요합니다." });
      const d = JSON.parse(event.body || "{}");
      if (!d.id || !["approved","rejected","pending"].includes(d.status)) {
        return json(400, { error: "수정할 기록과 상태를 확인해 주세요." });
      }
      await sql`update climate_reports set status=${d.status}, updated_at=now() where id=${d.id}`;
      return json(200, { success: true });
    }

    if (event.httpMethod === "DELETE") {
      if (!isAdmin(event)) return json(403, { error: "관리자 권한이 필요합니다." });
      const d = JSON.parse(event.body || "{}");
      await sql`delete from climate_reports where id=${d.id}`;
      return json(200, { success: true });
    }

    return json(405, { error: "지원하지 않는 요청입니다." });
  } catch (e) {
    return json(500, { error: e.message || "서버 오류가 발생했습니다." });
  }
}