// 미로 한 판의 "규칙": 판 만들기, 움직이기, 별 먹기, 힌트, 시간, 점수
//
// 이 파일은 화면(React)도 소리도 저장소(localStorage)도 모른다. 오직 "지금 상태 + 일어난 일 → 새 상태" 만 계산한다.
// 모든 함수는 받은 game 을 고치지 않고, 바뀌었으면 새 game 을 돌려주고 바뀐 게 없으면 받은 game 을 그대로 돌려준다.
// (그래서 브라우저 없이 Node 에서도 시험해 볼 수 있다)
//
// game 의 모양:
//   level        난이도 정보 (config.js 의 levelInfo)
//   maze, dist   미로와 "출구까지 남은 거리" 표
//   x, y         지금 칸          moves  움직인 횟수
//   stars        먹은 별 수       items  아직 남은 별이 있는 칸 ("x,y" 모음)   totalItems  전체 별 수
//   visited      지나온 칸 ("x,y" 모음)
//   hintsLeft, hintsUsed, hintCells, hintUntil   힌트
//   limit        제한시간(초)     startTime  첫 걸음을 뗀 시각(ms)   elapsed  지난 시간(초)
//   status       "ready"(첫 걸음 전) → "playing" → "won" 또는 "lost"
//   result       이겼을 때 { score, timeBonus, time }
//   popup        방금 별을 먹은 자리 { id, x, y }   confetti  축하 색종이 모양들   intro  출구 안내 애니메이션 중인지

import { distancesToGoal, generateMaze, pathAhead, pickItemCells, canMove } from "./generator";
import {
    CONFETTI_COLORS,
    CONFETTI_COUNT,
    HINT_LENGTH,
    HINT_PENALTY,
    HINT_SHOW_MS,
    INTRO_MIN_SIZE,
    MAX_HINTS,
    STAR_POINTS,
    TIME_POINTS,
    itemCount,
    levelInfo,
    timeLimitSeconds,
} from "./config";

// 새 판을 만든다
export function createGame(levelKey) {
    const level = levelInfo(levelKey);
    const maze = generateMaze(level.n, level.extraOpenings);
    const count = itemCount(level.n);
    return {
        level: level,
        maze: maze,
        dist: distancesToGoal(maze),
        x: 0,
        y: 0,
        moves: 0,
        stars: 0,
        items: new Set(pickItemCells(maze, count)),
        totalItems: count,
        visited: new Set(["0,0"]),
        hintsLeft: MAX_HINTS,
        hintsUsed: 0,
        hintCells: [],
        hintUntil: 0,
        limit: timeLimitSeconds(level.n),
        startTime: null,
        elapsed: 0,
        status: "ready",
        result: null,
        popup: null,
        confetti: [],
        intro: level.n >= INTRO_MIN_SIZE,
    };
}

// ===== 지금 상태에서 알아내는 값들 =====

// 아직 하는 중인지 (첫 걸음 전이거나 진행 중)
export function isActive(game) {
    return game.status === "ready" || game.status === "playing";
}

export function isOver(game) {
    return game.status === "won" || game.status === "lost";
}

// 지금까지의 점수 (별 점수 - 힌트 감점). 이긴 뒤의 최종 점수는 game.result.score
export function currentScore(game) {
    return Math.max(0, game.stars * STAR_POINTS - game.hintsUsed * HINT_PENALTY);
}

// 출구까지 가장 짧게 가면 몇 칸인지
export function remainingDistance(game) {
    return game.dist[game.y * game.maze.n + game.x];
}

// 남은 시간(초). 시작 전에는 제한시간 전체
export function timeLeft(game) {
    return game.status === "ready" ? game.limit : game.limit - game.elapsed;
}

// 초 → "m:ss"
export function formatClock(seconds) {
    const total = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

// ===== 일어난 일 → 새 상태 =====

// 한 칸 움직인다. 벽이거나, 출구 안내 중이거나, 끝난 판이면 아무 일도 없다. now: 지금 시각(ms)
export function movePlayer(game, dx, dy, now) {
    if (!isActive(game) || game.intro) return game;
    if (!canMove(game.maze, game.x, game.y, dx, dy)) return game;

    const x = game.x + dx;
    const y = game.y + dy;
    const cell = x + "," + y;
    const visited = new Set(game.visited).add(cell);

    let next = {
        ...game,
        x: x,
        y: y,
        moves: game.moves + 1,
        visited: visited,
        status: "playing",
        startTime: game.startTime ?? now, // 첫 걸음에서 시간이 시작된다
    };

    if (game.items.has(cell)) {
        const items = new Set(game.items);
        items.delete(cell);
        next = { ...next, items: items, stars: game.stars + 1, popup: { id: now, x: x, y: y } };
    }

    if (x === game.maze.n - 1 && y === game.maze.n - 1) next = finishGame(next, true, now);
    return next;
}

// 판을 끝낸다 (won: 출구에 도착했으면 true, 시간이 다 됐으면 false)
export function finishGame(game, won, now) {
    const elapsed = (now - game.startTime) / 1000;
    const next = { ...game, elapsed: elapsed, status: won ? "won" : "lost" };
    if (!won) return next;

    const timeBonus = Math.max(0, Math.floor(game.limit - elapsed)) * TIME_POINTS;
    return {
        ...next,
        result: {
            score: currentScore(game) + timeBonus,
            timeBonus: timeBonus,
            time: Math.round(elapsed * 10) / 10,
        },
        confetti: makeConfetti(),
    };
}

// 시간이 흐른다: 지난 시간을 갱신하고, 제한시간이 다 됐으면 진다
export function tick(game, now) {
    if (game.status !== "playing") return game;
    const elapsed = (now - game.startTime) / 1000;
    if (elapsed >= game.limit) return finishGame(game, false, now);
    return { ...game, elapsed: elapsed };
}

// 힌트를 쓴다: 출구로 가는 길의 앞부분을 HINT_SHOW_MS 동안 보여 준다
export function showHint(game, now) {
    if (!isActive(game) || game.hintsLeft <= 0) return game;
    return {
        ...game,
        hintsLeft: game.hintsLeft - 1,
        hintsUsed: game.hintsUsed + 1,
        hintCells: pathAhead(game.maze, game.dist, game.x, game.y, HINT_LENGTH),
        hintUntil: now + HINT_SHOW_MS,
    };
}

// 힌트가 보이는 시간이 지났으면 지운다
export function clearHint(game, now) {
    if (game.hintCells.length === 0 || now < game.hintUntil) return game;
    return { ...game, hintCells: [] };
}

// "+100" 표시를 지운다 (id 가 지금 표시 중인 것과 같을 때만)
export function clearPopup(game, id) {
    return game.popup && game.popup.id === id ? { ...game, popup: null } : game;
}

// 출구 안내 애니메이션을 끝낸다
export function endIntro(game) {
    return game.intro ? { ...game, intro: false } : game;
}

// 축하 색종이 40장의 모양(위치, 색, 속도 ...)을 무작위로 정한다
function makeConfetti() {
    return Array.from({ length: CONFETTI_COUNT }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        duration: 1.8 + Math.random() * 1.6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        spin: Math.round(Math.random() * 720 - 360),
    }));
}
