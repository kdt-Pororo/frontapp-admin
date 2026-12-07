"use client";

import Link from "next/link";
import { dashboardSummaryApi } from "@/api/admin.api";
import AdminShell, {
    cardClass,
    tdClass,
    thClass,
    useAdminQuery,
} from "./AdminShell";
import type {
    DashboardSummaryDTO,
    DoctorReviewDTO,
    MemberStatus,
    QueueTone,
} from "@/types/admin.type";

const toneText: Record<QueueTone, string> = {
    warn: "text-[#92610C]",
    danger: "text-[#A32019]",
    plain: "text-[#1B3E59]",
};
const toneBorder: Record<QueueTone, string> = {
    warn: "border-[#F0DCBC]",
    danger: "border-[#F3D3D0]",
    plain: "border-[#E1E9EF]",
};
const riskFill: Record<string, string> = {
    COMPLETED: "bg-[#168E88]",
    PENDING: "bg-[#9FBFD4]",
    FAILED: "bg-[#C9544B]",
    NOT_CONFIGURED: "bg-[#C3CED6]",
};

function short(value: string) {
    const d = new Date(value);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function today(value: string) {
    return new Date(value).toLocaleDateString("ko-KR", {
        year: "numeric",
        month: "long",
        day: "numeric",
        weekday: "long",
    });
}
function accountState(status?: MemberStatus) {
    if (status === "WITHDRAWN")
        return { label: "탈퇴", className: "bg-[#EDF2F5] text-[#5C7382]" };
    return { label: "활성", className: "bg-[#E4F3EC] text-[#0F6E4E]" };
}
function applicantState(doctor: {
    verification_status: DoctorReviewDTO["verification_status"];
    submission_version: number;
}) {
    if (doctor.verification_status === "APPROVED")
        return { label: "승인 완료", className: "bg-[#E4F3EC] text-[#0F6E4E]" };
    if (doctor.verification_status === "REJECTED")
        return { label: "반려", className: "bg-[#FDECEA] text-[#A32019]" };
    return {
        label: doctor.submission_version > 1 ? "재제출" : "검토 대기",
        className: "bg-[#FDF0DC] text-[#92610C]",
    };
}

export default function Dashboard() {
    const {
        data: summary,
        error,
        reload,
        setError,
    } = useAdminQuery<DashboardSummaryDTO>(
        (signal) => dashboardSummaryApi(signal),
        [],
    );

    return (
        <AdminShell
            active="dashboard"
            subtitle="관리자 · 운영 콘솔"
            badges={summary?.badges}>
            <div className="mb-5.5 flex flex-wrap items-end gap-3">
                <div>
                    <h1 className="mb-1.5 text-[26px] font-bold tracking-tight">
                        대시보드
                    </h1>
                    <p className="text-[13.5px] text-[#5C7382]">
                        {summary
                            ? `${today(summary.generated_at)} · 마지막 갱신 ${short(summary.generated_at)}`
                            : "현황을 불러오고 있습니다."}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        setError("");
                        reload();
                    }}
                    className="ml-auto h-10.5 rounded-xl border border-[#DCE5EC] bg-white px-4.5 text-[13.5px]">
                    새로고침
                </button>
            </div>

            {error && (
                <p
                    role="alert"
                    className="mb-5 rounded-xl bg-[#FDECEA] p-4 text-sm text-[#A32019]">
                    {error}
                </p>
            )}

            <h2 className="mb-3 text-sm font-semibold text-[#5C7382]">
                처리 대기
            </h2>
            <div className="mb-6 grid grid-cols-4 gap-3.5">
                {summary?.queue.map((item) => (
                    <Link
                        key={item.key}
                        href={item.href}
                        className={`${cardClass} ${toneBorder[item.tone]} block p-4.5`}>
                        <p className="mb-3 text-[13px] font-semibold text-[#41596A]">
                            {item.label}
                        </p>
                        <p
                            className={`mb-2.5 text-3xl font-bold tracking-tight ${toneText[item.tone]}`}>
                            {item.count}
                        </p>
                        <p className="text-xs text-[#5C7382]">{item.note}</p>
                    </Link>
                ))}
            </div>

            <h2 className="mb-3 text-sm font-semibold text-[#5C7382]">
                서비스 현황
            </h2>
            <div className="mb-6 grid grid-cols-4 gap-3.5">
                {summary?.stats.map((stat) => (
                    <div key={stat.label} className={`${cardClass} p-4.5`}>
                        <p className="mb-2.5 text-[12.5px] text-[#5C7382]">
                            {stat.label}
                        </p>
                        <p className="mb-2 text-2xl font-bold tracking-tight">
                            {stat.value}
                        </p>
                        <p className="text-xs text-[#5C7382]">{stat.note}</p>
                    </div>
                ))}
            </div>

            <div className="mb-4 flex flex-wrap gap-4">
                <section
                    className={`${cardClass} min-w-0 flex-[3_1_460px] overflow-hidden`}>
                    <div className="flex flex-wrap items-center gap-2.5 border-b border-[#EEF2F5] px-5 py-4">
                        <h2 className="text-[15px] font-semibold">
                            최근 의료진 가입 신청
                        </h2>
                        <Link
                            href="/doctors"
                            className="ml-auto text-[12.5px] text-[#10716C]">
                            검토 화면으로
                        </Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse">
                            <thead>
                                <tr>
                                    {[
                                        "이름",
                                        "소속 병원",
                                        "직종",
                                        "제출 차수",
                                        "제출일시",
                                        "회원 상태",
                                        "상태",
                                    ].map((head) => (
                                        <th key={head} className={thClass}>
                                            {head}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {summary?.applicants.map((row) => {
                                    const state = applicantState(row);
                                    const account = accountState(row.account_status);
                                    return (
                                        <tr key={row.id}>
                                            <td className={tdClass}>
                                                <Link
                                                    href="/doctors"
                                                    className="font-semibold">
                                                    {row.doctor_name}
                                                </Link>
                                            </td>
                                            <td
                                                className={`${tdClass} whitespace-normal text-[#41596A]`}>
                                                {row.doctor_hospital}
                                            </td>
                                            <td
                                                className={`${tdClass} text-[#41596A]`}>
                                                {row.doctor_profession}
                                            </td>
                                            <td
                                                className={`${tdClass} text-[#5C7382]`}>
                                                {row.submission_version}차
                                            </td>
                                            <td
                                                className={`${tdClass} text-[#5C7382]`}>
                                                {short(row.submitted_at)}
                                            </td>
                                            <td className={tdClass}>
                                                <span
                                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${account.className}`}>
                                                    {account.label}
                                                </span>
                                            </td>
                                            <td className={tdClass}>
                                                <span
                                                    className={`inline-block rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${state.className}`}>
                                                    {state.label}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section
                    className={`${cardClass} min-w-0 flex-[2_1_300px] p-5`}>
                    <h2 className="text-[15px] font-semibold">
                        조산 위험 예측 실행
                    </h2>
                    <p className="mb-4.5 mt-0.5 text-[12.5px] text-[#5C7382]">
                        오늘 · RiskPredictionRun 기준
                    </p>
                    {summary?.risk_runs.map((run) => (
                        <div key={run.status} className="mb-3.5">
                            <div className="mb-1.5 flex items-baseline gap-2">
                                <span className="text-[13px] text-[#41596A]">
                                    {run.label}
                                </span>
                                <span className="ml-auto text-[13px] font-bold">
                                    {run.count}
                                </span>
                            </div>
                            <div className="h-2 rounded-full bg-[#EDF2F5]">
                                <div
                                    style={{
                                        width: `${Math.round(run.ratio * 100)}%`,
                                    }}
                                    className={`h-2 rounded-full ${riskFill[run.status] ?? "bg-[#C3CED6]"}`}
                                />
                            </div>
                        </div>
                    ))}
                    <p className="mt-4 border-t border-[#EEF2F5] pt-3.5 text-xs text-[#5C7382]">
                        예측 결과는 집계만 표시합니다. 개별 산모의 입력값과
                        결과는 담당 의료진 화면에서만 열람됩니다.
                    </p>
                </section>
            </div>

            <section className={`${cardClass} overflow-hidden`}>
                <div className="flex flex-wrap items-center gap-2.5 border-b border-[#EEF2F5] px-5 py-4">
                    <h2 className="text-[15px] font-semibold">
                        최근 관리자 활동
                    </h2>
                    <span className="text-[12.5px] text-[#5C7382]">
                        모든 처리는 사유와 함께 기록됩니다
                    </span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr>
                                {["일시", "관리자", "대상", "처리", "사유"].map(
                                    (head) => (
                                        <th key={head} className={thClass}>
                                            {head}
                                        </th>
                                    ),
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {summary?.audits.map((row, i) => (
                                <tr key={i}>
                                    <td className={`${tdClass} text-[#5C7382]`}>
                                        {short(row.reviewed_at)}
                                    </td>
                                    <td className={tdClass}>{row.reviewer}</td>
                                    <td className={`${tdClass} text-[#41596A]`}>
                                        {row.target}
                                    </td>
                                    <td className={tdClass}>
                                        <span
                                            className={`font-semibold ${toneText[row.tone]}`}>
                                            {row.action}
                                        </span>
                                    </td>
                                    <td
                                        className={`${tdClass} whitespace-normal text-[#5C7382]`}>
                                        {row.reason}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </AdminShell>
    );
}
