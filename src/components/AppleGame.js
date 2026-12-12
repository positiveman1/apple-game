"use client";

// 사과 더하기 게임

import { useEffect, useState } from "react";
import GameHeader from "./GameHeader";
import ResultScreen from "./ResultScreen";
import { RIGHT_DELAY, TOTAL_QUESTIONS, WRONG_DELAY, makeAppleRound } from "@/lib/appleQuestions";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";

export default function AppleGame() {
    // ===== 게임이 기억하는 것들 (state) =====
    // 문제는 무작위라서, 서버에서 미리 만들 때는 비워 두고(null) 브라우저에서 채운다.
    // (서버와 브라우저의 화면이 다르면 Next.js 가 오류를 내기 때문이다)
    const [round, setRound] = useState(null); // 이번 판의 문제 목록
    const [index, setIndex] = useState(0); // 지금 몇 번째 문제인지 (0부터)
    const [score, setScore] = useState(0); // 맞힌 개수 = 별 개수
    const [picked, setPicked] = useState(null); // 방금 고른 답 (아직 안 골랐으면 null)
    const [finished, setFinished] = useState(false); // 한 판이 끝났는지

    // 게임 처음 시작 (또는 다시 하기)
    function startGame() {
        setRound(makeAppleRound());
        setIndex(0);
        setScore(0);
        setPicked(null);
        setFinished(false);
    }

    // 브라우저에 화면이 나타나면 처음 한 번 게임을 시작한다
    useEffect(() => {
        startGame();
    }, []);

    const question = round === null ? null : round[index];
    const correctAnswer = question === null ? 0 : question.a + question.b;

    // 답 버튼을 눌렀을 때
    function pick(number) {
        if (picked !== null) return; // 한 문제에 한 번만 고를 수 있다
        setPicked(number);
        if (number === correctAnswer) {
            setScore(score + 1);
            playCorrect();
        } else {
            playWrong();
        }
    }

    // 답을 고르면 잠깐 기다린 뒤 다음 문제 (마지막이면 결과 화면)
    useEffect(() => {
        if (picked === null) return;
        const delay = picked === correctAnswer ? RIGHT_DELAY : WRONG_DELAY;
        const timer = setTimeout(function () {
            if (index + 1 >= round.length) {
                setFinished(true);
                playFinish();
            } else {
                setIndex(index + 1);
                setPicked(null);
            }
        }, delay);
        return () => clearTimeout(timer);
    }, [picked]);

    // 버튼 색: 고른 뒤에는 정답은 초록, 틀리게 고른 버튼은 흐린 빨강
    function buttonClass(number) {
        if (picked === null) return "";
        if (number === correctAnswer) return "right";
        if (number === picked) return "wrong";
        return "";
    }

    let message = "";
    if (picked !== null) {
        message = picked === correctAnswer ? "정답! 잘했어요 🎉" : `틀렸어요 😢 정답은 ${correctAnswer} 이에요`;
    }

    const total = round === null ? TOTAL_QUESTIONS : round.length;

    return (
        <>
            <GameHeader questionNumber={index + 1} total={total} score={score} />

            {finished ? (
                <ResultScreen total={total} score={score} onRestart={startGame} />
            ) : (
                question !== null && (
                    <main id="game">
                        <div className="picture">
                            <span className="apples">{"🍎".repeat(question.a)}</span>
                            <span className="sign">+</span>
                            <span className="apples">{"🍎".repeat(question.b)}</span>
                        </div>
                        <p className="equation">
                            {question.a} + {question.b} = ?
                        </p>

                        <div id="choices">
                            {question.choices.map((number) => (
                                <button key={number} className={buttonClass(number)} onClick={() => pick(number)}>
                                    {number}
                                </button>
                            ))}
                        </div>

                        <p id="message">{message}</p>
                    </main>
                )
            )}
        </>
    );
}
