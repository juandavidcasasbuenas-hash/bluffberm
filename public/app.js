const bluffButton = document.querySelector("#bluffButton");
const phraseElement = document.querySelector("#phrase");
const statusElement = document.querySelector("#status");
const meter = document.querySelector(".meter");

let currentAudio = null;
let audioContext = null;
let currentSource = null;

bluffButton.addEventListener("click", async () => {
  setLoading(true);
  statusElement.textContent = "Generating trail wisdom";

  try {
    await unlockAudio();
    const response = await fetch("/api/bluff", { method: "POST" });
    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.detail || payload.error || "The bluff button bailed.");
    }

    phraseElement.textContent = payload.phrase;
    statusElement.textContent = `Playing ${payload.model.voice} via ${payload.model.tts}`;
    await playAudio(payload.audio);
  } catch (error) {
    phraseElement.textContent = "That line got washed out. Try again.";
    statusElement.textContent = error instanceof Error ? error.message : "Audio generation failed";
  } finally {
    setLoading(false);
  }
});

function setLoading(isLoading) {
  bluffButton.disabled = isLoading;
  bluffButton.classList.toggle("is-loading", isLoading);
}

async function playAudio(audioDataUrl) {
  if (audioContext) {
    return playWithAudioContext(audioDataUrl);
  }

  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }

  currentAudio = new Audio(audioDataUrl);
  meter.classList.add("is-playing");

  currentAudio.addEventListener("ended", () => {
    meter.classList.remove("is-playing");
    statusElement.textContent = "Ready for another bluff";
  }, { once: true });

  currentAudio.addEventListener("error", () => {
    meter.classList.remove("is-playing");
    statusElement.textContent = "Generated audio would not play";
  }, { once: true });

  await currentAudio.play();
}

async function unlockAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass) {
    return;
  }

  audioContext ??= new AudioContextClass();

  if (audioContext.state === "suspended") {
    await audioContext.resume();
  }
}

async function playWithAudioContext(audioDataUrl) {
  if (currentSource) {
    try {
      currentSource.stop();
    } catch {
      currentSource = null;
    }
  }

  const wavResponse = await fetch(audioDataUrl);
  const audioBuffer = await wavResponse.arrayBuffer();
  const decodedAudio = await audioContext.decodeAudioData(audioBuffer);
  const source = audioContext.createBufferSource();

  source.buffer = decodedAudio;
  source.connect(audioContext.destination);
  currentSource = source;
  meter.classList.add("is-playing");

  source.addEventListener("ended", () => {
    if (currentSource === source) {
      meter.classList.remove("is-playing");
      statusElement.textContent = "Ready for another bluff";
      currentSource = null;
    }
  }, { once: true });

  source.start(0);
}
