// 모든 페이지가 함께 쓰는 바깥 틀 (맨 위 메뉴 + 공통 모양)

import NavMenu from "@/components/NavMenu";
import "@/styles/globals.css";

export const metadata = {
    description: "초등학교 1학년을 위한 사과 더하기 게임과 세로셈 연습",
};

export default function RootLayout({ children }) {
    return (
        <html lang="ko">
            <body>
                <NavMenu />
                {children}
            </body>
        </html>
    );
}
