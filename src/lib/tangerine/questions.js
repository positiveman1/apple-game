// 귤 더하기·빼기 게임의 문제를 만드는 파일

import { randomInt, shuffle } from "../random";

// ===== 설정값: 여기 숫자를 바꾸면 게임이 달라진다 =====
export const TOTAL_QUESTIONS = 10; // 한 판에 풀 문제 수
export const MAX_NUMBER = 100; // 귤은 1 ~ 100 개 (덧셈의 답도 100 을 넘지 않는다)
export const PER_ROW = 5; // 한 줄에 놓이는 귤 개수 (5개씩 묶어 보면 세기 쉽고, 가르기·모으기를 익히기 좋다)
export const RIGHT_DELAY = 1200; // 정답 뒤 다음 문제까지 기다리는 시간 (1000 = 1초)
export const WRONG_DELAY = 3000; // 오답 뒤 다음 문제까지 기다리는 시간 (정답을 볼 시간)

// 답 버튼 4개: 정답 1개 + 정답과 가까운 틀린 답 3개(±1 ~ ±10)를 섞는다
function makeChoices(answer) {
    const options = [answer];
    while (options.length < 4) {
        const wrong = answer + randomInt(-10, 10);
        if (wrong >= 0 && wrong <= MAX_NUMBER && !options.includes(wrong)) {
            options.push(wrong);
        }
    }
    return shuffle(options);
}

// 한 판에 풀 문제 목록을 만든다.
//   덧셈: { kind: "add", a: 37, b: 45, answer: 82, choices: [...] }   (a + b)
//   뺄셈: { kind: "sub", a: 82, b: 45, answer: 37, choices: [...] }   (a - b)
// 절반은 덧셈, 절반은 뺄셈이고, 같은 문제는 나오지 않는다.
export function makeTangerineRound() {
    const questions = [];
    const used = new Set();

    for (let i = 0; questions.length < TOTAL_QUESTIONS; i++) {
        const kind = i % 2 === 0 ? "add" : "sub";
        let a, b, answer;
        if (kind === "add") {
            a = randomInt(1, MAX_NUMBER - 1);
            b = randomInt(1, MAX_NUMBER - a); // a + b 가 100 을 넘지 않게
            answer = a + b;
        } else {
            a = randomInt(2, MAX_NUMBER);
            b = randomInt(1, a - 1); // 답이 0 이 되지 않게
            answer = a - b;
        }
        const key = kind + a + "," + b;
        if (used.has(key)) continue;
        used.add(key);
        questions.push({ kind: kind, a: a, b: b, answer: answer, choices: makeChoices(answer) });
    }
    return shuffle(questions);
}
