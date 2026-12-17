"use client";

// "문제 → 답 → 다음 문제 → ... → 결과" 한 판을 React 에서 쓸 수 있게 이어 주는 훅
//   - 진행 규칙은 lib/quizRound.js 가 하고, 이 훅은 "상태 보관 + 소리 + (원하면) 자동으로 다음 문제"를 맡는다.
//   - 사과 더하기, 귤 더하기·빼기, 세로셈 연습이 함께 쓴다.
//
//   const quiz = useQuizRound({ total, makeQuestions, autoNext });
//
//   total          문제 수 (makeQuestions 를 쓰면 만든 문제 수가 우선한다)
//   makeQuestions  (선택) 한 판의 문제 목록을 만들어 주는 함수. 무작위라서 서버에서 미리 만들 때는 비워 두고
//                  브라우저에 화면이 나타난 뒤에 만든다. (서버와 브라우저의 화면이 다르면 Next.js 가 오류를 낸다)
//   autoNext       (선택) { rightDelay, wrongDelay }: 답을 내면 그만큼(ms) 기다린 뒤 저절로 다음 문제로 간다.
//                  주지 않으면 화면이 quiz.next() 를 불러야 다음 문제로 간다. (세로셈의 "다음 문제" 버튼)
//
//   quiz.question / quiz.questions   지금 문제 / 문제 목록 (makeQuestions 를 쓸 때)
//   quiz.number (1부터) · quiz.index (0부터) · quiz.total · quiz.score
//   quiz.result    null / "right" / "wrong"      quiz.picked   고른 답      quiz.finished  판이 끝났는지
//   quiz.isLast    마지막 문제인지
//   quiz.step      문제가 바뀌거나 새로 시작할 때마다 1씩 커지는 번호 (문제마다 새로 할 일이 있을 때 쓴다)
//   quiz.answer(right, picked)  답을 낸다 (소리가 난다)     quiz.next()  다음 문제로      quiz.restart()  새 판

import { useEffect, useState } from "react";
import { createRound, isLastQuestion, nextQuestion, recordAnswer } from "@/lib/quizRound";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";

export default function useQuizRound({ total, makeQuestions, autoNext }) {
    const [round, setRound] = useState(() => createRound(total ?? 10));
    const [questions, setQuestions] = useState(null);
    const [step, setStep] = useState(0);

    function restart() {
        const list = makeQuestions ? makeQuestions() : null;
        setQuestions(list);
        setRound(createRound(list ? list.length : total));
        setStep((s) => s + 1);
    }

    // 브라우저에 화면이 나타나면 처음 한 번 시작한다
    useEffect(() => {
        restart();
    }, []);

    function answer(right, picked = null) {
        const next = recordAnswer(round, right, picked);
        if (next === round) return; // 이미 답을 냈다
        setRound(next);
        if (right) playCorrect();
        else playWrong();
    }

    function next() {
        const after = nextQuestion(round);
        setRound(after);
        setStep((s) => s + 1);
        if (after.finished) playFinish();
    }

    // 답을 낸 뒤 잠깐 기다렸다가 다음 문제 (autoNext 를 줬을 때만)
    useEffect(() => {
        if (!autoNext || round.result === null) return;
        const delay = round.result === "right" ? autoNext.rightDelay : autoNext.wrongDelay;
        const timer = setTimeout(next, delay);
        return () => clearTimeout(timer);
    }, [round.result]);

    return {
        question: questions ? questions[round.index] : null,
        questions: questions,
        number: round.index + 1,
        index: round.index,
        total: round.total,
        score: round.score,
        result: round.result,
        picked: round.picked,
        finished: round.finished,
        isLast: isLastQuestion(round),
        step: step,
        answer: answer,
        next: next,
        restart: restart,
    };
}
