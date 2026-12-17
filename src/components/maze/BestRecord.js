// 최고 기록 한 줄: "🏆 184점 · 3.6초 · 26칸" (기록이 없으면 "기록 없음")

export default function BestRecord({ record, inline }) {
    if (!record) return inline ? <span>기록 없음</span> : <small className="best">기록 없음</small>;
    return (
        <small className="best">
            🏆 {record.score}점 · {record.time}초 · {record.moves}칸
        </small>
    );
}
