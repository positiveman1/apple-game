"use client";

// 맨 위의 메뉴: 사과 더하기 / 세로셈 연습 / 영어 단어 시험 (지금 보는 페이지는 진하게)
//
// Next.js 의 <Link> 대신 일반 링크(<a>)를 쓴다. 페이지를 통째로 다시 불러오는 방식이라
// 정적으로 내보낸 파일을 어디에 올려도 확실하게 동작한다. (페이지가 2개뿐이라 느리지 않다)

import { usePathname } from "next/navigation";

// GitHub Pages 에서는 주소 앞에 "/저장소이름" 이 붙는다 (next.config.mjs 참고)
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH;

// icon: 그림 / label: 이름. 좁은 화면(휴대폰)에서는 지금 보는 메뉴만 이름을 보여 주고, 나머지는 그림만 보여 줘서 한 줄에 들어가게 한다.
const MENU = [
    { href: "/", icon: "🍎", label: "사과 더하기" },
    { href: "/tangerine/", icon: "🍊", label: "귤 더하기·빼기" },
    { href: "/practice/", icon: "✏️", label: "세로셈 연습" },
    { href: "/vocab/", icon: "📖", label: "영어 단어 시험" },
    { href: "/maze/", icon: "🐱", label: "미로 탈출" },
    { href: "/runner/", icon: "🏃", label: "원 버튼 런" },
];

// 주소 끝의 "/" 를 떼고 비교하기 위한 도우미
function clean(path) {
    return path.replace(/\/+$/, "") || "/";
}

export default function NavMenu() {
    const pathname = usePathname();

    return (
        <nav className="menu">
            {MENU.map((item) => (
                <a
                    key={item.href}
                    href={BASE_PATH + item.href}
                    aria-label={item.label}
                    className={clean(pathname) === clean(item.href) ? "active" : ""}
                >
                    <span className="icon">{item.icon}</span> <span className="text">{item.label}</span>
                </a>
            ))}
        </nav>
    );
}
