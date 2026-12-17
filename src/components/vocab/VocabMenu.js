// 시험 볼 범위(2 unit 씩 짝) 고르는 화면
//   pairs: lib/vocab/quiz.js 의 makePairs 결과     onStart(pair): 범위를 골랐을 때
//   onEdit / onImport / onExport / onErase: 단어장 고치기 / 새로 가져오기 / 글 파일로 내려받기 / 지우기

export default function VocabMenu({ pairs, onStart, onEdit, onImport, onExport, onErase }) {
    return (
        <main id="vocab-menu">
            <h1>📖 영어 단어 시험</h1>
            <p className="hint">시험 볼 범위를 고르세요. (한글 뜻을 보고 영어를 써요)</p>
            <div className="pairs">
                {pairs.map((pair) => (
                    <button
                        key={pair.id}
                        className="pair"
                        disabled={pair.words.length === 0}
                        onClick={() => onStart(pair)}
                    >
                        <strong>{pair.label}</strong>
                        <span>{pair.words.length}단어</span>
                    </button>
                ))}
            </div>
            <div className="vocab-actions">
                <button className="action" onClick={onEdit}>
                    단어장 고치기
                </button>
                <button className="action" onClick={onImport}>
                    새 단어장 가져오기
                </button>
                <button className="action" onClick={onExport}>
                    단어장 내려받기 (.txt)
                </button>
                <button className="action" onClick={onErase}>
                    단어장 지우기
                </button>
            </div>
        </main>
    );
}
