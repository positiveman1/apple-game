// 게임이 끝나면 나오는 결과 화면

export default function ResultScreen({ total, score, onRestart }) {
    return (
        <section id="result">
            <h1 id="result-title">
                {total}문제 중 {score}개 맞혔어요! 🎉
            </h1>
            <p id="result-stars">{"⭐".repeat(score)}</p>
            <button id="restart" onClick={onRestart}>
                다시 하기
            </button>
        </section>
    );
}
