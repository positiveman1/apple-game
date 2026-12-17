// 게임 중 위쪽에 보이는 5칸: 남은 시간, 이동 횟수, 별, 출구까지 거리, 점수

import { currentScore, formatClock, remainingDistance, timeLeft } from "@/lib/maze/game";

export default function MazeHud({ game }) {
    const left = timeLeft(game);
    const danger = left <= 10 && game.status === "playing"; // 10초 이하면 빨갛게

    return (
        <div className="maze-hud">
            <span className={danger ? "hud danger" : "hud"}>⏱ {formatClock(left)}</span>
            <span className="hud">👣 {game.moves}</span>
            <span className="hud">
                ⭐ {game.stars}/{game.totalItems}
            </span>
            <span className="hud">🏁 {remainingDistance(game)}칸</span>
            <span className="hud score">점수 {currentScore(game)}</span>
        </div>
    );
}
