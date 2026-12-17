// 달리는 길(맵)을 무작위로 만드는 파일
//
// 길은 이런 것들로 이루어진다. (모두 세상 좌표: 가로 x 는 오른쪽으로 갈수록 커지고, 세로 y 는 아래로 갈수록 커진다)
//   solids  밟거나 부딪히는 것들
//     땅 조각    { kind: "ground", x, w, top, top2? }  윗면 높이 top (top2 가 있으면 오른쪽 끝 높이 = 오르막/내리막). 아래로는 끝없이 이어진다
//     상자       { kind: "block", x, w, top, base, spiky? }  땅(base) 위에 서 있는 상자. spiky 면 윗면이 침이라 올라설 수 없다
//     발판       { kind: "platform", x, w, top, base }  갈림길의 위쪽 길. 아래에서는 통과하고 위에서만 밟는다
//     벽(막다른 길)  { kind: "block", wall: true, x, w, top, bottom, base }  발판 위에서만 부딪히고, 아래 땅에서는 지나갈 수 있다
//   hazards 닿으면 죽는 침   { x, w, tip(침 끝 높이), base }
//   slowers 걸리면 느려지는 것  { kind: "web"|"branch", x, w, top, bottom, used }  (죽지는 않는다)
//   stars   별             { x, y, taken }
//
// 어떤 점프로도 못 넘는 길이 나오면 안 되니까, 구덩이 폭과 지형 사이의 거리를
// "그 자리에서의 달리기 속도로 가장 멀리 가는 점프 거리(D)" 의 몇 배로 정한다. (속도가 빨라질수록 길도 같이 길어진다)
// 높이가 바뀌는 곳(오르막·계단·낭떠러지)은 점프로 오를 수 있는 높이까지만 만든다.

import {
    BLOCK_H,
    BLOCK_W,
    BRANCH_BAND,
    BRANCH_W,
    FORK_H,
    FULL_JUMP_AIR_TIME,
    GENERATE_AHEAD,
    GROUND_MAX_Y,
    GROUND_MIN_Y,
    GROUND_Y,
    PLAYER_X,
    SLOPE_DELTA,
    SLOPE_RATIO,
    SPIKE_H,
    SPIKE_W,
    START_FLAT,
    STEP_DOWN,
    STEP_UP,
    VIEW_W,
    WALL_H,
    WALL_W,
    WEB_H,
    WEB_W,
} from "./config";
import { randomInt } from "../random";
import { slowFactor, speedAtDistance } from "./speed";

export { speedAtDistance };

function randomBetween(min, max) {
    return min + Math.random() * (max - min);
}

// 비율표 { 이름: 숫자 } 에서 비율대로 하나를 뽑는다
function pickWeighted(weights) {
    const entries = Object.entries(weights).filter(([, w]) => w > 0);
    let roll = Math.random() * entries.reduce((sum, [, w]) => sum + w, 0);
    for (const [name, w] of entries) {
        roll -= w;
        if (roll <= 0) return name;
    }
    return entries[entries.length - 1][0];
}

// 처음 시작할 때의 맵: 평평한 땅 하나
export function createMap() {
    return {
        solids: [{ kind: "ground", x: -400, w: START_FLAT + 400, top: GROUND_Y }],
        hazards: [],
        slowers: [],
        stars: [],
        cursor: START_FLAT, // 여기까지 맵이 만들어져 있다
        y: GROUND_Y, // 지금 끝부분의 땅 높이
    };
}

function ground(map, x, w, top, top2) {
    const piece = { kind: "ground", x: x, w: w, top: top };
    if (top2 !== undefined && top2 !== top) piece.top2 = top2;
    map.solids.push(piece);
}

function spikes(map, x, w, base) {
    map.hazards.push({ x: x, w: w, tip: base - SPIKE_H, base: base });
}

// 별 3개를 아치 모양으로 놓는다. height: baseY 에서 얼마나 위인지
function starArc(map, centerX, baseY, height) {
    for (const i of [-1, 0, 1]) {
        map.stars.push({ x: centerX + i * 38, y: baseY - height - (i === 0 ? 26 : 0), taken: false });
    }
}

