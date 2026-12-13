// 다듬은 단어장 사진에서 "UNIT 번호 → (영어, 뜻) 목록"을 뽑아내는 파일
//
// 순서는 이렇다.
//   1. 사진 전체를 한 번 읽어서 "UNIT 9:" 같은 제목의 번호와 위치를 찾는다.
//   2. 제목마다 그 아래 표 영역을 정한다. (같은 줄의 왼쪽 단/오른쪽 단은 제목의 가로 위치로 나눈다)
//   3. 표 영역에서 글자 덩어리들을 찾아 "줄"과 "영어 칸 / 뜻 칸의 경계"를 알아낸다.
//   4. 칸 하나하나를 따로 잘라서 읽는다. (표 전체를 읽는 것보다 훨씬 정확하다)
//
// 이 파일은 "글자를 읽는 일"을 직접 하지 않고, 읽어 주는 함수를 바깥에서 받아 쓴다.
// (브라우저에서는 Tesseract.js, 시험할 때는 다른 방법으로 읽어 줄 수 있게 하려고)

const HEADING_WORD = /^U?N[I1l|]T(\d{1,2})?[:;.,]?$/i; // UNIT (사진이 잘려서 NIT 로 읽혀도 인정)
const NUMBER_WORD = /^(\d{1,2})[:;.,]?$/;

// extractUnits 가 받는 것들
//   mask, width, height: 다듬은 사진 (imageClean.js 의 mask)
//   recognizePage():     사진 전체를 읽어서 단어 목록 [{ text, bbox: { x0, y0, x1, y1 } }] 을 돌려주는 함수
//   recognizeCell(crop, kind): 칸 그림 { mask, width, height } 을 읽어서 글자를 돌려주는 함수. kind 는 "en" 또는 "ko"
//   onProgress(done, total): 진행 상황 알림 (없어도 된다)
// 돌려주는 값: [{ number, title, words: [{ en, ko }] }]  (번호 순서)
export async function extractUnits({ mask, width, height, recognizePage, recognizeCell, onProgress }) {
    const pageWords = await recognizePage();
    const headings = findHeadings(pageWords);
    const regions = makeRegions(headings, width, height);

    const units = [];
    for (let i = 0; i < regions.length; i++) {
        units.push(await readUnit(regions[i], mask, width, recognizeCell));
        if (onProgress) onProgress(i + 1, regions.length);
    }
    return units.sort((a, b) => a.number - b.number);
}

// ===== 1. 제목 찾기 =====

