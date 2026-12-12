"use client";

import { useState } from "react";
import { listMembersApi } from "@/api/admin.api";
import type { MemberQuery, MemberStatus } from "@/types/admin.type";
import NotifyMembersModal from "../_components/NotifyMembersModal";
import AdminShell, {
    EmptyRow,
    ErrorBox,
    PageHead,
    Pagination,
    cardClass,
    ghostButtonClass,
    linkButtonClass,
    primaryButtonClass,
    tdClass,
    thClass,
    useAdminQuery,
} from "../_components/AdminShell";

const INTERACTIVE = "input, select, button, label, a, textarea";
const PREG_TONE = {
    PREBIRTH: { bg: "#E4F3EC", fg: "#0F6E4E" },
    BIRTH: { bg: "#EDF2F5", fg: "#41596A" },
    NONE: { bg: "#F8FBFC", fg: "#5C7382" },
};
const PREG_LABEL = { PREBIRTH: "임신 중", BIRTH: "임신 종료", NONE: "등록 없음" };
const STATUS: Record<MemberStatus, { label: string; color: string }> = {
    ACTIVE: { label: "활성", color: "#0F6E4E" },
    WITHDRAWN: { label: "탈퇴", color: "#5C7382" },
};
const FILTERS: [keyof MemberQuery, string, [string, string][]][] = [
    ["provider", "가입 경로", [["", "전체"], ["KAKAO", "KAKAO"], ["NAVER", "NAVER"], ["GOOGLE", "GOOGLE"]]],
    ["status", "계정 상태", [["", "전체"], ["ACTIVE", "활성"], ["WITHDRAWN", "탈퇴"]]],
    ["pregnancy", "임신 상태", [["", "전체"], ["PREBIRTH", "임신 중"], ["BIRTH", "임신 종료"], ["NONE", "등록 없음"]]],
    ["guardian", "보호자 연결", [["", "전체"], ["YES", "연결 있음"], ["NO", "연결 없음"]]],
];
const EMPTY: MemberQuery = { q: "", joined_from: "", joined_to: "", provider: "", status: "", pregnancy: "", guardian: "", sort: "new", page: 1 };

const labelClass = "mb-1.75 block text-[12.5px] font-semibold text-[#5C7382]";
const fieldClass =
    "h-10.5 w-full rounded-xl border border-[#DCE5EC] bg-white px-3.25 text-[13.5px] text-[#294451]";

