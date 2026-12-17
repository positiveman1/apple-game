"use client";

// 게임 화면(캔버스): 매 프레임 gameRef 의 게임을 그리고, 화면을 누르면 점프 버튼으로 전달한다.
//   gameRef: 게임이 들어 있는 ref (useRunnerGame)     onPress / onRelease: 점프 버튼 누름 / 뗌
// 캔버스의 실제 픽셀 수는 화면에 보이는 크기 × 화면 배율(devicePixelRatio) 로 맞춰서 선명하게 그린다.

import { useEffect, useRef } from "react";
import useAnimationFrame from "@/hooks/useAnimationFrame";
import { VIEW_H, VIEW_W } from "@/lib/runner/config";
import { drawRunner } from "./drawRunner";

export default function RunnerCanvas({ gameRef, onPress, onRelease }) {
    const canvasRef = useRef(null);

    // 화면 크기가 바뀌면(창 크기, 휴대폰 회전) 캔버스 픽셀 수를 다시 맞춘다
    useEffect(() => {
        const canvas = canvasRef.current;
        function resize() {
            const ratio = window.devicePixelRatio || 1;
            const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
            canvas.width = width;
            canvas.height = Math.round((width * VIEW_H) / VIEW_W);
        }
        resize();
        const observer = new ResizeObserver(resize);
        observer.observe(canvas);
        return () => observer.disconnect();
    }, []);

    useAnimationFrame((dt, now) => {
        const canvas = canvasRef.current;
        const game = gameRef.current;
        if (!canvas || !game) return;
        const ctx = canvas.getContext("2d");
        const scale = canvas.width / VIEW_W;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        drawRunner(ctx, game, now);
    });

    return (
        <canvas
            id="runner-canvas"
            ref={canvasRef}
            onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId); // 손가락이 캔버스 밖으로 나가도 뗀 것을 알 수 있게
                onPress();
            }}
            onPointerUp={onRelease}
            onPointerCancel={onRelease}
            onContextMenu={(e) => e.preventDefault()}
        />
    );
}
