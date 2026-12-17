"use client";

// 단어장(unit 목록)을 들고 있는 훅: 이 브라우저에 저장된 단어장을 꺼내고, 고치고, 저장하고, 지운다
//
//   const { loaded, units, replace, edit, remove, add, save, erase, hasSaved } = useVocabBook();
//   loaded   저장된 단어장을 읽어 왔는지 (브라우저에서만 읽을 수 있어서, 처음 그릴 때는 false)
//   units    지금 단어장 (아직 저장하지 않은 고치는 중의 내용 포함)
//   replace(units)  통째로 바꾼다 (사진/글에서 읽어 온 새 단어장)
//   edit(u, i, field, value)  u 번째 unit 의 i 번째 단어의 영어("en")/뜻("ko") 고치기
//   remove(u, i)    단어 줄 지우기       add(u)  빈 줄 추가
//   save()          정리해서 저장        erase()  저장된 단어장 지우기
//   hasSaved()      저장된 단어장이 있는지

import { useEffect, useState } from "react";
import { addWord, cleanBook, deleteWord, editWord } from "@/lib/vocab/book";
import { clearBook, loadBook, saveBook } from "@/lib/vocab/storage";

export default function useVocabBook() {
    const [units, setUnits] = useState([]);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        setUnits(loadBook());
        setLoaded(true);
    }, []);

    return {
        loaded: loaded,
        units: units,
        replace: setUnits,
        edit: (u, i, field, value) => setUnits((current) => editWord(current, u, i, field, value)),
        remove: (u, i) => setUnits((current) => deleteWord(current, u, i)),
        add: (u) => setUnits((current) => addWord(current, u)),
        save: () => {
            const cleaned = cleanBook(units);
            setUnits(cleaned);
            saveBook(cleaned);
        },
        erase: () => {
            clearBook();
            setUnits([]);
        },
        hasSaved: () => loadBook().length > 0,
    };
}
