// 게임 중 화면: 맨 위 줄 + 상태 표시 + 미로판 + 힌트/새 미로 버튼 + 도움말 + 가상 방향키
// 값과 해야 할 일은 모두 바깥(MazeGame)에서 받는다. 이 파일은 그리기만 한다.

import SoundToggle from "../common/SoundToggle";
import { MAX_HINTS, STAR_POINTS } from "@/lib/maze/config";
import { isOver } from "@/lib/maze/game";
import DirectionPad from "./DirectionPad";
import MazeBoard from "./MazeBoard";
import MazeHud from "./MazeHud";

export default function MazePlay({ game, record, onMove, onHint, onSkipIntro, onRestart, onMenu }) {
    return (
        <main id="maze">
            <div className="maze-top">
                <button className="maze-small" onClick={onMenu}>
                    ← 메뉴
                </button>
                <strong>
                    {game.level.emoji} {game.level.label}
                </strong>
                <SoundToggle />
            </div>

            <MazeHud game={game} />
            <MazeBoard game={game} onSkipIntro={onSkipIntro} onRestart={onRestart} onMenu={onMenu} />

            <div className="maze-tools">
                <button className="maze-small" disabled={game.hintsLeft <= 0 || isOver(game)} onClick={onHint}>
                    💡 힌트 {game.hintsLeft}/{MAX_HINTS}
                </button>
                <button className="maze-small" onClick={onRestart}>
                    🔄 새 미로
                </button>
            </div>
            <p className="maze-help">
                방향키 또는 W A S D 로 움직여요 · H = 힌트 · 별 ⭐ = +{STAR_POINTS}점
                {record && (
                    <>
                        <br />
                        🏆 최고 {record.score}점 · {record.time}초 · {record.moves}칸
                    </>
                )}
            </p>

            <DirectionPad onMove={onMove} />
        </main>
    );
}
