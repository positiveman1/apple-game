// 단어장을 글(텍스트)로 읽고 쓰는 파일
//
// 글 모양은 이렇다. (사진 대신 직접 붙여 넣거나, 파일로 불러올 때 쓴다)
//
//   UNIT 1: HIT IT, MARIA!
//   to giggle | 피식 웃다, 킥킥 거리다
//   to shout | 소리 치다
//
//   UNIT 2: BIRTHDAYS IN DIFFERENT LANDS
//   a land | 나라
//
// 단어장의 모양(데이터)은 이렇다.
//   unit  = { number: 1, title: "HIT IT, MARIA!", words: [ { en: "to giggle", ko: "피식 웃다, 킥킥 거리다" }, ... ] }
//   단어장 = unit 들의 목록 (번호 순서)

const HEADING = /^\s*UNIT\s*(\d{1,3})\s*[:：.\-]?\s*(.*)$/i;

// 글 → 단어장
export function parseVocabText(text) {
    const units = [];
    let current = null;
    for (const raw of text.split(/\r?\n/)) {
        const line = raw.trim();
        if (line === "") continue;

        const heading = line.match(HEADING);
        if (heading) {
            current = { number: Number(heading[1]), title: heading[2].trim(), words: [] };
            units.push(current);
            continue;
        }
        if (current === null) continue; // 첫 UNIT 제목 앞의 글은 무시한다

        // "영어 | 뜻" 또는 "영어<탭>뜻"
        const cut = line.search(/[|\t]/);
        if (cut < 0) continue;
        const en = line.slice(0, cut).trim();
        const ko = line.slice(cut + 1).trim();
        if (en !== "" || ko !== "") current.words.push({ en: en, ko: ko });
    }
    return sortUnits(mergeSameNumber(units));
}

// 단어장 → 글
export function formatVocabText(units) {
    return units
        .map((unit) => {
            const head = `UNIT ${unit.number}: ${unit.title}`.trim();
            const rows = unit.words.map((word) => `${word.en} | ${word.ko}`);
            return [head, ...rows].join("\n");
        })
        .join("\n\n");
}

// 번호가 같은 unit 이 여러 개면 하나로 합친다 (사진 두 장에 같은 unit 이 겹쳐 찍힌 경우 등)
export function mergeSameNumber(units) {
    const byNumber = new Map();
    for (const unit of units) {
        const old = byNumber.get(unit.number);
        // 같은 번호가 또 나오면 단어가 더 많은 쪽을 쓴다
        if (!old || unit.words.length > old.words.length) byNumber.set(unit.number, unit);
    }
    return [...byNumber.values()];
}

export function sortUnits(units) {
    return units.slice().sort((a, b) => a.number - b.number);
}
