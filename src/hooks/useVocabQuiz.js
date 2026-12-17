"use client";

// 단어 시험 한 번을 React 에서 쓸 수 있게 이어 주는 훅
//   - 문제 풀기/채점/다음 문제 규칙은 lib/vocab/session.js 가 하고, 이 훅은 "상태 보관 + 자동으로 다음 문제 + 소리"만 맡는다.
//
//   const { session, start, submit } = useVocabQuiz();
//   start(pair, words, allWords)  시험 시작       submit(text)  답 내기
//   session 은 시작 전에는 null. session.finished 가 true 이면 시험이 끝난 것.

import { useEffect, useState } from "react";
import { advance, answerDelay, createSession, submitAnswer } from "@/lib/vocab/session";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";

export default function useVocabQuiz() {
    const [session, setSession] = useState(null);

    function start(pair, words, allWords) {
        setSession(createSession(pair, words, allWords));
    }

    function submit(text) {
        if (!session) return;
        const next = submitAnswer(session, text);
        if (next === session) return; // 이미 낸 답이거나 끝난 시험
        setSession(next);
        if (next.answered.right) playCorrect();
        else playWrong();
    }

    // 답을 낸 뒤 잠깐 기다렸다가 다음 문제로 (마지막이면 끝)
    const answered = session && session.answered;
    useEffect(() => {
        if (!answered) return;
        const timer = setTimeout(() => {
            const next = advance(session);
            setSession(next);
            if (next.finished) playFinish();
        }, answerDelay(session));
        return () => clearTimeout(timer);
    }, [answered]);

    return { session, start, submit };
}
