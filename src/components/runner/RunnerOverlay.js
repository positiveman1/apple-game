// 게임 화면 위에 덮이는 안내/카드: 출발 안내, 일시정지, 결과
//   view: useRunnerGame 의 view     onResume / onRestart / onMenu: 계속하기 / 다시 하기 / 메뉴

export default function RunnerOverlay({ view, onResume, onRestart, onMenu }) {
    if (view.status === "ready") {
        return (
            <div className="runner-overlay passive">
                <div className="runner-hint">
                    <strong>화면을 누르면 출발!</strong>
                    <span>달리는 건 자동이에요. 누르면 점프, 길게 누르면 더 높이!</span>
                    <small>(스페이스 · ↑ · W 키도 돼요)</small>
                </div>
            </div>
        );
    }

    if (view.status === "paused") {
        return (
            <div className="runner-overlay">
                <div className="runner-card">
                    <h2>⏸ 일시정지</h2>
                    <div className="runner-buttons">
                        <button className="runner-main" onClick={onResume}>
                            계속하기
                        </button>
                        <button className="runner-small" onClick={onMenu}>
                            메뉴
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (view.status === "over" && view.result) {
        const { result, broke } = view;
        return (
            <div className="runner-overlay">
                <div className="runner-card">
                    <h2>{broke && broke.score ? "🎉 새 기록!" : "앗, 쿵! 😵"}</h2>
                    <p className="big">{result.score}점</p>
                    <ul>
                        <li>
                            ⏱ {Math.floor(result.seconds / 60)}분 {result.seconds % 60}초{" "}
                            {broke && broke.seconds && <b>🏆 가장 오래!</b>}
                        </li>
                        <li>
                            🏃 {result.meters}m {broke && broke.meters && <b>🏆 가장 멀리!</b>}
                        </li>
                        <li>
                            ⭐ {result.stars}개 (+{result.stars * 10}점) {broke && broke.score && <b>🏆 최고 점수!</b>}
                        </li>
                    </ul>
                    <div className="runner-buttons">
                        <button className="runner-main" onClick={onRestart}>
                            다시 하기
                        </button>
                        <button className="runner-small" onClick={onMenu}>
                            메뉴
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return null;
}
