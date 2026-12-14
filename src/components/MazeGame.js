"use client";

// 미로 탈출 게임
//
// 화면은 2가지: "menu"(난이도 고르기) → "play"(미로 풀기)
// 게임 중에 계속 바뀌는 값(위치, 이동 횟수, 별 ...)은 game 이라는 하나의 덩어리에 모아 두고,
// 바뀔 때마다 refresh() 로 화면을 다시 그리게 한다. (키보드를 빠르게 눌러도 값이 꼬이지 않게 하려는 방법이다)

import { useEffect, useRef, useState } from "react";
import { canMove, distancesToGoal, generateMaze, pathAhead, pickItemCells } from "@/lib/maze";
import { getAllRecords, submitResult } from "@/lib/mazeRecords";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";
import SoundToggle from "./SoundToggle";
import "@/styles/maze.css";

// ===== 설정값: 여기 숫자를 바꾸면 게임이 달라진다 =====
const LEVELS = {
    easy: { label: "쉬움", emoji: "🌱", n: 8, extraOpenings: 8 }, // 칸 수 8×8, 돌아가는 길을 8군데 더 뚫는다
    normal: { label: "보통", emoji: "🌳", n: 15, extraOpenings: 0 },
    hard: { label: "어려움", emoji: "🔥", n: 25, extraOpenings: 0 },
};
const MIN_SIZE = 5; // 직접 입력할 수 있는 크기 (한 변의 칸 수)
const MAX_SIZE = 40;
const STAR_POINTS = 100; // 별 하나의 점수
const TIME_POINTS = 2; // 남은 시간 1초당 점수
const HINT_PENALTY = 50; // 힌트를 쓸 때마다 깎이는 점수
const MAX_HINTS = 3; // 한 판에 쓸 수 있는 힌트 수
const HINT_LENGTH = 8; // 힌트로 보여 주는 길의 칸 수
const HINT_SHOW_MS = 2500; // 힌트가 보이는 시간
const MOVE_INTERVAL = 110; // 키를 꾹 눌렀을 때 한 칸씩 가는 간격(ms)
const INTRO_MIN_SIZE = 25; // 이 크기 이상(어려움 등)이면 시작할 때 출구 위치를 알려 주는 애니메이션을 보여 준다
const INTRO_MS = 2400; // 그 애니메이션 시간 (maze.css 의 goal-intro 와 같은 값으로 맞춘다)

const KEY_DIRECTIONS = {
    ArrowUp: [0, -1],
    KeyW: [0, -1],
    ArrowRight: [1, 0],
    KeyD: [1, 0],
    ArrowDown: [0, 1],
    KeyS: [0, 1],
    ArrowLeft: [-1, 0],
    KeyA: [-1, 0],
};

const COLORS = { wall: "#3d3a7c", path: "#fffaf0", trail: "#ffe6a1", hint: "#ff6f91" };
const CONFETTI_COLORS = ["#ff6f91", "#ffb300", "#4cc9a4", "#5b8def", "#b66dff"];

// 난이도 이름 → 설정. 직접 입력("custom-12")이면 크기 12 로 만든다.
function levelInfo(key) {
    if (LEVELS[key]) return { ...LEVELS[key], key: key };
    const n = Number(key.replace("custom-", ""));
    return { label: `직접 ${n}×${n}`, emoji: "🎯", n: n, extraOpenings: 0, key: key };
}

function timeLimitSeconds(n) {
    return Math.round(n * n * 0.8 + 20); // 8칸: 71초, 15칸: 200초, 25칸: 520초
}

