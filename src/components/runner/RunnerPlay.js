// 게임 화면 하나: 표시줄 + 캔버스 + 그 위에 덮이는 안내/카드
//   view/gameRef/press/release: useRunnerGame 이 돌려준 것들

import RunnerCanvas from "./RunnerCanvas";
import RunnerHud from "./RunnerHud";
import RunnerOverlay from "./RunnerOverlay";

export default function RunnerPlay({ view, gameRef, onPress, onRelease, onPause, onRestart, onMenu }) {
    return (
        <main id="runner">
            <RunnerHud view={view} onPause={onPause} />
            <div className="runner-stage">
                <RunnerCanvas gameRef={gameRef} onPress={onPress} onRelease={onRelease} />
                <RunnerOverlay view={view} onResume={onPause} onRestart={onRestart} onMenu={onMenu} />
            </div>
            <p className="runner-tip">
                {view.level.emoji} {view.level.label} · 누르면 점프, 길게 누르면 높이 점프 · P 키: 일시정지
            </p>
        </main>
    );
}
