"use client";

// 미로 그림판 (canvas). 그릴 것이 바뀔 때만 다시 그린다.
// (시간이 흘러 game 의 elapsed 만 바뀔 때는 다시 그리지 않는다)

import { useEffect, useRef } from "react";
import drawMaze from "./drawMaze";

export default function MazeCanvas({ game }) {
    const canvasRef = useRef(null);
    const { maze, visited, items, hintCells, x, y } = game;

    useEffect(() => {
        drawMaze(canvasRef.current, { maze, visited, items, hintCells, x, y });
    }, [maze, visited, items, hintCells, x, y]);

    return <canvas ref={canvasRef} />;
}
