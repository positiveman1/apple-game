// 브라우저 안(localStorage)에 값을 저장하고 꺼내는 공통 도구
// 서버로 보내지 않는다. 저장한 값은 이 컴퓨터(이 브라우저)에만 남는다.
//
// 모든 함수는 실패해도 오류를 내지 않는다. (저장된 글이 망가졌거나, 저장 공간이 없거나, 서버에서 미리 만드는 중이어도)
// localStorage 는 브라우저에만 있으니 화면이 나타난 뒤(useEffect, 버튼 누름 등)에 불러야 한다.

// key 에 저장된 값을 꺼낸다. 없거나 망가졌으면 fallback 을 돌려준다.
export function readStored(key, fallback = null) {
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (saved !== null && saved !== undefined) return saved;
    } catch (error) {
        // 저장된 글이 망가졌으면 없는 것으로 본다
    }
    return fallback;
}

// key 에 값을 저장한다. 저장했으면 true, 못 했으면 false
export function writeStored(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        return false;
    }
}

export function removeStored(key) {
    try {
        localStorage.removeItem(key);
    } catch (error) {
        // 지울 수 없어도 게임은 계속된다
    }
}
