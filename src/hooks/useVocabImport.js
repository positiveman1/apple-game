"use client";

// 단어장 가져오기 훅: 사진을 읽거나, 붙여 넣은 글을 단어장으로 바꾼다
//
//   const { busy, error, pasteText, setPasteText, importPhotos, loadTextFile, importText } = useVocabImport(onImported);
//   onImported(units)  가져오기에 성공했을 때 불린다 (읽어 온 단어장을 받는다)
//   busy       사진을 읽는 중이면 진행 상황 글, 아니면 ""
//   error      실패했을 때의 안내 글, 아니면 ""
//   importPhotos(files)    사진 파일들을 읽는다 (순서는 상관없고 UNIT 번호 순서로 정리된다)
//   loadTextFile(file)     글 파일(.txt)을 붙여 넣는 칸에 불러온다
//   importText()           붙여 넣은 글(pasteText)로 단어장을 만든다

import { useState } from "react";
import { mergeSameNumber, parseVocabText, sortUnits } from "@/lib/vocab/text";

export default function useVocabImport(onImported) {
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const [pasteText, setPasteText] = useState("");

    async function importPhotos(files) {
        if (files.length === 0) return;
        setError("");
        try {
            // 글자 인식 부품(Tesseract)은 크니까 사진을 올릴 때 처음 내려받는다
            const { readPhotos } = await import("@/lib/vocab/ocr");
            const found = await readPhotos(files, setBusy);
            if (found.length === 0) throw new Error("UNIT 제목을 찾지 못했어요. 사진을 똑바로, 밝게 찍어 보세요.");
            onImported(sortUnits(mergeSameNumber(found)));
        } catch (e) {
            setError("사진을 읽지 못했어요: " + e.message);
        }
        setBusy("");
    }

    async function loadTextFile(file) {
        if (file) setPasteText(await file.text());
    }

    function importText() {
        const parsed = parseVocabText(pasteText);
        if (parsed.length === 0) {
            setError("UNIT 로 시작하는 줄을 찾지 못했어요. 형식을 확인해 주세요.");
            return;
        }
        setError("");
        onImported(parsed);
    }

    return { busy, error, pasteText, setPasteText, importPhotos, loadTextFile, importText };
}
