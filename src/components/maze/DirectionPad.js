"use client";

// 모바일용 가상 방향키 (PC 에서는 CSS 로 숨긴다)
// 꾹 누르고 있으면 계속 움직인다. onMove(dx, dy) 만 받으니, 방향 조작이 필요한 다른 게임에서도 쓸 수 있다.

import useHoldRepeat from "@/hooks/useHoldRepeat";
import { MOVE_INTERVAL } from "@/lib/maze/config";

export default function DirectionPad({ onMove }) {
    const { start, stop } = useHoldRepeat(MOVE_INTERVAL);

    const button = (label, text, dx, dy, className) => (
        <button
            className={className}
            aria-label={label}
            onPointerDown={(e) => {
                e.preventDefault();
                start(() => onMove(dx, dy));
            }}
            onPointerUp={stop}
            onPointerLeave={stop}
            onPointerCancel={stop}
            onContextMenu={(e) => e.preventDefault()}
        >
            {text}
        </button>
    );

    return (
        <div className="dpad">
            {button("위", "▲", 0, -1, "up")}
            {button("왼쪽", "◀", -1, 0, "left")}
            {button("오른쪽", "▶", 1, 0, "right")}
            {button("아래", "▼", 0, 1, "down")}
        </div>
    );
}
