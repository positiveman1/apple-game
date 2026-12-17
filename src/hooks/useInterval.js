"use client";

// delay(ms) 마다 callback 을 실행한다. delay 가 null 이면 멈춘다.
// callback 은 항상 가장 최근 것을 쓴다. (그래서 callback 안에서 최신 값을 써도 된다)

import { useEffect, useRef } from "react";

export default function useInterval(callback, delay) {
    const latest = useRef(callback);

    useEffect(() => {
        latest.current = callback;
    });

    useEffect(() => {
        if (delay === null) return;
        const timer = setInterval(() => latest.current(), delay);
        return () => clearInterval(timer);
    }, [delay]);
}
