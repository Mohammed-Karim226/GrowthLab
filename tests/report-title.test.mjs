import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTranslator } from "use-intl/core";
import { appLoader } from "./helpers/app-loader.mjs";

const actorId = "33a45d0d-366a-424d-819d-b20b5a228697";
const reportId = "ea30d44e-3217-4dc7-bb27-f278aa41780d";
const clientId = "626d0a49-fae0-46bd-8b12-0536e6c7d48d";
const originalReport = {
  id: reportId, client_id: clientId, title: "January 2026",
  period_start: "2026-01-01", period_end: "2026-01-31",
  current_published_version_id: actorId, created_by: actorId,
  created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
};

function scenario(options = {}) {
  const state = { role: "admin", report: { ...originalReport }, ...options, audits: [], writes: [] };
  const db = {
    auth: { getUser: async () => ({ data: { user: state.role ? { id: actorId } : null } }) },
    from(table) {
      const filters = {};
      let patch;
      const query = {
        select() { return query; },
        eq(key, value) { filters[key] = value; return query; },
        update(value) { patch = value; return query; },
        async insert(value) {
          assert.equal(table, "audit_logs");
          state.audits.push(value);
          return { error: null };
        },
        async maybeSingle() {
          if (table === "profiles") return { data: { id: actorId, role: state.role, client_id: null }, error: null };
          assert.equal(table, "reports");
          if (state.dbError) return { data: null, error: state.dbError };
          if (!state.report || !Object.entries(filters).every(([key, value]) => state.report[key] === value)) return { data: null, error: null };
          state.writes.push(patch);
          Object.assign(state.report, patch);
          return { data: { ...state.report }, error: null };
        },
      };
      return query;
    },
  };
  const logging = appLoader()("src/lib/security/logging.ts");
  const load = appLoader({
    "@/lib/supabase/server": { createClient: async () => db },
    "@/lib/reports/deletion-cleanup": { cleanupReportDeletion: () => assert.fail("Renaming must not delete report resources") },
    "@/lib/security/logging": { ...logging, logEvent: () => {} },
    "@/lib/observability/report-error": { reportError: () => {} },
  });
  return {
    state,
    request(body, id = reportId) {
      return load("src/app/api/admin/reports/[reportId]/route.ts").PATCH(new Request(`http://localhost/api/admin/reports/${id}`, {
        method: "PATCH", headers: { "content-type": "application/json" },
        body: typeof body === "string" ? body : JSON.stringify(body),
      }), { params: Promise.resolve({ reportId: id }) });
    },
  };
}

test("an admin can rename a published report while preserving its dates and publication", async () => {
  const { state, request } = scenario();
  const response = await request({ title: "  تقرير يناير 2026  " });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual((await response.json()).report, { ...originalReport, title: "تقرير يناير 2026" });
  assert.deepEqual(state.report, { ...originalReport, title: "تقرير يناير 2026" });
  assert.equal(state.audits[0].actor_id, actorId);
  assert.equal(state.audits[0].action, "REPORT_RENAMED");
  assert.equal(state.audits[0].entity_id, reportId);
});

for (const role of [null, "client"]) {
  test(`${role ?? "anonymous"} users cannot rename reports`, async () => {
    const { state, request } = scenario({ role });
    assert.equal((await request({ title: "New title" })).status, 401);
    assert.deepEqual(state.report, originalReport);
    assert.deepEqual(state.writes, []);
    assert.deepEqual(state.audits, []);
  });
}

for (const body of [{}, { title: "   " }, { title: "A" }, { title: "A".repeat(161) }, { title: 42 }, { title: "New title", current_published_version_id: null }]) {
  test(`invalid rename payload is rejected: ${JSON.stringify(body)}`, async () => {
    const { state, request } = scenario();
    const response = await request(body);
    assert.equal(response.status, 422);
    assert.equal((await response.json()).errorKey, "validationFailed");
    assert.deepEqual(state.report, originalReport);
    assert.deepEqual(state.writes, []);
  });
}

