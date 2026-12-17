// 캔버스에 런 게임 화면을 그리는 함수 (규칙은 모르고, 받은 game 을 그림으로 바꾸기만 한다)
//   ctx: 캔버스 붓    game: lib/runner/game.js 의 게임    now: 지금 시각(초, 반짝이는 움직임용)
// 그림은 항상 VIEW_W × VIEW_H 좌표로 그리고, 호출하는 쪽에서 화면 크기에 맞게 늘려 준다. (ctx.scale)

import {
    GROUND_Y,
    PLATFORM_THICK,
    PLAYER_H,
    PLAYER_W,
    PLAYER_X,
    STAR_RADIUS,
    VIEW_H,
    VIEW_W,
} from "@/lib/runner/config";
import { surfaceAt } from "@/lib/runner/game";

// 손으로 고른 색들
const SKY_TOP = "#9ad9ff";
const SKY_BOTTOM = "#fff1d0";
const HILL_FAR = "#b7e0c3";
const HILL_NEAR = "#8fce9f";
const GRASS = "#5fb34f";
const DIRT = "#8a5a35";
const DIRT_DARK = "#6f4526";
const BLOCK = "#d9803f";
const BLOCK_EDGE = "#8f4f1e";
const PLANK = "#b07a45";
const PLANK_TOP = "#d9a066";
const SPIKE = "#aab4bd";
const SPIKE_EDGE = "#5b6670";
const BODY = "#ff7043";
const BODY_DARK = "#d84e22";

function wrap(value, size) {
    return ((value % size) + size) % size;
}

export function drawRunner(ctx, game, now) {
    const camera = game.distance; // 세상 좌표 x 가 화면의 0 일 때의 값
    drawSky(ctx);
    drawHills(ctx, camera * 0.12, 170, 70, HILL_FAR, 0.011);
    drawClouds(ctx, camera);
    drawHills(ctx, camera * 0.3, 215, 45, HILL_NEAR, 0.017);
    drawGround(ctx, game, camera);
    drawHazards(ctx, game, camera);
    drawSlowers(ctx, game, camera);
    drawStars(ctx, game, camera, now);
    drawShadow(ctx, game);
    drawPlayer(ctx, game, now);
    drawParticles(ctx, game, camera);
}

function drawSky(ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    gradient.addColorStop(0, SKY_TOP);
    gradient.addColorStop(1, SKY_BOTTOM);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// 멀리 있는 언덕: 사인 곡선으로 부드럽게 (느리게 흘러가서 멀어 보인다)
function drawHills(ctx, offset, baseY, height, color, frequency) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    for (let x = 0; x <= VIEW_W; x += 8) {
        const wx = x + offset;
        const y = baseY - height * (0.55 + 0.3 * Math.sin(wx * frequency) + 0.15 * Math.sin(wx * frequency * 2.7 + 1));
        ctx.lineTo(x, y);
    }
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.closePath();
    ctx.fill();
}

