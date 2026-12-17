// 영어 단어 시험의 문제 만들기와 채점

import { shuffle } from "../random";

export const QUESTIONS_PER_TEST = 10;

// 단어장(unit 목록)을 2 unit 씩 짝지어 "시험 범위" 목록으로 만든다.
// (1,2) (3,4) (5,6) ... 순서다. unit 번호가 빠져 있어도 번호 기준으로 짝을 짓는다. (3 이 없으면 4 는 혼자)
// 돌려주는 값: [{ id: 1, label: "UNIT 1 · 2", units: [...], words: [{ en, ko, unit }] }]
export function makePairs(units) {
    const groups = new Map();
    for (const unit of units) {
        const id = Math.ceil(unit.number / 2);
        if (!groups.has(id)) groups.set(id, []);
        groups.get(id).push(unit);
    }
    return [...groups.keys()]
        .sort((a, b) => a - b)
        .map((id) => {
            const members = groups.get(id).sort((a, b) => a.number - b.number);
            const words = [];
            for (const unit of members) {
                for (const word of unit.words) {
                    if (word.en.trim() !== "" && word.ko.trim() !== "")
                        words.push({ en: word.en, ko: word.ko, unit: unit.number });
                }
            }
            return { id: id, label: "UNIT " + members.map((u) => u.number).join(" · "), units: members, words: words };
        });
}

// 시험 문제를 만든다.
//   words:    이번 시험 범위의 단어들
//   allWords: 단어장 전체의 단어들 (객관식의 틀린 보기를 채울 때 쓴다)
//   count:    문제 수 (범위의 단어가 더 적으면 단어 수만큼)
// 문제 하나: { ko, en, kind: "typed" | "choice", choices: [영어 4개] (객관식만) }
// 절반은 주관식(직접 쓰기), 절반은 객관식(4지선다)이고, 순서는 섞는다.
export function makeQuestions(words, allWords, count = QUESTIONS_PER_TEST) {
    const picked = shuffle(words).slice(0, count);
    const choiceCount = Math.floor(picked.length / 2);
    const kinds = shuffle(picked.map((_, i) => (i < choiceCount ? "choice" : "typed")));

    return picked.map((word, i) => {
        const question = { ko: word.ko, en: word.en, kind: kinds[i] };
        if (question.kind === "choice") question.choices = makeChoices(word, words, allWords);
        return question;
    });
}

// 정답 1개 + 틀린 보기 3개 (같은 범위의 단어를 먼저 쓰고, 모자라면 단어장 전체에서 가져온다)
function makeChoices(word, pairWords, allWords) {
    const wrong = [];
    for (const pool of [shuffle(pairWords), shuffle(allWords)]) {
        for (const other of pool) {
            if (wrong.length >= 3) break;
            const same = normalizeAnswer(other.en) === normalizeAnswer(word.en);
            if (!same && !wrong.some((en) => normalizeAnswer(en) === normalizeAnswer(other.en))) wrong.push(other.en);
        }
    }
    return shuffle([word.en, ...wrong]);
}

// 채점할 때 "같은 글자"로 보기 위한 정리: 앞뒤 공백 제거, 여러 칸 띄어쓰기를 한 칸으로, 대소문자 무시, 모양이 다른 따옴표 통일
// (to / a / an / the 는 정답의 일부이므로 지우지 않는다. 빠지면 틀린 것이다)
export function normalizeAnswer(text) {
    return text
        .replace(/[’‘`´]/g, "'")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
}

export function isCorrect(input, answer) {
    return normalizeAnswer(input) === normalizeAnswer(answer);
}
