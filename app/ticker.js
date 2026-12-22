/* Runs as a worker. Browsers slow down timers of pages in the background, but not of workers. */
setInterval(function () { postMessage(0); }, 1000);
