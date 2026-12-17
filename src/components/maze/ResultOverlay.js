// 판이 끝났을 때 미로판 위에 덮이는 결과 카드 (이기면 색종이도 날린다)

export default function ResultOverlay({ game, onRestart, onMenu }) {
    const won = game.status === "won";

    return (
        <div className="maze-overlay">
            {won && (
                <div className="confetti" aria-hidden="true">
                    {game.confetti.map((c, i) => (
                        <i
                            key={i}
                            style={{
                                left: c.left + "%",
                                background: c.color,
                                animationDelay: c.delay + "s",
                                animationDuration: c.duration + "s",
                                "--spin": c.spin + "deg",
                            }}
                        />
                    ))}
                </div>
            )}
            <div className="maze-card">
                {won ? (
                    <>
                        <h2>🎉 도착했어요!</h2>
                        <p className="big">{game.result.score}점</p>
                        <ul>
                            <li>
                                ⏱ {game.result.time}초 {game.result.broke?.time && <b>🏆 새 기록!</b>}
                            </li>
                            <li>
                                👣 {game.moves}칸 {game.result.broke?.moves && <b>🏆 새 기록!</b>}
                            </li>
                            <li>
                                ⭐ {game.stars}/{game.totalItems} (힌트 {game.hintsUsed}번)
                            </li>
                            <li>
                                남은 시간 보너스 +{game.result.timeBonus}{" "}
                                {game.result.broke?.score && <b>🏆 최고 점수!</b>}
                            </li>
                        </ul>
                    </>
                ) : (
                    <>
                        <h2>⏰ 시간 초과!</h2>
                        <p>다음엔 꼭 찾을 수 있을 거예요</p>
                    </>
                )}
                <div className="maze-buttons">
                    <button className="maze-main" onClick={onRestart}>
                        다시 하기
                    </button>
                    <button className="maze-small" onClick={onMenu}>
                        메뉴
                    </button>
                </div>
            </div>
        </div>
    );
}