test("malformed JSON and missing report identifiers do not write a title", async () => {
  const { state, request } = scenario();
  assert.equal((await request("{")).status, 400);
  assert.equal((await request({ title: "New title" }, "invalid")).status, 404);
  assert.equal((await request({ title: "New title" }, clientId)).status, 404);
  assert.deepEqual(state.writes, []);
  assert.deepEqual(state.audits, []);
});

test("a deleted report returns notFound and failed writes do not report success", async () => {
  const missing = scenario({ report: null });
  assert.equal((await missing.request({ title: "New title" })).status, 404);
  const failed = scenario({ dbError: { code: "XX000", message: "private SQL detail" } });
  const response = await failed.request({ title: "New title" });
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { errorKey: "serverError" });
  assert.deepEqual(failed.state.report, originalReport);
  assert.deepEqual(failed.state.audits, []);
});

for (const locale of ["en", "ar"]) {
  test(`${locale} reporting periods offer a separate rename button and prefilled title dialog`, () => {
    const messages = JSON.parse(readFileSync(new URL(`../src/locales/portal/${locale}.json`, import.meta.url), "utf8"));
    const element = (tag) => function MockElement({ children, variant: _variant, size: _size, ...props }) { return React.createElement(tag, props, children); };
    const load = appLoader({
      "next/link": { __esModule: true, default: element("a") },
      "next/navigation": { useRouter: () => ({ refresh() {} }) },
      "next-intl": { useTranslations: (namespace) => createTranslator({ locale, messages, namespace, onError: (error) => { throw error; } }) },
      "@tanstack/react-query": { useMutation: () => ({ isPending: false }) },
      "@/components/ui/button": { Button: element("button") },
      "@/components/ui/badge": { Badge: element("span") },
      "@/components/ui/card": Object.fromEntries(["Card", "CardContent", "CardHeader", "CardTitle"].map((name) => [name, element("div")])),
      "@/components/ui/dialog": { Dialog: ({ children }) => children, ...Object.fromEntries(["DialogContent", "DialogDescription", "DialogFooter", "DialogHeader", "DialogTitle"].map((name) => [name, element("div")])) },
      "@/components/ui/field": { Field: element("div"), FieldError: element("div"), FieldGroup: element("div"), FieldLabel: element("label") },
      "@/components/ui/input": { Input: element("input") },
      "@/components/ui/PaginationNav": { __esModule: true, default: () => null },
      "@/components/admin/CreateReportDialog": { __esModule: true, default: () => null },
      "@/components/admin/RenameReportDialog": { __esModule: true, default: () => null },
    });
    const ClientReports = load("src/components/admin/ClientReports.tsx").default;
    const html = renderToStaticMarkup(React.createElement(ClientReports, {
      clientId, locale, previousHref: null, nextHref: null,
      reports: [{ id: reportId, title: originalReport.title, periodStart: originalReport.period_start, periodEnd: originalReport.period_end, updatedAt: originalReport.updated_at, status: "published", versionNumber: 1, isPublished: true }],
    }));
    const reportLink = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/)?.[0];
    assert.ok(reportLink.includes(`href="/${locale}/admin/reports/${reportId}"`));
    assert.ok(!reportLink.includes(messages.admin.reports.rename.action));
    assert.match(html, new RegExp(`<button[^>]*>[\\s\\S]*?${messages.admin.reports.rename.action}[\\s\\S]*?</button>`));
    const RenameReportDialog = load("src/components/admin/RenameReportDialog.tsx").default;
    const dialog = renderToStaticMarkup(React.createElement(RenameReportDialog, { report: originalReport, onClose() {}, onRenamed() {} }));
    assert.ok(dialog.includes('value="January 2026"'));
    assert.ok(dialog.includes(messages.admin.reports.rename.titleField));
    assert.ok(dialog.includes(messages.admin.reports.rename.titleHint));
  });
}
