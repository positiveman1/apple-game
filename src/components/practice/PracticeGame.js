"use client";

// 세로셈 연습: 2~3자리 수의 덧셈·뺄셈을 숫자 2~3개로 연습한다
// (한 판의 진행은 useQuizRound 훅이, 문제는 lib/practice/problem.js 가 맡는다. 이 파일은 세로셈 판 그리기와 칸 채우기)

import { Fragment, useEffect, useRef, useState } from "react";
import GameHeader from "../common/GameHeader";
import Keypad from "./Keypad";
import ResultScreen from "../common/ResultScreen";
import useQuizRound from "@/hooks/useQuizRound";
import { MINUS_SIGN, PLUS_SIGN, TOTAL_QUESTIONS, makeProblem, readAnswer } from "@/lib/practice/problem";
import "@/styles/practice.css";

const AUTO_NEXT = { rightDelay: 1200, wrongDelay: 3000 }; // 확인한 뒤 다음 문제로 저절로 넘어가기까지 (ms). 틀리면 정답을 볼 시간이 더 길다

export default function PracticeGame() {
    const quiz = useQuizRound({ total: TOTAL_QUESTIONS, autoNext: AUTO_NEXT }); // 문제는 아래에서 직접 만든다 (칸 채우기와 함께 쓰므로)
    const verdict = quiz.result; // 채점 결과: null(아직) / "right" / "wrong"

    // ===== 이 게임만 기억하는 것들 (state) =====
    // 문제는 무작위라서, 서버에서 미리 만들 때는 비워 두고(null) 브라우저에서 채운다.
    const [problem, setProblem] = useState(null); // 지금 문제 (lib/practice/problem.js 참고)
    const [memo, setMemo] = useState([]); // 맨 윗줄 메모 칸에 적힌 글자들
    const [answer, setAnswer] = useState([]); // 맨 아랫줄 답 칸에 적힌 글자들
    const [message, setMessage] = useState("");
    const [target, setTarget] = useState(null); // 숫자판으로 채우는 중인 칸: { kind: "memo" | "answer", index: 몇 번째 }
    const usedKeys = useRef(new Set()); // 이번 판에 이미 나온 문제들 (화면과 상관없이 기억만 한다)

    // 문제가 바뀔 때마다(새 판 시작 포함) 새 문제를 보여 준다
    useEffect(() => {
        if (quiz.step === 0) return;
        if (quiz.index === 0) usedKeys.current = new Set(); // 새 판이면 나온 문제 기록을 비운다
        const next = makeProblem(usedKeys.current);
        setProblem(next);
        setMemo(Array(next.columns - 1).fill(""));
        setAnswer(Array(next.columns).fill(""));
        setMessage("");
    }, [quiz.step]);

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

    // "확인" 버튼: 답을 채점한다. (잠깐 뒤 다음 문제로 저절로 넘어간다)
    function onCheckButton() {
        if (verdict !== null) return;

        const reply = readAnswer(answer);
        if (reply.error) {
            setMessage(reply.error); // 답이 덜 채워졌다. 다시 쓸 수 있다.
            return;
        }

        const right = reply.value === problem.answer;
        quiz.answer(right);
        setMessage(right ? "정답! 잘했어요 🎉" : `틀렸어요 😢 정답은 ${problem.answer} 이에요`);
    }

    const digitColumns = problem === null ? 0 : problem.columns - 1; // 숫자가 들어가는 칸 수 (맨 왼쪽 한 칸은 부호 자리)

    return (
        <>
            <GameHeader questionNumber={quiz.number} total={quiz.total} score={quiz.score} />

            {quiz.finished ? (
                <ResultScreen total={quiz.total} score={quiz.score} onRestart={quiz.restart} />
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
                    <button id="check" className="action" onClick={onCheckButton} disabled={verdict !== null}>
                        확인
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
