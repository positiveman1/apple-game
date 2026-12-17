// 없는 주소로 들어왔을 때 보이는 페이지 (404)
// 정적 내보내기에서는 out/404.html 로 만들어지고, GitHub Pages 는 없는 주소마다 이 파일을 404 상태로 보여 준다.

export const metadata = {
    title: "페이지를 찾을 수 없어요",
};

export default function NotFound() {
    return (
        <main id="not-found">
            <p className="emoji">🧭</p>
            <h1>404</h1>
            <p>페이지를 찾을 수 없어요. 주소를 다시 확인해 주세요.</p>
            {/* 메뉴(NavMenu)와 같은 방식으로, 저장소 이름 경로(BASE_PATH)를 붙여 처음 화면으로 보낸다 */}
            <a href={(process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/"}>처음 화면으로</a>
        </main>
    );
}
