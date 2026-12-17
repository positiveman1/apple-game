// 단어장 사진을 글자 인식(OCR)이 잘 되게 다듬는 파일
// 사진은 그림자, 흐린 배경 글씨(워터마크), 표의 선, 기울어짐 때문에 글자 인식이 잘 안 된다.
// 그래서 아래 순서로 "반듯한 흰 바탕에 검은 글씨"만 남긴다.
//   1. 흑백으로 바꾼다
//   2. 주변보다 확실히 어두운 점만 검정으로 남긴다 (그림자와 흐린 워터마크가 사라진다)
//   3. 사진이 기울어져 있으면 바로 세운다
//   4. 길게 이어진 가로선·세로선(표의 테두리)을 지운다

// rgba: 사진의 픽셀들 [R, G, B, A, R, G, B, A, ...] (canvas 의 getImageData 로 얻는다)
// 돌려주는 값:
//   pixels: 같은 크기의 새 픽셀들 (검은 글씨 + 흰 바탕) - 글자 인식에 쓴다
//   mask:   같은 그림을 점마다 1(글씨) / 0(바탕) 로 적은 것 - 표의 칸 위치를 찾는 데 쓴다
//   angle:  바로 세운 각도(도)
export function cleanImage(rgba, width, height) {
    let gray = toGray(rgba, width, height);
    let black = markDarkPixels(gray, width, height);

    // 기울어진 정도를 구해서, 기울어져 있으면 바로 세우고 다시 검정 점을 찾는다
    const angle = estimateSkew(black, width, height);
    if (Math.abs(angle) >= 0.2) {
        gray = rotateGray(gray, width, height, angle);
        black = markDarkPixels(gray, width, height);
    }

    eraseLongLines(black, width, height);

    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) {
        const value = black[i] ? 0 : 255;
        pixels[i * 4] = value;
        pixels[i * 4 + 1] = value;
        pixels[i * 4 + 2] = value;
        pixels[i * 4 + 3] = 255;
    }
    return { pixels: pixels, mask: black, angle: angle };
}

// 1. 흑백으로 바꾼다
function toGray(rgba, width, height) {
    const gray = new Uint8Array(width * height);
    for (let i = 0; i < width * height; i++) {
        gray[i] = Math.round(0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2]);
    }
    return gray;
}

// 2. 주변 평균보다 확실히 어두운 점만 검정(1)으로 표시한다
function markDarkPixels(gray, width, height) {
    // 합계 표(integral image): 어떤 네모 안의 밝기 평균을 빠르게 구하기 위한 준비
    const stride = width + 1;
    const sum = new Float64Array(stride * (height + 1));
    for (let y = 0; y < height; y++) {
        let rowSum = 0;
        for (let x = 0; x < width; x++) {
            rowSum += gray[y * width + x];
            sum[(y + 1) * stride + (x + 1)] = sum[y * stride + (x + 1)] + rowSum;
        }
    }

    const radius = Math.max(12, Math.round(width / 60)); // 주변을 살펴볼 범위
    const black = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
        const y0 = Math.max(0, y - radius);
        const y1 = Math.min(height, y + radius + 1);
        for (let x = 0; x < width; x++) {
            const x0 = Math.max(0, x - radius);
            const x1 = Math.min(width, x + radius + 1);
            const area = (x1 - x0) * (y1 - y0);
            const total = sum[y1 * stride + x1] - sum[y0 * stride + x1] - sum[y1 * stride + x0] + sum[y0 * stride + x0];
            const mean = total / area;
            const value = gray[y * width + x];
            // 주변 평균의 85% 보다 어둡고, 너무 밝은 회색(워터마크)은 아니어야 글씨로 본다
            if (value < mean * 0.85 && value < 170) black[y * width + x] = 1;
        }
    }
    return black;
}

