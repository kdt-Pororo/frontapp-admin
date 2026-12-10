"use client";
// frontapp-admin/app/_components/ImageForgeryPanel.tsx
// VerificationReview.tsx 에서 <LicenseAnalysisPanel .../> 아래에 <ImageForgeryPanel doctorId={detail.id} /> 로 추가합니다.
import { useEffect, useState } from "react";
import { doctorForgeryCheckApi } from "@/api/admin.api";
import type { ForgeryLevel, ImageForgeryDTO } from "@/types/admin.type";

// 승인 색(초록)은 쓰지 않습니다. '특이 신호 없음'은 진본 확인이 아닙니다.
const levels: Record<ForgeryLevel, { text: string; badge: string; bar: string; hint: string }> = {
    NO_SIGNAL: {
        text: "특이 신호 없음",
        badge: "bg-[#EDF1F4] text-[#4B6270]",
        bar: "bg-[#8FA5B3]",
        hint: "편집 흔적이 두드러지지 않았습니다. 진본이라는 뜻은 아니니 제출 정보와 직접 대조해 주세요.",
    },
    REVIEW: {
        text: "추가 확인 필요",
        badge: "bg-amber-100 text-amber-900",
        bar: "bg-amber-500",
        hint: "일부 영역에서 편집·합성 흔적이 감지되었습니다. 아래 표시된 영역을 원본과 비교해 확인해 주세요.",
    },
    HIGH_RISK: {
        text: "위조 의심 높음",
        badge: "bg-red-100 text-red-900",
        bar: "bg-red-600",
        hint: "편집·합성 흔적이 강하게 감지되었습니다. 반드시 수동으로 확인한 뒤 결정해 주세요.",
    },
};

function Skeleton() {
    return (
        <div className="mt-4 grid animate-pulse grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-6" aria-busy="true">
            <div className="h-52 rounded-lg bg-[#EDF1F4]" />
            <div className="space-y-3">
                <div className="h-4 w-1/3 rounded bg-[#EDF1F4]" />
                <div className="h-3 w-full rounded bg-[#EDF1F4]" />
                <div className="h-3 w-4/5 rounded bg-[#EDF1F4]" />
                <p className="pt-2 text-xs text-[#738A97]">이미지를 분석하는 중입니다… (수 초~수십 초 걸릴 수 있습니다)</p>
            </div>
        </div>
    );
}

