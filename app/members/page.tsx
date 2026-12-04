"use client";

import { useState } from "react";
import { listMembersApi, updateMemberStatusApi } from "@/api/admin.api";
import type { MemberQuery, MemberStatus } from "@/types/admin.type";
import AdminShell, {
    EmptyRow,
    ErrorBox,
    PageHead,
    Pagination,
    cardClass,
    errorText,
    ghostButtonClass,
    linkButtonClass,
    primaryButtonClass,
    tdClass,
    thClass,
    useAdminQuery,
} from "../_components/AdminShell";

const PREG_TONE = {
    PREBIRTH: { bg: "#E4F3EC", fg: "#0F6E4E" },
    BIRTH: { bg: "#EDF2F5", fg: "#41596A" },
    NONE: { bg: "#F8FBFC", fg: "#5C7382" },
};
const STATUS: Record<MemberStatus, { label: string; color: string }> = {
    ACTIVE: { label: "활성", color: "#0F6E4E" },
    SUSPENDED: { label: "정지", color: "#A32019" },
    WITHDRAWN: { label: "탈퇴", color: "#5C7382" },
};
const FILTERS: [keyof MemberQuery, string, [string, string][]][] = [
    ["provider", "가입 경로", [["", "전체"], ["KAKAO", "KAKAO"], ["NAVER", "NAVER"], ["GOOGLE", "GOOGLE"]]],
    ["status", "계정 상태", [["", "전체"], ["ACTIVE", "활성"], ["SUSPENDED", "정지"], ["WITHDRAWN", "탈퇴"]]],
    ["pregnancy", "임신 상태", [["", "전체"], ["PREBIRTH", "PREBIRTH 진행 중"], ["BIRTH", "BIRTH 종료"], ["NONE", "등록 없음"]]],
    ["guardian", "보호자 연결", [["", "전체"], ["YES", "연결 있음"], ["NO", "연결 없음"]]],
];
const EMPTY: MemberQuery = { field: "name", q: "", joined_from: "", joined_to: "", provider: "", status: "", pregnancy: "", guardian: "", sort: "new", page: 1 };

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
    const [bulk, setBulk] = useState<"" | "SUSPEND" | "RESTORE">("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const { data, error, loading, reload, setError } = useAdminQuery(
        (signal) => listMembersApi(query, signal),
        [query],
    );
    const rows = data?.items ?? [];
    const allOn = rows.length > 0 && rows.every((r) => selected.includes(r.id));
    const set = (patch: Partial<MemberQuery>) => setForm((f) => ({ ...f, ...patch }));
    const search = (next: MemberQuery) => {
        setSelected([]);
        setNotice("");
        setQuery(next);
    };

    async function applyBulk() {
        if (!bulk || !selected.length) return;
        setBusy(true);
        setNotice("");
        try {
            const r = await updateMemberStatusApi(selected, bulk);
            setNotice(`${r.updated}명의 계정 상태를 변경했습니다.`);
            setSelected([]);
            reload();
        } catch (cause) {
            setError(errorText(cause));
        } finally {
            setBusy(false);
        }
    }

    return (
        <AdminShell active="members" subtitle="관리자 · 회원 관리">
            <PageHead
                title="회원 관리"
                description="산모 · 보호자 계정의 상태를 확인하고 처리합니다. 임신 기록과 증상 일지는 이 화면에서 열람할 수 없습니다."
                action={
                    <button type="button" className={ghostButtonClass} disabled title="내보내기 API 준비 중">
                        목록 내보내기
                    </button>
                }
            />

            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    search({ ...form, page: 1 });
                }}
                className={`${cardClass} mb-4 p-5.5`}>
                <h2 className="sr-only">검색 조건</h2>
                <div className="grid grid-cols-4 gap-4">
                    <div className="col-span-2">
                        <label className={labelClass} htmlFor="kw">검색어</label>
                        <div className="flex gap-2.5">
                            <select
                                aria-label="검색 대상"
                                value={form.field}
                                onChange={(e) => set({ field: e.target.value as MemberQuery["field"] })}
                                className={`${fieldClass} w-31 flex-none`}>
                                <option value="name">이름</option>
                                <option value="nickname">닉네임</option>
                                <option value="email">이메일</option>
                                <option value="code">초대 코드</option>
                            </select>
                            <input
                                id="kw"
                                type="text"
                                placeholder="두 글자 이상 입력"
                                value={form.q}
                                onChange={(e) => set({ q: e.target.value })}
                                className={`${fieldClass} min-w-0 flex-1`}
                            />
                        </div>
                    </div>
                    <div className="col-span-2">
                        <span className={labelClass}>가입일</span>
                        <div className="flex items-center gap-2.5">
                            <input
                                type="date"
                                value={form.joined_from}
                                onChange={(e) => set({ joined_from: e.target.value })}
                                aria-label="가입일 시작"
                                className={`${fieldClass} min-w-0 flex-1`}
                            />
                            <span className="text-[#9AACB8]">~</span>
                            <input
                                type="date"
                                value={form.joined_to}
                                onChange={(e) => set({ joined_to: e.target.value })}
                                aria-label="가입일 종료"
                                className={`${fieldClass} min-w-0 flex-1`}
                            />
                        </div>
                    </div>
                    {FILTERS.map(([key, label, options]) => (
                        <div key={key}>
                            <label className={labelClass} htmlFor={key}>{label}</label>
                            <select
                                id={key}
                                value={String(form[key] ?? "")}
                                onChange={(e) => set({ [key]: e.target.value })}
                                className={fieldClass}>
                                {options.map(([v, l]) => (
                                    <option key={v} value={v}>{l}</option>
                                ))}
                            </select>
                        </div>
                    ))}
                </div>
                <div className="mt-4.5 flex justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={() => {
                            setForm(EMPTY);
                            search(EMPTY);
                        }}
                        className={`${ghostButtonClass} px-5 text-[#41596A]`}>
                        초기화
                    </button>
                    <button type="submit" className={`${primaryButtonClass} px-7`}>
                        검색
                    </button>
                </div>
            </form>

            <ErrorBox message={error} />
            {notice && (
                <p role="status" className="mb-4 rounded-xl bg-[#E4F3EC] p-4 text-sm text-[#0F6E4E]">
                    {notice}
                </p>
            )}

            <div className="mb-3 flex flex-wrap items-center gap-2.5">
                <p className="text-[13.5px] text-[#41596A]">
                    총 <strong className="text-[#294451]">{(data?.total ?? 0).toLocaleString()}</strong>명 · 선택{" "}
                    <strong className="text-[#10716C]">{selected.length}</strong>명
                </p>
                <div className="ml-auto flex flex-wrap gap-2.5">
                    <select
                        aria-label="일괄 처리"
                        value={bulk}
                        onChange={(e) => setBulk(e.target.value as typeof bulk)}
                        className={`${fieldClass} w-auto`}>
                        <option value="">일괄 처리 선택</option>
                        <option value="SUSPEND">계정 정지</option>
                        <option value="RESTORE">정지 해제</option>
                        <option value="" disabled>안내 푸시 발송 (준비 중)</option>
                    </select>
                    <button
                        type="button"
                        onClick={applyBulk}
                        disabled={busy || !bulk || !selected.length}
                        className={`${ghostButtonClass} px-4 text-[#41596A] disabled:opacity-40`}>
                        적용
                    </button>
                    <select
                        aria-label="정렬"
                        value={query.sort}
                        onChange={(e) => {
                            const sort = e.target.value as "new" | "old";
                            set({ sort });
                            search({ ...query, sort, page: 1 });
                        }}
                        className={`${fieldClass} w-auto`}>
                        <option value="new">가입일 최신순</option>
                        <option value="old">가입일 오래된순</option>
                    </select>
                </div>
            </div>

            <section className={`${cardClass} mb-4 overflow-hidden`}>
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                <th className={`${thClass} w-11`}>
                                    <input
                                        type="checkbox"
                                        aria-label="전체 선택"
                                        checked={allOn}
                                        onChange={() => setSelected(allOn ? [] : rows.map((r) => r.id))}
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
                                    <tr key={r.id}>
                                        <td className={tdClass}>
                                            <input
                                                type="checkbox"
                                                aria-label={`${r.name} 선택`}
                                                checked={selected.includes(r.id)}
                                                onChange={() =>
                                                    setSelected((cur) =>
                                                        cur.includes(r.id) ? cur.filter((v) => v !== r.id) : [...cur, r.id],
                                                    )
                                                }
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
                                                {r.pregnancy_label}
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
                        onPage={(page) => search({ ...query, page })}
                    />
                )}
            </div>
        </AdminShell>
    );
}
