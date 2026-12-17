"use client";

// 런 게임 한 판을 React 에서 쓸 수 있게 이어 주는 훅
//   - 규칙 계산은 lib/runner/game.js 가 하고, 이 훅은 "매 프레임 진행 + 조작 전달 + 소리 + 기록 저장"을 맡는다.
//   - game 은 1초에 60번 바뀌므로 React 의 state 가 아니라 ref(gameRef) 에 두고, 캔버스가 gameRef 를 직접 읽어 그린다.
//     화면 글자(거리·별·상태)는 바뀐 때만 view 에 복사해서 React 가 다시 그리게 한다.
//
//   const { gameRef, view, start, press, release, togglePause } = useRunnerGame();
//   start("easy")  새 판 시작(출발 전 대기)    press() / release()  점프 버튼 누름 / 뗌
//   togglePause()  일시정지 ↔ 계속           view: { status, level, meters, seconds, stars, score, result, broke } (시작 전엔 null)

import { useCallback, useEffect, useRef, useState } from "react";
import useAnimationFrame from "./useAnimationFrame";
import {
    createGame,
    currentScore,
    meters,
    pauseGame,
    pressJump,
    releaseJump,
    resumeGame,
    startRun,
    update,
} from "@/lib/runner/game";
import { submitResult } from "@/lib/runner/records";
import { playFinish, playJump, playSlow, playStar, playWrong } from "@/lib/sound";

function makeView(game, broke) {
    return {
        status: game.status,
        level: game.level,
        meters: meters(game),
        seconds: Math.floor(game.time), // 1초가 바뀔 때만 화면을 다시 그리려고 정수로 둔다
        stars: game.stars,
        score: currentScore(game),
        result: game.result,
        broke: broke || null,
    };
}

function sameView(a, b) {
    return (
        a &&
        a.status === b.status &&
        a.meters === b.meters &&
        a.seconds === b.seconds &&
        a.stars === b.stars &&
        a.score === b.score &&
        a.broke === b.broke &&
        a.level === b.level
    );
}

export default function useRunnerGame() {
    const gameRef = useRef(null);
    const brokeRef = useRef(null); // 이번 판 기록이 새 기록인지
    const [view, setView] = useState(null);
    const viewRef = useRef(null);

    const sync = useCallback(() => {
        const game = gameRef.current;
        if (!game) return;
        const next = makeView(game, brokeRef.current);
        if (sameView(viewRef.current, next)) return;
        viewRef.current = next;
        setView(next);
    }, []);

    const start = useCallback(
        (levelKey) => {
            gameRef.current = createGame(levelKey);
            brokeRef.current = null;
            sync();
        },
        [sync]
    );

    // 점프 버튼: 출발 전이면 출발, 달리는 중이면 점프, 일시정지 중이면 아무 일도 없다 (실수로 풀리지 않게)
    const press = useCallback(() => {
        const game = gameRef.current;
        if (!game) return;
        if (game.status === "ready") startRun(game);
        else pressJump(game);
        sync();
    }, [sync]);

    const release = useCallback(() => {
        if (gameRef.current) releaseJump(gameRef.current);
    }, []);

    const togglePause = useCallback(() => {
        const game = gameRef.current;
        if (!game) return;
        if (game.status === "playing") pauseGame(game);
        else resumeGame(game);
        sync();
    }, [sync]);

    // 매 프레임: 게임을 진행하고, 일어난 일에 맞춰 소리를 내고, 끝나면 기록을 저장한다
    useAnimationFrame((dt) => {
        const game = gameRef.current;
        if (!game) return;
        const before = game.status;
        update(game, dt);

        for (const event of game.events) {
            if (event === "jump") playJump();
            else if (event === "star") playStar();
            else if (event === "slow") playSlow();
            else if (event === "die") playWrong();
        }
        game.events.length = 0;

        if (before !== "over" && game.status === "over") {
            brokeRef.current = submitResult(game.level.key, game.result);
            if (brokeRef.current.score) playFinish();
        }
        sync();
    });

    // 다른 탭으로 가거나 화면이 가려지면 자동으로 일시정지
    useEffect(() => {
        function onVisibility() {
            if (document.hidden && gameRef.current) {
                pauseGame(gameRef.current);
                sync();
            }
        }
        document.addEventListener("visibilitychange", onVisibility);
        return () => document.removeEventListener("visibilitychange", onVisibility);
    }, [sync]);

    return { gameRef, view, start, press, release, togglePause };
}
