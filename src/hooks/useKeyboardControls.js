"use client";

// 키보드 조작: { 키 이름: 할 일 } 을 알려 주면, 그 키를 눌렀을 때 할 일을 실행한다.
//   keyMap:  예) { ArrowUp: () => move(0, -1), KeyH: showHint }
//   enabled: false 이면 키를 듣지 않는다
// 키 이름은 event.code 라서 한글 자판 상태에서도 같은 키로 인식된다. (W 키 = "KeyW")
// 등록한 키는 브라우저의 기본 동작(방향키로 화면 스크롤 등)을 막는다.

import { useEffect, useRef } from "react";

export default function useKeyboardControls(keyMap, enabled = true) {
    const latest = useRef(keyMap);

    useEffect(() => {
        latest.current = keyMap;
    });

    useEffect(() => {
        if (!enabled) return;
        function onKeyDown(event) {
            const action = latest.current[event.code];
            if (!action) return;
            event.preventDefault();
            action();
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [enabled]);
}
