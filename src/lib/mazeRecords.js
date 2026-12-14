// 미로 게임의 최고 기록을 이 브라우저 안에(localStorage) 저장하고 꺼내는 파일
//
// 난이도마다 따로 저장한다. 예) { easy: { score: 640, time: 41.2, moves: 70 }, "custom-12": {...} }
//   score: 가장 높은 점수 / time: 가장 빨리 끝낸 시간(초) / moves: 가장 적게 움직인 횟수

const KEY = "maze-records";

function loadAll() {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        if (saved && typeof saved === "object") return saved;
    } catch (error) {
        // 저장된 글이 망가졌으면 없는 것으로 본다
    }
    return {};
}

// 난이도 하나의 최고 기록 (없으면 null)
export function getRecord(levelKey) {
    return loadAll()[levelKey] || null;
}

export function getAllRecords() {
    return loadAll();
}

// 이번 결과를 기록과 비교해서 더 좋으면 갱신한다.
// 돌려주는 값: { score: true/false, time: true/false, moves: true/false }  (true = 새 기록!)
export function submitResult(levelKey, result) {
    const all = loadAll();
    const old = all[levelKey];
    const broke = {
        score: !old || result.score > old.score,
        time: !old || result.time < old.time,
        moves: !old || result.moves < old.moves,
    };
    all[levelKey] = {
        score: broke.score ? result.score : old.score,
        time: broke.time ? result.time : old.time,
        moves: broke.moves ? result.moves : old.moves,
    };
    try {
        localStorage.setItem(KEY, JSON.stringify(all));
    } catch (error) {
        // 저장 공간이 없어도 게임은 계속된다
    }
    return broke;
}
