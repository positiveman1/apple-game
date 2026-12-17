"use client";

// 시험 문제 한 문제 화면 (주관식: 직접 쓰기 / 객관식: 보기 고르기)
//   session: 지금 시험 상태 (lib/vocab/session.js)     onSubmit(text): 답을 냈을 때
// 주관식으로 쓰고 있는 글만 이 화면이 직접 들고 있다. (문제가 바뀌면 key 때문에 새로 시작되어 비워진다)

import { useState } from "react";
import GameHeader from "../common/GameHeader";
import { choiceState, currentQuestion } from "@/lib/vocab/session";

export default function VocabQuiz({ session, onSubmit }) {
    const [typed, setTyped] = useState("");
    const question = currentQuestion(session);
    const { answered } = session;

    return (
        <>
            <GameHeader questionNumber={session.index + 1} total={session.questions.length} score={session.score} />
            <main id="vocab-quiz">
                <p className="pair-label">{session.pair.label}</p>
                <p id="vocab-ko">{question.ko}</p>
                <p className="how">{question.kind === "typed" ? "영어로 써 보세요" : "알맞은 영어를 고르세요"}</p>

                {question.kind === "typed" ? (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (typed.trim() !== "") onSubmit(typed);
                        }}
                    >
                        <input
                            id="vocab-input"
                            type="text"
                            value={typed}
                            onChange={(e) => setTyped(e.target.value)}
                            disabled={answered !== null}
                            autoFocus
                            autoComplete="off"
                            autoCapitalize="off"
                            autoCorrect="off"
                            spellCheck={false}
                        />
                        <button id="vocab-submit" type="submit" disabled={answered !== null || typed.trim() === ""}>
                            확인
                        </button>
                    </form>
                ) : (
                    <div className="vocab-choices">
                        {question.choices.map((choice) => (
                            <button
                                key={choice}
                                className={choiceState(session, choice)}
                                disabled={answered !== null}
                                onClick={() => onSubmit(choice)}
                            >
                                {choice}
                            </button>
                        ))}
                    </div>
                )}

                <p id="message">
                    {answered === null ? "" : answered.right ? "정답! 잘했어요 🎉" : `틀렸어요 😢 정답: ${question.en}`}
                </p>
            </main>
        </>
    );
}
