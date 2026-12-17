// 시험이 끝났을 때의 결과 화면: 점수, 틀린 문제 목록, 다시 하기 버튼들
//   session: 끝난 시험 상태     onRetryWrong / onRetryAll / onBack: 틀린 것만 다시 / 같은 범위 다시 / 범위 고르기

export default function VocabResult({ session, onRetryWrong, onRetryAll, onBack }) {
    const { questions, score, wrong } = session;

    return (
        <section id="result">
            <h1 id="result-title">
                {questions.length}문제 중 {score}개 맞혔어요! 🎉
            </h1>
            <p id="result-stars">{"⭐".repeat(score)}</p>

            {wrong.length > 0 && (
                <div className="wrong-list">
                    <h2>틀린 문제</h2>
                    <table>
                        <tbody>
                            {wrong.map((w, i) => (
                                <tr key={i}>
                                    <td>{w.ko}</td>
                                    <td className="ans">{w.en}</td>
                                    <td className="mine">{w.mine}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="vocab-actions">
                {wrong.length > 0 && (
                    <button className="action" onClick={onRetryWrong}>
                        틀린 것만 다시
                    </button>
                )}
                <button className="action" onClick={onRetryAll}>
                    같은 범위 다시
                </button>
                <button id="restart" onClick={onBack}>
                    범위 고르기
                </button>
            </div>
        </section>
    );
}
