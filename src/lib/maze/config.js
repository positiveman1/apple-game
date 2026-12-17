// 미로 게임의 설정값 모음: 여기 숫자를 바꾸면 게임이 달라진다

// 난이도. n 은 미로 한 변의 칸 수
export const LEVELS = {
    easy: { label: "쉬움", emoji: "🌱", n: 8, extraOpenings: 8 }, // 돌아가는 길을 8군데 더 뚫는다
    normal: { label: "보통", emoji: "🌳", n: 15, extraOpenings: 0 },
    hard: { label: "어려움", emoji: "🔥", n: 25, extraOpenings: 0 },
};
export const MIN_SIZE = 5; // 직접 입력할 수 있는 크기
export const MAX_SIZE = 40;
export const DEFAULT_CUSTOM_SIZE = 12;

// 점수
export const STAR_POINTS = 100; // 별 하나
export const TIME_POINTS = 2; // 남은 시간 1초당
export const HINT_PENALTY = 50; // 힌트를 쓸 때마다 깎이는 점수

// 힌트
export const MAX_HINTS = 3; // 한 판에 쓸 수 있는 힌트 수
export const HINT_LENGTH = 8; // 힌트로 보여 주는 길의 칸 수
export const HINT_SHOW_MS = 2500; // 힌트가 보이는 시간

// 시간 (밀리초)
export const MOVE_INTERVAL = 110; // 키/버튼을 꾹 눌렀을 때 한 칸씩 가는 간격
export const TICK_MS = 200; // 제한시간을 확인하는 간격
export const POPUP_MS = 900; // 별을 먹었을 때 "+100" 이 보이는 시간

// 시작할 때 출구 위치를 알려 주는 애니메이션
export const INTRO_MIN_SIZE = 25; // 이 크기 이상이면 보여 준다 (어려움 등)
export const INTRO_MS = 2400; // 길이 (maze.css 의 goal-intro 와 같은 값으로 맞춘다)

// 키보드: 키 이름(e.code) → 움직일 방향 [dx, dy]. e.code 는 한글 자판일 때도 같은 키로 인식된다
export const KEY_DIRECTIONS = {
    ArrowUp: [0, -1],
    KeyW: [0, -1],
    ArrowRight: [1, 0],
    KeyD: [1, 0],
    ArrowDown: [0, 1],
    KeyS: [0, 1],
    ArrowLeft: [-1, 0],
    KeyA: [-1, 0],
};
export const HINT_KEY = "KeyH";

export const CONFETTI_COUNT = 40;
export const CONFETTI_COLORS = ["#ff6f91", "#ffb300", "#4cc9a4", "#5b8def", "#b66dff"];

// 난이도 이름 → 설정. 직접 입력("custom-12")이면 크기 12 로 만든다.
export function levelInfo(key) {
    if (LEVELS[key]) return { ...LEVELS[key], key: key };
    const n = Number(key.replace("custom-", ""));
    return { label: `직접 ${n}×${n}`, emoji: "🎯", n: n, extraOpenings: 0, key: key };
}

// 입력한 크기를 MIN_SIZE ~ MAX_SIZE 안으로 맞춘다. (숫자가 아니면 기본값)
export function clampSize(value) {
    const n = Math.round(Number(value)) || DEFAULT_CUSTOM_SIZE;
    return Math.min(MAX_SIZE, Math.max(MIN_SIZE, n));
}

export function customLevelKey(n) {
    return "custom-" + n;
}

// 제한시간(초): 8칸 71초, 15칸 200초, 25칸 520초
export function timeLimitSeconds(n) {
    return Math.round(n * n * 0.8 + 20);
}

// 별 개수: 크기의 절반 (최소 3개)
export function itemCount(n) {
    return Math.max(3, Math.round(n / 2));
}
