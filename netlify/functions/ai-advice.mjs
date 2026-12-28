import { getSql, json, validClassCode } from "./_db.js";

const MODEL = "gemini-3.5-flash-lite";
const DAILY_LIMIT = 3;

async function releaseQuota(sql, studentKey) {
  await sql`
    update climate_ai_usage
    set call_count = greatest(call_count - 1, 0), updated_at = now()
    where usage_date = (now() at time zone 'Asia/Seoul')::date
      and student_key = ${studentKey}
  `;
  await sql`
    delete from climate_ai_usage
    where usage_date = (now() at time zone 'Asia/Seoul')::date
      and student_key = ${studentKey}
      and call_count <= 0
  `;
}

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") return json(200, {});
  if (event.httpMethod !== "POST") return json(405, { error: "지원하지 않는 요청입니다." });
  if (!validClassCode(event)) return json(401, { error: "학급 참여 코드가 올바르지 않습니다. 다시 접속해 주세요." });

  let sql;
  let studentKey = "";
  let quotaReserved = false;
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return json(503, { error: "AI 조언 기능이 연결되지 않았습니다. 선생님께 알려 주세요." });
    sql = getSql();
    const d = JSON.parse(event.body || "{}");
    const author = String(d.author_name || "").trim().slice(0, 30);
    if (!author) return json(400, { error: "AI 힌트를 받기 전에 이름을 입력해 주세요." });
    studentKey = author.toLocaleLowerCase("ko-KR").replace(/\s+/g, " ");
    let country = String(d.country || "").slice(0, 80);
    let type = String(d.climate_type || "").slice(0, 80);
    let problem = String(d.problem || "").slice(0, 1800);
    let impact = String(d.impact || "").slice(0, 1200);

    // Comment-mode requests use the saved parent post as the sole source of context.
    if (d.report_id) {
      const rows = await sql`
        select country_name_ko, climate_type, climate_type_detail, problem, impact
        from climate_reports
        where id = ${String(d.report_id)} and status = 'approved'
        limit 1
      `;
      if (!rows.length) return json(404, { error: "AI 힌트를 만들 게시글을 찾을 수 없습니다." });
      const post = rows[0];
      country = post.country_name_ko || "";
      type = post.climate_type === "기타" ? (post.climate_type_detail || "기타") : (post.climate_type || "");
      problem = post.problem || "";
      impact = post.impact || "";
    }
    if (!country || !problem.trim()) return json(400, { error: "나라와 문제 사례가 포함된 게시글이 필요합니다." });

    // Atomically reserve one of the student's three daily calls (Korea time).
    const reserved = await sql`
      insert into climate_ai_usage (usage_date, student_key, call_count)
      values ((now() at time zone 'Asia/Seoul')::date, ${studentKey}, 1)
      on conflict (usage_date, student_key)
      do update set call_count = climate_ai_usage.call_count + 1, updated_at = now()
      where climate_ai_usage.call_count < ${DAILY_LIMIT}
      returning call_count
    `;
    if (!reserved.length) {
      return json(429, { error: "오늘 사용할 수 있는 AI 힌트 3회를 모두 사용했어요. 내일 다시 이용해 주세요.", remaining: 0 });
    }
    quotaReserved = true;
    const remaining = DAILY_LIMIT - Number(reserved[0].call_count);

    const prompt = `너는 초등학교 5~6학년 학생의 기후 위기 탐구를 돕는 친절한 환경교육 도우미야.
아래 게시글을 읽고, 학생이 댓글에서 참고할 수 있는 해결 방안의 예시를 한국어로 제안해 줘.

[게시글]
국가: ${country}
기후 위기 유형: ${type || "미분류"}
문제 사례: ${problem}
피해 내용: ${impact || "게시글에 작성되지 않음"}

[답변 형식]
1. 국가와 지역사회가 할 수 있는 일: 구체적인 예시 2가지
2. 개인과 학생이 실천할 수 있는 일: 안전하고 현실적인 예시 2가지
3. 더 생각해 볼 질문: 학생이 자기 생각을 덧붙일 수 있는 질문 1가지

[꼭 지킬 점]
- 게시글에 나온 문제와 피해를 직접 연결해 제안해.
- 초등학교 5~6학년이 이해할 수 있는 쉬운 문장으로 작성해.
- 학생에게 위험한 행동이나 개인이 해결할 수 없는 책임을 지우지 마.
- 확인하지 않은 통계, 사건 날짜, 기관명, 링크를 만들어 내지 마.
- 국가·지역사회 대책과 개인 실천을 명확히 구분해.
- 완성된 과제 대신 댓글에 참고할 수 있는 짧은 예시로 작성해.
- 마지막에 "이 예시를 참고해 여러분의 생각을 덧붙여 보세요."라고 안내해.
전체 답변은 250~350자 정도로 작성해.`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      // Gemini 3.5 Flash-Lite uses its default minimal thinking level; legacy sampling
      // parameters are intentionally omitted for compatibility.
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 650 }
      })
    });
    const raw = await response.text();
    let result = {};
    try { result = raw ? JSON.parse(raw) : {}; } catch { result = {}; }
    if (!response.ok) {
      await releaseQuota(sql, studentKey);
      quotaReserved = false;
      const providerMessage = result?.error?.message;
      const message = providerMessage
        ? `Gemini API 오류 (${response.status}): ${providerMessage}`
        : `Gemini API가 응답하지 않았습니다. (HTTP ${response.status}) 잠시 후 다시 시도해 주세요.`;
      return json(response.status === 429 ? 429 : 502, { error: message });
    }
    const advice = result?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("\n").trim();
    if (!advice) {
      await releaseQuota(sql, studentKey);
      quotaReserved = false;
      return json(502, { error: "AI 답변을 받아오지 못했습니다. 잠시 후 다시 시도해 주세요." });
    }
    return json(200, { advice, remaining });
  } catch (e) {
    if (sql && quotaReserved && studentKey) {
      try { await releaseQuota(sql, studentKey); } catch {}
    }
    return json(500, { error: e.message || "AI 조언 처리 중 오류가 발생했습니다." });
  }
}
