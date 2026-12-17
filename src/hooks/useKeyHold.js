"use client";

// 키를 "누르는 순간"과 "떼는 순간"을 모두 알려 주는 키보드 부품 (점프를 길게 누르는 조작에 필요하다)
//   keyMap:  { 키 이름: { down: 눌렀을 때 할 일, up: 뗐을 때 할 일 } }   예) { Space: { down: press, up: release } }
//   enabled: false 이면 키를 듣지 않는다
// 키 이름은 event.code 라서 한글 자판에서도 같다. 누르고 있을 때 반복해서 들어오는 신호는 무시한다.
// 창이 가려지거나 포커스를 잃으면 누르고 있던 키는 뗀 것으로 처리한다.

import { useEffect, useRef } from "react";

export default function useKeyHold(keyMap, enabled = true) {
    const latest = useRef(keyMap);

    useEffect(() => {
        latest.current = keyMap;
    });

    useEffect(() => {
        if (!enabled) return;
        const held = new Set();

        function onKeyDown(event) {
            const entry = latest.current[event.code];
            if (!entry) return;
            event.preventDefault();
            if (event.repeat || held.has(event.code)) return;
            held.add(event.code);
            entry.down && entry.down();
        }
        function onKeyUp(event) {
            const entry = latest.current[event.code];
            if (!entry || !held.has(event.code)) return;
            event.preventDefault();
            held.delete(event.code);
            entry.up && entry.up();
        }
        function releaseAll() {
            for (const code of held) {
                const entry = latest.current[code];
                entry && entry.up && entry.up();
            }
            held.clear();
        }

        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        window.addEventListener("blur", releaseAll);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            window.removeEventListener("blur", releaseAll);
            releaseAll();
        };
    }, [enabled]);
}
