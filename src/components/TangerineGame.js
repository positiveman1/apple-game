"use client";

// 귤 더하기·빼기 게임 (사과 더하기 게임과 같은 방식)

import { useEffect, useState } from "react";
import GameHeader from "./GameHeader";
import ResultScreen from "./ResultScreen";
import { RIGHT_DELAY, TOTAL_QUESTIONS, WRONG_DELAY, makeTangerineRound } from "@/lib/tangerineQuestions";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";
import "@/styles/tangerine.css";

// 귤 그림: count 개를 한 줄에 5개씩 놓는다. (CSS 에서 5칸 격자로 만든다)
// fadedCount 가 있으면 맨 뒤의 귤 몇 개에 빨간 ✕ 표시를 한다. (뺄셈에서 "덜어 내는" 귤)
function Tangerines({ count, fadedCount = 0 }) {
    const items = [];
    for (let i = 0; i < count; i++) {
        const faded = i >= count - fadedCount;
        items.push(
            <span key={i} className={faded ? "tangerine faded" : "tangerine"}>
                <span className="fruit">🍊</span>
            </span>
        );
    }
    return <div className="tangerines">{items}</div>;
}

export default function TangerineGame() {
    // ===== 게임이 기억하는 것들 (state) =====
    const [round, setRound] = useState(null); // 이번 판의 문제 목록 (서버에서는 비워 두고 브라우저에서 채운다)
    const [index, setIndex] = useState(0); // 지금 몇 번째 문제인지 (0부터)
    const [score, setScore] = useState(0); // 맞힌 개수
    const [picked, setPicked] = useState(null); // 방금 고른 답 (아직 안 골랐으면 null)
    const [finished, setFinished] = useState(false); // 한 판이 끝났는지

    function startGame() {
        setRound(makeTangerineRound());
        setIndex(0);
        setScore(0);
        setPicked(null);
        setFinished(false);
    }

    useEffect(() => {
        startGame();
    }, []);

    const question = round === null ? null : round[index];
    const correctAnswer = question === null ? 0 : question.answer;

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
                        <p className="equation">
                            {question.a} {question.kind === "add" ? "+" : "−"} {question.b} = ?
                        </p>

                        <div id="choices" className="four">
                            {question.choices.map((number) => (
                                <button key={number} className={buttonClass(number)} onClick={() => pick(number)}>
                                    {number}
                                </button>
                            ))}
                        </div>

                        <p id="message">{message}</p>

                        {/* 귤 그림: 덧셈은 두 무더기, 뺄셈은 a개 중 b개를 흐리게 (덜어 낸다) */}
                        <div className="picture">
                            {question.kind === "add" ? (
                                <>
                                    <Tangerines count={question.a} />
                                    <span className="sign">+</span>
                                    <Tangerines count={question.b} />
                                </>
                            ) : (
                                <Tangerines count={question.a} fadedCount={question.b} />
                            )}
                        </div>
                    </main>
                )
            )}
        </>
    );
}
