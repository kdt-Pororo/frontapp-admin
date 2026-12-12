"use client";

import { useState } from "react";
import { handleReportApi, listBlockedPostsApi, listReportsApi, unblockPostApi } from "@/api/admin.api";
import type { ReportAction, ReportReason } from "@/types/admin.type";
import AdminShell, {
    ErrorBox,
    PageHead,
    cardClass,
    errorText,
    useAdminQuery,
} from "../_components/AdminShell";

const REASON: Record<ReportReason, { label: string; bg: string; fg: string }> = {
    MEDICAL_MISINFO: { label: "의학적 허위정보", bg: "#FDECEA", fg: "#A32019" },
    ADVERTISING: { label: "광고 · 홍보", bg: "#FDF0DC", fg: "#92610C" },
    ABUSE: { label: "비방 · 혐오", bg: "#EDE9F6", fg: "#5B3FA8" },
    PRIVACY: { label: "개인정보 노출", bg: "#E8EFF7", fg: "#1B3E59" },
    ETC: { label: "기타", bg: "#EDF2F5", fg: "#41596A" },
};
const CATEGORY: Record<string, string> = {
    PREGNANCY_STORY: "임신 이야기",
    PARENTING_STORY: "육아 이야기",
    NEIGHBORHOOD: "우리 동네",
    HEALTH: "건강 · 병원",
    LIVELIHOOD: "살림 · 추천",
};
const WRITER: Record<string, string> = {
    GUARDIAN: "보호자",
    EXPECTANT_MOM: "예비맘",
    PARENTING_MOM: "육아맘",
};
const ACTIONS: { key: ReportAction; label: string }[] = [
    { key: "BLOCK", label: "블라인드 (BLOCKED)" },
    { key: "KEEP", label: "위반 아님 · 유지" },
    { key: "ASK", label: "작성자에게 수정 요청" },
];
const badge = "rounded-full px-2.5 py-0.75 text-[11.5px] font-bold";
const pad = (n: number) => String(n).padStart(2, "0");
const full = (v: string) => {
    const d = new Date(v);
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const short = (v: string) => full(v).slice(5);

export default function ReportsPage() {
    const [filter, setFilter] = useState("");
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [action, setAction] = useState<ReportAction>("BLOCK");
    const [reason, setReason] = useState("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    // 분류 필터의 "블라인드된 글"을 고르면 처리 완료된 글 목록과 해제 패널을 보여줍니다.
    const blockedView = filter === "BLOCKED";
    const { data, error, loading, reload, setError } = useAdminQuery(
        (signal) => (blockedView ? listBlockedPostsApi(signal) : listReportsApi(filter, signal)),
        [filter],
    );
    const items = data?.items ?? [];
    const d = items.find((i) => i.post_id === selectedId) ?? items[0];
    const tone = d ? REASON[d.main_reason] : null;

    function pick(postId: number) {
        setSelectedId(postId);
        setReason("");
        setAction("BLOCK");
        setNotice("");
    }

    async function unblock() {
        if (!d || busy) return;
        if (!reason.trim()) {
            setError("해제 사유를 입력해 주세요.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            await unblockPostApi(d.post_id, reason.trim());
            setNotice(`게시글 #${d.post_id}의 블라인드를 해제했습니다. 사용자 앱에 다시 노출됩니다.`);
            setReason("");
            setSelectedId(null);
            reload();
        } catch (cause) {
            setError(errorText(cause));
        } finally {
            setBusy(false);
        }
    }

    // 화면에서 선택한 처리 결과에 관리자 판단 사유를 함께 보내 이력을 남깁니다.
    async function submit(next: ReportAction) {
        if (!d || busy) return;
        if (!reason.trim()) {
            setError("처리 사유를 입력해 주세요.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            const r = await handleReportApi(d.post_id, next, reason.trim());
            setNotice(`게시글 #${r.post_id}의 신고 ${r.handled}건을 처리했습니다.`);
            setReason("");
            setSelectedId(null);
            reload();
        } catch (cause) {
            setError(errorText(cause));
        } finally {
            setBusy(false);
        }
    }

    return (
        <AdminShell
            active="reports"
            subtitle="관리자 · 커뮤니티 신고"
            badges={data && !blockedView ? { reports: data.total } : undefined}>
            <PageHead
                title="커뮤니티 신고 처리"
                description="임신·출산 정보를 다루는 공간이라 의학적 허위정보는 별도 분류로 받고, 블라인드 시 게시글 상태를 BLOCKED로 바꿉니다. 원문은 삭제하지 않고 보존합니다."
            />

            <ErrorBox message={error} />
            {notice && (
                <p role="status" className="mb-4 rounded-xl bg-[#E4F3EC] p-4 text-sm text-[#0F6E4E]">
                    {notice}
                </p>
            )}

            <div className="flex flex-wrap items-start gap-4">
                <section className={`${cardClass} min-w-0 max-w-93.5 flex-[1_1_300px] overflow-hidden`}>
                    <div className="flex items-center gap-2 border-b border-[#EEF2F5] px-5 py-4">
                        <span className="text-[13.5px] font-semibold">{blockedView ? "블라인드된 글" : "미처리 신고"}</span>
                        <span className="text-[13px] text-[#5C7382]">{data?.total ?? 0}건</span>
                        <select
                            aria-label="분류 필터"
                            value={filter}
                            onChange={(e) => {
                                setSelectedId(null);
                                setReason("");
                                setNotice("");
                                setFilter(e.target.value);
                            }}
                            className="ml-auto h-8.5 rounded-[10px] border border-[#DCE5EC] bg-white px-2.5 text-xs text-[#41596A]">
                            <option value="">전체 분류</option>
                            {(Object.keys(REASON) as ReportReason[]).map((k) => (
                                <option key={k} value={k}>{REASON[k].label}</option>
                            ))}
                            <optgroup label="처리 완료">
                                <option value="BLOCKED">블라인드된 글</option>
                            </optgroup>
                        </select>
                    </div>
                    {loading && !data && <p className="px-5 py-4 text-[13px] text-[#5C7382]">불러오는 중…</p>}
                    {data && items.length === 0 && (
                        <p className="px-5 py-6 text-[13px] text-[#5C7382]">
                            {blockedView ? "블라인드된 글이 없습니다." : "미처리 신고가 없습니다."}
                        </p>
                    )}
                    {items.map((it) => {
                        const on = it.post_id === d?.post_id;
                        const t = REASON[it.main_reason];
                        return (
                            <button
                                key={it.post_id}
                                type="button"
                                onClick={() => pick(it.post_id)}
                                className={`block w-full cursor-pointer border-0 border-b border-l-3 border-b-[#F1F5F8] px-5 py-4 text-left ${on ? "border-l-[#168E88] bg-[#EDF5F8]" : "border-l-transparent bg-white"}`}>
                                <span className="flex items-center gap-2">
                                    <span style={{ background: t.bg, color: t.fg }} className="rounded-full px-2.25 py-0.5 text-[11px] font-bold">
                                        {t.label}
                                    </span>
                                    <span className="ml-auto text-[11.5px] text-[#5C7382]">
                                        {blockedView && it.blocked_at ? `${short(it.blocked_at)} 블라인드 · ` : ""}신고 {it.report_count}건
                                    </span>
                                </span>
                                <span className="mt-2.25 block text-sm font-semibold text-[#294451]">{it.title}</span>
                                <span className="mt-1.5 block text-[11.5px] text-[#5C7382]">
                                    @{it.writer} · {full(it.created_at)}
                                </span>
                            </button>
                        );
                    })}
                    <div className="px-5 py-4 text-xs text-[#5C7382]">처리 완료 건은 대시보드 관리자 활동에서 확인합니다.</div>
                </section>

                {d && tone ? (
                    <section className={`${cardClass} min-w-0 flex-[999_1_520px] p-6`}>
                        <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
                            <span className={`${badge} bg-[#EDF2F5] text-[#41596A]`}>{CATEGORY[d.category] ?? d.category}</span>
                            <span style={{ background: tone.bg, color: tone.fg }} className={badge}>{tone.label}</span>
                            <span className="ml-auto text-[12.5px] text-[#5C7382]">
                                게시글 #{d.post_id} · 좋아요 {d.like} · 댓글 {d.comments}
                            </span>
                        </div>

                        <h2 className="mb-2.5 text-[19px] font-bold">{d.title}</h2>
                        <p className="mb-4 text-[12.5px] text-[#5C7382]">
                            @{d.writer} · {WRITER[d.writer_type] ?? d.writer_type} · 작성 {full(d.created_at)} · 현재 상태{" "}
                            <strong className="text-[#294451]">{d.status}</strong>
                        </p>

                        <div className="mb-5 rounded-[14px] border border-[#E6EDF2] bg-[#F8FBFC] p-4.5">
                            <p className="whitespace-pre-line text-[13.5px] leading-[1.75] text-[#33505F]">{d.content}</p>
                        </div>

                        <h3 className="mb-2.5 text-sm font-semibold">신고 내역</h3>
                        <div className="mb-5">
                            {d.reports.map((r) => (
                                <div key={r.id} className="flex flex-wrap gap-3 border-t border-[#F1F5F8] py-2.75">
                                    <span className="flex-[0_0_104px] text-xs text-[#5C7382]">{short(r.created_at)}</span>
                                    <span className="flex-[0_0_120px] text-[12.5px] font-semibold">{REASON[r.reason]?.label ?? r.reason}</span>
                                    <span className="min-w-0 flex-1 text-[12.5px] text-[#41596A]">{r.note || "—"}</span>
                                </div>
                            ))}
                        </div>

                        {blockedView ? (
                            <div className="rounded-[14px] border border-[#E6EDF2] bg-[#F8FBFC] p-5">
                                <h3 className="mb-3.5 text-sm font-semibold">블라인드 해제</h3>
                                <div className="mb-3.5 rounded-xl border border-[#F3D3D0] bg-white px-3.75 py-3 text-[12.5px] text-[#41596A]">
                                    <span className="font-semibold text-[#A32019]">블라인드 처리</span>
                                    {d.blocked_at ? ` · ${full(d.blocked_at)}` : ""}
                                    {d.blocked_by ? ` · ${d.blocked_by}` : ""}
                                    <span className="mt-1 block text-[#5C7382]">{d.blocked_reason || "처리 사유 기록 없음"}</span>
                                </div>
                                <label htmlFor="rs" className="mb-2 block text-[13px] font-semibold">
                                    해제 사유 <span className="text-[#A32019]">*</span>{" "}
                                    <span className="font-normal text-[#5C7382]">처리자와 함께 신고 기록에 남습니다</span>
                                </label>
                                <textarea
                                    id="rs"
                                    rows={2}
                                    value={reason}
                                    maxLength={1000}
                                    disabled={busy}
                                    onChange={(e) => setReason(e.target.value)}
                                    placeholder="예) 재검토 결과 의학적 근거가 확인되어 블라인드를 해제합니다."
                                    className="w-full resize-y rounded-xl border border-[#DCE5EC] bg-white px-3.5 py-3 text-[13px] text-[#294451]"
                                />
                                <div className="mt-4.5 flex flex-wrap gap-2.5">
                                    <p className="min-w-0 flex-[1_1_220px] text-[11.5px] text-[#5C7382]">
                                        해제하면 게시글 상태가 POSTING으로 돌아가 사용자 앱 목록과 검색에 다시 노출됩니다.
                                    </p>
                                    <button
                                        type="button"
                                        disabled={busy || !reason.trim()}
                                        onClick={unblock}
                                        className="h-11 rounded-xl bg-[#1B3E59] px-6 text-[13.5px] font-semibold text-white disabled:opacity-40">
                                        {busy ? "저장 중…" : "블라인드 해제"}
                                    </button>
                                </div>
                            </div>
                        ) : (
                        <div className="rounded-[14px] border border-[#E6EDF2] bg-[#F8FBFC] p-5">
                            <h3 className="mb-3.5 text-sm font-semibold">처리</h3>
                            <div className="mb-3.5 flex flex-wrap gap-2.5">
                                {ACTIONS.map((a) => {
                                    const on = a.key === action;
                                    return (
                                        <label
                                            key={a.key}
                                            className={`flex cursor-pointer items-center gap-2.25 rounded-xl border bg-white px-3.75 py-2.75 text-[13px] font-semibold ${on ? "border-[#168E88] text-[#10716C]" : "border-[#DCE5EC] text-[#41596A]"}`}>
                                            <input type="radio" name="action" checked={on} onChange={() => setAction(a.key)} />
                                            <span>{a.label}</span>
                                        </label>
                                    );
                                })}
                            </div>
                            <label htmlFor="rs" className="mb-2 block text-[13px] font-semibold">
                                처리 사유 <span className="text-[#A32019]">*</span>{" "}
                                <span className="font-normal text-[#5C7382]">
                                    감사 기록에 처리자와 함께 남으며, 블라인드 · 수정 요청 시 작성자 알림에 그대로 전달됩니다
                                </span>
                            </label>
                            <textarea
                                id="rs"
                                rows={2}
                                value={reason}
                                maxLength={1000}
                                disabled={busy}
                                onChange={(e) => setReason(e.target.value)}
                                placeholder="예) 의학적 근거가 확인되지 않는 복용 권유가 포함되어 블라인드 처리합니다."
                                className="w-full resize-y rounded-xl border border-[#DCE5EC] bg-white px-3.5 py-3 text-[13px] text-[#294451]"
                            />
                            <label className="mt-3.5 flex items-center gap-2.25 text-[13px] text-[#9AACB8]">
                                <input type="checkbox" disabled />
                                <span>작성자에게 경고를 함께 발송 (경고 누적 기능 준비 중)</span>
                            </label>
                            <div className="mt-4.5 flex flex-wrap gap-2.5">
                                <p className="min-w-0 flex-[1_1_220px] text-[11.5px] text-[#5C7382]">
                                    블라인드는 원문을 보존한 채 노출만 막습니다. 되돌릴 수 있습니다.
                                </p>
                                <button
                                    type="button"
                                    disabled={busy || !reason.trim()}
                                    onClick={() => submit("DISMISS")}
                                    className="h-11 rounded-xl border border-[#DCE5EC] bg-white px-5 text-[13.5px] font-semibold text-[#41596A] disabled:opacity-40">
                                    신고 기각
                                </button>
                                <button
                                    type="button"
                                    disabled={busy || !reason.trim()}
                                    onClick={() => submit(action)}
                                    className="h-11 rounded-xl bg-[#1B3E59] px-6 text-[13.5px] font-semibold text-white disabled:opacity-40">
                                    {busy ? "저장 중…" : "처리 저장"}
                                </button>
                            </div>
                        </div>
                        )}
                    </section>
                ) : (
                    <section className={`${cardClass} min-w-0 flex-[999_1_520px] p-16 text-center text-[13px] text-[#5C7382]`}>
                        {loading ? "불러오고 있습니다." : blockedView ? "블라인드된 글이 없습니다." : "처리할 신고가 없습니다."}
                    </section>
                )}
            </div>
        </AdminShell>
    );
}
