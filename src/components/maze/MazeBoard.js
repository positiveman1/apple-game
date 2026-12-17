// 미로판: 그림판(canvas) 위에 물고기(출구), 고양이(플레이어), "+100", 출구 안내, 결과 카드를 겹쳐 놓는다
//
// 타일 하나 크기의 물건은 CSS 변수 --x, --y (타일 위치)만 바꿔서 움직인다. (CSS 가 부드럽게 이동시켜 준다)

import { STAR_POINTS } from "@/lib/maze/config";
import { isOver } from "@/lib/maze/game";
import MazeCanvas from "./MazeCanvas";
import ResultOverlay from "./ResultOverlay";

export default function MazeBoard({ game, onSkipIntro, onRestart, onMenu }) {
    const tiles = game.maze.size;
    const goal = { "--x": tiles - 2, "--y": tiles - 2 }; // 출구 칸의 타일 위치

    return (
        <div className="maze-board" style={{ "--tiles": tiles }} onClick={onSkipIntro}>
            <MazeCanvas game={game} />

            <div className={game.intro ? "goal waiting" : "goal"} style={goal}>
                🐟
            </div>
            {game.intro && (
                <>
                    {/* 시작할 때: 물고기가 화면 가운데에서 커졌다가, 작아지면서 출구 위치로 이동한다 */}
                    <div className="goal-intro" style={goal}>
                        🐟
                    </div>
                    <p className="intro-text">🐟 여기가 출구!</p>
                </>
            )}

            <div className="player" style={{ "--x": 2 * game.x + 1, "--y": 2 * game.y + 1 }}>
                🐱
            </div>

            {game.popup && (
                <div
                    key={game.popup.id}
                    className="popup"
                    style={{ "--x": 2 * game.popup.x + 1, "--y": 2 * game.popup.y + 1 }}
                >
                    +{STAR_POINTS}
                </div>
            )}

            {isOver(game) && <ResultOverlay game={game} onRestart={onRestart} onMenu={onMenu} />}
        </div>
    );
}