// 단어 목록에서 "UNIT 번호" 제목들을 찾는다. 돌려주는 값: [{ number, title, x0, y0, y1 }]
export function findHeadings(words) {
    const headings = [];
    for (let i = 0; i < words.length; i++) {
        const match = words[i].text.match(HEADING_WORD);
        if (!match) continue;

        let number = match[1] ? Number(match[1]) : null;
        let last = i;
        if (number === null) {
            // "UNIT" 다음 단어가 번호여야 한다 (같은 줄에 있어야 한다)
            const next = words[i + 1];
            const numberMatch = next && next.text.match(NUMBER_WORD);
            if (!numberMatch || !sameLine(words[i], next)) continue;
            number = Number(numberMatch[1]);
            last = i + 1;
        }

        // 제목 글자: 같은 줄에서 이어지는 단어들 (다음 UNIT 이 나오거나 가로로 멀어지면 끝)
        const titleParts = [];
        let end = words[last].bbox.x1;
        for (let j = last + 1; j < words.length; j++) {
            if (!sameLine(words[i], words[j]) || HEADING_WORD.test(words[j].text)) break;
            if (words[j].bbox.x0 - end > 120) break;
            titleParts.push(words[j].text);
            end = words[j].bbox.x1;
        }

        headings.push({
            number: number,
            title: titleParts
                .join(" ")
                .replace(/[^A-Za-z0-9'’!?,.\- ]/g, "")
                .trim(),
            x0: words[i].bbox.x0,
            y0: words[i].bbox.y0,
            y1: words[i].bbox.y1,
        });
        i = last;
    }
    return headings;
}

function sameLine(a, b) {
    const centerA = (a.bbox.y0 + a.bbox.y1) / 2;
    const centerB = (b.bbox.y0 + b.bbox.y1) / 2;
    return Math.abs(centerA - centerB) < 25;
}

// ===== 2. 제목마다 표 영역 정하기 =====

// 제목 하나당 그 아래 표가 있는 네모 영역 { heading, x0, y0, x1, y1 } 을 정한다
export function makeRegions(headings, width, height) {
    return headings.map((heading) => {
        // 이 제목 오른쪽에 (다른 단의) 제목이 있으면, 거기까지가 내 영역이다
        const rightEdges = headings.filter((o) => o.x0 > heading.x0 + 250).map((o) => o.x0);
        const x1 = rightEdges.length > 0 ? Math.min(...rightEdges) - 25 : width;
        // 같은 단에서 바로 아래 제목이 있으면, 그 위까지가 내 영역이다
        const below = headings
            .filter((o) => Math.abs(o.x0 - heading.x0) < 200 && o.y0 > heading.y1 + 40)
            .map((o) => o.y0);
        const y1 = below.length > 0 ? Math.min(...below) - 8 : height;
        return { heading: heading, x0: Math.max(0, heading.x0 - 20), y0: heading.y1 + 8, x1: x1, y1: y1 };
    });
}

// ===== 3, 4. 표 영역을 줄·칸으로 나누고 칸마다 읽기 =====

async function readUnit(region, mask, width, recognizeCell) {
    const { x0, y0, x1, y1 } = region;
    const w = x1 - x0;
    const h = y1 - y0;

    // 이 영역만 복사해서 쓴다 (종이 가장자리 같은 큰 얼룩, 먼지, 가는 가로선은 아래에서 지운다)
    const local = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) local[y * w + x] = mask[(y0 + y) * width + x0 + x];
    }
    const pieces = findPieces(local, w, h);
    const solid = pieces.filter((p) => !isThinVertical(p)); // 가는 세로 조각(표 선 조각이거나 l, ㅣ 같은 글자)은 빼고 본다

    // 1차: 영어 칸과 뜻 칸의 위치를 대강 찾고, 그 바깥(오른쪽 가장자리의 낙서 등)은 버린다
    const rough = findColumns(solid);
    const inColumns = solid.filter((p) => p.x0 >= rough.enStart - 5 && p.x1 <= rough.koEnd + 5);

    // 표의 줄(가로 띠)을 찾고, 그 줄 안의 조각들로 다시 정확하게 칸 위치를 찾는다
    const bands = findBands(inColumns, h);
    const inBands = inColumns.filter((p) => bands.some((b) => p.cy >= b.y0 && p.cy < b.y1));
    const cols = findColumns(inBands);

    // 여러 줄에서 같은 가로 위치에 있는 가는 세로 조각은 표의 세로선 조각이므로 지운다
    eraseStubs(local, w, pieces.filter(isThinVertical), bands);

    const enCrop = { x0: cols.enStart - 6, x1: Math.round((cols.enEnd + cols.koStart) / 2) };
    const koCrop = { x0: cols.koStart - 6, x1: cols.koEnd + 8 };

    const words = [];
    for (const band of bands) {
        const top = Math.max(0, band.y0 - 6);
        const bottom = Math.min(h, band.y1 + 6);
        const english = await recognizeCell(crop(local, w, enCrop.x0, top, enCrop.x1, bottom), "en");
        const korean = await recognizeCell(crop(local, w, koCrop.x0, top, koCrop.x1, bottom), "ko");
        const en = cleanEnglish(english);
        const ko = cleanKorean(korean);
        if (en !== "" || ko !== "") words.push({ en: en, ko: ko });
    }
    return { number: region.heading.number, title: region.heading.title, words: words };
}

