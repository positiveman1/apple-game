// 단어장을 이 브라우저 안에 저장하고 꺼내는 파일 (저장 도구는 lib/storage.js)
// 서버로 보내지 않는다. 단어장은 이 컴퓨터(이 브라우저)에만 남는다.

import { readStored, removeStored, writeStored } from "../storage";

const KEY = "vocab-book";

// 저장된 단어장 (unit 목록). 없거나 망가졌으면 빈 목록
export function loadBook() {
    const saved = readStored(KEY);
    return saved && Array.isArray(saved.units) ? saved.units : [];
}

export function saveBook(units) {
    writeStored(KEY, { version: 1, units: units });
}

export function clearBook() {
    removeStored(KEY);
}
