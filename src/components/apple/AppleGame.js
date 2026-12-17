"use client";

// 사과 더하기 게임 (한 판의 진행은 useQuizRound 훅이, 문제는 lib/apple/questions.js 가 맡는다)

import GameHeader from "../common/GameHeader";
import ResultScreen from "../common/ResultScreen";
import ChoiceButtons from "../common/ChoiceButtons";
import useQuizRound from "@/hooks/useQuizRound";
import { answerMessage } from "@/lib/quizRound";
import { RIGHT_DELAY, TOTAL_QUESTIONS, WRONG_DELAY, makeAppleRound } from "@/lib/apple/questions";

const AUTO_NEXT = { rightDelay: RIGHT_DELAY, wrongDelay: WRONG_DELAY };

export default function AppleGame() {
    const quiz = useQuizRound({ total: TOTAL_QUESTIONS, makeQuestions: makeAppleRound, autoNext: AUTO_NEXT });
    const { question } = quiz;
    const correct = question === null ? 0 : question.a + question.b;

    return (
        <>
            <GameHeader questionNumber={quiz.number} total={quiz.total} score={quiz.score} />

            {quiz.finished ? (
                <ResultScreen total={quiz.total} score={quiz.score} onRestart={quiz.restart} />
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

                        <ChoiceButtons
                            choices={question.choices}
                            correct={correct}
                            picked={quiz.picked}
                            onPick={(number) => quiz.answer(number === correct, number)}
                        />

                        <p id="message">{answerMessage(quiz.result, correct)}</p>
                    </main>
                )
            )}
        </>
    );
}
