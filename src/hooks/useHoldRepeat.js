"use client";

// 버튼을 "꾹 누르고 있는 동안" 같은 일을 반복한다. (가상 방향키 등)
//   const { start, stop } = useHoldRepeat(110);
//   start(할 일): 바로 한 번 실행하고, 누르고 있는 동안 110ms 마다 계속 실행
//   stop():       손을 뗐을 때 멈춘다 (컴포넌트가 사라질 때도 자동으로 멈춘다)

import { useEffect, useRef } from "react";

export default function useHoldRepeat(intervalMs) {
    const timer = useRef(null);

    function stop() {
        clearInterval(timer.current);
        timer.current = null;
    }

    function start(action) {
        stop();
        action();
        timer.current = setInterval(action, intervalMs);
    }

    useEffect(() => stop, []);

    return { start, stop };
}