// 영역 안에서 서로 붙어 있는 검은 점 덩어리(글자 조각, 선 조각, 얼룩)를 모두 찾는다.
// 아주 큰 덩어리(종이 가장자리), 먼지, 가는 가로선 조각은 지도(local)에서 지워 버리고 목록에도 넣지 않는다.
function findPieces(local, w, h) {
    const seen = new Uint8Array(w * h);
    const stack = new Int32Array(w * h);
    const visited = new Int32Array(w * h);
    const pieces = [];

    for (let start = 0; start < w * h; start++) {
        if (seen[start] || !local[start]) continue;
        let top = 0;
        let count = 0;
        stack[top++] = start;
        seen[start] = 1;
        let minX = w,
            maxX = 0,
            minY = h,
            maxY = 0;
        while (top > 0) {
            const current = stack[--top];
            visited[count++] = current;
            const cx = current % w;
            const cy = (current - cx) / w;
            if (cx < minX) minX = cx;
            if (cx > maxX) maxX = cx;
            if (cy < minY) minY = cy;
            if (cy > maxY) maxY = cy;
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    const nx = cx + dx;
                    const ny = cy + dy;
                    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                    const next = ny * w + nx;
                    if (!seen[next] && local[next]) {
                        seen[next] = 1;
                        stack[top++] = next;
                    }
                }
            }
        }
        const piece = { x0: minX, x1: maxX + 1, y0: minY, y1: maxY + 1, area: count, cy: (minY + maxY + 1) / 2 };
        const pw = piece.x1 - piece.x0;
        const ph = piece.y1 - piece.y0;
        const tooBig = ph > 90 || pw > w * 0.6;
        const thinHorizontal = ph <= 4 && pw >= 14;
        if (tooBig || thinHorizontal || count < 6) {
            for (let k = 0; k < count; k++) local[visited[k]] = 0; // 지운다
        } else {
            pieces.push(piece);
        }
    }
    return pieces;
}

// 가는 세로 조각인지 (표의 세로선 조각이거나, l · ㅣ 같은 글자일 수 있다)
function isThinVertical(p) {
    return p.x1 - p.x0 <= 5 && p.y1 - p.y0 >= 14;
}

// 글자 조각들이 세로로 어디에 모여 있는지 찾아서 "줄" 목록 [{ y0, y1 }] 을 만든다
function findBands(pieces, h) {
    const covered = new Uint8Array(h);
    for (const p of pieces) for (let y = p.y0; y < p.y1; y++) covered[y] = 1;

    const bands = [];
    let start = -1;
    let gap = 0;
    for (let y = 0; y <= h; y++) {
        const on = y < h && covered[y] === 1;
        if (on) {
            if (start < 0) start = y;
            gap = 0;
        } else if (start >= 0) {
            gap++;
            // 6줄 넘게 비어 있어야 다른 줄로 본다
            if (gap > 6 || y === h) {
                bands.push({ y0: start, y1: y - gap + 1 });
                start = -1;
                gap = 0;
            }
        }
    }
    // 글자 조각이 거의 없거나 너무 얇은 띠는 먼지로 본다
    return bands.filter((b) => {
        const count = pieces.filter((p) => p.cy >= b.y0 && p.cy < b.y1).length;
        return b.y1 - b.y0 >= 14 && count >= 2;
    });
}

// 글자 조각들의 가로 위치로 영어 칸과 뜻 칸의 범위를 찾는다.
// 돌려주는 값: { enStart, enEnd, koStart, koEnd }
function findColumns(pieces) {
    const sorted = pieces.slice().sort((a, b) => a.x0 - b.x0);
    const blocks = []; // 가까이 붙은 글자 덩어리들의 가로 범위
    let current = null;
    for (const p of sorted) {
        if (current && p.x0 - current.x1 < 18) {
            current.x1 = Math.max(current.x1, p.x1);
        } else {
            current = { x0: p.x0, x1: p.x1 };
            blocks.push(current);
        }
    }
    if (blocks.length === 0) return { enStart: 0, enEnd: 0, koStart: 0, koEnd: 0 };

    // 왼쪽부터 처음으로 25 이상 벌어진 틈이 영어 칸과 뜻 칸의 경계다
    let split = -1;
    for (let i = 0; i + 1 < blocks.length; i++) {
        if (blocks[i + 1].x0 - blocks[i].x1 >= 25) {
            split = i;
            break;
        }
    }
    if (split < 0) return { enStart: blocks[0].x0, enEnd: blocks[0].x1, koStart: blocks[0].x1, koEnd: blocks[0].x1 };

    // 뜻 칸은 경계 오른쪽에서 이어지는 덩어리들까지 (35 넘게 떨어진 것은 낙서로 보고 버린다)
    let koEnd = blocks[split + 1].x1;
    for (let i = split + 2; i < blocks.length; i++) {
        if (blocks[i].x0 - koEnd >= 35) break;
        koEnd = blocks[i].x1;
    }
    return { enStart: blocks[0].x0, enEnd: blocks[split].x1, koStart: blocks[split + 1].x0, koEnd: koEnd };
}

