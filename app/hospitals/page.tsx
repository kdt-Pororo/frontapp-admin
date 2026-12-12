"use client";

import { useState } from "react";
import { bulkUpdateHospitalsApi, listHospitalsApi, updateHospitalApi } from "@/api/admin.api";
import type { HospitalDTO, HospitalTab, PrenatalStatus } from "@/types/admin.type";
import AdminShell, {
    EmptyRow,
    ErrorBox,
    PageHead,
    Pagination,
    StatGrid,
    TabButtons,
    cardClass,
    errorText,
    primaryButtonClass,
    tdClass,
    thClass,
    useAdminQuery,
} from "../_components/AdminShell";

const DEL = { label: "분만", bg: "#E4F3EC", fg: "#0F6E4E" };
const OBG = { label: "산부인과", bg: "#E8EFF7", fg: "#1B3E59" };
const PRENATAL: Record<PrenatalStatus, { label: string; bg: string; fg: string; bd: string }> = {
    AVAILABLE: { label: "가능", bg: "#E4F3EC", fg: "#0F6E4E", bd: "#BFE2D2" },
    UNAVAILABLE: { label: "불가", bg: "#EDF2F5", fg: "#41596A", bd: "#DCE5EC" },
    UNCONFIRMED: { label: "미확정", bg: "#FDF0DC", fg: "#92610C", bd: "#F0DCBC" },
};
const TAB_LABELS: { key: HospitalTab; label: string }[] = [
    { key: "UNCONFIRMED", label: "산전 진료 미확정" },
    { key: "NOGEO", label: "좌표 누락" },
    { key: "OFF", label: "비활성" },
    { key: "ALL", label: "전체" },
];
const BULK_OPTIONS: { value: string; label: string; patch: { prenatal_service_status?: PrenatalStatus; is_active?: boolean } }[] = [
    { value: "P:AVAILABLE", label: "산전 진료 → 가능", patch: { prenatal_service_status: "AVAILABLE" } },
    { value: "P:UNAVAILABLE", label: "산전 진료 → 불가", patch: { prenatal_service_status: "UNAVAILABLE" } },
    { value: "P:UNCONFIRMED", label: "산전 진료 → 미확정", patch: { prenatal_service_status: "UNCONFIRMED" } },
    { value: "A:off", label: "노출 → 숨김", patch: { is_active: false } },
    { value: "A:on", label: "숨김 → 노출", patch: { is_active: true } },
];
const INTERACTIVE = "input, select, button, label, a, textarea";
const tag = "inline-block rounded-full px-2.25 py-0.5 text-[11px] font-bold";
const code = "rounded bg-[#EDF2F5] px-1.25 py-px font-mono text-xs";
const fmt = (n: number | undefined) => (n === undefined ? "—" : n.toLocaleString());

