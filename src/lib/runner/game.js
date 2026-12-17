// 런 게임 한 판의 "규칙": 달리기, 점프, 착지, 부딪힘, 별 먹기, 점수
//
// 이 파일은 화면(React)도 소리도 저장소도 모른다. 시간이 dt 초 흐르면 게임이 어떻게 바뀌는지만 계산한다.
// (다른 게임 규칙 파일과 달리, 1초에 60번 이상 불리므로 새로 복사하지 않고 game 을 직접 고친다)
//
// game 의 모양:
//   status    "ready"(출발 전) / "playing" / "paused" / "dying"(죽는 연출 중) / "over"(끝)
//   level     난이도 설정 (config.js 의 LEVELS)
//   time      달린 시간(초)    speed  지금 속도(px/초)    distance  지금까지 달린 거리(px)
//   slowAge   거미줄·나뭇가지에 걸린 뒤 지난 시간(초). 걸린 적이 없으면 Infinity
//   player    { y(발 높이), vy, grounded, holding, coyote, buffer, squash, run, ... }
//   map       { solids, stars, cursor }  (generator.js)
//   stars     먹은 별 개수     particles  먼지·반짝임      events  이번에 일어난 일 ("jump" "land" "star" "die")
//   result    끝난 뒤의 { score, meters, stars }

import {
    BUFFER_TIME,
    COYOTE_TIME,
    DEATH_MS,
    GRAVITY_FALL,
    GRAVITY_HOLD,
    GRAVITY_RELEASE,
    GROUND_Y,
    JUMP_SPEED,
    MAX_FALL_SPEED,
    MAX_FRAME,
    PLAYER_H,
    PLAYER_W,
    PLAYER_X,
    PX_PER_METER,
    STAR_POINTS,
    STAR_RADIUS,
    STEP,
    VIEW_H,
    levelInfo,
} from "./config";
import { createMap, extendMap, pruneMap } from "./generator";
import { slowFactor, speedAtTime } from "./speed";

const MIN_OVERLAP = 8; // 캐릭터가 땅/장애물과 가로로 이만큼(px) 겹쳐야 "밟고 있다 / 부딪혔다" 로 본다
const FORGIVE = 8; // 발이 윗면보다 이만큼(px) 아래로 살짝 내려가도 위로 올려서 착지시켜 준다
const SNAP = 10; // 땅 위를 달리다가 바닥이 이만큼(px) 이하로 낮아지면(내리막) 떨어지지 않고 바닥에 붙어서 내려간다
const SPIKE_MARGIN = 5; // 발이 침 끝보다 이만큼(px) 이상 아래로 들어가야 찔린 것으로 본다
const SPIKE_OVERLAP = 6; // 침과 가로로 이만큼(px) 이상 겹쳐야 찔린 것으로 본다

export function createGame(levelKey) {
    const level = levelInfo(levelKey);
    const map = createMap();
    extendMap(map, level, 0);
    return {
        status: "ready",
        deathHow: null,
        level: level,
        time: 0,
        speed: speedAtTime(level, 0),
        slowAge: Infinity,
        distance: 0,
        player: {
            y: GROUND_Y,
            vy: 0,
            grounded: true,
            holding: false,
            coyote: 0,
            buffer: 0,
            squash: 0, // 착지하면 납작해졌다가 돌아오는 정도 (1 → 0)
            stretch: 0, // 점프하면 길쭉해졌다가 돌아오는 정도 (1 → 0)
            run: 0, // 다리 움직임 (달린 거리에 맞춰 늘어난다)
            spin: 0, // 죽을 때 도는 각도
        },
        map: map,
        stars: 0,
        particles: [],
        events: [],
        deathTimer: 0,
        result: null,
    };
}

// ===== 읽기 전용 도우미 =====

export function meters(game) {
    return Math.floor(game.distance / PX_PER_METER);
}

export function currentScore(game) {
    return meters(game) + game.stars * STAR_POINTS;
}

// 캐릭터 상자 (가로 x 범위는 세상 좌표)
export function playerBox(game) {
    const left = game.distance + PLAYER_X - PLAYER_W / 2;
    return { left: left, right: left + PLAYER_W, top: game.player.y - PLAYER_H, bottom: game.player.y };
}

function overlapX(box, solid) {
    return Math.min(box.right, solid.x + solid.w) - Math.max(box.left, solid.x);
}

// 땅 조각의 가로 위치 x 에서의 윗면 높이 (오르막/내리막이면 비스듬하게)
export function surfaceAt(solid, x) {
    if (solid.top2 === undefined) return solid.top;
    const t = Math.max(0, Math.min(1, (x - solid.x) / solid.w));
    return solid.top + (solid.top2 - solid.top) * t;
}