// 화면 앞쪽(distance + 화면 폭 + 여유) 까지 맵을 이어서 만든다
export function extendMap(map, level, distance) {
    while (map.cursor < distance + VIEW_W + GENERATE_AHEAD) {
        const jump = speedAtDistance(level, map.cursor - PLAYER_X) * FULL_JUMP_AIR_TIME; // 이 자리에서 가장 멀리 가는 점프
        const rest = randomBetween(level.restMin, level.restMax) * jump; // 안전하게 달릴 수 있는 땅
        let type = pickWeighted(level.events);
        // 땅 높이를 바꿀 수 없는 자리면 구덩이로 대신한다
        if (type === "fork" && map.y - FORK_H[1] < 95) type = "gap";
        addEvent(map, level, type, jump, rest);
    }
}

function addEvent(map, level, type, jump, rest) {
    const y = map.y;
    const hazardX = map.cursor + rest;

    if (type === "block" || type === "spikeBlock") {
        const spiky = type === "spikeBlock";
        const w = randomInt(BLOCK_W[0], BLOCK_W[1]);
        const h = spiky ? randomInt(BLOCK_H[0], BLOCK_H[1] - 8) : randomInt(BLOCK_H[0], BLOCK_H[1]);
        ground(map, map.cursor, rest + w, y);
        map.solids.push({ kind: "block", x: hazardX, w: w, top: y - h, base: y, spiky: spiky });
        if (spiky) spikes(map, hazardX, w, y - h);
        if (Math.random() < 0.6) starArc(map, hazardX + w / 2, y, h + (spiky ? SPIKE_H : 0) + 50);
        map.cursor = hazardX + w;
    } else if (type === "spikes") {
        const w = randomInt(SPIKE_W[0], SPIKE_W[1]);
        ground(map, map.cursor, rest + w, y);
        spikes(map, hazardX, w, y);
        if (Math.random() < 0.6) starArc(map, hazardX + w / 2, y, 70);
        map.cursor = hazardX + w;
    } else if (type === "slope") {
        // 오르막(높아짐) 또는 내리막(낮아짐). 위아래 한계에 가까우면 반대쪽으로만 간다
        const roomUp = y - GROUND_MIN_Y;
        const roomDown = GROUND_MAX_Y - y;
        let up = Math.random() < 0.5;
        if (up && roomUp < SLOPE_DELTA[0]) up = false;
        if (!up && roomDown < SLOPE_DELTA[0]) up = true;
        const delta = randomInt(SLOPE_DELTA[0], Math.min(SLOPE_DELTA[1], up ? roomUp : roomDown));
        const y2 = up ? y - delta : y + delta;
        const length = delta / SLOPE_RATIO;
        ground(map, map.cursor, rest, y);
        ground(map, hazardX, length, y, y2);
        map.y = y2;
        map.cursor = hazardX + length;
    } else if (type === "step") {
        // 계단(오르막 벽) 또는 낭떠러지(내리막 벽)
        const roomUp = y - GROUND_MIN_Y;
        const roomDown = GROUND_MAX_Y - y;
        let up = Math.random() < 0.5;
        if (up && roomUp < STEP_UP[0]) up = false;
        if (!up && roomDown < STEP_DOWN[0]) up = true;
        const size = up
            ? randomInt(STEP_UP[0], Math.min(STEP_UP[1], roomUp))
            : randomInt(STEP_DOWN[0], Math.min(STEP_DOWN[1], roomDown));
        const y2 = up ? y - size : y + size;
        ground(map, map.cursor, rest, y);
        if (Math.random() < 0.5) starArc(map, hazardX, Math.min(y, y2), 60);
        map.y = y2;
        map.cursor = hazardX;
    } else if (type === "fork") {
        addFork(map, level, jump, rest);
    } else if (type === "webGap" || type === "branchGap") {
        addSlowGap(map, level, type === "webGap" ? "web" : "branch", jump, rest);
    } else {
        // 구덩이: 땅이 끊긴다
        const gap = randomBetween(level.gapMin, level.gapMax) * jump;
        ground(map, map.cursor, rest, y);
        if (Math.random() < 0.6) starArc(map, hazardX + gap / 2, y, 78);
        map.cursor = hazardX + gap;
    }
}