// 3-1. 사진이 얼마나 기울어졌는지 구한다 (도 단위, -6 ~ +6).
// 여러 각도로 돌려 보면서, 검은 점들이 가로 줄에 가장 가지런히 모이는 각도를 찾는다.
// (표의 가로선과 글자 줄이 반듯해질수록 줄마다 검은 점이 몰린다)
function estimateSkew(black, width, height) {
    const points = [];
    for (let y = 0; y < height; y += 2) {
        for (let x = 0; x < width; x += 2) {
            if (black[y * width + x]) points.push(x, y);
        }
    }
    const offset = Math.ceil(width * 0.12);
    const bins = new Float64Array(height + offset * 2 + 4);

    let bestAngle = 0;
    let bestScore = -1;
    for (let degrees = -6; degrees <= 6.001; degrees += 0.2) {
        const radians = (degrees * Math.PI) / 180;
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        bins.fill(0);
        for (let i = 0; i < points.length; i += 2) {
            const row = Math.round(points[i + 1] * cos - points[i] * sin) + offset;
            bins[row] += 1;
        }
        let score = 0;
        for (let i = 0; i < bins.length; i++) score += bins[i] * bins[i];
        if (score > bestScore) {
            bestScore = score;
            bestAngle = degrees;
        }
    }
    return Math.round(bestAngle * 10) / 10;
}

// 3-2. 흑백 사진을 angle 도 만큼 돌려서 바로 세운다 (빈 곳은 흰색)
function rotateGray(gray, width, height, degrees) {
    const radians = (degrees * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const cx = width / 2;
    const cy = height / 2;
    const out = new Uint8Array(width * height).fill(255);

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            // 새 사진의 (x, y) 점은 원래 사진의 어느 점에서 왔는지 거꾸로 찾는다
            const dx = x - cx;
            const dy = y - cy;
            const sx = dx * cos - dy * sin + cx;
            const sy = dx * sin + dy * cos + cy;
            const x0 = Math.floor(sx);
            const y0 = Math.floor(sy);
            if (x0 < 0 || y0 < 0 || x0 + 1 >= width || y0 + 1 >= height) continue;
            const fx = sx - x0;
            const fy = sy - y0;
            const top = gray[y0 * width + x0] * (1 - fx) + gray[y0 * width + x0 + 1] * fx;
            const bottom = gray[(y0 + 1) * width + x0] * (1 - fx) + gray[(y0 + 1) * width + x0 + 1] * fx;
            out[y * width + x] = Math.round(top * (1 - fy) + bottom * fy);
        }
    }
    return out;
}

// 4. 길게 이어진 선을 지운다. 글자의 획은 짧아서(글자 높이 정도) 지워지지 않는다.
function eraseLongLines(black, width, height) {
    const minRunX = Math.max(32, Math.round(width * 0.022)); // 가로로 이보다 길게 이어지면 선으로 본다
    const minRunY = Math.max(36, Math.round(width * 0.026)); // 세로는 글자(ㅣ, l)가 더 길어서 조금 더 길게 잡는다
    const erase = new Uint8Array(width * height);

    // 가로선
    for (let y = 0; y < height; y++) {
        let start = -1;
        for (let x = 0; x <= width; x++) {
            const on = x < width && black[y * width + x] === 1;
            if (on && start < 0) start = x;
            if (!on && start >= 0) {
                if (x - start >= minRunX) for (let k = start; k < x; k++) erase[y * width + k] = 1;
                start = -1;
            }
        }
    }
    // 세로선
    for (let x = 0; x < width; x++) {
        let start = -1;
        for (let y = 0; y <= height; y++) {
            const on = y < height && black[y * width + x] === 1;
            if (on && start < 0) start = y;
            if (!on && start >= 0) {
                if (y - start >= minRunY) for (let k = start; k < y; k++) erase[k * width + x] = 1;
                start = -1;
            }
        }
    }

    for (let i = 0; i < width * height; i++) {
        if (erase[i]) black[i] = 0;
    }
}
