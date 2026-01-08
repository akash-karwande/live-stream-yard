const userVideo = document.getElementById("user-video");

const startBtn = document.getElementById("start-btn");
const state = {media: null};

const socket = io();

startBtn.addEventListener('click', (e) => {
    const mediaRecorder = new MediaRecorder(state.media, {
        videoBitsPerSecond: 128000,
        audioBitsPerSecond: 2500000,
        framerate: 25
    });

    mediaRecorder.ondataavailable = (ev) => {
        socket.emit('binaryData', ev.data);
    }
    mediaRecorder.start(25)
})

window.addEventListener('load', async (e) => {
    const media = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
    state.media = media;
    userVideo.srcObject = media;
})