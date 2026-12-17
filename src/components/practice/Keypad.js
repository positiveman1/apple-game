"use client";

// 칸을 눌렀을 때 나오는 숫자판 (0~9). 브라우저 기본 부품인 <dialog> 를 쓴다.

import { useEffect, useRef } from "react";

// 숫자판에 놓이는 버튼 순서 (전화기 자판과 같은 모양)
const KEYS = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "clear", "0", "close"];

// open: 숫자판을 열어 둘지 / title: 위에 보이는 안내 글 / onPick: 숫자를 골랐을 때 ("" 이면 칸 비우기) / onClose: 닫을 때
export default function Keypad({ open, title, onPick, onClose }) {
    const dialogRef = useRef(null);

    // open 이 바뀌면 실제 대화상자를 열고 닫는다
    useEffect(() => {
        const dialog = dialogRef.current;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    // 숫자판 바깥(어두운 배경)을 누르면 닫는다
    function handleClick(event) {
        if (event.target === dialogRef.current) onClose();
    }

    // 컴퓨터에서는 키보드로도 입력할 수 있다 (0~9, Backspace)
    function handleKeyDown(event) {
        if (/^[0-9]$/.test(event.key)) {
            onPick(event.key);
        } else if (event.key === "Backspace" || event.key === "Delete") {
            onPick("");
        }
    }

    return (
        <dialog id="keypad" ref={dialogRef} onClick={handleClick} onKeyDown={handleKeyDown} onClose={onClose}>
            <div className="keypad-inner">
                <p id="keypad-title">{title}</p>
                <div className="keypad-buttons">
                    {KEYS.map((key) => {
                        if (key === "clear") {
                            return (
                                <button key={key} className="small" onClick={() => onPick("")}>
                                    지우기
                                </button>
                            );
                        }
                        if (key === "close") {
                            return (
                                <button key={key} className="small" onClick={onClose}>
                                    닫기
                                </button>
                            );
                        }
                        return (
                            <button key={key} onClick={() => onPick(key)}>
                                {key}
                            </button>
                        );
                    })}
                </div>
            </div>
        </dialog>
    );
}
