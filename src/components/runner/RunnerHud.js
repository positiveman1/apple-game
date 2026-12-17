// 게임 위쪽 표시줄: 시간 / 거리 / 별 / 점수 / 일시정지 버튼
//   view: useRunnerGame 의 view     onPause: 일시정지 버튼

import SoundToggle from "../common/SoundToggle";

export default function RunnerHud({ view, onPause }) {
    const clock = `${Math.floor(view.seconds / 60)}:${String(view.seconds % 60).padStart(2, "0")}`;
    const canPause = view.status === "playing" || view.status === "paused";

    return (
        <div id="runner-hud">
            <span className="stat">
                ⏱ <b>{clock}</b>
            </span>
            <span className="stat">
                🏃 <b>{view.meters}</b>m
            </span>
            <span className="stat">
                ⭐ <b>{view.stars}</b>
            </span>
            <span className="stat">
                점수 <b>{view.score}</b>
            </span>
            <span className="buttons">
                <button className="runner-small" onClick={onPause} disabled={!canPause} aria-label="일시정지">
                    {view.status === "paused" ? "▶" : "⏸"}
                </button>
                <SoundToggle />
            </span>
        </div>
    );
}
