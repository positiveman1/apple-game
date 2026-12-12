// 무작위로 뽑는 도우미 함수들

// min 이상 max 이하의 숫자 하나를 아무거나 뽑는다
export function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 배열을 아무렇게나 섞는다
export function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
        const j = randomInt(0, i);
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
}
