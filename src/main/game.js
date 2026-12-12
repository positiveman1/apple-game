// 게임의 규칙을 정하는 파일

// ===== 1. 설정값: 여기 숫자를 바꾸면 게임이 달라진다 =====
const TOTAL_QUESTIONS = 10; // 한 판에 풀 문제 수
const MAX_SUM = 10; // 답이 이 숫자를 넘지 않게 (1학년: 10 이하)
const RIGHT_DELAY = 1000; // 정답 뒤 다음 문제까지 기다리는 시간 (1000 = 1초)
const WRONG_DELAY = 2500; // 오답 뒤 다음 문제까지 기다리는 시간 (정답을 볼 시간)

// ===== 2. 화면에서 필요한 부분을 찾아 둔다 =====
const questionNumberText = document.getElementById("question-number");
const totalQuestionsText = document.getElementById("total-questions");
const scoreText = document.getElementById("score");
const leftApples = document.getElementById("left-apples");
const rightApples = document.getElementById("right-apples");
const equationText = document.getElementById("equation");
const choicesBox = document.getElementById("choices");
const messageText = document.getElementById("message");
const gameBox = document.getElementById("game");
const resultBox = document.getElementById("result");
const resultTitle = document.getElementById("result-title");
const resultStars = document.getElementById("result-stars");
const restartButton = document.getElementById("restart");

// ===== 3. 게임이 기억하는 것들 (변수) =====
let questions = []; // 이번 판의 문제 목록: [[2, 3], [1, 6], ...]
let totalQuestions = 0; // 이번 판의 문제 수
let score = 0; // 맞힌 개수 = 별 개수
let questionNumber = 0; // 지금 몇 번째 문제인지
let correctAnswer = 0; // 지금 문제의 정답
let locked = false; // true면 버튼이 눌리지 않는다 (답을 고른 직후)

// ===== 4. 도우미 함수들 =====

// min 이상 max 이하의 숫자 하나를 아무거나 뽑는다
function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 배열을 아무렇게나 섞는다
function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
        const j = randomInt(0, i);
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
}

// 이번 판에 풀 문제 목록을 만든다.
// 가능한 덧셈을 전부 모아서 섞은 다음 앞에서부터 뽑으니, 같은 문제가 나올 수 없다.
// (2+3 과 3+2 는 같은 문제로 보고 하나만 넣는다)
function makeQuestionList() {
    const all = [];
    for (let a = 1; a <= MAX_SUM - 1; a++) {
        for (let b = a; a + b <= MAX_SUM; b++) {
            all.push([a, b]);
        }
    }
    shuffle(all);
    return all.slice(0, TOTAL_QUESTIONS);
}

// ===== 5. 게임의 흐름 =====

// 게임 처음 시작 (또는 다시 하기)
function startGame() {
    questions = makeQuestionList();
    totalQuestions = questions.length;
    score = 0;
    questionNumber = 0;
    scoreText.textContent = score;
    totalQuestionsText.textContent = totalQuestions;
    resultBox.hidden = true;
    gameBox.hidden = false;
    nextQuestion();
}

// 새 문제 하나를 화면에 보여준다
function nextQuestion() {
    questionNumber = questionNumber + 1;
    questionNumberText.textContent = questionNumber;
    messageText.textContent = "";
    locked = false;

    // 목록에서 이번 문제를 꺼낸다. 앞뒤 순서는 아무렇게나 바꿔서 보여준다.
    let [a, b] = questions[questionNumber - 1];
    if (Math.random() < 0.5) {
        [a, b] = [b, a];
    }
    correctAnswer = a + b;

    // 사과 그림과 식을 보여준다
    leftApples.textContent = "🍎".repeat(a);
    rightApples.textContent = "🍎".repeat(b);
    equationText.textContent = a + " + " + b + " = ?";

    // 답 버튼 3개: 정답 1개 + 틀린 답 2개를 섞는다
    const options = [correctAnswer];
    while (options.length < 3) {
        const wrong = randomInt(1, MAX_SUM);
        if (!options.includes(wrong)) {
            options.push(wrong);
        }
    }
    shuffle(options);

    choicesBox.innerHTML = "";
    for (const number of options) {
        const button = document.createElement("button");
        button.textContent = number;
        button.addEventListener("click", function () {
            checkAnswer(number, button);
        });
        choicesBox.appendChild(button);
    }
}

// 잠깐 기다린 뒤 다음 문제로 (마지막 문제였으면 결과 화면으로)
function goNext(delay) {
    setTimeout(function () {
        if (questionNumber >= totalQuestions) {
            showResult();
        } else {
            nextQuestion();
        }
    }, delay);
}

// 버튼을 눌렀을 때 맞는지 확인한다
function checkAnswer(number, button) {
    if (locked) return;
    locked = true; // 한 문제에 한 번만 고를 수 있다

    if (number === correctAnswer) {
        score = score + 1;
        scoreText.textContent = score;
        button.classList.add("right");
        messageText.textContent = "정답! 잘했어요 🎉";
        playCorrect(); // sound.js 의 소리
        goNext(RIGHT_DELAY);
    } else {
        button.classList.add("wrong");
        // 정답 버튼을 초록색으로 알려준다
        for (const other of choicesBox.children) {
            if (Number(other.textContent) === correctAnswer) {
                other.classList.add("right");
            }
        }
        messageText.textContent = "틀렸어요 😢 정답은 " + correctAnswer + " 이에요";
        playWrong();
        goNext(WRONG_DELAY);
    }
}

// 결과 화면
function showResult() {
    gameBox.hidden = true;
    resultBox.hidden = false;
    resultTitle.textContent = totalQuestions + "문제 중 " + score + "개 맞혔어요! 🎉";
    resultStars.textContent = "⭐".repeat(score);
    playFinish();
}

// ===== 6. 시작! =====
restartButton.addEventListener("click", startGame);
startGame();
