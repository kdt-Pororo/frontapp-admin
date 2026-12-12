"use client";

import { useState } from "react";
import { recordAccessApi, revokeRecordAccessApi } from "@/api/admin.api";
import type { AccessStatus, RecordAccessItemDTO } from "@/types/admin.type";
import AdminShell, {
    EmptyRow,
    ErrorBox,
    PageHead,
    Pagination,
    StatGrid,
    cardClass,
    errorText,
    linkButtonClass,
    pillClass,
    selectClass,
    tdClass,
    thClass,
    useAdminQuery,
} from "../_components/AdminShell";

const TONE: Record<AccessStatus, { bg: string; fg: string }> = {
    APPROVED: { bg: "#E4F3EC", fg: "#0F6E4E" },
    PENDING: { bg: "#FDF0DC", fg: "#92610C" },
    EXPIRED: { bg: "#EDF2F5", fg: "#41596A" },
    REVOKED: { bg: "#FDECEA", fg: "#A32019" },
    REJECTED: { bg: "#EDF2F5", fg: "#41596A" },
    CANCELLED: { bg: "#EDF2F5", fg: "#41596A" },
};
const EVENT_TONE: Record<string, string> = { REVOKED: "#A32019", REVISION: "#92610C" };
const mono = "font-mono text-xs text-[#41596A]";
const pad = (n: number) => String(n).padStart(2, "0");

