"use client";

// 미로 한 판을 React 에서 쓸 수 있게 이어 주는 훅
//   - 규칙 계산은 lib/maze/game.js 가 하고, 이 훅은 "상태 보관 + 타이머 + 소리 + 기록 저장"만 맡는다.
//   - 화면 모양은 모른다. 그래서 다른 화면(다른 디자인)에서도 그대로 쓸 수 있다.
//
//   const { game, start, move, hint, skipIntro } = useMazeGame();
//   start("easy")  새 판 시작      move(dx, dy)  한 칸 움직이기
//   hint()         힌트 쓰기       skipIntro()   출구 안내 애니메이션 건너뛰기
//   game 은 시작 전에는 null

import { useCallback, useRef, useState } from "react";
import useInterval from "./useInterval";
import { HINT_SHOW_MS, INTRO_MS, MOVE_INTERVAL, POPUP_MS, TICK_MS } from "@/lib/maze/config";
import { clearHint, clearPopup, createGame, endIntro, movePlayer, showHint, tick } from "@/lib/maze/game";
import { submitResult } from "@/lib/maze/records";
import { playCorrect, playFinish, playWrong } from "@/lib/sound";

export default function useMazeGame() {
    const [game, setGame] = useState(null);
    // 키보드를 빠르게 눌러도 항상 "가장 최근 상태"에서 이어 계산하려고 ref 에도 같이 보관한다
    const latest = useRef(null);
    const lastMoveAt = useRef(0);

    // 규칙 함수(change)로 상태를 바꾸고, 그 결과로 소리를 내고 기록을 저장한다. 바뀐 게 없으면 아무것도 안 한다.
    const apply = useCallback((change) => {
        const before = latest.current;
        if (!before) return false;
        let after = change(before);
        if (after === before) return false;

        if (after.stars > before.stars) playCorrect();
        if (before.status !== after.status) {
            if (after.status === "won") {
                const broke = submitResult(after.level.key, {
                    score: after.result.score,
                    time: after.result.time,
                    moves: after.moves,
                });
                after = { ...after, result: { ...after.result, broke: broke } };
                playFinish();
            } else if (after.status === "lost") {
                playWrong();
            }
        }
        latest.current = after;
        setGame(after);
        return true;
    }, []);

    // 같은 판일 때만 실행한다 (다시 시작한 뒤에 옛 판의 타이머가 끼어들지 않게)
    const later = useCallback(
        (ms, change) => {
            const round = latest.current && latest.current.maze;
            setTimeout(() => {
                if (latest.current && latest.current.maze === round) apply(change);
            }, ms);
        },
        [apply]
    );

    const start = useCallback(
        (levelKey) => {
            const fresh = createGame(levelKey);
            latest.current = fresh;
            lastMoveAt.current = 0;
            setGame(fresh);
            if (fresh.intro) later(INTRO_MS + 50, endIntro);
        },
        [later]
    );

    const move = useCallback(
        (dx, dy) => {
            const now = Date.now();
            if (now - lastMoveAt.current < MOVE_INTERVAL) return; // 너무 빠른 연속 입력은 무시
            const before = latest.current;
            if (!apply((g) => movePlayer(g, dx, dy, now))) return;
            lastMoveAt.current = now;

            const after = latest.current;
            if (after.popup && after.popup !== before.popup) {
                const id = after.popup.id;
                later(POPUP_MS, (g) => clearPopup(g, id));
            }
        },
        [apply, later]
    );

    const hint = useCallback(() => {
        if (apply((g) => showHint(g, Date.now()))) later(HINT_SHOW_MS + 50, (g) => clearHint(g, Date.now()));
    }, [apply, later]);

    const skipIntro = useCallback(() => apply(endIntro), [apply]);

    // 시간이 흐른다 (진행 중일 때만)
    useInterval(() => apply((g) => tick(g, Date.now())), game && game.status === "playing" ? TICK_MS : null);

    return { game, start, move, hint, skipIntro };
}
