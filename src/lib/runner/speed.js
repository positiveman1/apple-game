// 달리기 속도의 "계단식 가속": 시간이 지나면 속도가 어떻게 되는지, 그리고 달린 거리에 따른 속도
//
// 시간 t(초)에서의 속도는 계단 모양이다.
//   0 ~ stepSeconds 초: 처음 속도  →  다음 단계부터는 increments 의 숫자만큼 한 단계씩 빨라진다.
//   단계가 바뀐 직후 RAMP_SECONDS 동안은 부드럽게 올라가서(smoothstep) 갑자기 튀지 않는다.

import { RAMP_SECONDS, SLOW_FACTOR, SLOW_RAMP, SLOW_SECONDS } from "./config";

// 단계 n(0부터)의 목표 속도
function stageSpeed(level, n) {
    let speed = level.startSpeed;
    for (let i = 0; i < n; i++) {
        speed += level.increments[Math.min(i, level.increments.length - 1)];
    }
    return Math.min(level.maxSpeed, speed);
}

function smooth(x) {
    const t = Math.max(0, Math.min(1, x));
    return t * t * (3 - 2 * t);
}

export function speedAtTime(level, time) {
    const stage = Math.floor(time / level.stepSeconds);
    if (stage <= 0) return level.startSpeed;
    const from = stageSpeed(level, stage - 1);
    const to = stageSpeed(level, stage);
    return from + (to - from) * smooth((time - stage * level.stepSeconds) / RAMP_SECONDS);
}

// ===== 거리 → 속도 (맵을 만들 때 쓴다) =====
// 시간별 속도를 미리 한 번 쭉 더해서 "몇 px 달렸을 때 속도" 표를 만들어 두고 찾아 쓴다.
const tables = {};

function tableFor(level) {
    if (tables[level.key]) return tables[level.key];
    const dt = 0.05;
    const distances = [0];
    const speeds = [level.startSpeed];
    let distance = 0;
    for (let t = dt; t <= 600; t += dt) {
        const v = speedAtTime(level, t);
        distance += v * dt;
        distances.push(distance);
        speeds.push(v);
    }
    tables[level.key] = { distances, speeds };
    return tables[level.key];
}

export function speedAtDistance(level, distance) {
    const { distances, speeds } = tableFor(level);
    if (distance <= 0) return speeds[0];
    if (distance >= distances[distances.length - 1]) return level.maxSpeed;
    let low = 0;
    let high = distances.length - 1;
    while (high - low > 1) {
        const mid = (low + high) >> 1;
        if (distances[mid] <= distance) low = mid;
        else high = mid;
    }
    return speeds[low];
}

// ===== 감속(거미줄·나뭇가지에 걸렸을 때) =====
// 걸린 뒤 age 초가 지났을 때 속도에 곱하는 값. (1 = 그대로, 0.55 = 45% 느려짐)
// 걸리면 SLOW_RAMP 초 동안 부드럽게 느려지고, 그 뒤 SLOW_SECONDS 초에 걸쳐 서서히 돌아온다. (걸린 적이 없으면 age = Infinity)
export function slowFactor(age) {
    if (age <= SLOW_RAMP) return 1 - (SLOW_FACTOR * age) / SLOW_RAMP;
    return 1 - SLOW_FACTOR * Math.max(0, 1 - (age - SLOW_RAMP) / SLOW_SECONDS);
}