// 가는 세로 조각 중, 서로 다른 줄에서 같은 가로 위치에 겹쳐 나타나는 것은 표의 세로선 조각이다.
// (l 같은 글자는 줄마다 위치가 제각각이라 걸리지 않는다)
function eraseStubs(local, w, thinPieces, bands) {
    const rowOf = (p) => bands.findIndex((b) => p.cy >= b.y0 && p.cy < b.y1);
    for (const p of thinPieces) {
        const center = (p.x0 + p.x1) / 2;
        const sameColumn = thinPieces.filter(
            (o) => o !== p && Math.abs((o.x0 + o.x1) / 2 - center) <= 3 && rowOf(o) !== rowOf(p)
        );
        if (sameColumn.length === 0) continue;
        for (let y = p.y0; y < p.y1; y++) for (let x = p.x0; x < p.x1; x++) local[y * w + x] = 0;
    }
}

// local 지도에서 네모 영역을 잘라 낸다 (지도 바깥은 빈 바탕으로)
function crop(local, w, x0, y0, x1, y1) {
    const h = local.length / w;
    const cw = Math.max(1, x1 - x0);
    const ch = Math.max(1, y1 - y0);
    const out = new Uint8Array(cw * ch);
    for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
            const sx = x0 + x;
            const sy = y0 + y;
            if (sx >= 0 && sy >= 0 && sx < w && sy < h) out[y * cw + x] = local[sy * w + sx];
        }
    }
    return { mask: out, width: cw, height: ch };
}

// ===== 읽은 글자 다듬기 =====

// 영어 칸: 알파벳, 띄어쓰기, 작은따옴표, 붙임표만 남긴다
export function cleanEnglish(text) {
    return text
        .replace(/[\r\n]+/g, " ")
        .replace(/[’‘]/g, "'")
        .replace(/[^A-Za-z'\- ]/g, " ")
        .replace(/\s+/g, " ")
        .replace(/^[\s'\-]+|[\s'\-]+$/g, "")
        .trim();
}

// 뜻 칸: 한글, 숫자, 흔한 문장부호만 남기고, 앞뒤의 잡티를 떼어 낸다.
// 글자 인식은 쉼표(,)를 마침표(.)로 자주 읽는다. 이 단어장에서 마침표는 "..." 말고는 쓰이지 않으므로 쉼표로 바로잡는다.
export function cleanKorean(text) {
    return text
        .replace(/[\r\n]+/g, " ")
        .replace(/[|\[\]{}_\\/<>=@#$%^&*+`"“”]/g, " ")
        .replace(/\s+/g, " ")
        .replace(/^[^가-힣~(\d]+/, "") // 앞쪽 잡티 (한글, ~, (, 숫자가 나올 때까지)
        .replace(/[^가-힣)\d.…]+$/, "") // 뒤쪽 잡티
        .replace(/(?<![.\d])\.(?![.\d])\s*$/, "") // 끝에 혼자 붙은 마침표는 지운다 (... 은 남긴다)
        .replace(/(?<=[가-힣~)])\.(?!\.)\s*/g, ", ") // 글자 뒤의 마침표는 쉼표로 (... 은 건드리지 않는다)
        .replace(/\s+([,.)])/g, "$1")
        .replace(/,(?=\S)/g, ", ") // 쉼표 뒤에는 띄어쓰기를 넣는다
        .replace(/,\s*$/, "")
        .trim();
}
