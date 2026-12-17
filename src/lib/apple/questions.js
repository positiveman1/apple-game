// 사과 더하기 게임의 문제를 만드는 파일

import { randomInt, shuffle } from "../random";

// ===== 설정값: 여기 숫자를 바꾸면 게임이 달라진다 =====
export const TOTAL_QUESTIONS = 10; // 한 판에 풀 문제 수
export const MAX_SUM = 10; // 답이 이 숫자를 넘지 않게 (1학년: 10 이하)
export const RIGHT_DELAY = 1000; // 정답 뒤 다음 문제까지 기다리는 시간 (1000 = 1초)
export const WRONG_DELAY = 2500; // 오답 뒤 다음 문제까지 기다리는 시간 (정답을 볼 시간)

// 답 버튼 3개: 정답 1개 + 틀린 답 2개를 섞는다
function makeChoices(correctAnswer) {
    const options = [correctAnswer];
    while (options.length < 3) {
        const wrong = randomInt(1, MAX_SUM);
        if (!options.includes(wrong)) {
            options.push(wrong);
        }
    }
    return shuffle(options);
}

// 한 판에 풀 문제 목록을 만든다. 예) [{ a: 2, b: 3, choices: [5, 7, 4] }, ...]
// 가능한 덧셈을 전부 모아서 섞은 다음 앞에서부터 뽑으니, 같은 문제가 나올 수 없다.
// (2+3 과 3+2 는 같은 문제로 보고 하나만 넣는다)
export function makeAppleRound() {
    const all = [];
    for (let a = 1; a <= MAX_SUM - 1; a++) {
        for (let b = a; a + b <= MAX_SUM; b++) {
            all.push([a, b]);
        }
    }
    shuffle(all);

    return all.slice(0, TOTAL_QUESTIONS).map(function ([x, y]) {
        // 앞뒤 순서는 아무렇게나 바꿔서 보여준다
        const [a, b] = Math.random() < 0.5 ? [y, x] : [x, y];
        return { a: a, b: b, choices: makeChoices(a + b) };
    });
}