// 거미줄/나뭇가지와 구덩이: 걸리면 속도가 줄어서 점프가 짧아진다.
//   거미줄: 땅 위에 쳐져 있다. 앞쪽에 있고, 점프로 넘으면 안 걸린다. 걸린 채로 구덩이를 넘어야 하면 더 어렵다.
//   나뭇가지: 구덩이 시작 위로 걸려 있다. 높이 뛰면 걸리고, 낮게 뛰면 피하지만 점프가 짧아진다.
// 구덩이 폭은 "걸려서 느려진 채로도 넘을 수 있는" 크기로 줄인다. (못 넘는 길은 없게)
// 구덩이 뒤에는 속도가 돌아올 때까지 평평한 땅을 넉넉히 둔다.
function addSlowGap(map, level, kind, jump, rest) {
    const y = map.y;
    const speed = jump / 0.74;
    const w = kind === "web" ? randomInt(WEB_W[0], WEB_W[1]) : randomInt(BRANCH_W[0], BRANCH_W[1]);
    const top = kind === "web" ? y - WEB_H : y - BRANCH_BAND[1];
    const bottom = kind === "web" ? y : y - BRANCH_BAND[0];
    let gapX;
    let gap;
    if (kind === "web") {
        const x = map.cursor + rest;
        const between = randomBetween(0.3, 0.8) * jump; // 걸린 자리에서 구덩이까지
        gapX = x + w + between;
        const takeoffTime = Math.max(0, (w + between - 0.4 * jump) / (0.6 * speed)); // 걸린 뒤 점프를 시작할 때까지
        const slowedJump = jump * slowFactor(takeoffTime);
        gap = Math.max(40, Math.min(randomBetween(level.gapMin, level.gapMax) * jump, 0.7 * slowedJump));
        map.slowers.push({ kind: kind, x: x, w: w, top: top, bottom: bottom, used: false });
    } else {
        gapX = map.cursor + rest;
        gap = randomBetween(0.3, 0.4) * jump;
        map.slowers.push({ kind: kind, x: gapX + 0.05 * jump, w: w, top: top, bottom: bottom, used: false });
    }

    ground(map, map.cursor, gapX - map.cursor, y);
    if (Math.random() < 0.6) starArc(map, gapX + gap / 2, y, 78);
    map.cursor = gapX + gap + speed * 1.3; // 속도가 돌아올 때까지 쉬는 땅
    ground(map, gapX + gap, speed * 1.3, y);
}

