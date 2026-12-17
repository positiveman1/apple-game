"use client";

// 소리 켜기/끄기 버튼 (🔊 / 🔇)
// 파일 맨 위의 "use client" 는 "이 부품은 브라우저에서 동작한다"는 뜻이다. (버튼을 누르면 반응해야 하니까)

import { useEffect, useState } from "react";
import { isSoundOn, playCorrect, setSoundOn } from "@/lib/sound";

export default function SoundToggle() {
    // 서버에서 미리 만들 때는 항상 "켜짐"으로 그린다
    const [on, setOn] = useState(true);

    // 브라우저에 나타난 뒤, 다른 페이지에서 꺼 둔 상태가 있으면 그대로 따라간다
    useEffect(() => {
        setOn(isSoundOn());
    }, []);

    function toggle() {
        const next = !on;
        setOn(next);
        setSoundOn(next);
        if (next) playCorrect(); // 켰을 때 소리가 나는지 들려준다
    }

    return (
        <button id="sound-toggle" aria-label="소리 켜기/끄기" onClick={toggle}>
            {on ? "🔊" : "🔇"}
        </button>
    );
}
