"use client";

// 미로 탈출 게임: 화면(메뉴 ↔ 게임)을 고르고, 규칙(훅)과 화면(컴포넌트)을 이어 주는 곳
//
//   규칙   lib/maze/game.js (+ config.js, generator.js, records.js)   ← 화면을 모른다
//   훅     hooks/useMazeGame.js, useMazeRecords.js, useKeyboardControls.js ...   ← 규칙을 React 에 연결
//   화면   MazeMenu, MazePlay (→ MazeHud, MazeBoard, DirectionPad ...)   ← 받은 값을 그리기만 한다

import { useState } from "react";
import useKeyboardControls from "@/hooks/useKeyboardControls";
import useMazeGame from "@/hooks/useMazeGame";
import useMazeRecords from "@/hooks/useMazeRecords";
import { DEFAULT_CUSTOM_SIZE, HINT_KEY, KEY_DIRECTIONS, clampSize, customLevelKey } from "@/lib/maze/config";
import MazeMenu from "./MazeMenu";
import MazePlay from "./MazePlay";
import "@/styles/maze.css";

export default function MazeGame() {
    const [screen, setScreen] = useState("menu"); // "menu" | "play"
    const [customSize, setCustomSize] = useState(String(DEFAULT_CUSTOM_SIZE));
    const { game, start, move, hint, skipIntro } = useMazeGame();
    // 화면이 바뀌거나 판이 끝나면 최고 기록을 다시 읽는다
    const records = useMazeRecords(screen + (game ? game.status : ""));

    function startGame(levelKey) {
        start(levelKey);
        setScreen("play");
    }

    function startCustom() {
        const size = clampSize(customSize);
        setCustomSize(String(size));
        startGame(customLevelKey(size));
    }

    // 키보드: 방향키/WASD 로 움직이고 H 로 힌트
    const keyMap = { [HINT_KEY]: hint };
    for (const [code, [dx, dy]] of Object.entries(KEY_DIRECTIONS)) keyMap[code] = () => move(dx, dy);
    useKeyboardControls(keyMap, screen === "play");

    if (screen === "menu") {
        return (
            <MazeMenu
                records={records}
                customSize={customSize}
                setCustomSize={setCustomSize}
                onStart={startGame}
                onCustom={startCustom}
            />
        );
    }
    if (!game) return null;

    return (
        <MazePlay
            game={game}
            record={records[game.level.key]}
            onMove={move}
            onHint={hint}
            onSkipIntro={skipIntro}
            onRestart={() => startGame(game.level.key)}
            onMenu={() => setScreen("menu")}
        />
    );
}
