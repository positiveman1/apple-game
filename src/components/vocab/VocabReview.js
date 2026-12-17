// 읽어 온 단어장을 확인하고 고치는 화면
//   units: 단어장     onEdit(u, i, field, value) / onDelete(u, i) / onAdd(u): 고치기
//   onCancel / onSave: 취소 / 저장하고 시험 보러 가기

import { WORDS_PER_UNIT } from "@/lib/vocab/book";

export default function VocabReview({ units, onEdit, onDelete, onAdd, onCancel, onSave }) {
    return (
        <main id="vocab-review">
            <h1>단어장 확인하기</h1>
            <p className="hint">
                사진에서 읽은 글은 틀린 곳이 있을 수 있어요. 원본과 비교해서 고쳐 주세요. (영어는 <b>to, a, the</b> 까지
                똑같이!)
            </p>
            {units.map((unit, u) => (
                <section key={unit.number} className="unit">
                    <h2>
                        UNIT {unit.number} <span>{unit.title}</span>
                        {unit.words.length !== WORDS_PER_UNIT && <em> ⚠ 단어가 {unit.words.length}개예요</em>}
                    </h2>
                    {unit.words.map((word, i) => (
                        <div key={i} className="row">
                            <input
                                value={word.en}
                                aria-label={`UNIT ${unit.number} ${i + 1}번 영어`}
                                onChange={(e) => onEdit(u, i, "en", e.target.value)}
                            />
                            <input
                                value={word.ko}
                                aria-label={`UNIT ${unit.number} ${i + 1}번 뜻`}
                                onChange={(e) => onEdit(u, i, "ko", e.target.value)}
                            />
                            <button className="del" title="이 줄 지우기" onClick={() => onDelete(u, i)}>
                                ✕
                            </button>
                        </div>
                    ))}
                    <button className="add" onClick={() => onAdd(u)}>
                        + 줄 추가
                    </button>
                </section>
            ))}
            <div className="vocab-actions">
                <button className="action" onClick={onCancel}>
                    취소
                </button>
                <button id="vocab-save" className="action primary" onClick={onSave}>
                    저장하고 시험 보러 가기
                </button>
            </div>
        </main>
    );
}
