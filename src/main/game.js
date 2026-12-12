// 게임의 규칙을 정하는 파일

// ===== 1. 설정값: 여기 숫자를 바꾸면 게임이 달라진다 =====
const TOTAL_QUESTIONS = 10; // 한 판에 풀 문제 수
const MAX_SUM = 10;         // 답이 이 숫자를 넘지 않게 (1학년: 10 이하)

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
let score = 0;            // 맞힌 개수 = 별 개수
let questionNumber = 0;   // 지금 몇 번째 문제인지
let correctAnswer = 0;    // 지금 문제의 정답
let locked = false;       // true면 버튼이 눌리지 않는다 (정답 직후 잠깐)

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

// ===== 5. 게임의 흐름 =====

// 게임 처음 시작 (또는 다시 하기)
function startGame() {
  score = 0;
  questionNumber = 0;
  scoreText.textContent = score;
  totalQuestionsText.textContent = TOTAL_QUESTIONS;
  resultBox.hidden = true;
  gameBox.hidden = false;
  nextQuestion();
}

// 새 문제 하나를 만들어서 화면에 보여준다
function nextQuestion() {
  questionNumber = questionNumber + 1;
  questionNumberText.textContent = questionNumber;
  messageText.textContent = "";
  locked = false;

  // 더하는 두 수를 뽑는다 (합이 MAX_SUM을 넘지 않게)
  const a = randomInt(1, MAX_SUM - 1);
  const b = randomInt(1, MAX_SUM - a);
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

// 버튼을 눌렀을 때 맞는지 확인한다
function checkAnswer(number, button) {
  if (locked) return;

  if (number === correctAnswer) {
    locked = true;
    score = score + 1;
    scoreText.textContent = score;
    button.classList.add("right");
    messageText.textContent = "정답! 잘했어요 🎉";
    playCorrect(); // sound.js 의 소리

    // 1초 뒤에 다음 문제 (마지막이면 결과 화면)
    setTimeout(function () {
      if (questionNumber >= TOTAL_QUESTIONS) {
        showResult();
      } else {
        nextQuestion();
      }
    }, 1000);
  } else {
    button.classList.add("wrong");
    button.disabled = true;
    messageText.textContent = "다시 해 봐요 💪";
    playWrong();
  }
}

// 결과 화면
function showResult() {
  gameBox.hidden = true;
  resultBox.hidden = false;
  resultTitle.textContent = "참 잘했어요! 🎉";
  resultStars.textContent = "⭐".repeat(score);
  playFinish();
}

// ===== 6. 시작! =====
restartButton.addEventListener("click", startGame);
startGame();
