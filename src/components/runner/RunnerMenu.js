// 난이도 고르기 화면
//   records: 저장된 최고 기록     onStart(key): 난이도 버튼을 눌렀을 때

import { LEVELS } from "@/lib/runner/config";

function Best({ record }) {
    if (!record) return <small className="best">기록 없음</small>;
    return (
        <small className="best">
            🏆 {record.score}점 · {record.meters}m{record.seconds ? ` · ${record.seconds}초` : ""}
        </small>
    );
}

export default function RunnerMenu({ records, onStart }) {
    return (
        <main id="runner-menu">
            <h1>🏃 원 버튼 런</h1>
            <p className="runner-help">계속 달리는 캐릭터를 점프로 도와 주세요! 구덩이에 빠지거나 부딪히면 끝나요.</p>

            <div className="runner-levels">
                {Object.values(LEVELS).map((level) => (
                    <button key={level.key} className="runner-level" onClick={() => onStart(level.key)}>
                        <span className="emoji">{level.emoji}</span>
                        <strong>{level.label}</strong>
                        <span>{level.help}</span>
                        <Best record={records[level.key]} />
                    </button>
                ))}
            </div>

            <ul className="runner-rules">
                <li>👆 화면 터치 · 마우스 클릭 · 스페이스 = 점프</li>
                <li>⏱ 길게 누르면 더 높이, 짧게 누르면 낮게 뛰어요</li>
                <li>⭐ 별을 먹으면 점수가 올라요. 달릴수록 빨라져요!</li>
                <li>🌿 갈림길에서는 점프로 위쪽 길(발판)을 탈 수 있어요. 침 🔺 은 닿으면 끝!</li>
                <li>🕸 거미줄·나뭇가지에 걸리면 잠깐 느려져요. 위쪽 길 끝이 막혀 있을 수도 있어요!</li>
            </ul>
        </main>
    );
}
