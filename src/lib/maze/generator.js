// 미로를 만들고 다루는 파일
//
// 미로는 "칸(cell)" n × n 개로 이루어진다. 칸 (x, y) 는 x 가 오른쪽, y 가 아래쪽으로 0부터 센다.
// 화면에 그릴 때는 칸과 칸 사이의 벽도 한 칸 크기로 그리기 위해, 전체를 (2n+1) × (2n+1) 개의
// 타일(tile)로 본다. 칸 (x, y) 는 타일 (2x+1, 2y+1) 이고, 칸 사이의 타일이 벽(1)이거나 길(0)이다.
//
//   ■■■■■■■
//   ■ ■   ■      ■ = 벽(1),  빈 곳 = 길(0)
//   ■ ■ ■ ■
//   ■   ■ ■
//   ■■■■■■■
//
// 출발은 왼쪽 위 칸 (0, 0), 출구는 오른쪽 아래 칸 (n-1, n-1) 이다.

import { randomInt, shuffle } from "../random";

const DIRECTIONS = [
    [0, -1], // 위
    [1, 0], // 오른쪽
    [0, 1], // 아래
    [-1, 0], // 왼쪽
];

// 칸 (x, y) 에서 (dx, dy) 방향으로 막혀 있지 않은지
export function canMove(maze, x, y, dx, dy) {
    return maze.tiles[(2 * y + 1 + dy) * maze.size + (2 * x + 1 + dx)] === 0;
}

// n × n 칸짜리 미로를 무작위로 만든다.
// extraOpenings: 길을 몇 군데 더 뚫어서 갈림길(돌아가는 길)을 늘린다. (쉬운 난이도에서 쓴다)
export function generateMaze(n, extraOpenings = 0) {
    const size = 2 * n + 1;
    const tiles = new Uint8Array(size * size).fill(1); // 처음에는 전부 벽
    const maze = { n: n, size: size, tiles: tiles };

    // "깊이 우선" 방식: 갈 수 있는 곳으로 벽을 허물며 계속 가고, 막히면 되돌아온다.
    // 이렇게 하면 모든 칸이 정확히 한 길로 이어진 미로가 만들어진다.
    const visited = new Uint8Array(n * n);
    const stack = [[0, 0]];
    visited[0] = 1;
    tiles[size + 1] = 0;

    while (stack.length > 0) {
        const [x, y] = stack[stack.length - 1];
        const options = DIRECTIONS.filter(([dx, dy]) => {
            const nx = x + dx;
            const ny = y + dy;
            return nx >= 0 && ny >= 0 && nx < n && ny < n && !visited[ny * n + nx];
        });
        if (options.length === 0) {
            stack.pop(); // 막혔으니 되돌아간다
            continue;
        }
        const [dx, dy] = options[randomInt(0, options.length - 1)];
        tiles[(2 * y + 1 + dy) * size + (2 * x + 1 + dx)] = 0; // 사이의 벽을 허문다
        tiles[(2 * (y + dy) + 1) * size + (2 * (x + dx) + 1)] = 0; // 새 칸
        visited[(y + dy) * n + (x + dx)] = 1;
        stack.push([x + dx, y + dy]);
    }

    openExtraWalls(maze, extraOpenings);
    return maze;
}

// 칸과 칸 사이의 벽을 count 개 더 허문다 (바깥 테두리는 건드리지 않는다)
function openExtraWalls(maze, count) {
    const { n, size, tiles } = maze;
    const walls = [];
    for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
            if (x < n - 1 && tiles[(2 * y + 1) * size + (2 * x + 2)] === 1)
                walls.push((2 * y + 1) * size + (2 * x + 2));
            if (y < n - 1 && tiles[(2 * y + 2) * size + (2 * x + 1)] === 1)
                walls.push((2 * y + 2) * size + (2 * x + 1));
        }
    }
    for (const index of shuffle(walls).slice(0, count)) tiles[index] = 0;
}

// 출구에서 각 칸까지 가장 짧게 가면 몇 칸인지 (너비 우선 탐색).
// 돌려주는 값: 길이 n*n 인 배열. 칸 (x, y) 의 값은 dist[y * n + x]
export function distancesToGoal(maze) {
    const { n } = maze;
    const dist = new Int16Array(n * n).fill(-1);
    const queue = [[n - 1, n - 1]];
    dist[(n - 1) * n + (n - 1)] = 0;
    for (let head = 0; head < queue.length; head++) {
        const [x, y] = queue[head];
        for (const [dx, dy] of DIRECTIONS) {
            const nx = x + dx;
            const ny = y + dy;
            if (!canMove(maze, x, y, dx, dy) || dist[ny * n + nx] !== -1) continue;
            dist[ny * n + nx] = dist[y * n + x] + 1;
            queue.push([nx, ny]);
        }
    }
    return dist;
}

// (x, y) 칸에서 출구로 가는 가장 짧은 길의 앞쪽 count 칸 (힌트용). 돌려주는 값: [[x, y], ...]
export function pathAhead(maze, dist, x, y, count) {
    const { n } = maze;
    const path = [];
    let cx = x;
    let cy = y;
    while (path.length < count && dist[cy * n + cx] > 0) {
        const [dx, dy] = DIRECTIONS.find(
            ([dx, dy]) => canMove(maze, cx, cy, dx, dy) && dist[(cy + dy) * n + (cx + dx)] === dist[cy * n + cx] - 1
        );
        cx += dx;
        cy += dy;
        path.push([cx, cy]);
    }
    return path;
}

// 보너스 별을 count 개 놓을 칸을 고른다. (출발·출구 칸은 빼고, 막다른 길 끝을 먼저 고른다)
// 돌려주는 값: ["x,y", ...]
export function pickItemCells(maze, count) {
    const { n } = maze;
    const deadEnds = [];
    const others = [];
    for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
            if ((x === 0 && y === 0) || (x === n - 1 && y === n - 1)) continue;
            const openings = DIRECTIONS.filter(([dx, dy]) => canMove(maze, x, y, dx, dy)).length;
            (openings === 1 ? deadEnds : others).push(x + "," + y);
        }
    }
    // 별이 한쪽에 몰리지 않게, 막다른 길 중에서 고르고 모자라면 아무 칸에서 고른다
    return [...shuffle(deadEnds), ...shuffle(others)].slice(0, count);
}