export default function HospitalsPage() {
    const [tab, setTab] = useState<HospitalTab>("UNCONFIRMED");
    const [q, setQ] = useState("");
    const [term, setTerm] = useState("");
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<number[]>([]);
    const [allMatching, setAllMatching] = useState(false);
    const [bulk, setBulk] = useState("");
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [overrides, setOverrides] = useState<Record<number, Partial<HospitalDTO>>>({});
    const { data, error, loading, reload, setError } = useAdminQuery(
        (signal) => listHospitalsApi({ tab, q: term, page }, signal),
        [tab, term, page],
    );
    const s = data?.stats;
    const stats = [
        { label: "등록 의료기관", value: fmt(s?.total), tone: "#294451", note: s ? `분만 ${fmt(s.delivery)} · 산부인과 ${fmt(s.obgyn)} (중복 ${fmt(s.both)})` : "" },
        { label: "산전 진료 미확정", value: fmt(s?.unconfirmed), tone: "#92610C", note: "UNCONFIRMED · 검색 노출 제외 중" },
        { label: "좌표 누락", value: fmt(s?.nogeo), tone: "#A32019", note: "지도에 표시되지 않음" },
        { label: "비활성", value: fmt(s?.off), tone: "#5C7382", note: "폐업 확인 또는 수동 숨김" },
    ];
    const sources = [
        { flag: DEL, name: "분만 가능 의료기관", note: "종별·야간진료 여부가 이 목록에서만 들어옵니다.", count: s?.delivery },
        { flag: OBG, name: "산부인과 개설 기관", note: "산부인과 전문의 수가 이 목록에서 들어옵니다.", count: s?.obgyn },
    ];
    const tabs = TAB_LABELS.map((t) => ({ ...t, count: data?.tabs[t.key] ?? 0 }));

    const rows = data?.items ?? [];
    const allOn = allMatching || (rows.length > 0 && rows.every((r) => selected.includes(r.id)));
    const targetCount = allMatching ? (data?.total ?? 0) : selected.length;
    const toggleRow = (id: number) => {
        setAllMatching(false);
        setSelected((cur) => (cur.includes(id) ? cur.filter((v) => v !== id) : [...cur, id]));
    };
    const resetSelection = () => {
        setAllMatching(false);
        setSelected([]);
        setNotice("");
    };

    // 전체 선택은 현재 페이지의 ID가 아닌 서버 검색 조건 전체를 저장 대상으로 전달합니다.
    async function applyBulk() {
        const option = BULK_OPTIONS.find((o) => o.value === bulk);
        if (!option || !targetCount) return;
        if (!window.confirm(`${allMatching ? "조건에 맞는 전체 " : "선택한 "}${targetCount.toLocaleString()}개 병원을 "${option.label}"(으)로 변경합니다.`)) return;
        setBusy(true);
        setNotice("");
        setError("");
        try {
            const r = await bulkUpdateHospitalsApi({
                ...(allMatching ? { all_matching: true, tab, q: term } : { ids: selected }),
                ...option.patch,
            });
            setNotice(`${r.updated.toLocaleString()}개 병원을 변경했습니다.`);
            setSelected([]);
            setAllMatching(false);
            setBulk("");
            reload();
        } catch (cause) {
            setError(errorText(cause));
        } finally {
            setBusy(false);
        }
    }

    async function save(h: HospitalDTO, patch: { prenatal_service_status?: PrenatalStatus; is_active?: boolean }) {
        setOverrides((cur) => ({ ...cur, [h.id]: { ...cur[h.id], ...patch } }));
        try {
            await updateHospitalApi(h.id, patch);
            reload();
        } catch (cause) {
            setOverrides((cur) => ({ ...cur, [h.id]: {} }));
            setError(errorText(cause));
        }
    }

    return (
        <AdminShell active="hospitals" subtitle="관리자 · 병원 디렉터리">
            <PageHead
                title="병원 디렉터리"
                description="공공데이터 CSV로 적재된 의료기관을 검수합니다. 산전 진료 가능 여부는 자동으로 판별되지 않아 운영자가 확정해야 지도와 검색에 반영됩니다."
                action={
                    <button type="button" className={`${primaryButtonClass} disabled:opacity-50`} disabled title="병원 등록 API 준비 중">
                        병원 직접 추가
                    </button>
                }
            />

            <StatGrid stats={stats} />

            <section className={`${cardClass} mb-4.5 p-5`}>
                <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
                    <h2 className="text-[15px] font-semibold">데이터 출처</h2>
                    <span className="text-[12.5px] text-[#5C7382]">
                        두 CSV 중 최소 하나에서 유래해야 저장됩니다 (ck_hospital_origin)
                    </span>
                </div>
                <div className="flex flex-wrap gap-3.5">
                    {sources.map((src) => (
                        <div key={src.name} className="min-w-0 flex-[1_1_300px] rounded-[14px] border border-[#E6EDF2] bg-[#F8FBFC] p-4">
                            <div className="mb-2.5 flex flex-wrap items-center gap-2">
                                <span style={{ background: src.flag.bg, color: src.flag.fg }} className={tag}>
                                    {src.flag.label}
                                </span>
                                <span className="text-sm font-semibold">{src.name}</span>
                            </div>
                            <p className="mb-3 text-[12.5px] text-[#5C7382]">{src.note}</p>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <span className="text-xs text-[#5C7382]">적재 {fmt(src.count)}건</span>
                                <button
                                    type="button"
                                    disabled
                                    title="서버 시작 시 비어 있으면 자동 적재됩니다"
                                    className="ml-auto h-8.5 rounded-[10px] border border-[#DCE5EC] bg-white px-3.25 text-[12.5px] text-[#294451] disabled:opacity-50">
                                    CSV 재적재
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <ErrorBox message={error} />
            {notice && (
                <p role="status" className="mb-4 rounded-xl bg-[#E4F3EC] p-4 text-sm text-[#0F6E4E]">
                    {notice}
                </p>
            )}

            <div className="mb-3 flex flex-wrap items-center gap-2.5">
                <TabButtons
                    tabs={tabs}
                    active={tab}
                    onPick={(t) => {
                        setPage(1);
                        resetSelection();
                        setTab(t);
                    }}
                />
                <form
                    className="ml-auto"
                    onSubmit={(e) => {
                        e.preventDefault();
                        setPage(1);
                        resetSelection();
                        setTerm(q);
                    }}>
                    <input
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="병원명 · 주소 검색"
                        aria-label="검색"
                        className="h-10.5 w-60 rounded-xl border border-[#DCE5EC] bg-white px-3.25 text-[13px] text-[#294451]"
                    />
                </form>
            </div>

            <section className={`${cardClass} mb-4 overflow-hidden`}>
                <div className="flex items-center gap-3.5 border-b border-[#EDF2F5] px-4.5 py-3.5">
                    <p className="flex-none whitespace-nowrap text-[13.5px] text-[#41596A]">
                        선택 <strong className="text-[#10716C]">{targetCount.toLocaleString()}</strong>개
                    </p>
                    {data && data.total > rows.length && !allMatching && allOn && (
                        <button
                            type="button"
                            onClick={() => setAllMatching(true)}
                            className="h-9 flex-none whitespace-nowrap rounded-[10px] border border-[#BFE2D2] bg-[#E4F3EC] px-3.5 text-[12.5px] font-semibold text-[#0F6E4E]">
                            조건에 맞는 전체 {data.total.toLocaleString()}개 선택
                        </button>
                    )}
                    {allMatching && (
                        <button
                            type="button"
                            onClick={resetSelection}
                            className="h-9 flex-none whitespace-nowrap rounded-[10px] border border-[#DCE5EC] bg-white px-3.5 text-[12.5px] text-[#41596A]">
                            전체 선택 해제
                        </button>
                    )}
                    <div className="ml-auto flex flex-none gap-2">
                        <select
                            aria-label="일괄 처리"
                            value={bulk}
                            onChange={(e) => setBulk(e.target.value)}
                            className="h-10.5 rounded-xl border border-[#DCE5EC] bg-white px-3.25 text-[13.5px] text-[#294451]">
                            <option value="">일괄 처리 선택</option>
                            <optgroup label="산전 진료">
                                {BULK_OPTIONS.filter((o) => o.value.startsWith("P:")).map((o) => (
                                    <option key={o.value} value={o.value}>{o.label}</option>
                                ))}
                            </optgroup>
                            <optgroup label="노출">
                                {BULK_OPTIONS.filter((o) => o.value.startsWith("A:")).map((o) => (
                                    <option key={o.value} value={o.value}>{o.label}</option>
                                ))}
                            </optgroup>
                        </select>
                        <button
                            type="button"
                            onClick={applyBulk}
                            disabled={busy || !bulk || !targetCount}
                            className={`${primaryButtonClass} disabled:opacity-40`}>
                            {busy ? "적용 중…" : "적용"}
                        </button>
                    </div>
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
                                            setSelected(allOn || allMatching ? [] : rows.map((r) => r.id));
                                        }}
                                    />
                                </th>
                                {["병원명", "종별", "주소", "출처", "야간진료", "전문의", "좌표", "산전 진료", "노출"].map((h) => (
                                    <th key={h} className={thClass}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading && !data && <EmptyRow colSpan={10} text="불러오는 중…" />}
                            {data && data.items.length === 0 && <EmptyRow colSpan={10} text="해당하는 병원이 없습니다." />}
                            {data?.items.map((row) => {
                                const h = { ...row, ...overrides[row.id] };
                                const p = PRENATAL[h.prenatal_service_status] ?? PRENATAL.UNCONFIRMED;
                                const night = h.night_service === null ? "—" : h.night_service ? "가능" : "불가";
                                return (
                                    <tr
                                        key={h.id}
                                        onClick={(e) => {
                                            if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
                                            toggleRow(h.id);
                                        }}
                                        className={`cursor-pointer ${allMatching || selected.includes(h.id) ? "bg-[#F1F8F7]" : "hover:bg-[#F8FBFC]"}`}>
                                        <td className={tdClass}>
                                            <input
                                                type="checkbox"
                                                aria-label={`${h.name} 선택`}
                                                checked={allMatching || selected.includes(h.id)}
                                                onChange={() => toggleRow(h.id)}
                                            />
                                        </td>
                                        <td className={`${tdClass} font-semibold`}>{h.name}</td>
                                        <td className={`${tdClass} text-[#41596A]`}>{h.type}</td>
                                        <td className={`${tdClass} whitespace-normal text-[#5C7382]`}>{h.address}</td>
                                        <td className={tdClass}>
                                            {[h.from_delivery_list && DEL, h.from_obgyn_list && OBG].filter((o) => !!o).map((o) => (
                                                <span key={o.label} style={{ background: o.bg, color: o.fg }} className={`${tag} mr-1`}>
                                                    {o.label}
                                                </span>
                                            ))}
                                        </td>
                                        <td className={`${tdClass} ${night === "—" ? "text-[#9AACB8]" : "text-[#41596A]"}`}>{night}</td>
                                        <td className={`${tdClass} text-[#41596A]`}>
                                            {h.specialists === null ? "—" : `${h.specialists}명`}
                                        </td>
                                        <td className={`${tdClass} ${h.has_geo ? "text-[#41596A]" : "font-bold text-[#A32019]"}`}>
                                            {h.has_geo ? "확인됨" : "누락"}
                                        </td>
                                        <td className={tdClass}>
                                            <select
                                                aria-label={`${h.name} 산전 진료 상태`}
                                                value={h.prenatal_service_status}
                                                onChange={(e) => save(row, { prenatal_service_status: e.target.value as PrenatalStatus })}
                                                style={{ background: p.bg, color: p.fg, borderColor: p.bd }}
                                                className="h-8.5 rounded-[9px] border px-2.25 text-[12.5px] font-semibold">
                                                {(Object.keys(PRENATAL) as PrenatalStatus[]).map((k) => (
                                                    <option key={k} value={k}>{PRENATAL[k].label}</option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className={tdClass}>
                                            <label className="flex cursor-pointer items-center gap-1.75 text-[12.5px] text-[#41596A]">
                                                <input
                                                    type="checkbox"
                                                    checked={h.is_active}
                                                    onChange={() => save(row, { is_active: !h.is_active })}
                                                />
                                                <span>{h.is_active ? "노출" : "숨김"}</span>
                                            </label>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>

            {data && data.total > data.page_size && (
                <div className="mb-4 flex">
                    <Pagination page={data.page} total={data.total} pageSize={data.page_size} onPage={(p) => {
                    // 조건에 맞는 전체 선택은 페이지를 넘겨도 유지합니다.
                    if (!allMatching) setSelected([]);
                    setNotice("");
                    setPage(p);
                }} />
                </div>
            )}

            <div className="flex flex-wrap gap-3.5">
                <p className="min-w-0 flex-[1_1_340px] rounded-xl border border-[#F0DCBC] bg-[#FFF8EC] px-4 py-3.5 text-[12.5px] text-[#7A510A]">
                    <strong>야간진료는 분만 목록 출처에만 입력됩니다.</strong>{" "}
                    산부인과 목록에서만 들어온 병원은{" "}
                    <code className={code}>hospital_night_service</code>가
                    NULL이어야 저장됩니다 (ck_hospital_night_origin). 화면에서도
                    입력이 막혀 있어야 제약 위반 저장 시도가 줄어듭니다.
                </p>
                <p className="min-w-0 flex-[1_1_340px] rounded-xl border border-[#E6EDF2] bg-[#F8FBFC] px-4 py-3.5 text-[12.5px] text-[#41596A]">
                    <strong>좌표가 없으면 지도에 뜨지 않습니다.</strong> 위경도
                    누락 건은 주소 기반 지오코딩 후 운영자가 확인합니다. 의료진
                    가입 시 입력한 소속 병원명이 디렉터리와 매칭되지 않으면{" "}
                    <code className={code}>doctor.hospital_id</code>가 비어 자격
                    검토 화면에 경고가 표시됩니다.
                </p>
            </div>
        </AdminShell>
    );
}
