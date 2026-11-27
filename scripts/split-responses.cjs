/**
 * Local transport workaround.
 *
 * On some Linux setups the loopback TCP stack stalls responses larger than
 * ~32 KB (reproduced with plain Node and Python servers). Splitting HTTP
 * response bodies into small writes, with a tick between them, keeps the
 * stream moving. Loaded by `pnpm dev` through NODE_OPTIONS.
 *
 * Remove this preload once large responses work without it.
 */
const http = require("node:http");

const CHUNK = 8192;
const origWrite = http.ServerResponse.prototype.write;
const origEnd = http.ServerResponse.prototype.end;
const states = new WeakMap();

function stateFor(res) {
  let state = states.get(res);
  if (!state) {
    state = {
      queue: [],
      pumping: false,
      ending: false,
      ended: false,
      endCb: null,
      needDrain: false,
    };
    states.set(res, state);
  }
  return state;
}

function pump(res) {
  const state = stateFor(res);
  if (state.pumping) return;
  state.pumping = true;

  const step = () => {
    const item = state.queue.shift();

    if (!item) {
      state.pumping = false;
      if (state.needDrain) {
        state.needDrain = false;
        res.emit("drain");
      }
      if (state.ending && !state.ended) {
        state.ended = true;
        origEnd.call(res, undefined, undefined, state.endCb || undefined);
      }
      return;
    }

    origWrite.call(res, item.chunk, undefined, () => {
      if (item.cb) item.cb();
      setImmediate(step);
    });
  };

  setImmediate(step);
}

function toBuffer(chunk, encoding) {
  if (Buffer.isBuffer(chunk)) return chunk;
  if (typeof chunk === "string") return Buffer.from(chunk, encoding || "utf8");
  if (ArrayBuffer.isView(chunk)) {
    return Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
  }
  return null;
}

http.ServerResponse.prototype.write = function (chunk, encoding, callback) {
  if (typeof encoding === "function") {
    callback = encoding;
    encoding = undefined;
  }

  const buffer = toBuffer(chunk, encoding);
  if (!buffer) return origWrite.apply(this, arguments);

  const state = stateFor(this);
  // Only take the fast path when nothing is queued or in flight: writing
  // ahead of the queue would reorder the response body.
  if (
    buffer.length <= CHUNK &&
    state.queue.length === 0 &&
    !state.pumping
  ) {
    return origWrite.call(this, chunk, encoding, callback);
  }

  for (let offset = 0; offset < buffer.length; offset += CHUNK) {
    const end = Math.min(offset + CHUNK, buffer.length);
    state.queue.push({
      chunk: buffer.subarray(offset, end),
      cb: end >= buffer.length ? callback : undefined,
    });
  }

  state.needDrain = true;
  pump(this);
  return false;
};

http.ServerResponse.prototype.end = function (chunk, encoding, callback) {
  if (typeof chunk === "function") {
    callback = chunk;
    chunk = undefined;
    encoding = undefined;
  } else if (typeof encoding === "function") {
    callback = encoding;
    encoding = undefined;
  }

  const state = stateFor(this);

  if (chunk !== undefined && chunk !== null) {
    const buffer = toBuffer(chunk, encoding);
    if (!buffer) return origEnd.call(this, chunk, encoding, callback);

    for (let offset = 0; offset < buffer.length; offset += CHUNK) {
      const end = Math.min(offset + CHUNK, buffer.length);
      state.queue.push({ chunk: buffer.subarray(offset, end) });
    }
  }

  state.ending = true;
  state.endCb = callback;

  if (state.queue.length === 0 && !state.pumping) {
    state.ended = true;
    return origEnd.call(this);
  }

  pump(this);
  return this;
};
