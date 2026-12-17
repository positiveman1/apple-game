// 원 버튼 런 게임의 설정값: 여기 숫자를 바꾸면 게임이 달라진다
//
// 길이는 모두 "게임 화면 속 좌표(px)" 이고, 화면 크기에 맞춰 늘이고 줄여서 그린다.
// 속도는 px/초, 가속도는 "1초마다 속도가 얼마나 빨라지는지"(px/초²)다.

// ===== 화면(월드) 크기 =====
export const VIEW_W = 640;
export const VIEW_H = 360;
export const GROUND_Y = 280; // 땅 윗면의 높이 (위에서 몇 px 아래인지)
export const PLAYER_X = 130; // 캐릭터가 화면에서 서 있는 가로 위치 (캐릭터는 가만히 있고 세상이 흘러간다)

// ===== 캐릭터 =====
export const PLAYER_W = 30; // 부딪힘을 따지는 상자 크기 (그림보다 조금 작게 해서 너그럽게)
export const PLAYER_H = 32;

// ===== 점프 =====
export const JUMP_SPEED = 700; // 점프할 때 위로 튀어 오르는 속도
export const GRAVITY_HOLD = 1700; // 버튼을 누르고 있는 동안 올라갈 때의 중력 (작을수록 높이 올라간다)
export const GRAVITY_RELEASE = 4600; // 버튼을 떼면 올라가던 것이 빨리 꺾인다 (짧게 누르면 낮은 점프)
export const GRAVITY_FALL = 2600; // 내려올 때의 중력
export const MAX_FALL_SPEED = 1100;
export const COYOTE_TIME = 0.09; // 땅 끝을 막 떠난 뒤에도 이 시간(초) 동안은 점프가 된다
export const BUFFER_TIME = 0.11; // 착지 직전에 누른 점프를 이 시간(초) 동안 기억해 둔다

// 사람이 끝까지 누른 점프가 가는 거리를 맵을 만들 때 계산에 쓴다 (속도 × 이 시간 = 가장 멀리 가는 점프)
export const FULL_JUMP_AIR_TIME = 0.74;
export const FULL_JUMP_HEIGHT = 144;

// ===== 점수 =====
export const PX_PER_METER = 40;
export const STAR_POINTS = 10; // 별 하나 = 10점 (달린 거리 1m = 1점)
export const STAR_RADIUS = 13;

// ===== 시간 흐름 =====
export const STEP = 1 / 120; // 움직임을 계산하는 가장 큰 시간 간격(초). 프레임이 늦어도 이 단위로 쪼개서 계산한다
export const MAX_FRAME = 0.1; // 한 번에 흘려보낼 최대 시간(초). 탭을 다른 곳으로 옮겼다 돌아와도 갑자기 튀지 않게
export const DEATH_MS = 750; // 죽는 연출을 보여 주는 시간 (그 뒤에 결과 카드)

// ===== 지형 크기 =====
export const BLOCK_W = [30, 50]; // 장애물(막힌 지형) 가로 / 세로 범위
export const BLOCK_H = [34, 64];
export const SPIKE_H = 16; // 침 높이
export const SPIKE_W = [26, 58]; // 바닥에 깔리는 침 덩어리 가로 범위
export const STEP_UP = [30, 60]; // 계단(갑자기 높아지는 땅)이 높아지는 정도
export const STEP_DOWN = [30, 90]; // 낭떠러지처럼 낮아지는 정도
export const SLOPE_DELTA = [40, 90]; // 오르막/내리막으로 높이가 바뀌는 정도
export const SLOPE_RATIO = 0.3; // 오르막의 기울기 (가로 1px 가는 동안 세로 몇 px 변하는지)
export const GROUND_MIN_Y = 205; // 땅 윗면이 가장 높은 곳 (이보다 위로는 안 올라간다)
export const GROUND_MAX_Y = 305; // 땅 윗면이 가장 낮은 곳
export const FORK_H = [86, 104]; // 갈림길 위쪽 길(발판)이 아래 땅보다 얼마나 높은지
export const PLATFORM_THICK = 12;
export const WALL_H = 200; // 막다른 길의 벽 높이 (점프로 못 넘는 높이)
export const WALL_W = 40;

// 감속 지형: 거미줄(바닥) / 나뭇가지(점프 높이)에 걸리면 속도가 줄었다가 서서히 돌아온다
export const WEB_W = [50, 90];
export const WEB_H = 24; // 거미줄 높이 (발이 이보다 낮으면 걸린다)
export const BRANCH_W = [44, 64];
export const BRANCH_BAND = [110, 124]; // 나뭇가지가 있는 높이(땅에서 위로). 낮게 뛰면 밑으로, 아주 높게 뛰면 위로 지나간다
export const SLOW_FACTOR = 0.45; // 걸리면 속도가 이만큼(45%) 줄어든다
export const SLOW_RAMP = 0.15; // 줄어드는 데 걸리는 시간(초)
export const SLOW_SECONDS = 1.5; // 줄어든 속도가 원래대로 돌아오는 데 걸리는 시간(초)

