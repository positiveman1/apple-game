"use client";

// 귤 더하기·빼기 게임 (사과 더하기 게임과 같은 방식)

import GameHeader from "../common/GameHeader";
import ResultScreen from "../common/ResultScreen";
import ChoiceButtons from "../common/ChoiceButtons";
import useQuizRound from "@/hooks/useQuizRound";
import { answerMessage } from "@/lib/quizRound";
import { RIGHT_DELAY, TOTAL_QUESTIONS, WRONG_DELAY, makeTangerineRound } from "@/lib/tangerine/questions";
import "@/styles/tangerine.css";

const AUTO_NEXT = { rightDelay: RIGHT_DELAY, wrongDelay: WRONG_DELAY };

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
    const quiz = useQuizRound({ total: TOTAL_QUESTIONS, makeQuestions: makeTangerineRound, autoNext: AUTO_NEXT });
    const { question } = quiz;
    const correct = question === null ? 0 : question.answer;

    return (
        <>
            <GameHeader questionNumber={quiz.number} total={quiz.total} score={quiz.score} />

            {quiz.finished ? (
                <ResultScreen total={quiz.total} score={quiz.score} onRestart={quiz.restart} />
            ) : (
                question !== null && (
                    <main id="game">
                        <p className="equation">
                            {question.a} {question.kind === "add" ? "+" : "−"} {question.b} = ?
                        </p>

                        <ChoiceButtons
                            className="four"
                            choices={question.choices}
                            correct={correct}
                            picked={quiz.picked}
                            onPick={(number) => quiz.answer(number === correct, number)}
                        />

                        <p id="message">{answerMessage(quiz.result, correct)}</p>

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
