// 문제를 한 판(10문제 등) 푸는 "진행 규칙": 몇 번째 문제인지, 맞힌 개수, 답을 냈는지, 끝났는지
//
// 사과 더하기·귤 더하기·세로셈 연습처럼 "문제 → 답 → 다음 문제 → ... → 결과" 로 이어지는 게임이 함께 쓴다.
// 어떤 문제를 내는지(덧셈, 뺄셈, 세로셈)는 이 파일이 모른다. 화면(React)도 소리도 모른다.
// 받은 round 를 고치지 않고, 바뀌었으면 새 round 를 돌려준다.
//
// round 의 모양:
//   total     전체 문제 수            index    지금 몇 번째 문제인지 (0부터)
//   score     맞힌 개수
//   result    이번 문제의 결과: null(아직 답을 안 냈다) / "right" / "wrong"
//   picked    이번 문제에서 고른 답 (보기에서 고른 값 등, 없으면 null)
//   finished  모든 문제를 풀었는지

export function createRound(total) {
    return { total: total, index: 0, score: 0, result: null, picked: null, finished: false };
}

// 이번 문제에 답을 낸다. right: 맞았는지, picked: 고른 답. 이미 답을 냈거나 끝난 판이면 아무 일도 없다.
export function recordAnswer(round, right, picked = null) {
    if (round.result !== null || round.finished) return round;
    return {
        ...round,
        result: right ? "right" : "wrong",
        score: right ? round.score + 1 : round.score,
        picked: picked,
    };
}

// 다음 문제로 간다. 마지막 문제였으면 판이 끝난다.
export function nextQuestion(round) {
    if (round.index + 1 >= round.total) return { ...round, finished: true };
    return { ...round, index: round.index + 1, result: null, picked: null };
}

// 지금이 마지막 문제인지
export function isLastQuestion(round) {
    return round.index + 1 >= round.total;
}

// 답을 낸 뒤 보여 줄 안내 글. correct: 정답
export function answerMessage(result, correct) {
    if (result === null) return "";
    return result === "right" ? "정답! 잘했어요 🎉" : `틀렸어요 😢 정답은 ${correct} 이에요`;
}