// 처음 출발할 때 평평한 땅의 길이
export const START_FLAT = 520;
// 화면 오른쪽 바깥으로 이만큼 앞까지 미리 맵을 만들어 둔다
export const GENERATE_AHEAD = 900;

// ===== 난이도 =====
// 속도는 "계단식"으로 올라간다: stepSeconds 초마다 한 단계씩, increments 의 숫자만큼(px/초) 빨라진다.
//   (increments 를 다 쓰면 마지막 숫자를 계속 쓰고, maxSpeed 에서 멈춘다. 단계가 바뀔 때는 RAMP_SECONDS 동안 부드럽게 올라간다)
//   gapMin ~ gapMax: 구덩이 폭 (끝까지 누른 점프 거리의 몇 배인지)
//   restMin ~ restMax: 지형 사이의 안전한 땅 길이 (끝까지 누른 점프 거리의 몇 배인지)
//   events: 다음 지형으로 무엇이 나올지의 비율 (숫자가 클수록 자주 나온다. 0 이면 안 나온다)
//     gap 구덩이 / block 막힌 상자 / spikes 바닥 침 / spikeBlock 윗면이 침인 상자
//     slope 오르막·내리막 / step 계단(오르막 벽)·낭떠러지 / fork 위아래 갈림길
//     webGap 거미줄(걸리면 느려짐) 다음에 구덩이 / branchGap 나뭇가지(걸리면 느려짐) 다음에 구덩이
//   forkHazards: 갈림길 아래쪽 길에 나올 수 있는 지형
//   forkSpikes: 갈림길 위쪽 길에 침이 있을 확률 / forkHole: 위쪽 길에 구멍이 있을 확률
//   forkDeadEnd: 위쪽 길이 막다른 길(벽)로 끝날 확률. 막다른 길 앞에는 아래로 내려갈 수 있는 구멍이 꼭 하나 있다
export const RAMP_SECONDS = 1.2;
export const LEVELS = {
    easy: {
        key: "easy",
        label: "초보자",
        emoji: "🐣",
        help: "구덩이와 오르막·내리막, 갈림길이 나와요",
        startSpeed: 230,
        stepSeconds: 5,
        increments: [20, 20, 20, 22, 24, 26, 28, 30, 32, 34],
        maxSpeed: 520,
        gapMin: 0.3,
        gapMax: 0.62,
        restMin: 1.35,
        restMax: 2.3,
        events: { gap: 5, slope: 3, fork: 2 },
        forkHazards: ["gap"],
        forkSpikes: 0,
        forkHole: 0.5,
        forkDeadEnd: 0,
    },
    normal: {
        key: "normal",
        label: "노멀",
        emoji: "🏃",
        help: "구덩이·상자·바닥 침·계단·거미줄이 나와요",
        startSpeed: 260,
        stepSeconds: 5,
        increments: [30, 30, 30, 34, 38, 40, 44, 46, 48],
        maxSpeed: 680,
        gapMin: 0.35,
        gapMax: 0.74,
        restMin: 1.15,
        restMax: 2.0,
        events: { gap: 3, block: 2.5, spikes: 2.5, slope: 1.5, step: 1.5, fork: 1.5, webGap: 1.5 },
        forkHazards: ["gap", "spikes", "block"],
        forkSpikes: 0.35,
        forkHole: 0.6,
        forkDeadEnd: 0,
    },
    hard: {
        key: "hard",
        label: "하드",
        emoji: "🔥",
        help: "더 빠르고, 침 상자·나뭇가지·막다른 길까지!",
        startSpeed: 290,
        stepSeconds: 4,
        increments: [30, 30, 34, 34, 38, 38, 42, 42, 46],
        maxSpeed: 740,
        gapMin: 0.4,
        gapMax: 0.78,
        restMin: 1.0,
        restMax: 1.6,
        events: { gap: 3, block: 2, spikes: 3, spikeBlock: 1.5, slope: 1, step: 2, fork: 2, webGap: 2, branchGap: 1.5 },
        forkHazards: ["gap", "spikes", "block"],
        forkSpikes: 0.6,
        forkHole: 0.6,
        forkDeadEnd: 0.5,
    },
};

export function levelInfo(key) {
    return LEVELS[key] || LEVELS.easy;
}
