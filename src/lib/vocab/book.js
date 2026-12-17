// 단어장(unit 목록)을 고치는 규칙: 단어 수정, 삭제, 줄 추가, 저장 전 정리
//
// 단어장의 모양: [{ number: 1, title: "...", words: [{ en: "to giggle", ko: "피식 웃다" }, ...] }, ...]
// 모든 함수는 받은 단어장을 고치지 않고 새 단어장을 돌려준다. (unitIndex 는 목록에서 몇 번째 unit 인지, 0부터)

export const WORDS_PER_UNIT = 5; // 한 unit 의 단어 수 (다르면 확인 화면에서 ⚠ 로 알려 준다)

function changeUnit(units, unitIndex, change) {
    return units.map((unit, u) => (u === unitIndex ? change(unit) : unit));
}

// field: "en" 또는 "ko"
export function editWord(units, unitIndex, wordIndex, field, value) {
    return changeUnit(units, unitIndex, (unit) => ({
        ...unit,
        words: unit.words.map((word, i) => (i === wordIndex ? { ...word, [field]: value } : word)),
    }));
}

export function deleteWord(units, unitIndex, wordIndex) {
    return changeUnit(units, unitIndex, (unit) => ({
        ...unit,
        words: unit.words.filter((_, i) => i !== wordIndex),
    }));
}

export function addWord(units, unitIndex) {
    return changeUnit(units, unitIndex, (unit) => ({ ...unit, words: [...unit.words, { en: "", ko: "" }] }));
}

// 저장하기 전에 정리한다: 앞뒤 공백을 지우고, 영어도 뜻도 없는 빈 줄은 버린다
export function cleanBook(units) {
    return units.map((unit) => ({
        ...unit,
        words: unit.words
            .map((word) => ({ en: word.en.trim(), ko: word.ko.trim() }))
            .filter((word) => word.en !== "" || word.ko !== ""),
    }));
}
