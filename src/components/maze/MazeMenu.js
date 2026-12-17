// 난이도 고르기 화면
//   records:       저장된 최고 기록      customSize / setCustomSize: 직접 입력 칸의 값
//   onStart(key):  난이도 버튼을 눌렀을 때    onCustom(): 직접 입력 "시작"을 눌렀을 때

import { LEVELS, MAX_SIZE, MIN_SIZE, levelInfo } from "@/lib/maze/config";
import BestRecord from "./BestRecord";

export default function MazeMenu({ records, customSize, setCustomSize, onStart, onCustom }) {
    const customKeys = Object.keys(records).filter((k) => k.startsWith("custom-"));

    return (
        <main id="maze-menu">
            <h1>🐱 미로 탈출</h1>
            <p className="maze-help">고양이를 도와 생선 🐟 이 있는 출구까지 가요!</p>

            <div className="maze-levels">
                {Object.entries(LEVELS).map(([key, level]) => (
                    <button key={key} className="maze-level" onClick={() => onStart(key)}>
                        <span className="emoji">{level.emoji}</span>
                        <strong>{level.label}</strong>
                        <span>
                            {level.n}×{level.n}
                        </span>
                        <BestRecord record={records[key]} />
                    </button>
                ))}
            </div>

            <form
                className="maze-custom"
                noValidate
                onSubmit={(e) => {
                    e.preventDefault();
                    onCustom();
                }}
            >
                <label>
                    🎯 직접 입력
                    <input
                        type="number"
                        min={MIN_SIZE}
                        max={MAX_SIZE}
                        value={customSize}
                        onChange={(e) => setCustomSize(e.target.value)}
                        aria-label="미로 크기"
                    />
                    × {customSize || "?"}
                </label>
                <button className="maze-main" type="submit">
                    시작
                </button>
                <small>
                    크기 {MIN_SIZE} ~ {MAX_SIZE} (숫자가 클수록 어려워요)
                </small>
            </form>

            {customKeys.length > 0 && (
                <div className="maze-custom-records">
                    <h3>직접 입력한 미로 기록</h3>
                    {customKeys.map((key) => (
                        <p key={key}>
                            {levelInfo(key).label}: <BestRecord record={records[key]} inline />
                        </p>
                    ))}
                </div>
            )}
        </main>
    );
}
