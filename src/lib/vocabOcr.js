// 브라우저에서 단어장 사진을 읽는 파일 (사진 → 다듬기 → 글자 인식 → unit 목록)
// 실제 글자 인식은 Tesseract.js 가 한다. 처음 쓸 때 한글/영어 학습 데이터를 인터넷에서 내려받는다.
// 사진은 서버로 보내지 않고, 이 브라우저 안에서만 처리한다.

import { cleanImage } from "./imageClean";
import { extractUnits } from "./vocabExtract";

// 사진 파일 → { rgba, width, height }
// 사진 크기가 제각각이라, 가로를 항상 PHOTO_WIDTH 로 맞춘다.
// (줄 간격·칸 간격 같은 기준 값을 이 크기에 맞춰 두었기 때문이다. 큰 사진도 작은 사진도 같은 크기로 읽는다)
const PHOTO_WIDTH = 1500;

async function loadPhoto(file) {
    const bitmap = await createImageBitmap(file); // 스마트폰 사진의 회전 정보(EXIF)는 여기서 반영된다
    const width = PHOTO_WIDTH;
    const height = Math.round((bitmap.height * PHOTO_WIDTH) / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    const data = context.getImageData(0, 0, width, height);
    return { rgba: data.data, width: width, height: height };
}

// 픽셀들 → 인식기에 줄 수 있는 PNG 파일 조각(Blob)
function toBlob(rgba, width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

// 칸 그림(0/1 지도)을 흰 테두리를 두르고 2배로 키워서 Blob 으로 만든다 (키우면 작은 글씨를 더 잘 읽는다)
function cellToBlob(crop) {
    const scale = 2;
    const pad = 16;
    const width = (crop.width + pad * 2) * scale;
    const height = (crop.height + pad * 2) * scale;
    const rgba = new Uint8ClampedArray(width * height * 4).fill(255);
    for (let y = 0; y < crop.height; y++) {
        for (let x = 0; x < crop.width; x++) {
            if (!crop.mask[y * crop.width + x]) continue;
            for (let sy = 0; sy < scale; sy++) {
                for (let sx = 0; sx < scale; sx++) {
                    const i = (((y + pad) * scale + sy) * width + (x + pad) * scale + sx) * 4;
                    rgba[i] = rgba[i + 1] = rgba[i + 2] = 0;
                }
            }
        }
    }
    return toBlob(rgba, width, height);
}

// 사진 파일들에서 unit 목록을 뽑는다.
//   files:      사진 파일 목록 (순서는 상관없다)
//   onProgress: (글자) 진행 상황을 알려 주는 함수
// 돌려주는 값: [{ number, title, words: [{ en, ko }] }]  (같은 번호는 합치지 않은 채로. 합치기는 부르는 쪽에서)
export async function readPhotos(files, onProgress) {
    const { createWorker } = await import("tesseract.js");
    onProgress("글자 인식 준비 중... (처음에는 조금 걸려요)");
    const pageWorker = await createWorker(["kor", "eng"]);
    const enWorker = await createWorker("eng");
    const koWorker = await createWorker("kor");
    await enWorker.setParameters({ tessedit_pageseg_mode: "7" }); // 7 = 한 줄짜리 글
    await koWorker.setParameters({ tessedit_pageseg_mode: "7" });

    const all = [];
    try {
        for (let i = 0; i < files.length; i++) {
            const label = `사진 ${i + 1}/${files.length}`;
            onProgress(`${label} 다듬는 중...`);
            const photo = await loadPhoto(files[i]);
            const cleaned = cleanImage(photo.rgba, photo.width, photo.height);
            const pageBlob = await toBlob(cleaned.pixels, photo.width, photo.height);

            const units = await extractUnits({
                mask: cleaned.mask,
                width: photo.width,
                height: photo.height,
                recognizePage: async () => {
                    onProgress(`${label} UNIT 제목 찾는 중...`);
                    const { data } = await pageWorker.recognize(pageBlob, {}, { blocks: true });
                    const words = [];
                    for (const block of data.blocks || [])
                        for (const paragraph of block.paragraphs || [])
                            for (const line of paragraph.lines || [])
                                for (const word of line.words || []) words.push({ text: word.text, bbox: word.bbox });
                    return words;
                },
                recognizeCell: async (crop, kind) => {
                    const blob = await cellToBlob(crop);
                    const { data } = await (kind === "en" ? enWorker : koWorker).recognize(blob);
                    return data.text;
                },
                onProgress: (done, total) => onProgress(`${label} 단어 읽는 중... (UNIT ${done}/${total})`),
            });
            all.push(...units);
        }
    } finally {
        await Promise.all([pageWorker.terminate(), enWorker.terminate(), koWorker.terminate()]);
    }
    return all;
}