function drawClouds(ctx, camera) {
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 5; i++) {
        const span = VIEW_W + 200;
        const x = wrap(i * 190 - camera * 0.2, span) - 100;
        const y = 40 + ((i * 53) % 70);
        ctx.beginPath();
        ctx.ellipse(x, y, 34, 13, 0, 0, Math.PI * 2);
        ctx.ellipse(x + 22, y - 8, 22, 12, 0, 0, Math.PI * 2);
        ctx.ellipse(x - 20, y - 4, 20, 10, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawGround(ctx, game, camera) {
    for (const s of game.map.solids) {
        const x = Math.floor(s.x - camera);
        const w = Math.ceil(s.w) + 1;
        if (x > VIEW_W || x + w < 0) continue;
        if (s.kind === "ground") {
            drawGroundPiece(ctx, s, x, w);
        } else if (s.kind === "block") {
            drawBlock(ctx, x, s.top, w - 1, s.base - s.top, s.spiky);
            if (s.wall) drawDeadEndSign(ctx, s.signX - camera, s.base);
        } else {
            drawPlatform(ctx, s, x, w - 1);
        }
    }
}

// 땅 조각: 평평하면 네모, 오르막/내리막이면 비스듬한 모양
function drawGroundPiece(ctx, s, x, w) {
    const top2 = s.top2 === undefined ? s.top : s.top2;
    ctx.fillStyle = DIRT;
    ctx.beginPath();
    ctx.moveTo(x, s.top);
    ctx.lineTo(x + w, top2);
    ctx.lineTo(x + w, VIEW_H);
    ctx.lineTo(x, VIEW_H);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = DIRT_DARK; // 흙 속의 줄무늬 (땅 윗면을 따라 아래로 일정한 간격)
    for (const depth of [34, 62]) {
        ctx.beginPath();
        ctx.moveTo(x, s.top + depth);
        ctx.lineTo(x + w, top2 + depth);
        ctx.lineTo(x + w, top2 + depth + 3);
        ctx.lineTo(x, s.top + depth + 3);
        ctx.fill();
    }
    ctx.strokeStyle = GRASS; // 윗면의 풀
    ctx.lineWidth = 10;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(x, s.top + 5);
    ctx.lineTo(x + w, top2 + 5);
    ctx.stroke();
}

// 갈림길 위쪽 길(발판): 얇은 나무판 + 아래에서 올라갈 수 있다는 걸 알려 주는 ↑ 표지판
function drawPlatform(ctx, s, x, w) {
    ctx.fillStyle = PLANK;
    ctx.beginPath();
    ctx.roundRect(x, s.top, w, PLATFORM_THICK, 5);
    ctx.fill();
    ctx.fillStyle = PLANK_TOP;
    ctx.fillRect(x + 3, s.top + 1, w - 6, 3);
    if (!s.sign) return; // 표지판은 맨 앞 발판에만
    const signX = x - 46;
    if (signX < -20 || signX > VIEW_W) return;
    ctx.fillStyle = PLANK;
    ctx.fillRect(signX - 2, s.base - 30, 4, 30);
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath();
    ctx.roundRect(signX - 13, s.base - 46, 26, 22, 4);
    ctx.fill();
    ctx.strokeStyle = PLANK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#d84e22";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("↑", signX, s.base - 29);
}

// 닿으면 죽는 침: 삼각형을 가로로 늘어놓는다
function drawHazards(ctx, game, camera) {
    for (const h of game.map.hazards) {
        const x = h.x - camera;
        if (x > VIEW_W || x + h.w < 0) continue;
        const count = Math.max(1, Math.round(h.w / 14));
        const width = h.w / count;
        ctx.fillStyle = SPIKE;
        ctx.strokeStyle = SPIKE_EDGE;
        ctx.lineWidth = 1.5;
        ctx.lineJoin = "round";
        for (let i = 0; i < count; i++) {
            ctx.beginPath();
            ctx.moveTo(x + i * width, h.base);
            ctx.lineTo(x + (i + 0.5) * width, h.tip);
            ctx.lineTo(x + (i + 1) * width, h.base);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
    }
}

// 막다른 길 표지판: 벽 앞쪽 발판 위에 서서 "이 길은 막혀 있어요" 라고 알려 준다
function drawDeadEndSign(ctx, x, baseY) {
    if (x < -40 || x > VIEW_W + 40) return;
    ctx.fillStyle = PLANK;
    ctx.fillRect(x - 2, baseY - 30, 4, 30);
    ctx.fillStyle = "#fff3d6";
    ctx.strokeStyle = PLANK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 30, baseY - 62, 60, 36, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#d84e22";
    ctx.textAlign = "center";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("✕", x, baseY - 44);
    ctx.font = "bold 11px sans-serif";
    ctx.fillText("막다른 길", x, baseY - 30);
}

// 거미줄(땅 위)과 나뭇가지(공중): 걸리면 속도가 줄어든다. 한 번 걸린 것은 흐려진다.
function drawSlowers(ctx, game, camera) {
    for (const m of game.map.slowers) {
        const x = m.x - camera;
        if (x > VIEW_W || x + m.w < 0) continue;
        ctx.globalAlpha = m.used ? 0.25 : 1;
        if (m.kind === "web") drawWeb(ctx, x, m);
        else drawBranch(ctx, x, m);
        ctx.globalAlpha = 1;
    }
}

function drawWeb(ctx, x, m) {
    const cx = x + m.w / 2;
    const base = m.bottom;
    const h = base - m.top;
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.shadowColor = "rgba(60,60,60,0.55)"; // 흰 줄이 하늘색 배경에서도 보이게 은은한 그림자
    ctx.shadowBlur = 3;
    ctx.lineWidth = 1.6;
    ctx.lineCap = "round";
    ctx.beginPath(); // 반원 모양 거미줄
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + m.w * 0.15, base - h * 1.5, cx, base - h * 1.15);
    ctx.quadraticCurveTo(x + m.w * 0.85, base - h * 1.5, x + m.w, base);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const t of [0.25, 0.5, 0.75]) {
        ctx.beginPath(); // 방사형 줄
        ctx.moveTo(cx, base);
        ctx.lineTo(x + m.w * t, base - h * (t === 0.5 ? 1.15 : 0.95));
        ctx.stroke();
    }
    ctx.beginPath(); // 가로 줄
    ctx.moveTo(x + m.w * 0.18, base - h * 0.45);
    ctx.quadraticCurveTo(cx, base - h * 0.9, x + m.w * 0.82, base - h * 0.45);
    ctx.stroke();
    ctx.shadowBlur = 0;
}

function drawBranch(ctx, x, m) {
    const mid = (m.top + m.bottom) / 2;
    ctx.strokeStyle = "#7b5334";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath(); // 화면 위에서 뻗어 내려온 가지
    ctx.moveTo(x - 30, 0);
    ctx.lineTo(x - 30, 40);
    ctx.quadraticCurveTo(x - 20, mid, x + m.w, mid);
    ctx.stroke();
    ctx.fillStyle = "#6aa84f";
    for (const t of [0.15, 0.45, 0.8]) {
        ctx.beginPath(); // 잎
        ctx.ellipse(x + m.w * t, mid + 8, 7, 12, 0.3, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawBlock(ctx, x, y, w, h, spiky) {
    ctx.fillStyle = BLOCK_EDGE;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = BLOCK;
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 4);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)"; // 윗면 반짝임
    ctx.fillRect(x + 6, y + 5, w - 12, 4);
    if (spiky) {
        ctx.fillStyle = "#c0392b"; // 침 상자는 윗면이 붉은 띠
        ctx.fillRect(x + 3, y + 3, w - 6, 5);
    }
    ctx.fillStyle = BLOCK_EDGE; // 벽돌 줄
    for (let ly = y + 22; ly < y + h - 6; ly += 18) ctx.fillRect(x + 4, ly, w - 8, 2);
}

function starPath(ctx, x, y, radius) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? radius : radius * 0.48;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
}

function drawStars(ctx, game, camera, now) {
    for (const star of game.map.stars) {
        if (star.taken) continue;
        const x = star.x - camera;
        if (x < -20 || x > VIEW_W + 20) continue;
        const bob = Math.sin(now * 3 + star.x * 0.05) * 3; // 위아래로 살랑살랑
        const pulse = 1 + Math.sin(now * 5 + star.x * 0.05) * 0.08;
        ctx.fillStyle = "rgba(255, 213, 74, 0.28)"; // 은은한 빛
        ctx.beginPath();
        ctx.arc(x, star.y + bob, STAR_RADIUS + 6, 0, Math.PI * 2);
        ctx.fill();
        starPath(ctx, x, star.y + bob, STAR_RADIUS * pulse);
        ctx.fillStyle = "#ffd54a";
        ctx.fill();
        ctx.strokeStyle = "#e0a100";
        ctx.lineWidth = 2;
        ctx.lineJoin = "round";
        ctx.stroke();
    }
}

// 캐릭터 아래 그림자: 점프하면 작고 흐려져서 높이를 알기 쉽다 (발 바로 아래에 있는 가장 가까운 땅에 그린다)
function drawShadow(ctx, game) {
    const p = game.player;
    if (game.status === "dying" || game.status === "over") return;
    const centerWorld = game.distance + PLAYER_X;
    let top = null;
    for (const s of game.map.solids) {
        if (s.spiky || s.wall || centerWorld < s.x || centerWorld > s.x + s.w) continue;
        const surface = surfaceAt(s, centerWorld);
        if (surface >= p.y - 2 && (top === null || surface < top)) top = surface;
    }
    if (top === null) return;
    const height = Math.max(0, top - p.y);
    const scale = Math.max(0.35, 1 - height / 220);
    ctx.fillStyle = `rgba(0,0,0,${0.22 * scale})`;
    ctx.beginPath();
    ctx.ellipse(PLAYER_X, top + 2, 17 * scale, 4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
}

function drawPlayer(ctx, game, now) {
    const p = game.player;
    const dead = game.status === "dying" || game.status === "over";
    const idle = game.status === "ready";

    // 납작해졌다 길쭉해졌다 하는 정도 (발 바닥을 기준으로 늘이고 줄인다)
    const sy = 1 - 0.3 * p.squash + 0.24 * p.stretch;
    const sx = 1 / sy;
    const bob = idle ? Math.sin(now * 5) * 1.5 : 0;
    const tilt = dead ? p.spin : p.grounded ? 0 : Math.max(-0.3, Math.min(0.4, p.vy / 1700));

    ctx.save();
    ctx.translate(PLAYER_X, p.y + bob);

    // 다리: 땅에서는 번갈아 움직이고, 공중에서는 접는다
    const swing = p.grounded && !idle ? Math.sin(p.run * Math.PI) : 0;
    const lift = p.grounded ? 0 : 5;
    ctx.fillStyle = BODY_DARK;
    ctx.beginPath();
    ctx.roundRect(-9 + swing * 5, -7 - Math.max(0, swing) * 4 - lift, 8, 7, 3);
    ctx.roundRect(1 - swing * 5, -7 - Math.max(0, -swing) * 4 - lift, 8, 7, 3);
    ctx.fill();

    // 몸통 (몸통 가운데를 중심으로 기울인다)
    ctx.translate(0, -PLAYER_H / 2 - 2);
    ctx.rotate(tilt);
    ctx.scale(sx, sy);
    const bodyW = PLAYER_W + 4;
    const bodyH = PLAYER_H - 4;
    ctx.fillStyle = BODY;
    ctx.beginPath();
    ctx.roundRect(-bodyW / 2, -bodyH / 2, bodyW, bodyH, 10);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.25)"; // 윗면 반짝임
    ctx.beginPath();
    ctx.roundRect(-bodyW / 2 + 4, -bodyH / 2 + 3, bodyW - 8, 5, 3);
    ctx.fill();

    // 눈: 앞(오른쪽)을 본다. 죽으면 ✕ 눈
    if (dead) {
        ctx.strokeStyle = "#3b2a14";
        ctx.lineWidth = 2;
        for (const ex of [3, 11]) {
            ctx.beginPath();
            ctx.moveTo(ex - 3, -6);
            ctx.lineTo(ex + 3, 0);
            ctx.moveTo(ex + 3, -6);
            ctx.lineTo(ex - 3, 0);
            ctx.stroke();
        }
    } else {
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.ellipse(3, -3, 5, 6, 0, 0, Math.PI * 2);
        ctx.ellipse(12, -3, 5, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3b2a14";
        const look = p.grounded ? 0 : Math.max(-2, Math.min(2, p.vy / 400)); // 오르면 위, 내리면 아래를 본다
        ctx.beginPath();
        ctx.arc(4.5, -3 + look, 2.4, 0, Math.PI * 2);
        ctx.arc(13.5, -3 + look, 2.4, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawParticles(ctx, game, camera) {
    for (const q of game.particles) {
        const alpha = Math.max(0, q.life / q.max);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = q.color;
        ctx.beginPath();
        ctx.arc(q.x - camera, q.y, q.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}