export default function ImageForgeryPanel({ doctorId, auto = false }: { doctorId: number; auto?: boolean }) {
    const [data, setData] = useState<ImageForgeryDTO | null>(null);
    const [loading, setLoading] = useState(auto);

    async function run(signal?: AbortSignal) {
        setLoading(true);
        setData(null);
        try {
            setData(await doctorForgeryCheckApi(doctorId, signal));
        } catch {
            if (!signal?.aborted) setData({ status: "FAILED", result: null });
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }

    // 검토 대기 건을 열면 바로 분석합니다. 다른 건으로 바뀌거나 화면을 닫으면 진행 중 요청은 취소합니다.
    useEffect(() => {
        setData(null);
        if (!auto) {
            setLoading(false);
            return;
        }
        const ctrl = new AbortController();
        void run(ctrl.signal);
        return () => ctrl.abort();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [doctorId, auto]);

    const r = data?.result;
    const lv = r ? levels[r.level] : null;
    const pct = r ? Math.round(r.score * 100) : 0;
    const topRegions = r ? [...r.regions].sort((a, b) => b.score - a.score).slice(0, 3) : [];

    return (
        <section aria-label="이미지 위조 분석" className="mt-7 rounded-xl border border-[#E1E9EF] p-5 text-sm">
            <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">이미지 위조 분석 (참고용)</h3>
                {lv && <span className={`rounded-lg px-3 py-1 text-xs font-semibold ${lv.badge}`}>{lv.text}</span>}
            </div>

            {loading && <Skeleton />}

            {!loading && !auto && !data && (
                <div className="mt-3 flex items-center gap-3">
                    <p className="text-[#738A97]">이 건은 자동으로 분석하지 않습니다.</p>
                    <button
                        type="button"
                        onClick={() => run()}
                        className="h-8 rounded-[10px] border border-[#DCE5EC] bg-white px-3 text-xs text-[#294451]">
                        이미지 위조 분석 실행
                    </button>
                </div>
            )}

            {!loading && data?.status === "FAILED" && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                    <p className="text-[#738A97]">분석을 실행하지 못했습니다. 수동으로 확인해 주세요.</p>
                    <button
                        type="button"
                        onClick={() => run()}
                        className="h-8 rounded-[10px] border border-[#DCE5EC] bg-white px-3 text-xs text-[#294451]">
                        다시 시도
                    </button>
                </div>
            )}

            {!loading && r && lv && (
                <>
                    <div className="mt-4 grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-6 max-[720px]:grid-cols-1">
                        <div>
                            <h4 className="text-xs text-[#8A9DA9]">의심 영역 (붉을수록 편집 흔적)</h4>
                            {r.heatmap_png ? (
                                <a href={r.heatmap_png} target="_blank" rel="noreferrer" className="mt-2 block">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={r.heatmap_png}
                                        alt="위조 의심 영역 히트맵"
                                        className="max-h-72 w-full rounded-lg border border-[#E1E9EF] bg-[#F8FBFC] object-contain"
                                    />
                                </a>
                            ) : (
                                <p className="mt-2 text-[#738A97]">표시할 영역 지도가 없습니다.</p>
                            )}
                            <p className="mt-1 text-[11px] text-[#8A9DA9]">이미지를 누르면 크게 볼 수 있습니다.</p>
                        </div>

                        <div className="min-w-0">
                            <h4 className="text-xs text-[#8A9DA9]">위조 점수</h4>
                            <p className="mt-1 text-2xl font-semibold tabular-nums">
                                {pct}
                                <span className="ml-0.5 text-sm font-normal text-[#738A97]">/ 100</span>
                            </p>
                            <div
                                className="relative mt-2 h-2 rounded-full bg-[#EDF1F4]"
                                role="meter"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={pct}
                                aria-label="위조 점수">
                                <div className={`h-2 rounded-full ${lv.bar}`} style={{ width: `${pct}%` }} />
                                <span
                                    className="absolute -top-1 h-4 w-px bg-[#738A97]"
                                    style={{ left: `${Math.round(r.thresholds.review * 100)}%` }}
                                    title="추가 확인 기준"
                                />
                                <span
                                    className="absolute -top-1 h-4 w-px bg-[#A32019]"
                                    style={{ left: `${Math.round(r.thresholds.high_risk * 100)}%` }}
                                    title="위조 의심 높음 기준"
                                />
                            </div>
                            <p className="mt-1 text-[11px] text-[#8A9DA9]">
                                회색 눈금 = 추가 확인 기준 · 붉은 눈금 = 위조 의심 높음 기준
                            </p>

                            <p className="mt-3 leading-6">{lv.hint}</p>

                            <h4 className="mt-4 text-xs text-[#8A9DA9]">의심 영역 {r.regions.length}곳</h4>
                            {topRegions.length ? (
                                <ul className="mt-1 space-y-1 text-xs text-[#4B6270]">
                                    {topRegions.map((g, i) => (
                                        <li key={`${g.x}-${g.y}-${i}`}>
                                            {i + 1}. 이미지의 약 {Math.round(g.area_ratio * 100)}% 영역 · 강도 {Math.round(g.score * 100)}
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="mt-1 text-xs text-[#738A97]">뚜렷한 의심 영역이 없습니다.</p>
                            )}
                        </div>
                    </div>

                    <div className="mt-4 border-t border-[#EDF1F4] pt-3 text-xs leading-6 text-[#738A97]">
                        <p>참고용 결과이며 자동 승인/반려에 사용하지 않습니다. 제출 정보와 면허증을 직접 대조해 판단하세요.</p>
                        <details className="mt-1">
                            <summary className="cursor-pointer text-[#5C7382]">유의 사항 및 모델 정보</summary>
                            <ul className="mt-1 list-disc space-y-1 pl-5 text-[#8A9DA9]">
                                {r.warnings.map((w) => (
                                    <li key={w}>{w}</li>
                                ))}
                                <li>
                                    {r.image.width}×{r.image.height}px · 모델 {r.model.version} ({r.model.device})
                                </li>
                            </ul>
                        </details>
                    </div>
                </>
            )}
        </section>
    );
}
