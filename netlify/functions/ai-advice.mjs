import { json } from "./_db.js";

export async function handler(event) {
  if (event.httpMethod === "OPTIONS") return json(200, {});
  if (event.httpMethod !== "POST") return json(405, { error: "지원하지 않는 요청입니다." });
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return json(503, { error: "AI 조언 기능이 아직 연결되지 않았습니다. Netlify 환경 변수에 GEMINI_API_KEY를 등록해 주세요." });
    const d = JSON.parse(event.body || "{}");
    const country = String(d.country || "").slice(0, 80);
    const type = String(d.climate_type || "").slice(0, 80);
    const problem = String(d.problem || "").slice(0, 1800);
    const impact = String(d.impact || "").slice(0, 1200);
    if (!country || !problem.trim()) return json(400, { error: "나라와 문제 사례를 먼저 입력해 주세요." });

    const prompt = `너는 초등학교 5~6학년 학생의 환경 탐구를 돕는 친절한 환경교육 도우미야.
학생이 작성한 내용을 바탕으로 해결 방법을 생각할 수 있도록 한국어로 안내해 줘.
나라: ${country}
기후 위기 유형: ${type || "미분류"}
문제 사례: ${problem}
피해 내용: ${impact || "학생이 아직 작성하지 않음"}

다음 원칙을 지켜:
1. 정답을 대신 써 주기보다 학생이 스스로 생각하도록 짧고 구체적인 힌트 3가지를 제시해.
2. 정부·지역사회가 할 수 있는 일과 학생이 실천할 수 있는 일을 구분해 예를 들어.
3. 실제로 확인되지 않은 통계, 사건 날짜, 기관명, 웹사이트 주소를 만들어 내지 마.
4. 위험하거나 학생이 직접 해서는 안 되는 행동은 제안하지 마.
5. 답변 마지막에 "자료를 찾아 사실을 확인하고, 내 말로 다시 정리해 보세요."라고 덧붙여.
6. 전체 답변은 쉬운 표현으로 180~250자 정도로 작성해.`;
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.5, maxOutputTokens: 500 } })
    });
    const raw = await response.text();
    let result = {};
    try { result = raw ? JSON.parse(raw) : {}; } catch { result = {}; }
    if (!response.ok) {
      const providerMessage = result?.error?.message;
      const message = providerMessage
        ? `Gemini API 오류 (${response.status}): ${providerMessage}`
        : `Gemini API가 응답하지 않았습니다. (HTTP ${response.status}) 잠시 후 다시 시도해 주세요.`;
      return json(response.status === 429 ? 429 : 502, { error: message });
    }
    const advice = result?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("\n").trim();
    if (!advice) return json(502, { error: "AI 답변을 받아오지 못했습니다. 잠시 후 다시 시도해 주세요." });
    return json(200, { advice });
  } catch (e) {
    return json(500, { error: e.message || "AI 조언 처리 중 오류가 발생했습니다." });
  }
}