function formatClock(seconds) {
    const total = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

// 새 판을 만든다
function newGame(levelKey) {
    const level = levelInfo(levelKey);
    const maze = generateMaze(level.n, level.extraOpenings);
    return {
        level: level,
        maze: maze,
        dist: distancesToGoal(maze), // 출구까지 남은 거리 계산용
        x: 0,
        y: 0,
        moves: 0,
        stars: 0,
        items: new Set(pickItemCells(maze, Math.max(3, Math.round(level.n / 2)))),
        totalItems: Math.max(3, Math.round(level.n / 2)),
        visited: new Set(["0,0"]),
        hintsLeft: MAX_HINTS,
        hintsUsed: 0,
        hintCells: [],
        hintUntil: 0,
        limit: timeLimitSeconds(level.n),
        startTime: null,
        elapsed: 0, // 지난 시간(초)
        status: "ready", // ready(첫 걸음 전) → playing → won / lost
        result: null,
        popup: null, // 별을 먹었을 때 "+100" 표시
        confetti: [],
        drawRev: 0, // 미로 그림을 다시 그려야 할 때마다 1씩 올린다
        intro: level.n >= INTRO_MIN_SIZE, // 출구 위치 안내 애니메이션이 진행 중인지
    };
}

// 지금 점수 (별 점수 - 힌트 사용), 이긴 뒤에는 남은 시간 점수가 더해진다
function currentScore(game) {
    return Math.max(0, game.stars * STAR_POINTS - game.hintsUsed * HINT_PENALTY);
}

export default function MazeGame() {
    const [screen, setScreen] = useState("menu");
    const [customSize, setCustomSize] = useState("12");
    const [records, setRecords] = useState({});
    const [, setRevision] = useState(0);
    const gameRef = useRef(null); // 지금 하고 있는 판
    const canvasRef = useRef(null);
    const lastMoveRef = useRef(0);

    const game = gameRef.current;
    const refresh = () => setRevision((r) => r + 1);

    // 저장된 기록은 브라우저에서만 읽을 수 있다
    useEffect(() => {
        setRecords(getAllRecords());
    }, [screen]);

    function startGame(levelKey) {
        const g = newGame(levelKey);
        gameRef.current = g;
        setScreen("play");
        refresh();
        if (g.intro) setTimeout(() => endIntro(g), INTRO_MS + 50);
    }

    // 출구 위치 안내 애니메이션을 끝낸다 (시간이 지났거나, 화면을 눌러서 건너뛸 때)
    function endIntro(g) {
        if (g.intro) {
            g.intro = false;
            refresh();
        }
    }

    function startCustom() {
        const n = Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(Number(customSize)) || 12));
        setCustomSize(String(n));
        startGame("custom-" + n);
    }

    // ===== 움직이기 =====
    function move(dx, dy) {
        const g = gameRef.current;
        if (!g || (g.status !== "ready" && g.status !== "playing")) return;
        if (g.intro) return; // 출구 안내 애니메이션이 끝날 때까지는 움직이지 않는다 (시간도 아직 안 흐른다)
        const now = Date.now();
        if (now - lastMoveRef.current < MOVE_INTERVAL) return; // 너무 빠른 연속 입력은 무시
        if (!canMove(g.maze, g.x, g.y, dx, dy)) {
            return;
        }
        lastMoveRef.current = now;

        if (g.status === "ready") {
            g.status = "playing";
            g.startTime = now; // 첫 걸음에서 시간이 시작된다
        }
        g.x += dx;
        g.y += dy;
        g.moves += 1;
        g.visited.add(g.x + "," + g.y);
        g.drawRev += 1;

        // 별을 먹었는지
        const cell = g.x + "," + g.y;
        if (g.items.has(cell)) {
            g.items.delete(cell);
            g.stars += 1;
            g.popup = { id: now, x: g.x, y: g.y };
            playCorrect();
            setTimeout(() => {
                if (g.popup && g.popup.id === now) {
                    g.popup = null;
                    refresh();
                }
            }, 900);
        }

        // 출구에 도착했는지
        if (g.x === g.maze.n - 1 && g.y === g.maze.n - 1) finish(g, true);
        refresh();
    }

    function finish(g, won) {
        g.elapsed = (Date.now() - g.startTime) / 1000;
        g.status = won ? "won" : "lost";
        if (won) {
            const timeBonus = Math.max(0, Math.floor(g.limit - g.elapsed)) * TIME_POINTS;
            const score = currentScore(g) + timeBonus;
            const time = Math.round(g.elapsed * 10) / 10;
            const broke = submitResult(g.level.key, { score: score, time: time, moves: g.moves });
            g.result = { score: score, timeBonus: timeBonus, time: time, broke: broke };
            g.confetti = Array.from({ length: 40 }, (_, i) => ({
                left: Math.random() * 100,
                delay: Math.random() * 0.8,
                duration: 1.8 + Math.random() * 1.6,
                color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                spin: Math.round(Math.random() * 720 - 360),
            }));
            playFinish();
        } else {
            playWrong();
        }
    }

    // 힌트: 출구로 가는 길의 앞부분을 잠깐 보여 준다
    function showHint() {
        const g = gameRef.current;
        if (!g || g.hintsLeft <= 0 || (g.status !== "ready" && g.status !== "playing")) return;
        g.hintsLeft -= 1;
        g.hintsUsed += 1;
        g.hintCells = pathAhead(g.maze, g.dist, g.x, g.y, HINT_LENGTH);
        g.hintUntil = Date.now() + HINT_SHOW_MS;
        g.drawRev += 1;
        refresh();
        setTimeout(() => {
            if (Date.now() >= g.hintUntil) {
                g.hintCells = [];
                g.drawRev += 1;
                refresh();
            }
        }, HINT_SHOW_MS + 50);
    }

    // ===== 키보드 (방향키 + WASD. e.code 는 한글 자판일 때도 같은 키로 인식된다) =====
    useEffect(() => {
        if (screen !== "play") return;
        function onKeyDown(event) {
            const direction = KEY_DIRECTIONS[event.code];
            if (direction) {
                event.preventDefault(); // 방향키로 화면이 스크롤되지 않게
                move(direction[0], direction[1]);
            } else if (event.code === "KeyH") {
                showHint();
            }
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [screen]);

    // ===== 제한시간 =====
    useEffect(() => {
        if (screen !== "play") return;
        const timer = setInterval(() => {
            const g = gameRef.current;
            if (!g || g.status !== "playing") return;
            g.elapsed = (Date.now() - g.startTime) / 1000;
            if (g.elapsed >= g.limit) finish(g, false);
            refresh();
        }, 200);
        return () => clearInterval(timer);
    }, [screen]);

    // ===== 미로 그리기 (canvas) =====
    useEffect(() => {
        const canvas = canvasRef.current;
        if (screen !== "play" || !canvas || !game) return;
        drawMaze(canvas, game);
    }, [screen, game, game && game.drawRev]);

    // ===== 화면 =====
    if (screen === "menu") {
        return (
            <Menu
                records={records}
                customSize={customSize}
                setCustomSize={setCustomSize}
                onStart={startGame}
                onCustom={startCustom}
            />
        );
    }
    if (!game) return null;

    const tiles = game.maze.size;
    const remainingDistance = game.dist[game.y * game.maze.n + game.x];
    const timeLeft =
        game.status === "playing" || game.status === "won" || game.status === "lost"
            ? game.limit - game.elapsed
            : game.limit;
    const record = records[game.level.key];
    const over = game.status === "won" || game.status === "lost";

    return (
        <main id="maze">
            <div className="maze-top">
                <button className="maze-small" onClick={() => setScreen("menu")}>
                    ← 메뉴
                </button>
                <strong>
                    {game.level.emoji} {game.level.label}
                </strong>
                <SoundToggle />
            </div>

            <div className="maze-hud">
                <span className={timeLeft <= 10 && game.status === "playing" ? "hud danger" : "hud"}>
                    ⏱ {formatClock(timeLeft)}
                </span>
                <span className="hud">👣 {game.moves}</span>
                <span className="hud">
                    ⭐ {game.stars}/{game.totalItems}
                </span>
                <span className="hud">🏁 {remainingDistance}칸</span>
                <span className="hud score">점수 {currentScore(game)}</span>
            </div>

            <div className="maze-board" style={{ "--tiles": tiles }} onClick={() => endIntro(game)}>
                <canvas ref={canvasRef} />
                <div className={game.intro ? "goal waiting" : "goal"} style={{ "--x": tiles - 2, "--y": tiles - 2 }}>
                    🐟
                </div>
                {game.intro && (
                    <>
                        {/* 시작할 때: 물고기가 화면 가운데에서 커졌다가, 작아지면서 출구 위치로 이동한다 */}
                        <div className="goal-intro" style={{ "--x": tiles - 2, "--y": tiles - 2 }}>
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

                {over && (
                    <div className="maze-overlay">
                        {game.status === "won" && (
                            <div className="confetti" aria-hidden="true">
                                {game.confetti.map((c, i) => (
                                    <i
                                        key={i}
                                        style={{
                                            left: c.left + "%",
                                            background: c.color,
                                            animationDelay: c.delay + "s",
                                            animationDuration: c.duration + "s",
                                            "--spin": c.spin + "deg",
                                        }}
                                    />
                                ))}
                            </div>
                        )}
                        <div className="maze-card">
                            {game.status === "won" ? (
                                <>
                                    <h2>🎉 도착했어요!</h2>
                                    <p className="big">{game.result.score}점</p>
                                    <ul>
                                        <li>
                                            ⏱ {game.result.time}초 {game.result.broke.time && <b>🏆 새 기록!</b>}
                                        </li>
                                        <li>
                                            👣 {game.moves}칸 {game.result.broke.moves && <b>🏆 새 기록!</b>}
                                        </li>
                                        <li>
                                            ⭐ {game.stars}/{game.totalItems} (힌트 {game.hintsUsed}번)
                                        </li>
                                        <li>
                                            남은 시간 보너스 +{game.result.timeBonus}{" "}
                                            {game.result.broke.score && <b>🏆 최고 점수!</b>}
                                        </li>
                                    </ul>
                                </>
                            ) : (
                                <>
                                    <h2>⏰ 시간 초과!</h2>
                                    <p>다음엔 꼭 찾을 수 있을 거예요</p>
                                </>
                            )}
                            <div className="maze-buttons">
                                <button className="maze-main" onClick={() => startGame(game.level.key)}>
                                    다시 하기
                                </button>
                                <button className="maze-small" onClick={() => setScreen("menu")}>
                                    메뉴
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <div className="maze-tools">
                <button className="maze-small" disabled={game.hintsLeft <= 0 || over} onClick={showHint}>
                    💡 힌트 {game.hintsLeft}/{MAX_HINTS}
                </button>
                <button className="maze-small" onClick={() => startGame(game.level.key)}>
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

            <DirectionPad onMove={move} />
        </main>
    );
}

// ===== 난이도 고르기 화면 =====
function Menu({ records, customSize, setCustomSize, onStart, onCustom }) {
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
                        <Best record={records[key]} />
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
                            {levelInfo(key).label}: <Best record={records[key]} inline />
                        </p>
                    ))}
                </div>
            )}
        </main>
    );
}

