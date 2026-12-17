// 단어장 가져오기 화면: 사진 올리기 / 글 붙여 넣기 / 글 파일 불러오기
// 값과 해야 할 일은 모두 바깥에서 받는다. (useVocabImport 훅이 돌려주는 것들)

export default function VocabImport({
    busy,
    error,
    pasteText,
    onPasteText,
    onPhotos,
    onTextFile,
    onUseText,
    canGoBack,
    onBack,
}) {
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
                    onChange={(e) => {
                        const files = [...e.target.files];
                        e.target.value = ""; // 같은 사진을 다시 올릴 수 있게 비운다
                        onPhotos(files);
                    }}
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
                    onChange={(e) => onPasteText(e.target.value)}
                    placeholder={"UNIT 1: TITLE\nto giggle | 피식 웃다\n..."}
                />
                <div className="vocab-actions">
                    <label className="action upload">
                        📄 글 파일(.txt) 불러오기
                        <input
                            type="file"
                            accept=".txt,text/plain"
                            hidden
                            onChange={(e) => {
                                const file = e.target.files[0];
                                e.target.value = "";
                                onTextFile(file);
                            }}
                        />
                    </label>
                    <button
                        id="vocab-use-text"
                        className="action"
                        onClick={onUseText}
                        disabled={pasteText.trim() === ""}
                    >
                        이 글로 단어장 만들기
                    </button>
                </div>
            </details>

            {error !== "" && <p id="vocab-error">{error}</p>}
            {canGoBack && (
                <button className="action" onClick={onBack}>
                    ← 저장된 단어장으로 돌아가기
                </button>
            )}
        </main>
    );
}
