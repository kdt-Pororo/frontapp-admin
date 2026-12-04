import type { AnalysisLevel, LicenseAnalysisDTO } from "@/types/admin.type";

// 특이 신호 없음은 진본이라는 뜻이 아니므로 승인 색(초록)을 쓰지 않습니다.
const levels: Record<AnalysisLevel, { text: string; style: string }> = {
    REVIEW: { text: "추가 확인 필요", style: "bg-amber-100 text-amber-900" },
    NO_SIGNAL: { text: "특이 신호 없음", style: "bg-[#EDF1F4] text-[#4B6270]" },
    UNAVAILABLE: { text: "분석 불가", style: "bg-[#EDF1F4] text-[#4B6270]" },
};
const classNames: Record<string, string> = {
    normal: "정상",
    fake_document: "문서 위조",
    tampered_info: "정보 변조",
    replaced_face: "사진 교체",
};

function ModelResult({ model }: { model: LicenseAnalysisDTO["model"] }) {
    if (model.status !== "DONE" || !model.result)
        return (
            <p className="mt-2 text-[#738A97]">
                {model.status === "SKIPPED"
                    ? "분류 모델을 사용하지 않았습니다."
                    : "분류 모델을 실행하지 못했습니다."}
            </p>
        );
    return (
        <>
            <p className="mt-2 font-semibold">{model.result.label_name}</p>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#738A97]">
                {Object.entries(model.result.scores).map(([label, score]) => (
                    <li key={label}>
                        {classNames[label] ?? label} {(score * 100).toFixed(1)}%
                    </li>
                ))}
            </ul>
            <p className="mt-2 text-xs leading-6 text-[#8A9DA9]">
                가상 견본으로 학습한 교육용 모델의 점수이며, 위조 확률이나 검증된
                정확도가 아닙니다. ({model.version})
            </p>
        </>
    );
}

export default function LicenseAnalysisPanel({
    analysis,
}: {
    analysis: LicenseAnalysisDTO | null | undefined;
}) {
    return (
        <section
            aria-label="면허증 자동 분석"
            className="mt-7 rounded-xl border border-[#E1E9EF] p-5 text-sm">
            <div className="flex items-center justify-between">
                <h3 className="font-semibold">면허증 자동 분석 (참고용)</h3>
                {analysis && (
                    <span
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ${levels[analysis.level].style}`}>
                        {levels[analysis.level].text}
                    </span>
                )}
            </div>
            {analysis ? (
                <>
                    <div className="mt-4 grid grid-cols-2 gap-6">
                        <div>
                            <h4 className="text-xs text-[#8A9DA9]">
                                파일 메타데이터
                            </h4>
                            {analysis.metadata.reasons.length ? (
                                <ul className="mt-2 list-disc space-y-1 pl-5">
                                    {analysis.metadata.reasons.map((r) => (
                                        <li key={r.code}>{r.message}</li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="mt-2 text-[#738A97]">
                                    {analysis.metadata.level === "UNAVAILABLE"
                                        ? "메타데이터를 확인하지 못했습니다."
                                        : "확인된 편집 기록이 없습니다."}
                                </p>
                            )}
                        </div>
                        <div>
                            <h4 className="text-xs text-[#8A9DA9]">
                                이미지 분류 모델
                            </h4>
                            <ModelResult model={analysis.model} />
                        </div>
                    </div>
                    <p className="mt-4 border-t border-[#EDF1F4] pt-3 text-xs leading-6 text-[#738A97]">
                        분석 {new Date(analysis.analyzed_at).toLocaleString("ko-KR")}
                        . 신호가 없어도 진본이라는 뜻은 아닙니다. 제출 정보와
                        면허증을 직접 대조해 판단하세요.
                    </p>
                </>
            ) : (
                <p className="mt-3 text-[#738A97]">
                    이 제출 차수에는 분석 결과가 없습니다.
                </p>
            )}
        </section>
    );
}