function Best({ record, inline }) {
    if (!record) return inline ? <span>기록 없음</span> : <small className="best">기록 없음</small>;
    return (
        <small className="best">
            🏆 {record.score}점 · {record.time}초 · {record.moves}칸
        </small>
    );
}

// ===== 모바일용 가상 방향키 =====
// 꾹 누르고 있으면 계속 움직인다. (PC 에서는 CSS 로 숨긴다)
function DirectionPad({ onMove }) {
    const timerRef = useRef(null);

    function press(dx, dy) {
        release();
        onMove(dx, dy);
        timerRef.current = setInterval(() => onMove(dx, dy), MOVE_INTERVAL);
    }
    function release() {
        clearInterval(timerRef.current);
        timerRef.current = null;
    }
    useEffect(() => release, []);

    const button = (label, text, dx, dy, className) => (
        <button
            className={className}
            aria-label={label}
            onPointerDown={(e) => {
                e.preventDefault();
                press(dx, dy);
            }}
            onPointerUp={release}
            onPointerLeave={release}
            onPointerCancel={release}
            onContextMenu={(e) => e.preventDefault()}
        >
            {text}
        </button>
    );

    return (
        <div className="dpad">
            {button("위", "▲", 0, -1, "up")}
            {button("왼쪽", "◀", -1, 0, "left")}
            {button("오른쪽", "▶", 1, 0, "right")}
            {button("아래", "▼", 0, 1, "down")}
        </div>
    );
}

