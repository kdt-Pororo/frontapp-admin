"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
    AdminApiError,
    listDoctorsApi,
    doctorDetailApi,
    doctorLicenseApi,
    reviewDoctorApi,
} from "@/api/admin.api";
import type {
    DoctorReviewDTO,
    DoctorReviewListDTO,
    ReviewStatus,
} from "@/types/admin.type";
import AdminShell, { PageHead, cardClass } from "./AdminShell";
import LicenseAnalysisPanel from "./LicenseAnalysisPanel";
import ImageForgeryPanel from "./ImageForgeryPanel";

const TONE: Record<ReviewStatus, { label: string; bg: string; fg: string }> = {
    PENDING: { label: "검토 대기", bg: "#FDF0DC", fg: "#92610C" },
    APPROVED: { label: "승인 완료", bg: "#E4F3EC", fg: "#0F6E4E" },
    REJECTED: { label: "반려", bg: "#FDECEA", fg: "#A32019" },
};
const DECISION_TONE: Record<ReviewStatus, string> = {
    PENDING: "#5C7382",
    APPROVED: "#0F6E4E",
    REJECTED: "#A32019",
};
const CHECKS = [
    "면허증의 성명이 제출한 실명과 일치한다",
    "면허번호가 또렷하게 식별되고 제출값과 일치한다",
    "발급기관 직인과 발급일자가 확인된다",
    "소속 병원이 병원 디렉터리에 존재하거나 실재가 확인된다",
];
const PAGE_SIZE = 20;