function short(value: string | null) {
    if (!value) return "—";
    const d = new Date(value);
    return `${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function expiry(r: RecordAccessItemDTO) {
    if (r.status === "REVOKED") return { text: "철회됨", color: "#A32019" };
    if (r.status === "EXPIRED") return { text: "만료됨", color: "#5C7382" };
    if (r.status !== "APPROVED" || !r.expires_at) return { text: "—", color: "#5C7382" };
    const days = Math.ceil((new Date(r.expires_at).getTime() - Date.now()) / 86_400_000);
    return { text: `D-${days}`, color: days <= 7 ? "#A32019" : "#41596A" };
}

export default function RecordAccessPage() {
    const [status, setStatus] = useState("");
    const [q, setQ] = useState("");
    const [term, setTerm] = useState("");
    const [page, setPage] = useState(1);
    const [busyId, setBusyId] = useState<number | null>(null);
    const { data, error, loading, reload, setError } = useAdminQuery(
        (signal) => recordAccessApi({ status, q: term, page }, signal),
        [status, term, page],
    );
    const s = data?.stats;
    const stats = [
        { label: "유효 권한", value: String(s?.valid ?? "—"), tone: "#0F6E4E", note: "승인 후 만료 전" },
        { label: "만료 임박", value: String(s?.expiring ?? "—"), tone: "#92610C", note: "7일 이내 만료" },
        { label: "산모 동의 대기", value: String(s?.pending ?? "—"), tone: "#1B3E59", note: "운영자 개입 없음" },
        { label: "이번 달 철회", value: String(s?.revoked_month ?? "—"), tone: "#A32019", note: "revoked_at 기준" },
    ];

    // 감사 화면의 철회는 접근 권한만 무효화합니다. 기록 본문은 조회하거나 변경하지 않습니다.
    async function revoke(row: RecordAccessItemDTO) {
        if (!window.confirm(`${row.code} 권한을 강제 철회할까요? 되돌릴 수 없습니다.`)) return;
        setBusyId(row.id);
        try {
            await revokeRecordAccessApi(row.id);
            reload();
        } catch (cause) {
            setError(errorText(cause));
        } finally {
            setBusyId(null);
        }
    }

    return (
        <AdminShell active="record-access" subtitle="관리자 · 진료기록 접근 감사">
            <PageHead
                title="진료기록 접근 감사"
                description="의료진의 진료기록 접근 권한과 열람 이력을 확인합니다. 승인 권한은 산모 본인에게만 있고, 운영자는 기록 내용을 열람할 수 없습니다."
            />

            <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[14px] border border-[#C9E3E0] bg-[#EAF4F3] px-4.5 py-3.5">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10716C" strokeWidth="1.9" aria-hidden="true">
                    <path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6z" />
                    <path d="M9.2 12.2l2 2 3.6-3.9" />
                </svg>
                <p className="min-w-0 flex-[1_1_320px] text-[13px] text-[#1F5C58]">
                    이 화면에는 산모 식별 정보와 기록 내용이 표시되지 않습니다.
                    임신 건은 비식별 ID로만 다루며, 운영자가 할 수 있는 조치는{" "}
                    <strong>권한 강제 철회</strong>뿐입니다.
                </p>
                <span className="text-[12.5px] font-semibold text-[#10716C]">접근 정책 scope v1</span>
            </div>

            <StatGrid stats={stats} />
            <ErrorBox message={error} />

            <div className="mb-3 mt-1 flex flex-wrap items-center gap-2.5">
                <h2 className="text-[15px] font-semibold">접근 권한</h2>
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        setPage(1);
                        setTerm(q);
                    }}
                    className="ml-auto flex flex-wrap gap-2">
                    <select
                        aria-label="상태 필터"
                        value={status}
                        onChange={(e) => {
                            setPage(1);
                            setStatus(e.target.value);
                        }}
                        className={selectClass}>
                        <option value="">전체 상태</option>
                        <option value="APPROVED">APPROVED 유효</option>
                        <option value="PENDING">PENDING 동의 대기</option>
                        <option value="EXPIRED">EXPIRED 만료</option>
                        <option value="REVOKED">REVOKED 철회</option>
                    </select>
                    <input
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="의료진명 · 권한 ID 검색"
                        aria-label="검색"
                        className={`${selectClass} w-55 text-[#294451]`}
                    />
                </form>
            </div>

            <section className={`${cardClass} overflow-hidden`}>
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                {["권한 ID", "의료진", "임신 건", "요청 목적", "상태", "동의 일시", "만료", "열람", "조치"].map((h) => (
                                    <th key={h} className={thClass}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading && !data && <EmptyRow colSpan={9} text="불러오는 중…" />}
                            {data && data.items.length === 0 && <EmptyRow colSpan={9} text="해당하는 접근 권한이 없습니다." />}
                            {data?.items.map((r) => {
                                const tone = TONE[r.status];
                                const exp = expiry(r);
                                return (
                                    <tr key={r.id}>
                                        <td className={`${tdClass} ${mono}`}>{r.code}</td>
                                        <td className={tdClass}>
                                            <span className="font-semibold">{r.doctor_name}</span>{" "}
                                            <span className="text-[#5C7382]">{r.doctor_hospital}</span>
                                        </td>
                                        <td className={`${tdClass} ${mono}`}>{r.pregnancy_code}</td>
                                        <td className={`${tdClass} whitespace-normal text-[#41596A]`}>{r.purpose}</td>
                                        <td className={tdClass}>
                                            <span style={{ background: tone.bg, color: tone.fg }} className={pillClass}>
                                                {r.status}
                                            </span>
                                        </td>
                                        <td className={`${tdClass} text-[#5C7382]`}>{short(r.decided_at)}</td>
                                        <td className={tdClass} style={{ color: exp.color }}>{exp.text}</td>
                                        <td className={`${tdClass} font-semibold`}>{r.views}</td>
                                        <td className={tdClass}>
                                            {r.status === "APPROVED" ? (
                                                <button
                                                    type="button"
                                                    disabled={busyId === r.id}
                                                    onClick={() => revoke(r)}
                                                    className={`${linkButtonClass} text-[#A32019] disabled:opacity-40`}>
                                                    권한 철회
                                                </button>
                                            ) : (
                                                <span className="text-[12.5px] text-[#9AACB8]">—</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>
            {data && data.total > data.page_size && (
                <div className="mt-3 flex">
                    <Pagination page={data.page} total={data.total} pageSize={data.page_size} onPage={setPage} />
                </div>
            )}

            <section className={`${cardClass} mt-5.5 overflow-hidden`}>
                <div className="flex flex-wrap items-center gap-2.5 border-b border-[#EEF2F5] px-5 py-4">
                    <h2 className="text-[15px] font-semibold">열람 이벤트</h2>
                    <span className="text-[12.5px] text-[#5C7382]">
                        무엇을 열었는지만 기록되고 내용은 저장되지 않습니다
                    </span>
                    <button
                        type="button"
                        disabled
                        title="내보내기 API 준비 중"
                        className="ml-auto h-9 rounded-[11px] border border-[#DCE5EC] bg-white px-3.5 text-[12.5px] text-[#294451] disabled:opacity-50">
                        감사 로그 내보내기
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                {["일시", "권한 ID", "의료진", "이벤트", "대상 범위", "payload hash"].map((h) => (
                                    <th key={h} className={thClass}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {data && data.events.length === 0 && <EmptyRow colSpan={6} text="기록된 열람 이벤트가 없습니다." />}
                            {data?.events.map((e, i) => (
                                <tr key={i}>
                                    <td className={`${tdClass} text-[#5C7382]`}>{short(e.occurred_at)}</td>
                                    <td className={`${tdClass} ${mono}`}>{e.code}</td>
                                    <td className={tdClass}>{e.doctor_name}</td>
                                    <td className={tdClass}>
                                        <span style={{ color: EVENT_TONE[e.action] ?? "#1B3E59" }} className="font-semibold">
                                            {e.action_label}
                                        </span>
                                    </td>
                                    <td className={`${tdClass} text-[#41596A]`}>{e.scope}</td>
                                    <td className={`${tdClass} font-mono text-xs text-[#7E96A5]`}>{e.hash}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </AdminShell>
    );
}
