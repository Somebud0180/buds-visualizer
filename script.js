// Constants
const fileName = document.getElementById("filename"); // filename text
const file = document.getElementById("file"); // file uploader
const loadDefault = document.getElementById("default"); // load default button
const audio = document.getElementById("audio"); // you play audio through this
const bg = document.getElementById("bg"); // the page background
const seekbar = document.getElementById("seekbar"); // the playback timeline
const canvas = document.getElementById("canvas"); // the tag we draw our visualizer to
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas
const party = document.getElementById("party"); // background hue
const hint = document.getElementById("hint"); // play/pause hint text

// Variables
let audioCtx; // lets us interact with the browser's audio
let analyzer; // the audio analyzer!
let data; // frequency data
let avgHeight = 0;
let playText = "Tap anywhere to play";
let resumeText = "Tap anywhere to resume";

// Code
file.onchange = () => {
	// makes the function run whenever you upload a file
	if (!file.files.length) return; // only run if a file was selected

	audio.src = URL.createObjectURL(file.files[0]); // turn your audio into usable data for your script
	fileName.textContent = file.fileName;
	hint.textContent = playText;
	bg.className = "";
	updateSeekbar();
};

loadDefault.addEventListener("click", () => {
	playDefaultSong();
});

async function playDefaultSong() {
	const defaultSong = await fetch("Oddity.wav");
	if (!defaultSong.ok) throw new Error("Failed to fetch song");
	const blob = await defaultSong.blob();
	const file = new File([blob], "Oddity.wav", { type: blob.type });
	audio.src = URL.createObjectURL(file);
	fileName.textContent = "Oddity by Somebud";
	hint.textContent = playText;
	bg.className = "";
	updateSeekbar();
}

bg.addEventListener("click", () => {
	if (audio.paused) {
		audio.play().catch((error) => {
			console.error("Audio playback failed:", error);
		});
		hint.style.opacity = 0;
	} else {
		audio.pause();
		hint.textContent = resumeText;
		hint.style.opacity = 0.5;
	}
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
	bg.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
	bg.setAttribute("aria-pressed", String(isPlaying));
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
		bgDraw();
	}

	audioCtx.resume();
};

function draw() {
	// define a function called 'draw'
	analyzer.getByteFrequencyData(data);

	ctx.clearRect(0, 0, canvas.width, canvas.height); // clear any other rectangles

	const barWidth = canvas.width / data.length; // define a bar width
	let frameHeight = 0;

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

		frameHeight += heightPerc;
	}

	avgHeight = frameHeight / data.length;
	requestAnimationFrame(draw);
}

function bgDraw() {
	const hue = Math.floor(performance.now() / 20) % 360;

	party.style.opacity = String(avgHeight);
	party.style.backgroundColor = `hsl(${hue}, 80%, 60%)`;

	requestAnimationFrame(bgDraw);
}
