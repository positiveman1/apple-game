// 게임 위쪽 줄: 몇 번째 문제인지, 소리 버튼, 별 몇 개인지

import SoundToggle from "./SoundToggle";

export default function GameHeader({ questionNumber, total, score }) {
    return (
        <header>
            <span>
                문제 {questionNumber} / {total}
            </span>
            <SoundToggle />
            <span>⭐ {score}개</span>
        </header>
    );
}
