// 소리를 내는 파일
// 소리 파일 없이, 브라우저가 "삐—" 하는 소리를 직접 만들어 낸다 (Web Audio)
// 이 파일의 함수들은 브라우저에서 버튼을 누른 뒤에만 불리므로 서버에서 미리 만들 때는 실행되지 않는다.

let audioContext = null; // 소리를 만드는 기계 (처음 소리 낼 때 만든다)
let soundOn = true; // 소리가 켜져 있는지

// 소리 켜기/끄기
export function setSoundOn(on) {
    soundOn = on;
}

export function isSoundOn() {
    return soundOn;
}

// 소리 기계를 가져온다. 없으면 새로 만든다.
function getAudioContext() {
    if (audioContext === null) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    // 브라우저는 처음에 소리를 막아 둔다. 버튼을 누른 뒤에 풀어 준다.
    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
    return audioContext;
}

// 음 하나를 낸다
//   frequency: 음의 높이 (숫자가 클수록 높은 소리, 440 = 라)
//   delay:     몇 초 뒤에 시작할지
//   duration:  몇 초 동안 낼지
//   type:      소리의 느낌 ("sine" 부드러움, "square" 게임기 같음)
//   volume:    크기 (0 ~ 1)
function playTone(frequency, delay, duration, type, volume) {
    if (!soundOn) return;

    const context = getAudioContext();
    const oscillator = context.createOscillator(); // 소리를 만드는 부품
    const gain = context.createGain(); // 크기를 조절하는 부품
    const start = context.currentTime + delay;

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    // 소리가 "탁" 끊기지 않고 자연스럽게 사라지게 한다
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    oscillator.connect(gain);
    gain.connect(context.destination); // 스피커로 보낸다
    oscillator.start(start);
    oscillator.stop(start + duration);
}

// 정답: 높아지는 "띵동"
export function playCorrect() {
    playTone(659, 0, 0.2, "sine", 0.3); // 미
    playTone(880, 0.15, 0.35, "sine", 0.3); // 라
}

// 오답: 낮고 부드러운 "뿌"
export function playWrong() {
    playTone(200, 0, 0.3, "square", 0.12);
}

// 끝: 올라가는 팡파르 (도 미 솔 높은도)
export function playFinish() {
    playTone(523, 0, 0.2, "sine", 0.3);
    playTone(659, 0.18, 0.2, "sine", 0.3);
    playTone(784, 0.36, 0.2, "sine", 0.3);
    playTone(1047, 0.54, 0.5, "sine", 0.3);
}

// 점프: 짧고 가벼운 "뽕"
export function playJump() {
    playTone(440, 0, 0.09, "sine", 0.12);
    playTone(660, 0.04, 0.09, "sine", 0.1);
}

// 별을 먹었을 때: 반짝이는 "띠링"
export function playStar() {
    playTone(988, 0, 0.1, "sine", 0.18);
    playTone(1319, 0.07, 0.16, "sine", 0.18);
}

// 거미줄·나뭇가지에 걸렸을 때: 낮고 둔한 소리
export function playSlow() {
    playTone(220, 0, 0.18, "triangle", 0.2);
    playTone(165, 0.08, 0.22, "triangle", 0.2);
}
