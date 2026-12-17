"use client";

// 영어 단어 시험: 어느 화면을 보여 줄지 고르고, 훅(상태·동작)과 화면(컴포넌트)을 이어 주는 곳
//
//   규칙   lib/vocab/ (book, quiz, session, text, storage, ocr ...)   ← 화면을 모른다
//   훅     hooks/useVocabBook, useVocabQuiz, useVocabImport   ← 규칙을 React 에 연결
//   화면   VocabImport, VocabReview, VocabMenu, VocabQuiz, VocabResult   ← 받은 값을 그리기만 한다
//
// 화면은 4가지 중 하나다. (screen 이라는 기억 칸에 적어 둔다)
//   "import" 가져오기 → "review" 확인·고치기 → "menu" 범위 고르기 → "quiz" 시험(끝나면 결과)

import { useEffect, useState } from "react";
import useVocabBook from "@/hooks/useVocabBook";
import useVocabImport from "@/hooks/useVocabImport";
import useVocabQuiz from "@/hooks/useVocabQuiz";
import { downloadText } from "@/lib/download";
import { makePairs } from "@/lib/vocab/quiz";
import { wrongWords } from "@/lib/vocab/session";
import { formatVocabText } from "@/lib/vocab/text";
import VocabImport from "./VocabImport";
import VocabMenu from "./VocabMenu";
import VocabQuiz from "./VocabQuiz";
import VocabResult from "./VocabResult";
import VocabReview from "./VocabReview";
import "@/styles/vocab.css";

export default function VocabGame() {
    const [screen, setScreen] = useState("import");
    const book = useVocabBook();
    const quiz = useVocabQuiz();
    const importer = useVocabImport((units) => {
        book.replace(units);
        setScreen("review");
    });

    // 저장된 단어장을 읽어 오면, 있으면 범위 고르기부터 시작한다
    useEffect(() => {
        if (book.loaded && book.units.length > 0) setScreen("menu");
    }, [book.loaded]);

    const pairs = makePairs(book.units);
    const allWords = pairs.flatMap((p) => p.words);

    function startTest(pair, words) {
        quiz.start(pair, words, allWords);
        setScreen("quiz");
    }

    function eraseBook() {
        if (!window.confirm("저장된 단어장을 지울까요?")) return;
        book.erase();
        setScreen("import");
    }

    // 지금 단어장을 글 파일(.txt)로 내려받는다. ("새 단어장 가져오기 > 글 파일 불러오기" 로 다시 읽을 수 있는 모양)
    function exportBook() {
        downloadText("단어장.txt", formatVocabText(book.units) + "\n");
    }

    if (!book.loaded) return null;

    if (screen === "quiz" && quiz.session) {
        const { session } = quiz;
        if (session.finished) {
            return (
                <VocabResult
                    session={session}
                    onRetryWrong={() => startTest(session.pair, wrongWords(session))}
                    onRetryAll={() => startTest(session.pair, session.pair.words)}
                    onBack={() => setScreen("menu")}
                />
            );
        }
        return <VocabQuiz key={session.index} session={session} onSubmit={quiz.submit} />;
    }

    if (screen === "review") {
        return (
            <VocabReview
                units={book.units}
                onEdit={book.edit}
                onDelete={book.remove}
                onAdd={book.add}
                onCancel={() => setScreen(book.hasSaved() ? "menu" : "import")}
                onSave={() => {
                    book.save();
                    setScreen("menu");
                }}
            />
        );
    }

    if (screen === "menu") {
        return (
            <VocabMenu
                pairs={pairs}
                onStart={(pair) => startTest(pair, pair.words)}
                onEdit={() => setScreen("review")}
                onImport={() => setScreen("import")}
                onExport={exportBook}
                onErase={eraseBook}
            />
        );
    }

    return (
        <VocabImport
            busy={importer.busy}
            error={importer.error}
            pasteText={importer.pasteText}
            onPasteText={importer.setPasteText}
            onPhotos={importer.importPhotos}
            onTextFile={importer.loadTextFile}
            onUseText={importer.importText}
            canGoBack={book.units.length > 0}
            onBack={() => setScreen("menu")}
        />
    );
}