// ===== 조작 =====

// 출발 (출발 전일 때만)
export function startRun(game) {
    if (game.status === "ready") game.status = "playing";
}

// 점프 버튼을 눌렀다 (누르고 있는 동안 더 높이 올라간다)
export function pressJump(game) {
    if (game.status !== "playing") return;
    game.player.holding = true;
    game.player.buffer = BUFFER_TIME;
}

export function releaseJump(game) {
    game.player.holding = false;
}

export function pauseGame(game) {
    if (game.status === "playing") {
        game.status = "paused";
        game.player.holding = false;
    }
}

export function resumeGame(game) {
    if (game.status === "paused") game.status = "playing";
}

// ===== 시간 흐름 =====

// dt 초만큼 게임을 진행한다. 프레임이 길면 작은 조각으로 나눠서 계산한다. (부딪힘을 놓치지 않게)
// extend: false 이면 새 길을 만들지 않는다 (미리 계산해 보는 시뮬레이션용)
export function update(game, dt, extend = true) {
    if (game.status === "playing") {
        const total = Math.min(dt, MAX_FRAME);
        const steps = Math.max(1, Math.ceil(total / STEP));
        for (let i = 0; i < steps && game.status === "playing"; i++) step(game, total / steps);
        if (extend) {
            extendMap(game.map, game.level, game.distance);
            pruneMap(game.map, game.distance);
        }
    } else if (game.status === "dying") {
        const total = Math.min(dt, MAX_FRAME);
        dyingStep(game, total);
    }
    moveParticles(game, Math.min(dt, MAX_FRAME));
}

function step(game, h) {
    const p = game.player;
    const level = game.level;

    game.time += h;
    game.slowAge += h;
    game.speed = speedAtTime(level, game.time) * slowFactor(game.slowAge); // 걸리면 잠깐 느려졌다가 돌아온다
    game.distance += game.speed * h;
    p.run += (game.speed * h) / 22;
    p.squash = Math.max(0, p.squash - h / 0.18);
    p.stretch = Math.max(0, p.stretch - h / 0.25);

    // 점프: 땅에 있거나(또는 막 떠난 직후) 점프 버튼을 눌렀을 때
    p.buffer = Math.max(0, p.buffer - h);
    p.coyote = p.grounded ? COYOTE_TIME : Math.max(0, p.coyote - h);
    if (p.buffer > 0 && (p.grounded || p.coyote > 0)) {
        p.vy = -JUMP_SPEED;
        p.grounded = false;
        p.coyote = 0;
        p.buffer = 0;
        p.stretch = 1;
        game.events.push("jump");
    }

    // 중력: 올라갈 때 버튼을 누르고 있으면 약하게(높이 올라감), 떼면 세게(낮은 점프), 내려올 때는 보통
    const gravity = p.vy < 0 ? (p.holding ? GRAVITY_HOLD : GRAVITY_RELEASE) : GRAVITY_FALL;
    const wasGrounded = p.grounded;
    const fallSpeed = p.vy;
    const prevFeet = p.y;
    p.vy = Math.min(MAX_FALL_SPEED, p.vy + gravity * h);
    p.y += p.vy * h;

    // 땅/장애물과의 관계: 위에서 내려와 닿으면 착지, 옆이나 아래에서 닿으면 부딪혀서 죽는다
    const box = playerBox(game);
    const centerX = box.left + PLAYER_W / 2;
    let landTop = null;
    if (p.vy >= 0) {
        for (const s of game.map.solids) {
            if (s.spiky || s.wall || overlapX(box, s) < MIN_OVERLAP) continue; // 침 상자와 벽은 밟을 수 없다
            const top = surfaceAt(s, centerX);
            const reached = p.y >= top || (wasGrounded && top - p.y <= SNAP); // 닿았거나, 내리막이라 바닥이 바로 아래에 있다
            if (prevFeet <= top + FORGIVE && reached && (landTop === null || top < landTop)) landTop = top;
        }
    }
    if (landTop !== null) {
        p.y = landTop;
        p.vy = 0;
        p.grounded = true;
    } else {
        p.grounded = false;
    }

    box.bottom = p.y;
    box.top = p.y - PLAYER_H;
    for (const s of game.map.solids) {
        if (s.kind === "platform") continue; // 발판은 옆이나 아래에서는 통과한다
        if (s.wall) {
            // 막다른 길의 벽: 발판 위에서 달려오면 부딪힌다. 아래 땅에서는 지나간다.
            if (overlapX(box, s) >= MIN_OVERLAP && box.top < s.bottom - FORGIVE && p.y > s.top) {
                die(game, "hit");
                return;
            }
            continue;
        }
        if (overlapX(box, s) >= MIN_OVERLAP && p.y > surfaceAt(s, centerX) + FORGIVE) {
            die(game, "hit");
            return;
        }
    }
    for (const h of game.map.hazards) {
        // 침은 발이 침 끝보다 아래이면서, 머리가 침 바닥보다 위일 때만 찌른다. (윗길 침 밑을 지나는 아랫길은 안전)
        if (overlapX(box, h) >= SPIKE_OVERLAP && p.y > h.tip + SPIKE_MARGIN && box.top < h.base - SPIKE_MARGIN) {
            die(game, "spike");
            return;
        }
    }
    // 거미줄·나뭇가지: 닿으면 속도가 줄어든다 (죽지는 않는다). 한 번 걸린 것은 다시 걸리지 않는다.
    for (const m of game.map.slowers) {
        if (m.used || overlapX(box, m) <= 0 || p.y <= m.top || box.top >= m.bottom) continue;
        m.used = true;
        game.slowAge = 0;
        game.events.push("slow");
        for (let i = 0; i < 6; i++) {
            addParticle(
                game,
                box.left + PLAYER_W / 2,
                p.y - PLAYER_H / 2,
                m.kind === "web" ? "#f5f5f5" : "#8d6e63",
                0.5,
                true
            );
        }
    }
    if (p.y > VIEW_H + PLAYER_H + 30) {
        die(game, "fall");
        return;
    }

    // 막 땅을 떠났다면(점프가 아니라 걸어서 나온 경우) 잠깐은 점프할 수 있게 해 준다
    if (wasGrounded && !p.grounded && p.vy >= 0 && p.coyote === 0) p.coyote = COYOTE_TIME;
    // 착지: 납작해지고 먼지가 난다
    if (!wasGrounded && p.grounded && fallSpeed > 250) {
        p.squash = Math.min(1, fallSpeed / 900);
        game.events.push("land");
        for (let i = 0; i < 5; i++) {
            addParticle(game, box.left + PLAYER_W / 2 + (Math.random() - 0.5) * 16, p.y - 2, "#e8c99a", 0.45);
        }
    }

    // 별 먹기
    for (const star of game.map.stars) {
        if (star.taken) continue;
        const near =
            star.x + STAR_RADIUS > box.left &&
            star.x - STAR_RADIUS < box.right &&
            star.y + STAR_RADIUS > box.top &&
            star.y - STAR_RADIUS < box.bottom;
        if (near) {
            star.taken = true;
            game.stars += 1;
            game.events.push("star");
            for (let i = 0; i < 6; i++) addParticle(game, star.x, star.y, "#ffd54a", 0.5, true);
        }
    }
}

