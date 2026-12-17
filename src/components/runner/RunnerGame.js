"use client";

// 원 버튼 런 게임: 화면(메뉴 ↔ 게임)을 고르고, 규칙(훅)과 화면(컴포넌트)을 이어 주는 곳
//
//   규칙   lib/runner/game.js (+ config.js, generator.js, records.js)   ← 화면을 모른다
//   훅     hooks/useRunnerGame.js, useRunnerRecords.js, useKeyHold.js ...   ← 규칙을 React 에 연결
//   화면   RunnerMenu, RunnerPlay (→ RunnerHud, RunnerCanvas, RunnerOverlay)   ← 받은 값을 그리기만 한다

import { useState } from "react";
import useKeyHold from "@/hooks/useKeyHold";
import useRunnerGame from "@/hooks/useRunnerGame";
import useRunnerRecords from "@/hooks/useRunnerRecords";
import RunnerMenu from "./RunnerMenu";
import RunnerPlay from "./RunnerPlay";
import "@/styles/runner.css";

export default function RunnerGame() {
    const [screen, setScreen] = useState("menu"); // "menu" | "play"
    const { gameRef, view, start, press, release, togglePause } = useRunnerGame();
    // 화면이 바뀌거나 판이 끝나면 최고 기록을 다시 읽는다
    const records = useRunnerRecords(screen + (view ? view.status : ""));

    function startGame(levelKey) {
        start(levelKey);
        setScreen("play");
    }

    // 키보드: 스페이스/↑/W = 점프 (누르는 동안 높이 올라감), P/Esc = 일시정지
    // 일시정지 중에 점프 키를 누르면 다시 시작한다
    const jumpKey = { down: () => (view && view.status === "paused" ? togglePause() : press()), up: release };
    useKeyHold(
        {
            Space: jumpKey,
            ArrowUp: jumpKey,
            KeyW: jumpKey,
            KeyP: { down: togglePause },
            Escape: { down: togglePause },
        },
        screen === "play"
    );

    if (screen === "menu" || !view) return <RunnerMenu records={records} onStart={startGame} />;

    return (
        <RunnerPlay
            view={view}
            gameRef={gameRef}
            onPress={press}
            onRelease={release}
            onPause={togglePause}
            onRestart={() => startGame(view.level.key)}
            onMenu={() => setScreen("menu")}
        />
    );
}
