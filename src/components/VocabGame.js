"use client";

// 영어 단어 시험
//
// 화면은 4가지 중 하나다. (screen 이라는 기억 칸에 적어 둔다)
//   "import" : 단어장 가져오기 (사진 올리기 / 글 붙여 넣기)
//   "review" : 읽어 온 단어장을 확인하고 고치기
//   "menu"   : 시험 볼 범위(2 unit 씩 짝) 고르기
//   "quiz"   : 시험 보기  →  끝나면 "result"

import { useEffect, useState } from "react";
import GameHeader from "./GameHeader";
import "@/styles/vocab.css";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";
import { clearBook, loadBook, saveBook } from "@/lib/vocabStorage";
import { mergeSameNumber, parseVocabText, sortUnits } from "@/lib/vocabText";
import { isCorrect, makePairs, makeQuestions } from "@/lib/vocabQuiz";

const NEXT_DELAY = 1800; // 틀렸을 때 정답을 보여 주는 시간 (ms)
const RIGHT_DELAY = 900;

export default function VocabGame() {
    const [loaded, setLoaded] = useState(false); // 저장된 단어장을 읽어 왔는지
    const [units, setUnits] = useState([]); // 단어장 (unit 목록)
    const [screen, setScreen] = useState("import");
    const [busy, setBusy] = useState(""); // 사진을 읽는 중이면 진행 상황 글, 아니면 ""
    const [error, setError] = useState("");
    const [pasteText, setPasteText] = useState("");

    // 시험 상태
    const [pair, setPair] = useState(null); // 고른 범위
    const [questions, setQuestions] = useState([]);
    const [index, setIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [typed, setTyped] = useState(""); // 주관식으로 쓰고 있는 글
    const [answered, setAnswered] = useState(null); // 방금 낸 답 (아직이면 null)
    const [wrongList, setWrongList] = useState([]); // 틀린 문제들

    // 브라우저에 화면이 나타나면 저장된 단어장을 꺼낸다
    useEffect(() => {
        const saved = loadBook();
        setUnits(saved);
        setScreen(saved.length > 0 ? "menu" : "import");
        setLoaded(true);
    }, []);

    const pairs = makePairs(units);
    const allWords = pairs.flatMap((p) => p.words);

    // ===== 단어장 가져오기 =====

    // 사진 올리기
    async function onPhotos(event) {
        const files = [...event.target.files];
        event.target.value = "";
        if (files.length === 0) return;
        setError("");
        try {
            const { readPhotos } = await import("@/lib/vocabOcr");
            const found = await readPhotos(files, setBusy);
            if (found.length === 0) throw new Error("UNIT 제목을 찾지 못했어요. 사진을 똑바로, 밝게 찍어 보세요.");
            setUnits(sortUnits(mergeSameNumber(found)));
            setScreen("review");
        } catch (e) {
            setError("사진을 읽지 못했어요: " + e.message);
        }
        setBusy("");
    }

    // 글 파일 올리기 (.txt)
    async function onTextFile(event) {
        const file = event.target.files[0];
        event.target.value = "";
        if (file) setPasteText(await file.text());
    }

    // 붙여 넣은 글로 단어장 만들기
    function useText() {
        const parsed = parseVocabText(pasteText);
        if (parsed.length === 0) {
            setError("UNIT 로 시작하는 줄을 찾지 못했어요. 형식을 확인해 주세요.");
            return;
        }
        setError("");
        setUnits(parsed);
        setScreen("review");
    }

    // ===== 확인하고 고치기 =====

    function editWord(unitIndex, wordIndex, field, value) {
        setUnits(
            units.map((unit, u) =>
                u !== unitIndex
                    ? unit
                    : { ...unit, words: unit.words.map((w, i) => (i === wordIndex ? { ...w, [field]: value } : w)) }
            )
        );
    }

    function deleteWord(unitIndex, wordIndex) {
        setUnits(
            units.map((unit, u) =>
                u !== unitIndex ? unit : { ...unit, words: unit.words.filter((_, i) => i !== wordIndex) }
            )
        );
    }

    function addWord(unitIndex) {
        setUnits(
            units.map((unit, u) => (u !== unitIndex ? unit : { ...unit, words: [...unit.words, { en: "", ko: "" }] }))
        );
    }

    function saveAndFinish() {
        // 빈 줄(영어도 뜻도 없는 줄)은 버리고 저장한다
        const cleaned = units.map((unit) => ({
            ...unit,
            words: unit.words
                .map((w) => ({ en: w.en.trim(), ko: w.ko.trim() }))
                .filter((w) => w.en !== "" || w.ko !== ""),
        }));
        setUnits(cleaned);
        saveBook(cleaned);
        setScreen("menu");
    }

    function deleteBook() {
        if (!window.confirm("저장된 단어장을 지울까요?")) return;
        clearBook();
        setUnits([]);
        setScreen("import");
    }

    // ===== 시험 =====

    function startTest(chosen, words) {
        const list = makeQuestions(words, allWords);
        setPair(chosen);
        setQuestions(list);
        setIndex(0);
        setScore(0);
        setTyped("");
        setAnswered(null);
        setWrongList([]);
        setScreen("quiz");
    }

    const question = screen === "quiz" ? questions[index] : null;

    // 답을 냈을 때 (주관식은 입력한 글, 객관식은 고른 보기)
    function submit(answer) {
        if (answered !== null) return;
        const right = isCorrect(answer, question.en);
        setAnswered({ text: answer, right: right });
        if (right) {
            setScore(score + 1);
            playCorrect();
        } else {
            setWrongList([...wrongList, { ko: question.ko, en: question.en, mine: answer.trim() }]);
            playWrong();
        }
    }

    // 답을 낸 뒤 잠깐 기다렸다가 다음 문제 (마지막이면 결과)
    useEffect(() => {
        if (answered === null) return;
        const timer = setTimeout(
            function () {
                if (index + 1 >= questions.length) {
                    setScreen("result");
                    playFinish();
                } else {
                    setIndex(index + 1);
                    setTyped("");
                    setAnswered(null);
                }
            },
            answered.right ? RIGHT_DELAY : NEXT_DELAY
        );
        return () => clearTimeout(timer);
    }, [answered]);

    function choiceClass(choice) {
        if (answered === null) return "";
        if (isCorrect(choice, question.en)) return "right";
        if (isCorrect(choice, answered.text)) return "wrong";
        return "";
    }

    // ===== 화면 =====

    if (!loaded) return null;

    if (screen === "quiz" && question) {
        return (
            <>
                <GameHeader questionNumber={index + 1} total={questions.length} score={score} />
                <main id="vocab-quiz">
                    <p className="pair-label">{pair.label}</p>
                    <p id="vocab-ko">{question.ko}</p>
                    <p className="how">{question.kind === "typed" ? "영어로 써 보세요" : "알맞은 영어를 고르세요"}</p>

                    {question.kind === "typed" ? (
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                if (typed.trim() !== "") submit(typed);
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
                                    className={choiceClass(choice)}
                                    disabled={answered !== null}
                                    onClick={() => submit(choice)}
                                >
                                    {choice}
                                </button>
                            ))}
                        </div>
                    )}

                    <p id="message">
                        {answered === null
                            ? ""
                            : answered.right
                              ? "정답! 잘했어요 🎉"
                              : `틀렸어요 😢 정답: ${question.en}`}
                    </p>
                </main>
            </>
        );
    }

    if (screen === "result") {
        const rightCount = score;
        return (
            <section id="result">
                <h1 id="result-title">
                    {questions.length}문제 중 {rightCount}개 맞혔어요! 🎉
                </h1>
                <p id="result-stars">{"⭐".repeat(rightCount)}</p>

                {wrongList.length > 0 && (
                    <div className="wrong-list">
                        <h2>틀린 문제</h2>
                        <table>
                            <tbody>
                                {wrongList.map((w, i) => (
                                    <tr key={i}>
                                        <td>{w.ko}</td>
                                        <td className="ans">{w.en}</td>
                                        <td className="mine">{w.mine}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="vocab-actions">
                    {wrongList.length > 0 && (
                        <button
                            className="action"
                            onClick={() =>
                                startTest(
                                    pair,
                                    wrongList.map((w) => ({ en: w.en, ko: w.ko }))
                                )
                            }
                        >
                            틀린 것만 다시
                        </button>
                    )}
                    <button className="action" onClick={() => startTest(pair, pair.words)}>
                        같은 범위 다시
                    </button>
                    <button id="restart" onClick={() => setScreen("menu")}>
                        범위 고르기
                    </button>
                </div>
            </section>
        );
    }

    if (screen === "review") {
        return (
            <main id="vocab-review">
                <h1>단어장 확인하기</h1>
                <p className="hint">
                    사진에서 읽은 글은 틀린 곳이 있을 수 있어요. 원본과 비교해서 고쳐 주세요. (영어는 <b>to, a, the</b>{" "}
                    까지 똑같이!)
                </p>
                {units.map((unit, u) => (
                    <section key={unit.number} className="unit">
                        <h2>
                            UNIT {unit.number} <span>{unit.title}</span>
                            {unit.words.length !== 5 && <em> ⚠ 단어가 {unit.words.length}개예요</em>}
                        </h2>
                        {unit.words.map((word, i) => (
                            <div key={i} className="row">
                                <input
                                    value={word.en}
                                    aria-label={`UNIT ${unit.number} ${i + 1}번 영어`}
                                    onChange={(e) => editWord(u, i, "en", e.target.value)}
                                />
                                <input
                                    value={word.ko}
                                    aria-label={`UNIT ${unit.number} ${i + 1}번 뜻`}
                                    onChange={(e) => editWord(u, i, "ko", e.target.value)}
                                />
                                <button className="del" title="이 줄 지우기" onClick={() => deleteWord(u, i)}>
                                    ✕
                                </button>
                            </div>
                        ))}
                        <button className="add" onClick={() => addWord(u)}>
                            + 줄 추가
                        </button>
                    </section>
                ))}
                <div className="vocab-actions">
                    <button className="action" onClick={() => setScreen(loadBook().length > 0 ? "menu" : "import")}>
                        취소
                    </button>
                    <button id="vocab-save" className="action primary" onClick={saveAndFinish}>
                        저장하고 시험 보러 가기
                    </button>
                </div>
            </main>
        );
    }

    if (screen === "menu") {
        return (
            <main id="vocab-menu">
                <h1>📖 영어 단어 시험</h1>
                <p className="hint">시험 볼 범위를 고르세요. (한글 뜻을 보고 영어를 써요)</p>
                <div className="pairs">
                    {pairs.map((p) => (
                        <button
                            key={p.id}
                            className="pair"
                            disabled={p.words.length === 0}
                            onClick={() => startTest(p, p.words)}
                        >
                            <strong>{p.label}</strong>
                            <span>{p.words.length}단어</span>
                        </button>
                    ))}
                </div>
                <div className="vocab-actions">
                    <button className="action" onClick={() => setScreen("review")}>
                        단어장 고치기
                    </button>
                    <button className="action" onClick={() => setScreen("import")}>
                        새 단어장 가져오기
                    </button>
                    <button className="action" onClick={deleteBook}>
                        단어장 지우기
                    </button>
                </div>
            </main>
        );
    }

    // screen === "import"
    return (
        <main id="vocab-import">
            <h1>📖 영어 단어 시험</h1>
            <p className="hint">단어장 사진을 올리면 UNIT 별 단어를 읽어 와요. 사진은 이 기기 밖으로 나가지 않아요.</p>

            <label className="action upload">
                📷 사진 올리기 (여러 장 가능)
                <input
                    id="vocab-photos"
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    disabled={busy !== ""}
                    onChange={onPhotos}
                />
            </label>
            {busy !== "" && <p id="vocab-busy">⏳ {busy}</p>}

            <details>
                <summary>글로 붙여 넣기 / 글 파일 불러오기</summary>
                <p className="hint">
                    한 줄에 하나씩 <code>영어 | 한글뜻</code>, UNIT 마다 <code>UNIT 1: 제목</code> 줄로 시작해요.
                </p>
                <textarea
                    id="vocab-text"
                    rows={10}
                    value={pasteText}
                    onChange={(e) => setPasteText(e.target.value)}
                    placeholder={"UNIT 1: TITLE\nto giggle | 피식 웃다\n..."}
                />
                <div className="vocab-actions">
                    <label className="action upload">
                        📄 글 파일(.txt) 불러오기
                        <input type="file" accept=".txt,text/plain" hidden onChange={onTextFile} />
                    </label>
                    <button id="vocab-use-text" className="action" onClick={useText} disabled={pasteText.trim() === ""}>
                        이 글로 단어장 만들기
                    </button>
                </div>
            </details>

            {error !== "" && <p id="vocab-error">{error}</p>}
            {units.length > 0 && (
                <button className="action" onClick={() => setScreen("menu")}>
                    ← 저장된 단어장으로 돌아가기
                </button>
            )}
        </main>
    );
}
