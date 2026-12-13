// 단어장을 이 브라우저 안에(localStorage) 저장하고 꺼내는 파일
// 서버로 보내지 않는다. 단어장은 이 컴퓨터(이 브라우저)에만 남는다.

const KEY = "vocab-book";

// 저장된 단어장 (unit 목록). 없거나 망가졌으면 빈 목록
export function loadBook() {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        if (saved && Array.isArray(saved.units)) return saved.units;
    } catch (error) {
        // 저장된 글이 망가졌으면 없는 것으로 본다
    }
    return [];
}

export function saveBook(units) {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, units: units }));
}

export function clearBook() {
    localStorage.removeItem(KEY);
}
