// 런 게임의 최고 기록을 이 브라우저 안에 저장하고 꺼내는 파일
//
// 난이도마다 따로 저장한다. 예) { easy: { score: 120, meters: 95, seconds: 34, stars: 7 }, normal: {...} }
//   score: 가장 높은 점수 / meters: 가장 멀리 달린 거리 / seconds: 가장 오래 버틴 시간(초)

import { readStored, writeStored } from "../storage";

const KEY = "runner-records";

export function getAllRecords() {
    const saved = readStored(KEY, {});
    return typeof saved === "object" && !Array.isArray(saved) ? saved : {};
}

// 이번 결과를 기록과 비교해서 더 좋으면 갱신한다.
// 돌려주는 값: { score: true/false, meters: true/false, seconds: true/false }  (true = 새 기록!)
export function submitResult(levelKey, result) {
    const all = getAllRecords();
    const old = all[levelKey];
    const broke = {
        score: !old || result.score > old.score,
        meters: !old || result.meters > old.meters,
        seconds: !old || result.seconds > (old.seconds || 0), // 시간 기록이 없던 예전 기록은 0 으로 본다
    };
    all[levelKey] = {
        score: broke.score ? result.score : old.score,
        meters: broke.meters ? result.meters : old.meters,
        seconds: broke.seconds ? result.seconds : old.seconds,
        stars: broke.score ? result.stars : old.stars,
    };
    writeStored(KEY, all);
    return broke;
}
