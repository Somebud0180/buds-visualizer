// Constants
const file = document.getElementById("file"); // file uploader
const audio = document.getElementById("audio"); // you play audio through this
const playButton = document.getElementById("playtoggle"); // the play/pause button
const playImg = document.getElementById("playimg"); // the play/pause button
const seekbar = document.getElementById("seekbar"); // the playback timeline
const canvas = document.getElementById("canvas"); // the tag we draw our visualizer to
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas

// Variables
let audioCtx; // lets us interact with the browser's audio
let analyzer; // the audio analyzer!
let data; // frequency data
let lottiePlayer;

// Code
file.onchange = () => {
	// makes the function run whenever you upload a file
	if (!file.files.length) return; // only run if a file was selected

	audio.src = URL.createObjectURL(file.files[0]); // turn your audio into usable data for your script
	playButton.disabled = false;
	updateSeekbar();
};

playButton.onclick = () => {
	if (audio.paused) {
		audio.play().catch((error) => {
			console.error("Audio playback failed:", error);
		});
	} else {
		audio.pause();
	}
};

customElements.whenDefined("dotlottie-wc").then(() => {
	lottiePlayer = playImg.dotLottie;
	if (!lottiePlayer) {
		console.error("The play/pause Lottie animation did not load.");
		return;
	}

	lottiePlayer.addEventListener("load", initializeLottie);
	lottiePlayer.addEventListener("loadError", (error) => {
		console.error("The play/pause Lottie animation failed to load:", error);
	});

	if (lottiePlayer.totalFrames > 0) initializeLottie();
});

audio.addEventListener("play", () => syncPlaybackAnimation(true));
audio.addEventListener("pause", () => syncPlaybackAnimation(false));
audio.addEventListener("ended", () => syncPlaybackAnimation(false));
audio.addEventListener("loadedmetadata", updateSeekbar);
audio.addEventListener("durationchange", updateSeekbar);
audio.addEventListener("timeupdate", updateSeekbar);

seekbar.addEventListener("input", () => {
	if (Number.isFinite(audio.duration) && audio.duration > 0) {
		audio.currentTime = Number(seekbar.value);
	}
});

function syncPlaybackAnimation(isPlaying) {
	playButton.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
	playButton.setAttribute("aria-pressed", String(isPlaying));

	if (!lottiePlayer) return;

	const [startFrame, endFrame] = isPlaying ? [20, 25] : [3, 8];
	lottiePlayer.setMode("forward");
	lottiePlayer.setSegment(startFrame, endFrame);
	lottiePlayer.play();
}

function initializeLottie() {
	if (!lottiePlayer || lottiePlayer.totalFrames === 0) return;

	lottiePlayer.removeEventListener("load", initializeLottie);
	lottiePlayer.setFrame(8);
	syncPlaybackAnimation(!audio.paused && !audio.ended);
}

function updateSeekbar() {
	if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
		seekbar.disabled = true;
		seekbar.max = "0";
		seekbar.value = "0";
		return;
	}

	seekbar.disabled = false;
	seekbar.max = String(audio.duration);
	seekbar.value = String(audio.currentTime);
}

audio.onplay = () => {
	// upon playing the song
	if (!audioCtx) {
		// make sure everything is only initialized once
		audioCtx = new AudioContext(); // if the browser-audio connection doesn't exist, create it!

		const source = audioCtx.createMediaElementSource(audio); // audio source
		analyzer = audioCtx.createAnalyser();

		source.connect(analyzer); // connect analyzer to the audio
		analyzer.connect(audioCtx.destination); // send to your speakers

		analyzer.fftSize = 128; // scary fast fourier transform, the math that lets this happen

		data = new Uint8Array(analyzer.frequencyBinCount); // array of frequencies!

		draw();
	}

	audioCtx.resume();
};

function draw() {
	// define a function called 'draw'
	analyzer.getByteFrequencyData(data);

	ctx.clearRect(0, 0, canvas.width, canvas.height); // clear any other rectangles

	const barWidth = canvas.width / data.length; // define a bar width

	for (let i = 0; i < data.length; i++) {
		// loop through all frequencies in our data
		const centerY = canvas.height / 2;
		const barHeight = (data[i] / 255) * centerY;
		const height = data[i];
		const heightPerc = Math.min(height, 100) / 100;

		ctx.fillStyle = `hsl(${(i / data.length) * 360 + 5}, ${heightPerc * 80}%, 60%)`;
		ctx.fillRect(
			i * barWidth,
			centerY - barHeight,
			barWidth - 1,
			barHeight * 2,
		); // create one bar!
	}

	requestAnimationFrame(draw);
}