function pad(n: number) {
    return String(n).padStart(2, "0");
}
function full(value: string | null) {
    if (!value) return "—";
    const d = new Date(value);
    return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function short(value: string | null) {
    if (!value) return "—";
    const d = new Date(value);
    return `${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function VerificationReview() {
    const [pendingTotal, setPendingTotal] = useState<number | null>(null);
    return (
        <AdminShell
            active="doctors"
            subtitle="관리자 · 의료진 가입 신청"
            badges={pendingTotal !== null ? { doctors: pendingTotal } : undefined}>
            <DoctorReviewBody onPendingTotal={setPendingTotal} />
        </AdminShell>
    );
}

function DoctorReviewBody({
    onPendingTotal,
}: {
    onPendingTotal: (total: number) => void;
}) {
    const [filter, setFilter] = useState<ReviewStatus>("PENDING");
    const [page, setPage] = useState(1);
    const [refresh, setRefresh] = useState(0);
    const [list, setList] = useState<DoctorReviewListDTO | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [detail, setDetail] = useState<DoctorReviewDTO | null>(null);
    const [imageUrl, setImageUrl] = useState("");
    const [imageError, setImageError] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [busy, setBusy] = useState(false);
    const [listLoading, setListLoading] = useState(false);
    const [reason, setReason] = useState("");
    const [checked, setChecked] = useState<boolean[]>(CHECKS.map(() => false));

    function fail(cause: unknown) {
        if (cause instanceof AdminApiError && cause.status === 401) {
            setList(null);
            setDetail(null);
            setImageUrl("");
            setError("관리자 세션이 만료되었습니다. 새로고침 후 다시 로그인해 주세요.");
            return;
        }
        setError(
            cause instanceof Error
                ? cause.message
                : "요청을 처리하지 못했습니다.",
        );
    }

    useEffect(() => {
        const controller = new AbortController();
        Promise.resolve().then(() => {
            if (!controller.signal.aborted) setListLoading(true);
        });
        listDoctorsApi(filter, page, controller.signal)
            .then((result) => {
                if (!controller.signal.aborted) {
                    setList(result);
                    if (filter === "PENDING") onPendingTotal(result.total);
                    setSelectedId((old) =>
                        result.items.some((d) => d.id === old)
                            ? old
                            : (result.items[0]?.id ?? null),
                    );
                }
            })
            .catch((cause) => {
                if (!controller.signal.aborted) fail(cause);
            })
            .finally(() => {
                if (!controller.signal.aborted) setListLoading(false);
            });
        return () => controller.abort();
    }, [filter, page, refresh, onPendingTotal]);

    useEffect(() => {
        // 증빙 URL은 선택된 신청 상세를 받은 뒤 요청합니다. 선택이 달라지면 두 요청을 함께 취소합니다.
        if (selectedId === null) return;
        const controller = new AbortController();
        doctorDetailApi(selectedId, controller.signal)
            .then(async (result) => {
                if (controller.signal.aborted) return;
                setDetail(result);
                setReason("");
                setChecked(CHECKS.map(() => false));
                setImageUrl("");
                setImageError("");
                if (result.has_evidence) {
                    try {
                        const image = await doctorLicenseApi(
                            result.id,
                            controller.signal,
                        );
                        if (!controller.signal.aborted) setImageUrl(image.url);
                    } catch (cause) {
                        if (!controller.signal.aborted)
                            setImageError(
                                cause instanceof Error
                                    ? cause.message
                                    : "이미지를 불러오지 못했습니다.",
                            );
                    }
                }
            })
            .catch((cause) => {
                if (!controller.signal.aborted) fail(cause);
            });
        return () => controller.abort();
    }, [selectedId, refresh]);

    async function decide(decision: "APPROVED" | "REJECTED") {
        if (!detail || busy) return;
        if (decision === "REJECTED" && !reason.trim()) {
            setError("반려 사유를 입력해 주세요.");
            return;
        }
        setBusy(true);
        setError("");
        setNotice("");
        try {
            await reviewDoctorApi(detail, decision, reason);
            setDetail(null);
            setImageUrl("");
            setNotice(
                decision === "APPROVED"
                    ? "의료진을 승인했습니다."
                    : "반려 사유를 저장했습니다.",
            );
            setRefresh((v) => v + 1);
        } catch (cause) {
            fail(cause);
        } finally {
            setBusy(false);
        }
    }

    const allChecked = checked.every(Boolean);
    const lastPage = list ? Math.max(1, Math.ceil(list.total / PAGE_SIZE)) : 1;
    const state = detail ? TONE[detail.verification_status] : null;

    return (
        <>
            <PageHead
                title="의료진 가입 신청"
                description="실명 · 소속 · 면허번호를 면허증 이미지와 대조한 뒤 승인하거나 보완을 요청합니다. 자동 면허번호 조회는 없으며 판단 책임은 검토자에게 있습니다."
            />

            <nav aria-label="검토 상태" className="mb-4.5 flex flex-wrap gap-2.5">
                {(Object.keys(TONE) as ReviewStatus[]).map((status) => {
                    const on = filter === status;
                    return (
                        <button
                            key={status}
                            type="button"
                            disabled={busy}
                            aria-pressed={on}
                            onClick={() => {
                                setFilter(status);
                                setPage(1);
                                setSelectedId(null);
                                setDetail(null);
                                setImageUrl("");
                                setNotice("");
                                setError("");
                            }}
                            className={`h-11 rounded-xl border px-5 text-[13.5px] font-semibold ${on ? "border-[#1B3E59] bg-[#1B3E59] text-white" : "border-[#DCE5EC] bg-white text-[#5C7382]"}`}>
                            {TONE[status].label}{" "}
                            {on && list && (
                                <span className="font-bold">{list.total}</span>
                            )}
                        </button>
                    );
                })}
            </nav>

            {error && (
                <p
                    role="alert"
                    className="mb-4 rounded-xl bg-[#FDECEA] p-4 text-sm text-[#A32019]">
                    {error}
                </p>
            )}
            {notice && (
                <p
                    role="status"
                    className="mb-4 rounded-xl bg-[#E4F3EC] p-4 text-sm text-[#0F6E4E]">
                    {notice}
                </p>
            )}

            <div className="flex flex-wrap items-start gap-4">
                <section
                    className={`${cardClass} min-w-0 max-w-89 flex-[1_1_300px] overflow-hidden`}>
                    <div className="border-b border-[#EEF2F5] px-5 py-4 text-[13.5px] font-semibold">
                        {TONE[filter].label}
                        <span className="ml-1.5 font-normal text-[#5C7382]">
                            {list?.total ?? 0}건
                        </span>
                    </div>
                    {listLoading && (
                        <p role="status" className="px-5 py-4 text-[13px] text-[#5C7382]">
                            불러오는 중…
                        </p>
                    )}
                    {!listLoading && list?.items.length === 0 && (
                        <p className="px-5 py-6 text-[13px] text-[#5C7382]">
                            해당 상태의 신청이 없습니다.
                        </p>
                    )}
                    {list?.items.map((d) => {
                        const on = selectedId === d.id;
                        return (
                            <button
                                key={d.id}
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                    if (on) return;
                                    setDetail(null);
                                    setImageUrl("");
                                    setSelectedId(d.id);
                                    setError("");
                                }}
                                className={`block w-full cursor-pointer border-0 border-b border-l-3 border-b-[#F1F5F8] px-5 py-4 text-left ${on ? "border-l-[#168E88] bg-[#EDF5F8]" : "border-l-transparent bg-white"}`}>
                                <span className="flex items-baseline gap-2">
                                    <span className="text-[14.5px] font-bold text-[#294451]">
                                        {d.doctor_name}
                                    </span>
                                    <span className="text-[11.5px] text-[#5C7382]">
                                        #{d.id}
                                    </span>
                                    <span className="ml-auto rounded-full bg-[#EDF2F5] px-2 py-px text-[11px] font-semibold text-[#41596A]">
                                        {d.submission_version}차
                                    </span>
                                </span>
                                <span className="mt-1.5 block text-[13px] text-[#41596A]">
                                    {d.doctor_hospital}
                                </span>
                                <span className="mt-1.25 block text-[11.5px] text-[#5C7382]">
                                    {full(d.submitted_at)}
                                </span>
                            </button>
                        );
                    })}
                    <div className="flex items-center justify-between px-5 py-3.5 text-xs text-[#5C7382]">
                        <button
                            type="button"
                            disabled={page === 1 || listLoading}
                            onClick={() => setPage((v) => v - 1)}
                            className="text-[#41596A] disabled:text-[#9AACB8]">
                            이전
                        </button>
                        <span>
                            {page} / {lastPage} 페이지
                        </span>
                        <button
                            type="button"
                            disabled={page >= lastPage || listLoading}
                            onClick={() => setPage((v) => v + 1)}
                            className="text-[#41596A] disabled:text-[#9AACB8]">
                            다음
                        </button>
                    </div>
                </section>

                {detail && state ? (
                    <section className={`${cardClass} min-w-0 flex-[999_1_520px] p-6`}>
                        <div className="mb-5 flex flex-wrap items-center gap-2.5">
                            <h2 className="text-[19px] font-bold">
                                {detail.doctor_name} · 제출 정보
                            </h2>
                            <span
                                style={{ background: state.bg, color: state.fg }}
                                className="rounded-full px-2.5 py-0.75 text-[11.5px] font-bold">
                                {state.label}
                            </span>
                            <span className="ml-auto text-[12.5px] text-[#5C7382]">
                                제출 {detail.submission_version}차 ·{" "}
                                {full(detail.submitted_at)}
                            </span>
                        </div>

                        <dl className="mb-5 grid grid-cols-3 gap-4.5 border-b border-[#EEF2F5] pb-5">
                            {[
                                ["실명", detail.doctor_name],
                                ["소속 병원", detail.doctor_hospital],
                                ["직종", detail.doctor_profession || "—"],
                                ["면허번호", detail.doctor_license_number || "미입력"],
                                ["이메일", detail.doctor_email],
                                ["연락처", detail.doctor_phone],
                                ["가입 경로", detail.provider || "—"],
                                ["제출 차수", `${detail.submission_version}차`],
                                ["신청 ID", `#${detail.id}`],
                            ].map(([k, v]) => (
                                <div key={k}>
                                    <dt className="mb-1 text-xs text-[#5C7382]">{k}</dt>
                                    <dd className="break-all text-sm font-semibold">{v}</dd>
                                </div>
                            ))}
                        </dl>

                        <div className="mb-5.5 flex flex-wrap gap-5">
                            <div className="min-w-0 flex-[1_1_280px]">
                                <div className="mb-2.5 flex items-center gap-2.5">
                                    <h3 className="text-sm font-semibold">면허증 이미지</h3>
                                    <button
                                        type="button"
                                        onClick={() => setRefresh((v) => v + 1)}
                                        className="ml-auto h-8 rounded-[10px] border border-[#DCE5EC] bg-white px-3 text-xs text-[#294451]">
                                        이미지 새로고침
                                    </button>
                                </div>
                                {imageUrl && !imageError ? (
                                    <a href={imageUrl} target="_blank" rel="noreferrer" className="block">
                                        <Image
                                            unoptimized
                                            src={imageUrl}
                                            alt="제출된 의료진 면허증"
                                            width={1200}
                                            height={1000}
                                            onError={() =>
                                                setImageError(
                                                    "이미지 링크가 만료되었거나 이미지를 불러오지 못했습니다. 새로고침해 주세요.",
                                                )
                                            }
                                            className="h-62 w-full rounded-[14px] border border-[#C7D7E1] bg-[#F8FBFC] object-contain"
                                        />
                                    </a>
                                ) : (
                                    <div className="flex h-62 flex-col items-center justify-center gap-2.5 rounded-[14px] border border-dashed border-[#C7D7E1] bg-[#F8FBFC] px-4 text-center">
                                        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#7E96A5" strokeWidth="1.6" aria-hidden="true">
                                            <rect x="3" y="5" width="18" height="14" rx="2" />
                                            <circle cx="8.5" cy="10.5" r="1.8" />
                                            <path d="M21 16l-5-5-7 8" />
                                        </svg>
                                        <p className="text-[12.5px] text-[#5C7382]">
                                            {imageError ||
                                                (!detail.has_evidence
                                                    ? "등록된 면허증이 없습니다."
                                                    : "면허증 이미지를 불러오고 있습니다.")}
                                        </p>
                                        <p className="text-[11.5px] text-[#7E96A5]">
                                            서명 URL · 일정 시간 후 만료
                                        </p>
                                    </div>
                                )}
                            </div>
                            <div className="min-w-0 flex-[1_1_240px]">
                                <h3 className="mb-2.5 text-sm font-semibold">대조 확인</h3>
                                {CHECKS.map((c, i) => (
                                    <label
                                        key={c}
                                        className="mb-2 flex cursor-pointer items-start gap-2.5 rounded-[11px] border border-[#E6EDF2] px-3 py-2.75 text-[13px]">
                                        <input
                                            type="checkbox"
                                            className="mt-0.5"
                                            checked={checked[i]}
                                            disabled={busy || detail.verification_status !== "PENDING"}
                                            onChange={() =>
                                                setChecked((cur) =>
                                                    cur.map((v, n) => (n === i ? !v : v)),
                                                )
                                            }
                                        />
                                        <span>{c}</span>
                                    </label>
                                ))}
                                <p className="mt-2.5 text-[11.5px] text-[#5C7382]">
                                    네 항목을 모두 확인해야 승인 버튼이 활성화됩니다.
                                </p>
                            </div>
                        </div>

                        {detail.has_evidence && (
                            <ImageForgeryPanel key={detail.id} doctorId={detail.id} auto={detail.verification_status === "PENDING"} />
                        )}
                        <LicenseAnalysisPanel analysis={detail.license_analysis} />

                        {detail.verification_status === "PENDING" && (
                            <div className="mb-5.5 mt-5.5 rounded-[14px] border border-[#E6EDF2] bg-[#F8FBFC] p-4.5">
                                <label htmlFor="reason" className="mb-2 block text-[13px] font-semibold">
                                    반려 사유 <span className="text-[#A32019]">*</span>{" "}
                                    <span className="font-normal text-[#5C7382]">
                                        반려 시 필수 · 신청자에게 그대로 전달됩니다
                                    </span>
                                </label>
                                <textarea
                                    id="reason"
                                    rows={2}
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    maxLength={1000}
                                    disabled={busy}
                                    placeholder="예) 면허증의 면허번호가 가려져 식별되지 않습니다. 번호 전체가 보이도록 재촬영해 주세요."
                                    className="w-full resize-y rounded-xl border border-[#DCE5EC] bg-white px-3.5 py-3 text-[13px] text-[#294451]"
                                />
                                <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                                    <p className="text-[11.5px] text-[#5C7382]">
                                        검토 중 신청자가 재제출하면 제출 차수가 올라가 저장이 거부됩니다.
                                    </p>
                                    <div className="ml-auto flex gap-2.5">
                                        <button
                                            type="button"
                                            onClick={() => decide("REJECTED")}
                                            disabled={busy || !reason.trim()}
                                            className="h-11 rounded-xl border border-[#F0C8C4] bg-white px-5 text-[13.5px] font-semibold text-[#A32019] disabled:opacity-40">
                                            반려
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => decide("APPROVED")}
                                            disabled={busy || !allChecked || !imageUrl || !!imageError}
                                            className="h-11 rounded-xl bg-[#1B3E59] px-6 text-[13.5px] font-semibold text-white disabled:opacity-40">
                                            {busy ? "저장 중…" : "승인"}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        <h3 className="mb-3 mt-5.5 text-sm font-semibold">검토 이력</h3>
                        {(detail.reviews?.length ? detail.reviews : null)?.map((r, i) => (
                            <div key={i} className="flex gap-3.5 border-t border-[#F1F5F8] py-3">
                                <span className="flex-[0_0_108px] text-xs text-[#5C7382]">
                                    {short(r.reviewed_at)}
                                </span>
                                <span
                                    style={{ color: DECISION_TONE[r.decision] }}
                                    className="flex-[0_0_64px] text-[12.5px] font-bold">
                                    {r.decision === "APPROVED" ? "승인" : r.decision === "REJECTED" ? "반려" : "대기"}
                                </span>
                                <span className="flex-[0_0_46px] text-xs text-[#5C7382]">
                                    {r.submission_version}차
                                </span>
                                <span className="min-w-0 flex-1 whitespace-pre-wrap text-[12.5px] text-[#41596A]">
                                    {r.reason || "—"}{" "}
                                    <span className="text-[#7E96A5]">— {r.reviewer}</span>
                                </span>
                            </div>
                        )) ?? (
                            <div className="flex gap-3.5 border-t border-[#F1F5F8] py-3">
                                <span className="flex-[0_0_108px] text-xs text-[#5C7382]">—</span>
                                <span className="flex-[0_0_64px] text-[12.5px] font-bold text-[#5C7382]">
                                    이력 없음
                                </span>
                                <span className="flex-[0_0_46px] text-xs text-[#5C7382]">
                                    {detail.submission_version}차
                                </span>
                                <span className="min-w-0 flex-1 text-[12.5px] text-[#41596A]">
                                    아직 검토 결과가 저장되지 않았습니다.{" "}
                                    <span className="text-[#7E96A5]">— —</span>
                                </span>
                            </div>
                        )}
                    </section>
                ) : (
                    <section
                        className={`${cardClass} min-w-0 flex-[999_1_520px] p-16 text-center text-[13px] text-[#5C7382]`}>
                        {selectedId
                            ? "신청 정보를 불러오고 있습니다."
                            : "검토할 신청을 선택해 주세요."}
                    </section>
                )}
            </div>
        </>
    );
}
