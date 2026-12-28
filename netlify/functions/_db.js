import { neon } from "@neondatabase/serverless";

export function getSql() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL 환경 변수가 없습니다.");
  return neon(process.env.DATABASE_URL);
}

export function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type, x-admin-password, x-class-code",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS"
    },
    body: JSON.stringify(body)
  };
}

export function isAdmin(event) {
  const expected = process.env.ADMIN_PASSWORD;
  const supplied = event.headers["x-admin-password"] || event.headers["X-Admin-Password"];
  return Boolean(expected && supplied && supplied === expected);
}

export function validClassCode(event) {
  const expected = process.env.CLASS_JOIN_CODE;
  const supplied = event.headers["x-class-code"] || event.headers["X-Class-Code"];
  return Boolean(expected && supplied && supplied === expected);
}