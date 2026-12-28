import { getSql, json, validClassCode } from "./_db.js";

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") return json(200, {});
  try {
    const sql = getSql();
    if (event.httpMethod === "GET") {
      const reportId = event.queryStringParameters?.report_id;
      if (!reportId) return json(400, { error: "조사 기록을 확인해 주세요." });
      const rows = await sql`
        select id, report_id, author_name, content, created_at
        from climate_comments
        where report_id = ${reportId}
        order by created_at asc
      `;
      return json(200, rows);
    }
    if (event.httpMethod === "POST") {
      if (!validClassCode(event)) return json(401, { error: "학급 참여 코드가 올바르지 않습니다." });
      const d = JSON.parse(event.body || "{}");
      const author = String(d.author_name || "").trim();
      const content = String(d.content || "").trim();
      if (!d.report_id || !author || !content) return json(400, { error: "이름과 댓글 내용을 입력해 주세요." });
      if (author.length > 30 || content.length > 1000) return json(400, { error: "이름은 30자, 댓글은 1,000자 이내로 작성해 주세요." });
      const parent = await sql`select id from climate_reports where id=${d.report_id} and status='approved'`;
      if (!parent.length) return json(404, { error: "공개된 조사 기록을 찾을 수 없습니다." });
      const rows = await sql`
        insert into climate_comments (report_id, author_name, content)
        values (${d.report_id}, ${author}, ${content})
        returning id, report_id, author_name, content, created_at
      `;
      return json(201, rows[0]);
    }
    return json(405, { error: "지원하지 않는 요청입니다." });
  } catch (e) {
    return json(500, { error: e.message || "댓글 처리 중 오류가 발생했습니다." });
  }
}
