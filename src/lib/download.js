// 글을 파일로 내려받게 하는 도구 (브라우저에서, 버튼을 눌렀을 때 부른다)
//   downloadText("단어장.txt", "내용...")
// 맨 앞의 "﻿" 는 메모장 등이 한글 파일임을 알아보게 하는 표시다. (다시 불러올 때는 자동으로 무시된다)

export function downloadText(filename, text) {
    const blob = new Blob(["﻿" + text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}
