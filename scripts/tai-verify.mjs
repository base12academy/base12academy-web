import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const { NEXT_PUBLIC_SUPABASE_URL: authHost, NEXT_PUBLIC_SUPABASE_ANON_KEY: anon, SUPABASE_SERVICE_ROLE_KEY: admin } = process.env;
const host = process.argv[2] || "http://127.0.0.1:3001";
const course = "tecnico-auxiliar-informatica-estado";
const endpoint = `${host}/api/oposiciones/${course}`;

async function request(url, options = {}) {
  const { headers = {}, body, method = body === undefined ? "GET" : "POST" } = options;
  const response = await fetch(url, {
    method, signal: AbortSignal.timeout(20000),
    headers: { ...headers, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const result = await response.json().catch(() => null);
  return [response.status, result];
}

function authHeaders(key, token = key) {
  return { apikey: key, Authorization: `Bearer ${token}` };
}

function checkQuestions(questions, count) {
  assert.equal(questions?.length, count, "question count");
  assert.ok(questions.every(q => q.options?.length === 4 && !("answer" in q) && !("explanation" in q)), "answer keys visible or invalid options");
}

async function verify(plan, full) {
  const email = `tai-${randomUUID()}@example.com`;
  const password = `Tai!${randomUUID()}`;
  const [created, user] = await request(`${authHost}/auth/v1/admin/users`, {
    headers: authHeaders(admin), body: { email, password, email_confirm: true }
  });
  assert.equal(created, 200, "test account creation");
  assert.ok(user?.id, "test account id");
  try {
    const [enrolled] = await request(`${authHost}/rest/v1/course_enrollments`, {
      headers: { ...authHeaders(admin), Prefer: "return=minimal" },
      body: { user_id: user.id, course_slug: course, plan_slug: plan, status: "active", amount_cents: 0,
        expires_at: new Date(Date.now() + 3600000).toISOString(),
        metadata: { source: "tai-deployment-smoke-test" } }
    });
    assert.equal(enrolled, 201, "production enrollment creation");
    const [signedIn, session] = await request(`${authHost}/auth/v1/token?grant_type=password`, {
      headers: authHeaders(anon), body: { email, password }
    });
    assert.equal(signedIn, 200, "Supabase sign-in");
    assert.ok(session?.access_token, "Supabase session missing");
    const headers = { Authorization: `Bearer ${session.access_token}` };
    const get = query => request(`${endpoint}/content?${query}`, { headers });
    const check = async (mode, theme, questions, resource, count, reserveCount) => {
      const [status, result] = await request(`${endpoint}/attempt`, {
        headers, body: { mode, theme, resource, answers: questions.map(q => ({ id: q.id, selected: null })) }
      });
      assert.equal(status, 200, "attempt response");
      assert.equal(result.plan, plan, "attempt plan");
      assert.equal(result.total, count, "scored items");
      assert.equal(result.reserveCount, reserveCount, "reserve items");
      assert.ok(result.saved && result.review.every(q => q.explanation && Number.isInteger(q.correct)), "saved attempt and explained answer keys");
    };
    for (let n = 1; n <= (full ? 34 : 1); n++) {
      const theme = `T${String(full ? n : 34).padStart(2, "0")}`;
      const [status, result] = await get(`theme=${theme}`);
      assert.equal(status, 200, "theme response");
      assert.equal(result.plan, plan, "effective plan");
      assert.equal(result.access, "enrollment", "access came from real enrollment");
      assert.ok(result.theme.blocks?.length, "theme material");
      checkQuestions(result.theme.tests, plan === "esencial" ? 10 : 50);
      if (plan !== "esencial") checkQuestions(result.theme.checkTests, 10);
      if (n === 1) await check("theme", theme, result.theme.tests, undefined, result.theme.tests.length, 0);
    }
    const [glossary, gloss] = await get("mode=glossary");
    assert.equal(glossary, 200, "glossary response");
    assert.ok(gloss.glossary?.length, "glossary content");
    const [random, ran] = await get("mode=simulation");
    assert.equal(random, plan === "esencial" ? 403 : 200, "random simulation access");
    if (random === 200) checkQuestions(ran.questions, 20);

    for (let n = 1; n <= (full ? 10 : 1); n++) {
      for (const variant of full ? ["A", "B"] : ["A"]) {
        for (const [mode, prefix, count, reserves] of [["case", "CASE", 20, 5], ["exam", "EXAM", 100, 10]]) {
          const resource = `${prefix}${String(n).padStart(2, "0")}${variant}`;
          const [status, result] = await get(`mode=${mode}&resource=${resource}`);
          assert.equal(status, plan === "esencial" ? 403 : 200, `${resource} access`);
          if (status === 200) {
            assert.ok(result.resource.context?.length, "practical statement");
            checkQuestions(result.resource.questions, count + reserves);
            if (n === 1 && variant === "A") await check(mode, "T34", result.resource.questions, resource, count, reserves);
          }
        }
      }
    }
    console.log(`${plan}: verified with a production enrollment`);
  } finally {
    const [deleted] = await request(`${authHost}/auth/v1/admin/users/${user.id}`, {
      headers: authHeaders(admin), method: "DELETE"
    });
    assert.ok(deleted === 200 || deleted === 204, "test cleanup failed");
  }
}

try {
  assert.ok(authHost && anon && admin, "runtime environment missing");
  const [anonymous] = await request(`${endpoint}/content?theme=T34`);
  assert.equal(anonymous, 401, "anonymous access");
  for (const plan of ["esencial", "estandar", "premium"]) await verify(plan, process.argv.includes("--full"));
} catch (error) {
  console.error(`TAI check failed: ${error.message}`);
  process.exitCode = 1;
}