function die(game, how) {
    const p = game.player;
    game.status = "dying";
    game.deathTimer = 0;
    game.deathHow = how;
    game.events.push("die");
    if (how !== "fall") p.vy = -380; // 부딪히거나 찔리면 살짝 튕겨 오른다
    p.grounded = false;
    p.holding = false;
    const box = playerBox(game);
    for (let i = 0; i < 12; i++) {
        addParticle(game, box.left + PLAYER_W / 2, p.y - PLAYER_H / 2, i % 2 ? "#ff8a65" : "#ffcc80", 0.7, true);
    }
}

// 죽는 연출: 세상은 멈추고 캐릭터만 빙글빙글 돌며 떨어진다. 시간이 지나면 끝.
function dyingStep(game, dt) {
    const p = game.player;
    game.deathTimer += dt;
    p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY_FALL * dt);
    p.y += p.vy * dt;
    p.spin += dt * 9;
    if (game.deathTimer * 1000 >= DEATH_MS) {
        game.status = "over";
        game.result = {
            score: currentScore(game),
            meters: meters(game),
            stars: game.stars,
            seconds: Math.floor(game.time),
        };
    }
}

// ===== 먼지·반짝임 =====

function addParticle(game, x, y, color, life, burst = false) {
    const angle = burst ? Math.random() * Math.PI * 2 : -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    const power = burst ? 60 + Math.random() * 140 : 30 + Math.random() * 70;
    game.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * power,
        vy: Math.sin(angle) * power,
        life: life,
        max: life,
        size: 3 + Math.random() * 3,
        color: color,
    });
}

function moveParticles(game, dt) {
    for (const q of game.particles) {
        q.life -= dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.vy += 300 * dt;
    }
    if (game.particles.some((q) => q.life <= 0)) game.particles = game.particles.filter((q) => q.life > 0);
}
