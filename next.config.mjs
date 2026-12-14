// Next.js 설정 파일

// GitHub Pages 에서는 주소가 https://계정.github.io/저장소이름/ 처럼 "/저장소이름" 이 앞에 붙는다.
// 배포할 때(GitHub Actions)만 BASE_PATH 환경변수로 그 이름을 알려 준다. 내 컴퓨터에서는 비어 있다.
const basePath = process.env.BASE_PATH ?? "";

const nextConfig = {
    // "npm run build" 를 하면 서버 없이 올릴 수 있는 HTML 파일들을 out 폴더에 만들어 준다 (정적 내보내기)
    output: "export",
    // /practice 대신 /practice/ (practice/index.html) 로 만들어서 GitHub Pages 에서도 잘 열리게 한다
    trailingSlash: true,
    basePath: basePath,
    // 화면 코드(NavMenu)에서도 이 값을 쓸 수 있게 알려 준다
    env: { NEXT_PUBLIC_BASE_PATH: basePath },
    // 같은 와이파이의 휴대폰에서 개발 서버(npm run dev)에 접속할 수 있게 허용하는 주소 (배포에는 영향 없음)
    allowedDevOrigins: ["192.168.35.193"],
};

export default nextConfig;
