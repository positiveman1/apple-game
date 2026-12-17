// 시험 한 번(세션)의 "규칙": 문제 풀기, 채점, 다음 문제, 틀린 문제 모으기
//
// 이 파일은 화면(React)도 소리도 모른다. 받은 session 을 고치지 않고, 바뀌었으면 새 session 을 돌려준다.
//
// session 의 모양:
//   pair       시험 범위 ({ label, words ... })
//   questions  문제 목록 ({ ko, en, kind, choices })      index  지금 몇 번째 문제인지 (0부터)
//   score      맞힌 개수
//   answered   방금 낸 답 { text, right } (아직 안 냈으면 null)
//   wrong      틀린 문제들 [{ ko, en, mine }]   (mine = 내가 쓴/고른 답)
//   finished   모든 문제를 풀었는지

import { isCorrect, makeQuestions } from "./quiz";

export const RIGHT_DELAY = 900; // 정답 뒤 다음 문제까지 기다리는 시간 (ms)
export const WRONG_DELAY = 1800; // 오답 뒤 (정답을 볼 시간)

// 시험을 시작한다. words: 이번 시험 범위의 단어들, allWords: 단어장 전체 (객관식의 틀린 보기용)
export function createSession(pair, words, allWords) {
    return {
        pair: pair,
        questions: makeQuestions(words, allWords),
        index: 0,
        score: 0,
        answered: null,
        wrong: [],
        finished: false,
    };
}

export function currentQuestion(session) {
    return session.questions[session.index];
}

// 답을 낸다 (주관식은 쓴 글, 객관식은 고른 보기). 이미 냈거나 끝난 시험이면 아무 일도 없다.
export function submitAnswer(session, text) {
    if (session.answered !== null || session.finished) return session;
    const question = currentQuestion(session);
    const right = isCorrect(text, question.en);
    return {
        ...session,
        answered: { text: text, right: right },
        score: right ? session.score + 1 : session.score,
        wrong: right ? session.wrong : [...session.wrong, { ko: question.ko, en: question.en, mine: text.trim() }],
    };
}

// 답을 낸 뒤 다음 문제로 (마지막 문제였으면 시험이 끝난다)
export function advance(session) {
    if (session.index + 1 >= session.questions.length) return { ...session, finished: true };
    return { ...session, index: session.index + 1, answered: null };
}

// 답을 낸 뒤 다음 문제로 넘어가기까지 기다릴 시간 (ms)
export function answerDelay(session) {
    return session.answered && session.answered.right ? RIGHT_DELAY : WRONG_DELAY;
}

// 객관식 보기 하나가 지금 어떻게 보여야 하는지: "right"(정답) / "wrong"(내가 틀리게 고른 것) / ""(그대로)
export function choiceState(session, choice) {
    if (session.answered === null) return "";
    const question = currentQuestion(session);
    if (isCorrect(choice, question.en)) return "right";
    if (isCorrect(choice, session.answered.text)) return "wrong";
    return "";
}

// "틀린 것만 다시" 에 쓸 단어들
export function wrongWords(session) {
    return session.wrong.map((w) => ({ en: w.en, ko: w.ko }));
}
