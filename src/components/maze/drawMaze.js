// 미로 그림을 canvas 에 그린다: 벽, 길, 지나온 길, 출발/출구 칸, 별, 힌트
// (고양이와 물고기는 canvas 가 아니라 MazeBoard 에서 따로 올려서 부드럽게 움직이게 한다)
//
// 필요한 값: { maze, visited, items, hintCells, x, y } — game 에서 그대로 넘기면 된다.

import { canMove } from "@/lib/maze/generator";

const COLORS = {
    wall: "#3d3a7c",
    path: "#fffaf0",
    trail: "#ffe6a1",
    hint: "#ff6f91",
    start: "#cfe3ff",
    goal: "#bff0dc",
};

export default function drawMaze(canvas, { maze, visited, items, hintCells, x, y }) {
    const { size, tiles } = maze;
    const cell = Math.max(10, Math.min(24, Math.floor(1300 / size))); // 타일 하나의 그림 크기(px)
    canvas.width = size * cell;
    canvas.height = size * cell;
    const context = canvas.getContext("2d");

    // 벽과 길
    for (let ty = 0; ty < size; ty++) {
        for (let tx = 0; tx < size; tx++) {
            context.fillStyle = tiles[ty * size + tx] === 1 ? COLORS.wall : COLORS.path;
            context.fillRect(tx * cell, ty * cell, cell, cell);
        }
    }

    // 지나온 길: 칸과 칸 사이의 길까지 연하게 칠한다
    context.fillStyle = COLORS.trail;
    for (const key of visited) {
        const [cx, cy] = key.split(",").map(Number);
        context.fillRect((2 * cx + 1) * cell, (2 * cy + 1) * cell, cell, cell);
    }
    for (const key of visited) {
        const [cx, cy] = key.split(",").map(Number);
        for (const [dx, dy] of [
            [1, 0],
            [0, 1],
        ]) {
            if (visited.has(cx + dx + "," + (cy + dy)) && canMove(maze, cx, cy, dx, dy)) {
                context.fillRect((2 * cx + 1 + dx) * cell, (2 * cy + 1 + dy) * cell, cell, cell);
            }
        }
    }

    // 출발 칸과 출구 칸: 미로가 커서 그림이 작아져도 위치를 알 수 있게 바탕색을 칠한다
    context.fillStyle = COLORS.start;
    context.fillRect(cell, cell, cell, cell);
    context.fillStyle = COLORS.goal;
    context.fillRect((size - 2) * cell, (size - 2) * cell, cell, cell);

    // 별: 하얀 동그라미 + 주황 테두리 위에 크게 그려서, 작은 미로에서도 눈에 띄게 한다
    // (길 폭보다 크게 그려서 벽 위까지 살짝 걸친다)
    context.font = `${cell * 1.5}px sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (const key of items) {
        const [cx, cy] = key.split(",").map(Number);
        const centerX = (2 * cx + 1.5) * cell;
        const centerY = (2 * cy + 1.5) * cell;
        context.beginPath();
        context.arc(centerX, centerY, cell * 0.95, 0, Math.PI * 2);
        context.fillStyle = "rgba(255, 255, 255, 0.95)";
        context.fill();
        context.lineWidth = cell * 0.22;
        context.strokeStyle = "#ff9800";
        context.stroke();
        context.fillText("⭐", centerX, centerY + cell * 0.08);
    }

    // 힌트: 출구로 가는 길 위에 분홍 점
    if (hintCells.length > 0) {
        context.fillStyle = COLORS.hint;
        let [px, py] = [x, y];
        for (const [hx, hy] of hintCells) {
            // 이전 칸과 이 칸의 가운데 타일, 그리고 이 칸의 가운데에 점을 찍는다
            const dots = [
                [px + hx + 1.5, py + hy + 1.5],
                [2 * hx + 1.5, 2 * hy + 1.5],
            ];
            for (const [tx, ty] of dots) {
                context.beginPath();
                context.arc(tx * cell, ty * cell, cell * 0.22, 0, Math.PI * 2);
                context.fill();
            }
            [px, py] = [hx, hy];
        }
    }
}
