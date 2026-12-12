"use client";

// 세로셈 연습: 2~3자리 수의 덧셈·뺄셈을 숫자 2~3개로 연습한다

import { Fragment, useEffect, useRef, useState } from "react";
import GameHeader from "./GameHeader";
import Keypad from "./Keypad";
import ResultScreen from "./ResultScreen";
import { MINUS_SIGN, PLUS_SIGN, TOTAL_QUESTIONS, makeProblem, readAnswer } from "@/lib/verticalProblem";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";
import "@/styles/practice.css";

export default function PracticeGame() {
    // ===== 게임이 기억하는 것들 (state) =====
    // 문제는 무작위라서, 서버에서 미리 만들 때는 비워 두고(null) 브라우저에서 채운다.
    const [problem, setProblem] = useState(null); // 지금 문제 (lib/verticalProblem.js 참고)
    const [memo, setMemo] = useState([]); // 맨 윗줄 메모 칸에 적힌 글자들
    const [answer, setAnswer] = useState([]); // 맨 아랫줄 답 칸에 적힌 글자들
    const [questionNumber, setQuestionNumber] = useState(1); // 지금 몇 번째 문제인지
    const [score, setScore] = useState(0); // 맞힌 개수 = 별 개수
    const [verdict, setVerdict] = useState(null); // 채점 결과: null(아직) / "right" / "wrong"
    const [message, setMessage] = useState("");
    const [target, setTarget] = useState(null); // 숫자판으로 채우는 중인 칸: { kind: "memo" | "answer", index: 몇 번째 }
    const [finished, setFinished] = useState(false); // 한 판이 끝났는지
    const usedKeys = useRef(new Set()); // 이번 판에 이미 나온 문제들 (화면과 상관없이 기억만 한다)

    // 새 문제 하나를 화면에 보여준다
    function showNewProblem() {
        const next = makeProblem(usedKeys.current);
        setProblem(next);
        setMemo(Array(next.columns - 1).fill(""));
        setAnswer(Array(next.columns).fill(""));
        setVerdict(null);
        setMessage("");
    }

    // 게임 처음 시작 (또는 다시 하기)
    function startGame() {
        usedKeys.current = new Set();
        setScore(0);
        setQuestionNumber(1);
        setFinished(false);
        showNewProblem();
    }

    // 브라우저에 화면이 나타나면 처음 한 번 게임을 시작한다
    useEffect(() => {
        startGame();
    }, []);

    // 칸을 눌렀을 때 숫자판을 연다
    function openKeypad(kind, index) {
        if (verdict !== null) return; // 확인한 뒤에는 바꿀 수 없다
        setTarget({ kind: kind, index: index });
    }

    // 고른 숫자를 칸에 넣고 숫자판을 닫는다. ("" 이면 칸을 비운다)
    function putDigit(text) {
        if (target === null) return;
        const replace = (list) => list.map((old, i) => (i === target.index ? text : old));
        if (target.kind === "memo") {
            setMemo(replace(memo));
        } else {
            setAnswer(replace(answer));
        }
        setTarget(null);
    }

    // "확인" 버튼: 아직 확인 전이면 답을 채점하고, 확인했으면 다음 문제로 간다
    function onCheckButton() {
        if (verdict !== null) {
            if (questionNumber >= TOTAL_QUESTIONS) {
                setFinished(true);
                playFinish();
            } else {
                setQuestionNumber(questionNumber + 1);
                showNewProblem();
            }
            return;
        }

        const reply = readAnswer(answer);
        if (reply.error) {
            setMessage(reply.error); // 답이 덜 채워졌다. 다시 쓸 수 있다.
            return;
        }

        if (reply.value === problem.answer) {
            setVerdict("right");
            setScore(score + 1);
            setMessage("정답! 잘했어요 🎉");
            playCorrect();
        } else {
            setVerdict("wrong");
            setMessage(`틀렸어요 😢 정답은 ${problem.answer} 이에요`);
            playWrong();
        }
    }

    let checkLabel = "확인";
    if (verdict !== null) {
        checkLabel = questionNumber >= TOTAL_QUESTIONS ? "결과 보기" : "다음 문제";
    }

    const digitColumns = problem === null ? 0 : problem.columns - 1; // 숫자가 들어가는 칸 수 (맨 왼쪽 한 칸은 부호 자리)

    return (
        <>
            <GameHeader questionNumber={questionNumber} total={TOTAL_QUESTIONS} score={score} />

            {finished ? (
                <ResultScreen total={TOTAL_QUESTIONS} score={score} onRestart={startGame} />
            ) : (
                <main id="game">
                    <p className="hint">칸을 누르면 숫자를 고를 수 있어요</p>

                    {/* 세로셈 판
                          [][]     <- 메모 칸 (받아올림·받아내림을 적어 본다. 채점은 하지 않는다)
                           23
                         + 33
                         ------
                         [][][]    <- 답 칸  */}
                    {problem !== null && (
                        <div
                            className={verdict === null ? "board" : "board locked"}
                            style={{ "--columns": problem.columns }}
                        >
                            {/* 맨 윗줄: 부호 자리는 비워 두고, 숫자 칸마다 메모 칸을 하나씩 */}
                            <div className="cell" />
                            {memo.map((text, i) => (
                                <button
                                    key={"memo" + i}
                                    type="button"
                                    className="box memo"
                                    onClick={() => openKeypad("memo", i)}
                                >
                                    {text}
                                </button>
                            ))}

                            {/* 숫자 줄: 부호 + 오른쪽 맞춤 숫자 */}
                            {problem.numbers.map((number, row) => (
                                <Fragment key={row}>
                                    <div className="cell">
                                        {row === 0 ? "" : problem.signs[row] === 1 ? PLUS_SIGN : MINUS_SIGN}
                                    </div>
                                    {String(number)
                                        .padStart(digitColumns, " ")
                                        .split("")
                                        .map((char, i) => (
                                            <div key={i} className="cell">
                                                {char === " " ? "" : char}
                                            </div>
                                        ))}
                                </Fragment>
                            ))}

                            {/* 가로줄 */}
                            <div className="line" />

                            {/* 답 칸 */}
                            {answer.map((text, i) => (
                                <button
                                    key={"answer" + i}
                                    type="button"
                                    className={text !== "" && verdict !== null ? "box answer " + verdict : "box answer"}
                                    onClick={() => openKeypad("answer", i)}
                                >
                                    {text}
                                </button>
                            ))}
                        </div>
                    )}

                    <p id="message">{message}</p>
                    <button id="check" className="action" onClick={onCheckButton}>
                        {checkLabel}
                    </button>
                </main>
            )}

            <Keypad
                open={target !== null}
                title={target !== null && target.kind === "memo" ? "메모할 숫자를 골라요" : "답의 숫자를 골라요"}
                onPick={putDigit}
                onClose={() => setTarget(null)}
            />
        </>
    );
}
