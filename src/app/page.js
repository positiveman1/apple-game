// 맨 처음 주소( / )에서 보이는 페이지: 사과 더하기 게임

import AppleGame from "@/components/apple/AppleGame";

export const metadata = {
    title: "사과 더하기",
};

export default function HomePage() {
    return <AppleGame />;
}