// 미로 그림을 canvas 에 그린다: 벽, 길, 지나온 길, 별, 힌트
function drawMaze(canvas, game) {
    const { size, tiles } = game.maze;
    const cell = Math.max(10, Math.min(24, Math.floor(1300 / size))); // 타일 하나의 그림 크기(px)
    canvas.width = size * cell;
    canvas.height = size * cell;
    const context = canvas.getContext("2d");

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            context.fillStyle = tiles[y * size + x] === 1 ? COLORS.wall : COLORS.path;
            context.fillRect(x * cell, y * cell, cell, cell);
        }
    }

    // 지나온 길: 칸과 칸 사이의 길까지 연하게 칠한다
    context.fillStyle = COLORS.trail;
    for (const key of game.visited) {
        const [cx, cy] = key.split(",").map(Number);
        context.fillRect((2 * cx + 1) * cell, (2 * cy + 1) * cell, cell, cell);
    }
    for (const key of game.visited) {
        const [cx, cy] = key.split(",").map(Number);
        for (const [dx, dy] of [
            [1, 0],
            [0, 1],
        ]) {
            if (game.visited.has(cx + dx + "," + (cy + dy)) && canMove(game.maze, cx, cy, dx, dy)) {
                context.fillRect((2 * cx + 1 + dx) * cell, (2 * cy + 1 + dy) * cell, cell, cell);
            }
        }
    }

    // 출발 칸(연한 파랑)과 출구 칸(연한 초록): 미로가 커서 그림이 작아져도 위치를 알 수 있게 바탕색을 칠한다
    context.fillStyle = "#cfe3ff";
    context.fillRect(cell, cell, cell, cell);
    context.fillStyle = "#bff0dc";
    context.fillRect((size - 2) * cell, (size - 2) * cell, cell, cell);

    // 별: 하얀 동그라미 + 주황 테두리 위에 크게 그려서, 작은 미로에서도 눈에 띄게 한다
    // (길 폭보다 크게 그려서 벽 위까지 살짝 걸친다)
    context.font = `${cell * 1.5}px sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (const key of game.items) {
        const [cx, cy] = key.split(",").map(Number);
        const centerX = (2 * cx + 1.5) * cell;
        const centerY = (2 * cy + 1.5) * cell;
        context.beginPath();
        context.arc(centerX, centerY, cell * 0.95, 0, Math.PI * 2);
        context.fillStyle = "rgba(255, 255, 255, 0.95)";
        context.fill();
        context.lineWidth = cell * 0.22;
        context.strokeStyle = "#ff9800";
        context.stroke();
        context.fillText("⭐", centerX, centerY + cell * 0.08);
    }

    // 힌트: 출구로 가는 길 위에 분홍 점
    if (game.hintCells.length > 0) {
        context.fillStyle = COLORS.hint;
        let [px, py] = [game.x, game.y];
        for (const [hx, hy] of game.hintCells) {
            // 이전 칸과 이 칸의 가운데 타일, 그리고 이 칸의 가운데에 점을 찍는다
            const dots = [
                [px + hx + 1.5, py + hy + 1.5],
                [2 * hx + 1.5, 2 * hy + 1.5],
            ];
            for (const [tx, ty] of dots) {
                context.beginPath();
                context.arc(tx * cell, ty * cell, cell * 0.22, 0, Math.PI * 2);
                context.fill();
            }
            [px, py] = [hx, hy];
        }
    }
}