function day(value: string) {
    const d = new Date(value);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

export default function MembersPage() {
    const [form, setForm] = useState<MemberQuery>(EMPTY);
    const [query, setQuery] = useState<MemberQuery>(EMPTY);
    const [selected, setSelected] = useState<number[]>([]);
    const { data, error, loading } = useAdminQuery(
        (signal) => listMembersApi(query, signal),
        [query],
    );
    const rows = data?.items ?? [];
    // 조건 전체 선택과 현재 페이지의 개별 선택을 구분해 알림 대상 범위를 보존합니다.
    const [allMatching, setAllMatching] = useState(false);
    const selectable = rows.filter((r) => r.status !== "WITHDRAWN");
    const allOn = allMatching || (selectable.length > 0 && selectable.every((r) => selected.includes(r.id)));
    const [notifyOpen, setNotifyOpen] = useState(false);
    const [notice, setNotice] = useState("");
    const set = (patch: Partial<MemberQuery>) => setForm((f) => ({ ...f, ...patch }));
    const targetCount = allMatching ? (data?.total ?? 0) : selected.length;
    const toggleRow = (id: number) => {
        setAllMatching(false);
        setSelected((cur) => (cur.includes(id) ? cur.filter((v) => v !== id) : [...cur, id]));
    };
    const search = (next: MemberQuery) => {
        setAllMatching(false);
        setSelected([]);
        setNotice("");
        setQuery(next);
    };

    return (
        <AdminShell active="members" subtitle="관리자 · 회원 관리 및 알람">
            <PageHead
                title="회원 관리 및 알람"
                description="산모 · 보호자 계정의 상태를 확인하고 처리합니다. 임신 기록과 증상 일지는 이 화면에서 열람할 수 없습니다."
                action={
                    <button type="button" className={ghostButtonClass} disabled title="내보내기 API 준비 중">
                        목록 내보내기
                    </button>
                }
            />

            <section className={`${cardClass} mb-4 p-4.5`}>
                <h2 className="sr-only">카테고리 선택</h2>
                <div className="grid grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.6fr)_auto] items-end gap-3.5">
                    {FILTERS.map(([key, label, options]) => (
                        <div key={key}>
                            <label className={labelClass} htmlFor={key}>{label}</label>
                            <select
                                id={key}
                                value={String(query[key] ?? "")}
                                onChange={(e) => search({ ...query, [key]: e.target.value, page: 1 })}
                                className={fieldClass}>
                                {options.map(([v, l]) => (
                                    <option key={v} value={v}>{l}</option>
                                ))}
                            </select>
                        </div>
                    ))}
                    <div>
                        <span className={labelClass}>가입일</span>
                        <div className="flex items-center gap-1.5">
                            <input
                                type="date"
                                value={query.joined_from}
                                onChange={(e) => search({ ...query, joined_from: e.target.value, page: 1 })}
                                aria-label="가입일 시작"
                                className={`${fieldClass} min-w-0 flex-1`}
                            />
                            <span className="text-[#9AACB8]">~</span>
                            <input
                                type="date"
                                value={query.joined_to}
                                onChange={(e) => search({ ...query, joined_to: e.target.value, page: 1 })}
                                aria-label="가입일 종료"
                                className={`${fieldClass} min-w-0 flex-1`}
                            />
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setForm(EMPTY);
                            search(EMPTY);
                        }}
                        className={`${ghostButtonClass} h-10.5 px-4 text-[#41596A]`}>
                        초기화
                    </button>
                </div>
            </section>

            <ErrorBox message={error} />
            {notice && (
                <p role="status" className="mb-4 rounded-xl bg-[#E4F3EC] p-4 text-sm text-[#0F6E4E]">
                    {notice}
                </p>
            )}

            <section className={`${cardClass} mb-4 overflow-hidden`}>
                <div className="flex items-center gap-3.5 border-b border-[#EDF2F5] px-4.5 py-3.5">
                    <div className="flex flex-none gap-2">
                        <button
                            type="button"
                            onClick={() => setNotifyOpen(true)}
                            disabled={!targetCount}
                            className={`${primaryButtonClass} whitespace-nowrap disabled:opacity-40`}>
                            {targetCount ? `알람 보내기 (${targetCount.toLocaleString()}명)` : "알람 보내기"}
                        </button>
                        {data && data.total > selectable.length && !allMatching && allOn && (
                            <button
                                type="button"
                                onClick={() => setAllMatching(true)}
                                className="h-10.5 whitespace-nowrap rounded-xl border border-[#BFE2D2] bg-[#E4F3EC] px-3.5 text-[12.5px] font-semibold text-[#0F6E4E]">
                                조건에 맞는 전체 {data.total.toLocaleString()}명 선택
                            </button>
                        )}
                        {allMatching && (
                            <button
                                type="button"
                                onClick={() => {
                                    setAllMatching(false);
                                    setSelected([]);
                                }}
                                className="h-10.5 whitespace-nowrap rounded-xl border border-[#DCE5EC] bg-white px-3.5 text-[12.5px] text-[#41596A]">
                                전체 선택 해제
                            </button>
                        )}
                        <select
                            aria-label="정렬"
                            value={query.sort}
                            onChange={(e) => {
                                const sort = e.target.value as "new" | "old";
                                search({ ...query, sort, page: 1 });
                            }}
                            className={`${fieldClass} w-auto`}>
                            <option value="new">가입일 최신순</option>
                            <option value="old">가입일 오래된순</option>
                        </select>
                    </div>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            search({ ...query, q: form.q, page: 1 });
                        }}
                        className="ml-auto flex w-80 min-w-0 gap-2">
                        <input
                            type="search"
                            aria-label="검색"
                            placeholder="이름 검색 후 Enter"
                            value={form.q}
                            onChange={(e) => set({ q: e.target.value })}
                            className={`${fieldClass} min-w-0 flex-1`}
                        />
                    </form>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                <th className={`${thClass} w-11`}>
                                    <input
                                        type="checkbox"
                                        aria-label="전체 선택"
                                        checked={allOn}
                                        onChange={() => {
                                            setAllMatching(false);
                                            setSelected(allOn || allMatching ? [] : selectable.map((r) => r.id));
                                        }}
                                    />
                                </th>
                                {["회원번호", "이름 · 닉네임", "가입 경로", "연락처", "임신 상태", "보호자", "계정", "가입일", "관리"].map((h) => (
                                    <th key={h} className={thClass}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {!loading && rows.length === 0 && <EmptyRow colSpan={10} text="조건에 맞는 회원이 없습니다." />}
                            {loading && !data && <EmptyRow colSpan={10} text="불러오는 중…" />}
                            {rows.map((r) => {
                                const tone = PREG_TONE[r.pregnancy];
                                return (
                                    <tr
                                        key={r.id}
                                        onClick={(e) => {
                                            if (r.status === "WITHDRAWN" || (e.target as HTMLElement).closest(INTERACTIVE)) return;
                                            toggleRow(r.id);
                                        }}
                                        className={r.status === "WITHDRAWN" ? "" : `cursor-pointer ${allMatching || selected.includes(r.id) ? "bg-[#F1F8F7]" : "hover:bg-[#F8FBFC]"}`}>
                                        <td className={tdClass}>
                                            <input
                                                type="checkbox"
                                                aria-label={`${r.name} 선택`}
                                                checked={r.status !== "WITHDRAWN" && (allMatching || selected.includes(r.id))}
                                                disabled={r.status === "WITHDRAWN"}
                                                onChange={() => toggleRow(r.id)}
                                            />
                                        </td>
                                        <td className={`${tdClass} text-[#5C7382]`}>U-{r.id}</td>
                                        <td className={tdClass}>
                                            <span className="font-semibold">{r.name}</span>{" "}
                                            <span className="text-[#5C7382]">@{r.nickname}</span>
                                        </td>
                                        <td className={tdClass}>
                                            <span className="inline-block rounded-full bg-[#EDF2F5] px-2.25 py-0.5 text-[11.5px] font-semibold text-[#41596A]">
                                                {r.provider}
                                            </span>
                                        </td>
                                        <td className={`${tdClass} text-[#5C7382]`}>{r.phone}</td>
                                        <td className={tdClass}>
                                            <span
                                                style={{ background: tone.bg, color: tone.fg }}
                                                className="inline-block rounded-full px-2.5 py-0.75 text-[11.5px] font-semibold">
                                                {PREG_LABEL[r.pregnancy]}
                                            </span>
                                        </td>
                                        <td className={`${tdClass} text-[#41596A]`}>
                                            {r.guardians ? `보호자 ${r.guardians}` : "연결 없음"}
                                        </td>
                                        <td className={tdClass}>
                                            <span style={{ color: STATUS[r.status].color }} className="font-semibold">
                                                {STATUS[r.status].label}
                                            </span>
                                        </td>
                                        <td className={`${tdClass} text-[#5C7382]`}>{day(r.joined_at)}</td>
                                        <td className={tdClass}>
                                            <button
                                                type="button"
                                                disabled
                                                title="회원 상세 API 준비 중"
                                                className={`${linkButtonClass} font-normal text-[#10716C] disabled:opacity-50`}>
                                                상세
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>

            <div className="flex flex-wrap items-center gap-3">
                <p className="min-w-0 flex-[1_1_300px] text-xs text-[#5C7382]">
                    연락처와 생년월일은 기본 마스킹됩니다. 전체 값 조회는 사유를
                    입력해야 하며 조회 기록이 감사 로그에 남습니다.
                </p>
                {data && (
                    <Pagination
                        page={data.page}
                        total={data.total}
                        pageSize={data.page_size}
                        onPage={(page) => {
                            // 조건에 맞는 전체 선택은 페이지를 넘겨도 유지합니다.
                            if (!allMatching) setSelected([]);
                            setNotice("");
                            setQuery({ ...query, page });
                        }}
                    />
                )}
            </div>
            {notifyOpen && (
                <NotifyMembersModal
                    target={
                        allMatching
                            ? {
                                  all_matching: true,
                                  filter: {
                                      q: query.q,
                                      joined_from: query.joined_from,
                                      joined_to: query.joined_to,
                                      provider: query.provider,
                                      status: query.status,
                                      pregnancy: query.pregnancy,
                                      guardian: query.guardian,
                                  },
                              }
                            : { ids: selected }
                    }
                    count={targetCount}
                    onClose={() => setNotifyOpen(false)}
                    onSent={(sent) => {
                        setNotifyOpen(false);
                        setSelected([]);
                        setAllMatching(false);
                        setNotice(`${sent}명에게 알람을 보냈습니다.`);
                    }}
                />
            )}
        </AdminShell>
    );
}
