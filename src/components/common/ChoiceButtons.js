// 답 버튼들(보기): 고른 뒤에는 정답은 초록, 틀리게 고른 버튼은 흐린 빨강으로 보여 준다
//   choices: 보기 숫자들      correct: 정답      picked: 방금 고른 답 (아직이면 null)
//   onPick(보기): 눌렀을 때     className: 추가 모양 (예: 보기가 4개일 때 "four")

export default function ChoiceButtons({ choices, correct, picked, onPick, className = "" }) {
    function stateOf(choice) {
        if (picked === null) return "";
        if (choice === correct) return "right";
        if (choice === picked) return "wrong";
        return "";
    }

    return (
        <div id="choices" className={className}>
            {choices.map((choice) => (
                <button key={choice} className={stateOf(choice)} onClick={() => onPick(choice)}>
                    {choice}
                </button>
            ))}
        </div>
    );
}
