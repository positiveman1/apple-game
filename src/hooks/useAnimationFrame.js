"use client";

// 화면이 새로 그려질 때마다(보통 1초에 60번) 할 일을 실행한다. 게임의 "심장" 같은 부품이다.
//   callback(dt, now): dt = 지난번 이후 흐른 시간(초), now = 지금 시각(초)
//   enabled: false 이면 멈춘다
// 탭이 가려져 있으면 브라우저가 알아서 멈춰 주고, 돌아오면 첫 dt 는 0 으로 시작해서 시간이 한꺼번에 튀지 않는다.

import { useEffect, useRef } from "react";

export default function useAnimationFrame(callback, enabled = true) {
    const latest = useRef(callback);

    useEffect(() => {
        latest.current = callback;
    });

    useEffect(() => {
        if (!enabled) return;
        let frame = 0;
        let last = null;
        function loop(time) {
            const now = time / 1000;
            latest.current(last === null ? 0 : Math.min(now - last, 0.25), now);
            last = now;
            frame = requestAnimationFrame(loop);
        }
        frame = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(frame);
    }, [enabled]);
}
