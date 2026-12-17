// 세로셈 연습의 문제를 만들고 답을 읽는 파일

import { randomInt } from "../random";

// ===== 설정값: 여기 숫자를 바꾸면 문제가 달라진다 =====
export const TOTAL_QUESTIONS = 10; // 한 판에 풀 문제 수
const MIN_DIGITS = 2; // 숫자의 최소 자릿수 (2 = 두 자리 수)
const MAX_DIGITS = 3; // 숫자의 최대 자릿수 (3 = 세 자리 수)
const MIN_COUNT = 2; // 한 문제에 나오는 숫자의 최소 개수
const MAX_COUNT = 3; // 한 문제에 나오는 숫자의 최대 개수
export const PLUS_SIGN = "+";
export const MINUS_SIGN = "−"; // 빼기 기호 (짧은 줄 "-" 보다 보기 좋은 기호)

// 새 문제 하나를 만든다. usedKeys 는 이번 판에 이미 나온 문제들 (같은 문제가 또 나오지 않게).
// 돌려주는 값 예) 23 + 33 이면 { numbers: [23, 33], signs: [1, 1], answer: 56, columns: 3 }
//   signs: 숫자 앞의 부호. 1 = 더하기, -1 = 빼기 (첫 숫자는 부호를 보여주지 않는다)
//   columns: 답 칸의 개수 (가장 긴 숫자의 자릿수 + 1)
export function makeProblem(usedKeys) {
    while (true) {
        const count = randomInt(MIN_COUNT, MAX_COUNT);
        const numbers = [];
        const signs = [];
        for (let i = 0; i < count; i++) {
            const digits = randomInt(MIN_DIGITS, MAX_DIGITS);
            numbers.push(randomInt(10 ** (digits - 1), 10 ** digits - 1)); // 예) 두 자리면 10 ~ 99
            signs.push(i === 0 || Math.random() < 0.5 ? 1 : -1);
        }

        // 앞에서부터 계산해 본다. 중간에 0보다 작아지면 다시 뽑는다.
        let total = 0;
        let allowed = true;
        for (let i = 0; i < count; i++) {
            total = total + numbers[i] * signs[i];
            if (total < 0) allowed = false;
        }

        // 이미 나온 문제여도 다시 뽑는다
        const key = numbers.map((number, i) => number * signs[i]).join(",");
        if (!allowed || usedKeys.has(key)) continue;
        usedKeys.add(key);

        const longest = Math.max(...numbers.map((number) => String(number).length));
        return { numbers: numbers, signs: signs, answer: total, columns: longest + 1 };
    }
}

// 답 칸에 적힌 글자들(예: ["", "5", "6"])을 읽는다.
// 문제가 있으면 { error: "안내 문구" }, 괜찮으면 { value: 숫자 }
export function readAnswer(digits) {
    const first = digits.findIndex((digit) => digit !== "");
    if (first === -1) {
        return { error: "답을 써 주세요 ✏️" };
    }
    const filled = digits.slice(first); // 맨 왼쪽의 빈 칸은 0 이라고 생각하고 건너뛴다
    if (filled.includes("")) {
        return { error: "빈 칸이 있어요. 칸을 모두 채워 주세요 🙂" };
    }
    return { value: Number(filled.join("")) };
}