// 위아래 갈림길: 아래 땅에는 위험한 지형이 있고, 위에는 점프로 올라타는 발판이 이어진다.
//   아래 길: 위험한 지형 앞과 발판 구멍 밑에 별이 있다.
//   위 길:   발판에는 별이 줄지어 있고, 구멍이 있을 수 있다. (구멍 밑은 땅이라 떨어져도 아래 길로 안전하게 내려간다)
//            하드에서는 막다른 길(벽)로 끝나기도 한다. 막다른 길 앞에는 아래로 내려갈 구멍이 꼭 있다.
// 발판 밑으로는 땅이 계속 이어져 있어서 내려와도 안전하다.
function addFork(map, level, jump, rest) {
    const y = map.y;
    const height = randomInt(FORK_H[0], FORK_H[1]);
    const lead = randomBetween(0.75, 1.05) * jump; // 발판이 아래 지형보다 이만큼 먼저 시작한다
    const restLen = Math.max(rest, lead + 0.35 * jump);
    const hazardX = map.cursor + restLen;
    const platformX = hazardX - lead;
    const platformTop = y - height;
    const kind = level.forkHazards[randomInt(0, level.forkHazards.length - 1)];

    ground(map, map.cursor, restLen, y);
    let hazardEnd;
    if (kind === "spikes") {
        const w = randomInt(SPIKE_W[0], SPIKE_W[1]);
        ground(map, hazardX, w, y);
        spikes(map, hazardX, w, y);
        hazardEnd = hazardX + w;
    } else if (kind === "block") {
        const w = randomInt(BLOCK_W[0], BLOCK_W[1]);
        const h = randomInt(BLOCK_H[0], BLOCK_H[1]);
        ground(map, hazardX, w, y);
        map.solids.push({ kind: "block", x: hazardX, w: w, top: y - h, base: y, spiky: false });
        hazardEnd = hazardX + w;
    } else {
        hazardEnd = hazardX + randomBetween(level.gapMin, level.gapMax) * jump; // 구덩이
    }

    // 아래 길의 별: 위험한 지형 바로 앞 땅 위에 한 줄 (달리다가 먹는다)
    for (const i of [0, 1, 2, 3]) {
        map.stars.push({ x: hazardX - 0.55 * jump + i * 40, y: y - 18, taken: false });
    }

    // 위쪽 길을 위험한 지형 뒤쪽부터 차례대로 정한다. u: 지금까지 정한 곳의 끝
    let u = hazardEnd + 0.2 * jump;
    const deadEnd = Math.random() < level.forkDeadEnd;
    const holes = [];
    let platformEnd;
    let wall = null;

    if (deadEnd || Math.random() < level.forkHole) {
        const w = randomBetween(0.3, 0.5) * jump;
        holes.push({ x: u, w: w });
        u += w;
        // 구멍을 뛰어넘으면 보상 별, 구멍으로 떨어지면 아래 땅의 별
        starArc(map, holes[0].x + w / 2, platformTop, 55);
        for (const i of [-1, 0, 1]) map.stars.push({ x: holes[0].x + w / 2 + i * 36, y: y - 18, taken: false });
    }

    if (deadEnd) {
        // 구멍 뒤로 한참 이어지다가 벽으로 막힌다. 별로 꾀어 내지만 벽에 부딪히면 끝!
        const wallX = u + randomBetween(0.9, 1.3) * jump;
        wall = {
            kind: "block",
            wall: true,
            signX: holes[0].x - 0.45 * jump, // 표지판 위치 (구멍 앞)
            x: wallX,
            w: WALL_W,
            top: platformTop - WALL_H,
            bottom: platformTop,
            base: platformTop,
        };
        platformEnd = wallX + WALL_W;
        for (const i of [0, 1, 2]) map.stars.push({ x: u + 0.3 * jump + i * 42, y: platformTop - 30, taken: false });
    } else {
        u += 0.35 * jump;
        platformEnd = u;
        // 위쪽 길에 침이 있으면, 구멍/아래 지형을 지난 다음에 나온다 (그 밑에는 땅이 있어서 떨어져도 안전)
        if (Math.random() < level.forkSpikes) {
            const w = randomInt(SPIKE_W[0], SPIKE_W[1] - 10);
            const x = u + (holes.length > 0 ? 0.25 : 0) * jump;
            spikes(map, x, w, platformTop);
            platformEnd = x + w + 0.4 * jump;
        }
    }

    ground(map, hazardEnd, platformEnd - hazardEnd, y);

    // 발판 조각들: 구멍을 빼고 이어 붙인다 (맨 앞 조각에는 표지판이 선다)
    let from = platformX;
    let first = true;
    for (const hole of [...holes, { x: platformEnd, w: 0 }]) {
        if (hole.x > from) {
            map.solids.push({ kind: "platform", x: from, w: hole.x - from, top: platformTop, base: y, sign: first });
            first = false;
        }
        from = hole.x + hole.w;
    }
    if (wall) map.solids.push(wall);

    // 위험한 지형 위의 별 5개
    const centerX = (hazardX + hazardEnd) / 2;
    for (const i of [-2, -1, 0, 1, 2]) {
        map.stars.push({ x: centerX + i * 44, y: platformTop - 30, taken: false });
    }
    map.cursor = platformEnd;
}

// 화면 왼쪽으로 완전히 지나간 것들을 지운다
export function pruneMap(map, distance) {
    const edge = distance - 200;
    map.solids = map.solids.filter((s) => s.x + s.w > edge);
    map.hazards = map.hazards.filter((h) => h.x + h.w > edge);
    map.slowers = map.slowers.filter((m) => m.x + m.w > edge);
    map.stars = map.stars.filter((s) => s.x > edge);
}
